export function normalizeCedilla(verb: string): string {
  return verb.replace(/ç/g, "c");
}

export default function tryVariations(
  verb: string,
  variationsIndex: Map<string, string[]>,
): string | null {
  const candidates = variationsIndex.get(normalizeCedilla(verb));

  if (!candidates) return null;

  let bestCandidate: string | null = null;

  for (const candidate of candidates) {
    if (candidate === verb) return candidate;

    if (!bestCandidate) {
      bestCandidate = candidate;
      continue;
    }

    for (let i = 0; i < verb.length; i++) {
      if (candidate[i] === bestCandidate[i]) continue;

      const candidateChanged = candidate[i] !== verb[i];

      if (candidateChanged) {
        bestCandidate = candidate;
      }

      break;
    }
  }

  return bestCandidate;
}
