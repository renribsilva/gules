import {
  loadAllVerbs,
  loadAfixos,
  type OfflineData,
} from "../data-loaders";
import { ni } from "./normalizeVerb";
import {
  extractPunctuation,
  findOriginalVerb,
  findSimilarWords,
  getNormalizedJsonKeys,
} from "./isValidVerbUtils";
import findVariations from "./findVariations";
import { VerbProcessResult } from "../types/types";

export async function processVerb(
  verb: string,
  data?: OfflineData,
): Promise<VerbProcessResult> {
  const [allVerbJson, afixos] = data
    ? [data.allVerbs, data.afixos]
    : await Promise.all([loadAllVerbs(), loadAfixos()]);

  const normalizedVerb = ni(verb);
  const { punct } = extractPunctuation(normalizedVerb);

  let cleanedVerb = normalizedVerb;

  if (punct) {
    const invalidChars = new Set(punct);
    cleanedVerb = Array.from(cleanedVerb)
      .filter((char) => !invalidChars.has(char))
      .join("");
  }

  if (!allVerbJson) {
    throw new Error("Failed to load JSON data.");
  }

  const normalizedallVerbJson = getNormalizedJsonKeys(allVerbJson);

  const originalVerb = findOriginalVerb(
    normalizedallVerbJson,
    cleanedVerb,
  );

  if (originalVerb && originalVerb in normalizedallVerbJson) {
    const similarWords = findSimilarWords(
      normalizedallVerbJson,
      cleanedVerb,
    );

    const originalValue = allVerbJson[originalVerb];
    const findedWord = originalValue.verb[0];

    return {
      originalVerb: {
        result: true,
        findedWord,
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
          status: "",
        },
      },
      variationVerb: null,
    };
  }

  const variations = findVariations(
    cleanedVerb,
    allVerbJson,
    afixos,
  );

  if (variations.processedInput) {
    const similarWords = findSimilarWords(
      normalizedallVerbJson,
      variations.processedInput,
    );

    const originalValue = allVerbJson[variations.processedInput];
    const findedWord = originalValue.verb[0];

    return {
      originalVerb: null,
      variationVerb: {
        result: true,
        findedWord,
        similar:
          similarWords.length > 0
            ? [variations.processedInput, ...similarWords]
            : null,
        punct,
        variations,
      },
    };
  }

  return {
    originalVerb: null,
    variationVerb: null,
  };
}
