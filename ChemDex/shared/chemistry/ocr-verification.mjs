import { isLinkableStudyEquation } from "./study-links.mjs";

// Accept only notation whose atom counts and charges can be checked locally.
export function conservedEquation(value) {
  if (typeof value !== "string") return false;
  const text = value.trim().replace(/(?<![<>=])=(?![=>])/g, "->")
    .replace(/[↑↓]/g, "").replace(/⟶/g, "→");
  if (!text || /(?:^|\+|->|→|⇌)\s*(?:0|\d+\.)/.test(text)) return false;
  // Only caret notation is unambiguous here. Preserve ionic charge checks.
  const neutral = text.replace(/\^[1-9]?\d?[+-]/g, "");
  if (/[⁺⁻^]|-(?!>)|\+\s*(?:$|→|->|\+)/.test(neutral)) return false;
  if (/\^0|(?:^|[+=→⇌↔>])\s*\d+\.|[.]/.test(text)) return false;
  return isLinkableStudyEquation(text);
}

// Compare both sides independently. Keep charge, phase and chemical identity.
function signature(value) {
  if (typeof value !== "string" || value.length > 1200) return null;
  const sides = value.replace(/[₀-₉]/g, c => String("₀₁₂₃₄₅₆₇₈₉".indexOf(c)))
    .replace(/[↑↓]/g, "").split(/<=>|->|→|⟶|⇌|⇋|↔|=/);
  if (sides.length !== 2) return null;
  return JSON.stringify(sides.map(side => side.split(/(?<!\^\d*)\+/)
    .map(term => term.trim().replace(/^\d+\s*/, "")).sort()));
}

export function sameSpecies(input, proposal) {
  const reference = signature(input);
  return reference !== null && reference === signature(proposal);
}

export function verifiedAnswer(data) {
  if (!data || typeof data !== "object") return { source: "fallback", balancedEquation: null };
  const fallback = data.source === "fallback";
  const valid = conservedEquation(data.balancedEquation);
  const strings = list => Array.isArray(list) ? list.filter(item => typeof item === "string") : [];
  const field = key => typeof data[key] === "string" ? data[key] : "";
  return {
    originalOCR: field("originalOCR"),
    correctedEquation: field("correctedEquation"),
    reactionType: field("reactionType"),
    reasoning: field("reasoning"),
    ionicEquation: field("ionicEquation"),
    redoxAnalysis: field("redoxAnalysis"),
    detailedMechanism: field("detailedMechanism"),
    practicalApplication: field("practicalApplication"),
    arrowConditions: strings(data.arrowConditions),
    corrections: strings(data.corrections),
    productsPredicted: strings(data.productsPredicted),
    source: fallback ? "fallback" : "ai",
    balancedEquation: valid ? data.balancedEquation : null,
    confidence: !fallback && Number.isFinite(data.confidence)
      ? Math.max(0, Math.min(80, data.confidence)) : null,
  };
}
