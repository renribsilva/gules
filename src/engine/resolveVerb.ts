import { getOfflineData, type OfflineData } from "../data-loaders";
import { ni, nw } from "./normalizeVerb";
import {
  extractPunctuation,
  findOriginalVerb,
  findSimilarWords,
  getNormalizedJsonKeys,
} from "./isValidVerbUtils";
import findVariations from "./findVariations";
import { buildConjugation } from "./buildConjugation";
import {
  assertOfflineData,
  assertVerbInput,
  OFFLINE_DATA_KEYS,
} from "./validateInput";
import type {
  ResolveVerbResult,
  VerbMatchResult,
} from "../types/types";

export async function resolveVerb(
  verb: string,
  data?: OfflineData,
): Promise<ResolveVerbResult> {
  assertVerbInput(verb, "resolveVerb");

  if (data !== undefined) {
    assertOfflineData(data, "resolveVerb", OFFLINE_DATA_KEYS);
  }

  const offlineData = data ?? await getOfflineData();
  const { allVerbs, afixos } = offlineData;

  const normalizedVerb = ni(verb);
  const { punct } = extractPunctuation(normalizedVerb);

  const invalidChars = new Set(punct ?? []);

  const cleanedVerb = Array.from(normalizedVerb)
    .filter((char) => !invalidChars.has(char))
    .join("");

  const originalInput = nw(verb);

  const cleanedOriginalInput = Array.from(originalInput)
    .filter((char) => !invalidChars.has(ni(char)))
    .join("");

  const normalizedAllVerbs = getNormalizedJsonKeys(allVerbs);

  const originalVerb = findOriginalVerb(
    normalizedAllVerbs,
    cleanedVerb,
  );

  let match: VerbMatchResult | null = null;
  let baseVerb: string | null = null;
  let isOriginalMatch = false;

  if (originalVerb && originalVerb in allVerbs) {
    const similarWords = findSimilarWords(
      normalizedAllVerbs,
      cleanedVerb,
    );

    const originalValue = allVerbs[originalVerb];

    baseVerb = originalVerb;
    isOriginalMatch = true;

    match = {
      result: true,
      findedWord: originalValue.verb[0],
      similar:
        similarWords.length > 0
          ? [originalVerb, ...similarWords]
          : null,
      punct,
      variations: {
        hasVariations: false,
        forcedVerb: false,
        processedInput: originalVerb,
        originalInput: null,
        prefixFounded: false,
        matchingAfixo: null,
        originalAfixo: null,
        conector: null,
        vowelConnector: null,
        status: "",
      },
    };
  } else {
    const variations = findVariations(
      cleanedOriginalInput,
      allVerbs,
      afixos,
    );

    if (variations.processedInput) {
      const similarWords = findSimilarWords(
        normalizedAllVerbs,
        variations.processedInput,
      );

      const originalValue = allVerbs[variations.processedInput];

      baseVerb = variations.processedInput;

      match = {
        result: true,
        findedWord: originalValue.verb[0],
        similar:
          similarWords.length > 0
            ? [variations.processedInput, ...similarWords]
            : null,
        punct,
        variations,
      };
    }
  }

  if (!baseVerb || !match) {
    return {
      originalVerb: null,
      variationVerb: null,
      conjugation: null,
    };
  }

  const conjugation = await buildConjugation(
    baseVerb,
    offlineData,
    isOriginalMatch || !match.variations.prefixFounded
      ? undefined
      : match.variations,
  );

  return {
    originalVerb: isOriginalMatch ? match : null,
    variationVerb: isOriginalMatch ? null : match,
    conjugation,
  };
}
