import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import type { AIProvider, GenerateStructuredArgs, GenerationUsage } from "@/lib/ai/provider";

const DEFAULT_MODEL = "claude-sonnet-5";

export class AnthropicProvider implements AIProvider {
  readonly name = "anthropic";
  private client: Anthropic | null = null;

  private getClient(): Anthropic {
    if (this.client) return this.client;
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error("ANTHROPIC_API_KEY is not configured.");
    }
    this.client = new Anthropic({ apiKey });
    return this.client;
  }

  async generateStructured<T>({
    system,
    prompt,
    schema,
    schemaName,
    maxTokens = 4096,
  }: GenerateStructuredArgs<T>): Promise<{ data: T; usage: GenerationUsage }> {
    const client = this.getClient();
    const model = process.env.AI_MODEL || DEFAULT_MODEL;
    const jsonSchema = z.toJSONSchema(schema, { target: "draft-7" });

    const tool: Anthropic.Tool = {
      name: schemaName,
      description: `Returns ${schemaName} as structured data matching the provided schema.`,
      input_schema: jsonSchema as Anthropic.Tool.InputSchema,
    };

    let lastError: string | null = null;
    let usage: GenerationUsage = { inputTokens: 0, outputTokens: 0 };

    // One retry: if the model's output fails schema validation, we feed
    // the validation error back verbatim and ask it to correct itself
    // rather than failing the whole generation stage outright.
    for (let attempt = 0; attempt < 2; attempt++) {
      const userContent =
        attempt === 0
          ? prompt
          : `${prompt}\n\nYour previous response failed validation with this error:\n${lastError}\n\nReturn a corrected response using the ${schemaName} tool.`;

      const message = await client.messages.create({
        model,
        max_tokens: maxTokens,
        system,
        tools: [tool],
        tool_choice: { type: "tool", name: schemaName },
        messages: [{ role: "user", content: userContent }],
      });

      usage = {
        inputTokens: usage.inputTokens + message.usage.input_tokens,
        outputTokens: usage.outputTokens + message.usage.output_tokens,
      };

      const toolUseBlock = message.content.find(
        (block): block is Anthropic.ToolUseBlock => block.type === "tool_use"
      );

      if (!toolUseBlock) {
        lastError = "Model did not return a tool_use block.";
        continue;
      }

      const parsed = schema.safeParse(toolUseBlock.input);
      if (parsed.success) {
        return { data: parsed.data, usage };
      }

      lastError = parsed.error.message;
    }

    throw new Error(`AI generation failed schema validation after retry: ${lastError}`);
  }
}
