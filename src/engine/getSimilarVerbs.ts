import { loadAllVerbs, type OfflineData } from "../data-loaders";
import { ni } from "./normalizeVerb";
import {
  assertOfflineData,
  assertVerbInput,
  hasLetters,
  MAX_VERB_LENGTH,
} from "./validateInput";

function levenshtein(a: string, b: string): number {
  const tmp: number[][] = [];
  const alen = a.length,
    blen = b.length;

  if (alen === 0) return blen;
  if (blen === 0) return alen;

  for (let i = 0; i <= alen; i++) tmp[i] = [i];
  for (let j = 0; j <= blen; j++) tmp[0][j] = j;

  for (let i = 1; i <= alen; i++) {
    for (let j = 1; j <= blen; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;

      tmp[i][j] = Math.min(
        tmp[i - 1][j] + 1,
        tmp[i][j - 1] + 1,
        tmp[i - 1][j - 1] + cost,
      );
    }
  }

  return tmp[alen][blen];
}

function substringSimilarity(a: string, b: string): number {
  const countCharacters = (value: string) => {
    const counts = new Map<string, number>();

    for (const char of value) {
      counts.set(char, (counts.get(char) ?? 0) + 1);
    }

    return counts;
  };

  const countsA = countCharacters(a);
  const countsB = countCharacters(b);

  let common = 0;

  for (const [char, countA] of countsA) {
    common += Math.min(countA, countsB.get(char) ?? 0);
  }

  const maxLength = Math.max(a.length, b.length);

  return maxLength === 0 ? 1 : common / maxLength;
}

/*
 * Retorna um peso extra caso a primeira
 * metade da palavra seja semelhante à outra palavra.
 */
function halfMatchWeight(a: string, b: string): number {
  const halfA = a.slice(0, Math.ceil(a.length / 2));
  const halfB = b.slice(0, Math.ceil(b.length / 2));

  const maxHalfLength = Math.max(halfA.length, halfB.length);
  const halfLevenshteinScore =
    1 - levenshtein(halfA, halfB) / maxHalfLength;

  return halfLevenshteinScore * 0.4;
}

function combinedSimilarity(a: string, b: string): number {
  const maxLevenshtein = Math.max(a.length, b.length);
  const levenshteinScore = 1 - levenshtein(a, b) / maxLevenshtein;
  const substringScore = substringSimilarity(a, b);
  const halfWeight = halfMatchWeight(a, b);

  return levenshteinScore * 0.4 + substringScore * 0.6 + halfWeight;
}

export async function getSimilarVerbs(
  verb: string,
  data?: OfflineData,
): Promise<string[]> {
  assertVerbInput(verb, "getSimilarVerbs");

  if (data !== undefined) {
    assertOfflineData(data, "getSimilarVerbs", ["allVerbs"]);
  }

  const normalizedVerb = ni(verb);

  if (!hasLetters(normalizedVerb) || normalizedVerb.length > MAX_VERB_LENGTH) {
    return [];
  }

  const allVerbs = data ? data.allVerbs : await loadAllVerbs();
  const similarVerbs: { value: string; score: number }[] = [];

  for (const key in allVerbs) {
    const values = allVerbs[key];
    const normalizedKey = ni(key);

    if (normalizedKey !== normalizedVerb) {
      const similarityScore = combinedSimilarity(
        normalizedVerb,
        normalizedKey,
      );

      similarVerbs.push({
        value: values.verb[0],
        score: similarityScore,
      });
    }
  }

  similarVerbs.sort((a, b) => b.score - a.score);

  const uniqueVerbs = Array.from(
    new Set(similarVerbs.map((v) => v.value)),
  );

  return uniqueVerbs.slice(0, 5);
}
