import "server-only";
import path from "node:path";
import type { AIProvider } from "@/ai/providers/ai-provider";
import { MockAIProvider } from "@/ai/providers/mock-provider";
import { CareerExplanationService } from "@/ai/services/career-explanation.service";
import { StudentProfileAnalysisService } from "@/ai/services/profile-analysis.service";
import { RoadmapGenerationService } from "@/ai/services/roadmap-generation.service";
import { consoleLogger, type Logger } from "@/lib/logger";
import { CareerExplorer } from "@/modules/career-explorer/career-explorer";
import { RoadmapService } from "@/modules/roadmaps/roadmap-service";
import { fileRepositories, type Repositories } from "@/repositories";
import { loadSecret } from "./auth";
import { readEnvironment } from "./env";

export interface Container {
  explorer: CareerExplorer;
  roadmaps: RoadmapService;
  secret: string;
  sessionTtlSeconds: number;
}

export interface ContainerOptions {
  repositories: Repositories;
  provider: AIProvider;
  secret: string;
  logger: Logger;
  aiFailureMode: "fallback" | "error";
  aiTimeoutMs: number;
  aiMaxRetries: number;
  sessionTtlMs: number;
  now?: () => Date;
}

export function createContainer(options: ContainerOptions): Container {
  const { provider, logger, repositories, aiFailureMode, now } = options;
  const ai = { timeoutMs: options.aiTimeoutMs, maxRetries: options.aiMaxRetries };
  const explorer = new CareerExplorer({
    sessions: repositories.sessions,
    analysis: new StudentProfileAnalysisService(provider, ai, logger),
    explanations: new CareerExplanationService(provider, ai, logger),
    logger,
    aiFailureMode,
    sessionTtlMs: options.sessionTtlMs,
    // Longer than every attempt of every AI call made while processing.
    leaseMs: ai.timeoutMs * (ai.maxRetries + 1) * 2 + 10_000,
    now,
  });
  const roadmaps = new RoadmapService({
    explorer,
    roadmaps: repositories.roadmaps,
    generator: new RoadmapGenerationService(provider, ai, logger),
    logger,
    aiFailureMode,
    now,
  });
  return { explorer, roadmaps, secret: options.secret, sessionTtlSeconds: Math.floor(options.sessionTtlMs / 1000) };
}

// Production keeps one instance per process, so locks and in-flight work are shared.
// Development keeps one per loaded module, so edits to questions, careers or
// scoring take effect on reload; file locks still guard saved data.
const globalStore = globalThis as typeof globalThis & { __careerExplorer?: Container };
let moduleInstance: Container | undefined;

const cached = () => globalStore.__careerExplorer ?? moduleInstance;

export function getContainer(): Container {
  const existing = cached();
  if (existing) return existing;
  const env = readEnvironment();
  const dataDirectory = path.resolve(/* turbopackIgnore: true */ process.cwd(), env.DATA_DIR);
  const container = createContainer({
    repositories: fileRepositories(dataDirectory),
    provider: new MockAIProvider(),
    secret: loadSecret(env.SESSION_SECRET, dataDirectory),
    logger: consoleLogger,
    aiFailureMode: env.AI_FAILURE_MODE,
    aiTimeoutMs: env.AI_TIMEOUT_MS,
    aiMaxRetries: env.AI_MAX_RETRIES,
    sessionTtlMs: env.SESSION_TTL_HOURS * 3_600_000,
  });
  if (process.env.NODE_ENV === "production") globalStore.__careerExplorer = container;
  else moduleInstance = container;
  return container;
}

export function setContainerForTests(container: Container | undefined): void {
  globalStore.__careerExplorer = container;
  moduleInstance = undefined;
}
