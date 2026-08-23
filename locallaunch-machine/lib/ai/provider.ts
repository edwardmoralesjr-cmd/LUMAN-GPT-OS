import "server-only";
import type { ZodType } from "zod";
import { AnthropicProvider } from "@/lib/ai/providers/anthropic";

export interface GenerateStructuredArgs<T> {
  /** System instructions — brand safety rules, output constraints, etc. */
  system: string;
  /** The task-specific prompt / context. */
  prompt: string;
  schema: ZodType<T>;
  /** Name shown to the model for the structured output tool. */
  schemaName: string;
  maxTokens?: number;
}

export interface GenerationUsage {
  inputTokens: number;
  outputTokens: number;
}

export interface AIProvider {
  readonly name: string;
  /**
   * Generates a structured, schema-validated response. Implementations
   * must retry once on a schema-validation failure by feeding the
   * validation error back to the model before giving up — see
   * lib/ai/providers/anthropic.ts.
   */
  generateStructured<T>(
    args: GenerateStructuredArgs<T>
  ): Promise<{ data: T; usage: GenerationUsage }>;
}

let _provider: AIProvider | null = null;

/**
 * Loads the configured AI provider. This is the ONLY place in the
 * application that should decide which provider implementation to use —
 * every caller (lib/ai/pipeline.ts) depends only on the AIProvider
 * interface above, so adding a new provider means adding a new file under
 * lib/ai/providers/ and registering it in the switch below.
 */
export function getAIProvider(): AIProvider {
  if (_provider) return _provider;

  const providerName = process.env.AI_PROVIDER || "anthropic";

  switch (providerName) {
    case "anthropic":
      _provider = new AnthropicProvider();
      return _provider;
    default:
      throw new Error(
        `Unknown AI_PROVIDER "${providerName}". Supported: "anthropic". Add a new lib/ai/providers/*.ts and register it in lib/ai/provider.ts to support another.`
      );
  }
}
