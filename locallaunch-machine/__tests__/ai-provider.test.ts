import { describe, it, expect, vi, beforeEach } from "vitest";
import { z } from "zod";

const createMock = vi.fn();

vi.mock("@anthropic-ai/sdk", () => {
  return {
    default: class MockAnthropic {
      messages = { create: createMock };
    },
  };
});

// Imported after the mock so the provider picks up the mocked SDK.
const { AnthropicProvider } = await import("@/lib/ai/providers/anthropic");

const schema = z.object({ headline: z.string(), count: z.number() });

function toolUseMessage(input: unknown) {
  return {
    content: [{ type: "tool_use", id: "tool_1", name: "test_schema", input }],
    usage: { input_tokens: 10, output_tokens: 5 },
  };
}

describe("AnthropicProvider.generateStructured", () => {
  beforeEach(() => {
    createMock.mockReset();
    process.env.ANTHROPIC_API_KEY = "test-key";
  });

  it("returns parsed data on a valid first response", async () => {
    createMock.mockResolvedValueOnce(toolUseMessage({ headline: "Hello", count: 3 }));

    const provider = new AnthropicProvider();
    const { data, usage } = await provider.generateStructured({
      system: "system prompt",
      prompt: "user prompt",
      schema,
      schemaName: "test_schema",
    });

    expect(data).toEqual({ headline: "Hello", count: 3 });
    expect(usage.inputTokens).toBe(10);
    expect(createMock).toHaveBeenCalledTimes(1);
  });

  it("retries once after an invalid response, then succeeds", async () => {
    createMock
      .mockResolvedValueOnce(toolUseMessage({ headline: "Hello" })) // missing `count` — invalid
      .mockResolvedValueOnce(toolUseMessage({ headline: "Hello", count: 3 })); // corrected

    const provider = new AnthropicProvider();
    const { data } = await provider.generateStructured({
      system: "system prompt",
      prompt: "user prompt",
      schema,
      schemaName: "test_schema",
    });

    expect(data).toEqual({ headline: "Hello", count: 3 });
    expect(createMock).toHaveBeenCalledTimes(2);
    // The retry prompt must include the validation error so the model can
    // actually correct itself.
    const secondCallArgs = createMock.mock.calls[1][0];
    expect(secondCallArgs.messages[0].content).toContain("failed validation");
  });

  it("throws after two consecutive invalid responses", async () => {
    createMock
      .mockResolvedValueOnce(toolUseMessage({ headline: "Hello" }))
      .mockResolvedValueOnce(toolUseMessage({ headline: "Still missing count" }));

    const provider = new AnthropicProvider();
    await expect(
      provider.generateStructured({
        system: "system prompt",
        prompt: "user prompt",
        schema,
        schemaName: "test_schema",
      })
    ).rejects.toThrow(/schema validation/);

    expect(createMock).toHaveBeenCalledTimes(2);
  });

  it("treats a missing tool_use block as a validation failure and retries", async () => {
    createMock
      .mockResolvedValueOnce({ content: [{ type: "text", text: "sorry, I can't do that" }], usage: { input_tokens: 1, output_tokens: 1 } })
      .mockResolvedValueOnce(toolUseMessage({ headline: "Recovered", count: 1 }));

    const provider = new AnthropicProvider();
    const { data } = await provider.generateStructured({
      system: "system prompt",
      prompt: "user prompt",
      schema,
      schemaName: "test_schema",
    });

    expect(data).toEqual({ headline: "Recovered", count: 1 });
  });
});
