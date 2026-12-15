import type { Ifrs18Snapshot } from "../domain/ifrs18/types";
import { answerIfrs18Question } from "../domain/ifrs18/engine";

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const allowedTopics = [
  "ifrs",
  "ias 7",
  "mpm",
  "operating",
  "investing",
  "financing",
  "subtotal",
  "cash flow",
  "cashflow",
  "associate",
  "joint venture",
  "loan interest",
  "lending",
  "classification",
  "judgement",
  "judgment",
  "ing",
  "annual report",
  "data",
  "evidence",
  "source",
  "ratio",
];

export function isIfrs18Topic(question: string): boolean {
  const q = question.toLowerCase();
  return allowedTopics.some((topic) => q.includes(topic));
}

function outOfScope(question: string) {
  return {
    answer:
      "This assistant is limited to the IFRS 18 transition case study, the ING Bank N.V. 2025 public report, IAS 7 consequences, and the evidence shown in this lab. I cannot answer unrelated questions.",
    references: [],
    limitations: [
      `No model call was made for this question: ${question.slice(0, 80)}.`,
    ],
    mode: "Scope gate — no AI call",
  };
}

function contextFor(snapshot: Ifrs18Snapshot) {
  return JSON.stringify({
    entity: "ING Bank N.V. Annual Report 2025 public case study",
    metrics: {
      operatingProfit2025: snapshot.operatingProfit2025,
      investingResult2025: snapshot.investingResult2025,
      financingResult2025: snapshot.financingResult2025,
      resultBeforeTax2025: 9012,
      netResult2025: 6501,
    },
    reconciliation: snapshot.reconciliation,
    unresolvedItems: snapshot.unresolvedItems,
    transformedLines: snapshot.transformedLines.map((line) => ({
      id: line.lineId,
      label: line.proposedLabel,
      amount2025: line.proposedAmount2025,
      category: line.proposedCategory,
      sourcePage: line.sourcePage,
      sourceNote: line.sourceNote,
      ruleIds: line.ruleIds,
      status: line.decisionStatus,
      rationale: line.whyChanged,
    })),
  });
}

function validResult(value: unknown): value is {
  answer: string;
  references: string[];
  limitations: string[];
} {
  if (!value || typeof value !== "object") return false;
  const result = value as Record<string, unknown>;
  return (
    typeof result.answer === "string" &&
    result.answer.length > 0 &&
    result.answer.length <= 4000 &&
    Array.isArray(result.references) &&
    result.references.every((item) => typeof item === "string") &&
    Array.isArray(result.limitations) &&
    result.limitations.every((item) => typeof item === "string")
  );
}

export async function answerIfrs18QuestionWithGroundedAi(
  question: string,
  snapshot: Ifrs18Snapshot,
  env: Record<string, string | undefined> = process.env,
) {
  if (!isIfrs18Topic(question)) return outOfScope(question);

  const fallback = answerIfrs18Question(question, snapshot);
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) return fallback;

  const model = env.GEMINI_MODEL || DEFAULT_MODEL;
  if (!/^[a-z0-9.-]{3,80}$/.test(model)) return fallback;
  const system = `You are a tightly scoped IFRS 18 accounting assistant. Answer only from the supplied ING Bank N.V. 2025 case-study context and the user's question. Never invent figures, rules, pages, sources, accounting policies, or internal data. If evidence is insufficient, say so. Do not approve a treatment or provide legal, audit, or investment advice. Every answer must include source references from the supplied context or IFRS paragraph references already present in it. Return JSON only with this exact shape: {"answer": string, "references": string[], "limitations": string[]}. Keep the answer under 350 words and require human accounting review for judgement calls.\n\nGROUNDED CONTEXT:\n${contextFor(snapshot)}`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts: [{ text: question }] }],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 450,
            responseMimeType: "application/json",
          },
        }),
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(12000),
      },
    );
    if (!response.ok) return fallback;
    const payload = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return fallback;
    const parsed: unknown = JSON.parse(text);
    if (!validResult(parsed)) return fallback;
    return {
      ...parsed,
      references: parsed.references.slice(0, 8),
      limitations: parsed.limitations.slice(0, 5),
      mode: `Live grounded AI · ${model} · human review required`,
    };
  } catch {
    return fallback;
  }
}
