import { afterEach, describe, expect, it, vi } from "vitest";
import { runIfrs18Transformation } from "../src/domain/ifrs18/engine";
import {
  answerIfrs18QuestionWithGroundedAi,
  isIfrs18Topic,
} from "../src/server/ifrs18-ai";

const snapshot = runIfrs18Transformation(
  {
    financingMainBusiness: true,
    investingMainBusiness: "unresolved",
    nonCustomerFundingPolicy: "all-operating",
    leaseInterestTreatment: "financing-disaggregated",
    injectedFaults: [],
  },
  "test",
);

afterEach(() => vi.unstubAllGlobals());

describe("scoped IFRS 18 assistant", () => {
  it("rejects unrelated prompts without making a provider call", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(isIfrs18Topic("How do I bake bread?")).toBe(false);
    const result = await answerIfrs18QuestionWithGroundedAi(
      "How do I bake bread?",
      snapshot,
      { GEMINI_API_KEY: "secret" },
    );
    expect(result.mode).toBe("Scope gate — no AI call");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("keeps the deterministic grounded answer when no key is configured", async () => {
    const result = await answerIfrs18QuestionWithGroundedAi(
      "Does the cost/income ratio qualify as an MPM?",
      snapshot,
      {},
    );
    expect(result.mode).toContain("Offline grounded IFRS 18 assistant");
    expect(result.references.length).toBeGreaterThan(0);
  });

  it("sends only server-side grounded context and validates live JSON output", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    answer:
                      "The answer is grounded in the supplied report context.",
                    references: ["IFRS 18.117–125"],
                    limitations: ["Human accounting review remains required."],
                  }),
                },
              ],
            },
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const result = await answerIfrs18QuestionWithGroundedAi(
      "Does the cost/income ratio qualify as an MPM?",
      snapshot,
      {
        GEMINI_API_KEY: "server-secret",
        GEMINI_MODEL: "gemini-3.5-flash-lite",
      },
    );
    expect(result.mode).toContain("Live grounded AI");
    expect(result.answer).toContain("grounded");
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain("models/gemini-3.5-flash-lite:generateContent");
    expect(options.headers["x-goog-api-key"]).toBe("server-secret");
    expect(options.body).toContain("ING Bank N.V. Annual Report 2025");
    expect(options.body).not.toContain("NEXT_PUBLIC");
  });

  it("falls back without exposing provider errors or credentials", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("private provider failure")),
    );
    const result = await answerIfrs18QuestionWithGroundedAi(
      "How does IFRS 18 affect IAS 7 cash flow?",
      snapshot,
      { GEMINI_API_KEY: "server-secret" },
    );
    expect(result.mode).toContain("Offline grounded IFRS 18 assistant");
    expect(JSON.stringify(result)).not.toContain("server-secret");
  });
});
