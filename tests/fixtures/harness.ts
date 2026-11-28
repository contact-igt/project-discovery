import type { AIProvider } from "@/ai/providers/ai-provider";
import { MockAIProvider } from "@/ai/providers/mock-provider";
import { silentLogger } from "@/lib/logger";
import { createContainer, type ContainerOptions } from "@/lib/server/container";
import { memoryRepositories, type Repositories } from "@/repositories";
import { answersFor, type Persona } from "./personas";

export const TEST_SECRET = "test-secret-test-secret-test-secret-0001";

export function testContainer(over: Partial<ContainerOptions> = {}) {
  const repositories: Repositories = over.repositories ?? memoryRepositories();
  const provider: AIProvider = over.provider ?? new MockAIProvider();
  const container = createContainer({
    secret: TEST_SECRET,
    logger: silentLogger,
    aiFailureMode: "fallback",
    aiTimeoutMs: 500,
    aiMaxRetries: 0,
    sessionTtlMs: 3_600_000,
    ...over,
    repositories,
    provider,
  });
  return { ...container, repositories };
}

export type TestContainer = ReturnType<typeof testContainer>;

/** Starts a session for a persona and submits all of its answers. */
export async function completeAssessment(container: TestContainer, persona: Persona, ownerId = `owner-${persona.key}`) {
  const started = await container.explorer.startSession(ownerId, persona.context);
  const session = await container.explorer.submitBatch(ownerId, started.id, {
    batchId: started.batches[0]!.id,
    revision: started.revision,
    answers: answersFor(persona),
  });
  return { ownerId, session, profile: session.profile!, recommendations: session.recommendations! };
}
