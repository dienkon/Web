import type { PipelineResult, GeminiResponse } from "../types";
import { conservedEquation, sameSpecies, verifiedAnswer } from "../../../../../shared/chemistry/ocr-verification.mjs";

export function recheck(result: PipelineResult): PipelineResult {
  const saved = verifiedAnswer(result.geminiVerified);
  const valid = saved.source === "ai" && saved.balancedEquation === result.finalEquation && conservedEquation(result.finalEquation);
  return { ...result, finalIsBalanced: conservedEquation(result.finalEquation),
    geminiVerified: valid ? saved as GeminiResponse : null,
    verificationSource: valid ? "ai" : result.verificationSource === "fallback" ? "fallback" : "local" };
}

export function mergeVerification(local: PipelineResult, response: unknown): PipelineResult {
  const data = verifiedAnswer(response);
  const checked = { ...recheck(local), conflictingProposal: undefined };
  if (data.source !== "ai" || !data.balancedEquation) {
    return { ...checked, geminiVerified: null, verificationSource: "fallback",
      geminiError: "Chưa xác minh được phương trình. Giữ kết quả cục bộ." };
  }
  if (!sameSpecies(local.finalEquation, data.balancedEquation)) {
    return { ...checked, geminiVerified: null, verificationSource: "local",
      conflictingProposal: data.balancedEquation, geminiError: "Đề xuất khác phương trình cục bộ." };
  }
  const ai = data as GeminiResponse;
  const confidence = ai.confidence;
  return {
    ...checked,
    geminiVerified: ai, verificationSource: "ai",
    geminiError: null,
    finalEquation: ai.balancedEquation,
    finalReactionType: ai.reactionType || checked.finalReactionType,
    finalIsBalanced: true,
    confidence: { ...checked.confidence, gemini: confidence,
      overall: confidence == null ? checked.confidence.overall
        : Math.min(80, Math.round((checked.confidence.overall + confidence) / 2)) },
    correctionsMade: [...checked.correctionsMade,
      ...(Array.isArray(ai.corrections) ? ai.corrections.map(c => "AI: " + c) : [])],
    reasoning: ai.reasoning || checked.reasoning,
  };
}
