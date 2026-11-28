import { createHash } from "node:crypto";
import type { RoadmapGenerationService } from "@/ai/services/roadmap-generation.service";
import type { RoadmapDraftPhase } from "@/ai/schemas";
import { anonymise } from "@/ai/services/student";
import { CAREERS, getCareer } from "@/content/careers";
import { RESOURCE_BY_ID } from "@/content/careers/resources";
import { PHASE_COPY } from "@/content/roadmaps/template";
import type { CareerProfile } from "@/contracts/career";
import { roadmapSchema, type Roadmap, type RoadmapPhase } from "@/contracts/roadmap";
import { CONTRACT_VERSION } from "@/contracts/version";
import { AppError } from "@/lib/errors";
import type { Logger } from "@/lib/logger";
import type { CareerExplorer } from "@/modules/career-explorer/career-explorer";
import { scoreCareer } from "@/modules/recommendations/engine";
import { KeyedMutex } from "@/repositories/json-store";
import type { RoadmapRepository } from "@/repositories";
import { buildTemplateRoadmap } from "./template-generator";

/** One roadmap per session and career, so repeat requests are naturally idempotent. */
export function roadmapId(sessionId: string, careerId: string): string {
  return `rm_${createHash("sha256").update(`${sessionId}|${careerId}`).digest("hex").slice(0, 32)}`;
}

const toPhase = (draft: RoadmapDraftPhase, index: number): RoadmapPhase => ({
  key: draft.key,
  order: index + 1,
  title: PHASE_COPY[draft.key].title,
  objective: draft.objective,
  duration: draft.duration,
  skills: draft.skills,
  activities: draft.activities,
  projects: draft.projects,
  // Links come only from the approved list, never from a model.
  resources: draft.resourceIds.flatMap((id) => RESOURCE_BY_ID.get(id) ?? []),
  milestones: draft.milestones.map((text, i) => ({ id: `${draft.key}-${i + 1}`, text })),
  alternatives: draft.alternatives,
});

export class RoadmapService {
  private readonly mutex = new KeyedMutex();

  constructor(
    private readonly deps: {
      explorer: CareerExplorer;
      roadmaps: RoadmapRepository;
      generator: RoadmapGenerationService;
      logger: Logger;
      aiFailureMode: "fallback" | "error";
      careers?: CareerProfile[];
      now?: () => Date;
    },
  ) {}

  private current(sessionRevision: number, roadmap: Roadmap | null): Roadmap | null {
    // A reset changes the revision, which makes older roadmaps stale.
    return roadmap && roadmap.sessionRevision === sessionRevision ? roadmap : null;
  }

  /** The saved roadmap for this session and career, if there is one. */
  async find(ownerId: string, sessionId: string, careerId: string): Promise<Roadmap | null> {
    const { session } = await this.deps.explorer.getResults(ownerId, sessionId);
    return this.current(session.revision, await this.deps.roadmaps.read(roadmapId(sessionId, careerId)));
  }

  async generate(ownerId: string, sessionId: string, careerId: string): Promise<Roadmap> {
    const { session, profile, recommendations } = await this.deps.explorer.getResults(ownerId, sessionId);
    const careers = this.deps.careers ?? CAREERS;
    const career = getCareer(careerId);
    if (!career) throw new AppError("NOT_FOUND", "That career is not in the catalogue.");
    const id = roadmapId(sessionId, career.id);

    return this.mutex.run(id, async () => {
      const stored = await this.deps.roadmaps.read(id);
      const existing = this.current(session.revision, stored);
      if (existing) return existing;

      // Any career can be chosen, including ones outside the top five.
      const recommendation =
        recommendations.items.find((r) => r.careerId === career.id) ?? scoreCareer(profile, career, careers);
      const draft = buildTemplateRoadmap(profile, career, recommendation);
      let phases = draft.phases;
      let source: Roadmap["source"] = "template";
      try {
        const response = await this.deps.generator.generate(sessionId, {
          student: anonymise(profile.studentContext),
          careerName: career.name,
          startingPoint: draft.startingPoint.summary,
          draft: draft.phases,
          approvedResourceIds: career.resourceIds,
        });
        phases = response.phases;
        if (!this.deps.generator.simulated) source = "ai";
      } catch {
        if (this.deps.aiFailureMode === "error") {
          throw new AppError("AI_UNAVAILABLE", "The roadmap could not be prepared. Please retry.", true);
        }
        source = "fallback";
      }

      const roadmap = roadmapSchema.parse({
        id,
        version: CONTRACT_VERSION,
        sessionId,
        ownerId,
        sessionRevision: session.revision,
        careerId: career.id,
        careerName: career.name,
        grade: profile.studentContext.grade,
        createdAt: (this.deps.now?.() ?? new Date()).toISOString(),
        source,
        startingPoint: draft.startingPoint,
        shortTermPlan: draft.shortTermPlan,
        phases: phases.map(toPhase),
        limitations: [
          "This roadmap is exploratory guidance, not a promise of admission or employment.",
          "Course eligibility, entrance requirements and career data are provisional. Verify them with official sources.",
          "Learning links were checked only for reachability; their content has not been reviewed.",
        ],
        progress: {},
      });
      if (stored) await this.deps.roadmaps.update(id, () => roadmap);
      else {
        try {
          await this.deps.roadmaps.insert(id, roadmap);
        } catch (error) {
          // Another server instance saved it first: keep that one.
          const winner = this.current(session.revision, await this.deps.roadmaps.read(id));
          if (!winner) throw error;
          return winner;
        }
      }
      this.deps.logger("roadmap_generated", { sessionId, code: source });
      return roadmap;
    });
  }

  async get(ownerId: string, id: string): Promise<Roadmap> {
    const roadmap = await this.deps.roadmaps.read(id);
    if (!roadmap) throw new AppError("NOT_FOUND", "That roadmap does not exist.");
    if (roadmap.ownerId !== ownerId) throw new AppError("FORBIDDEN", "This roadmap belongs to a different demo browser.");
    const session = await this.deps.explorer.getSession(ownerId, roadmap.sessionId);
    if (!this.current(session.revision, roadmap)) throw new AppError("NOT_FOUND", "That roadmap is out of date.");
    return roadmap;
  }

  async setProgress(ownerId: string, id: string, milestoneId: string, completed: boolean): Promise<Roadmap> {
    await this.get(ownerId, id);
    return this.deps.roadmaps.update(id, (roadmap) => {
      if (!roadmap.phases.some((p) => p.milestones.some((m) => m.id === milestoneId))) {
        throw new AppError("VALIDATION_ERROR", "That milestone is not part of this roadmap.");
      }
      const progress = { ...roadmap.progress };
      if (completed) progress[milestoneId] ??= (this.deps.now?.() ?? new Date()).toISOString();
      else delete progress[milestoneId];
      return { ...roadmap, progress };
    });
  }

  /** Removes roadmaps made for a session, after a reset. */
  async removeForSession(sessionId: string): Promise<void> {
    await Promise.all((this.deps.careers ?? CAREERS).map((c) => this.deps.roadmaps.remove(roadmapId(sessionId, c.id))));
  }
}
