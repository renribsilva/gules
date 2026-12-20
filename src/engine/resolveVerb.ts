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
import { getSimilarVerbs } from "./getSimilarVerbs";
import {
  assertOfflineData,
  assertVerbInput,
  hasLetters,
  MAX_VERB_LENGTH,
  OFFLINE_DATA_KEYS,
} from "./validateInput";
import type {
  ConjugationData,
  NotFoundReason,
  ResolvedConjugation,
  ResolveVerbResult,
  VerbMatchResult,
} from "../types/types";

type NotFound = Extract<ResolveVerbResult, { status: "not_found" }>;

type Lookup = {
  /** Chave do verbo-base em allVerbs, usada para conjugar. */
  key: string;
  match: VerbMatchResult;
};

function notFound(
  reason: NotFoundReason,
  similarVerbs: string[] = [],
): NotFound {
  return {
    status: "not_found",
    reason,
    originalVerb: null,
    variationVerb: null,
    conjugation: null,
    similarVerbs,
  };
}

/*
 * Passo 1: o verbo existe na base? Só a entrada normalizada é
 * consultada; variações (prefixos, c/ç) não entram aqui.
 */
function lookupInBase(
  allVerbs: OfflineData["allVerbs"],
  normalizedAllVerbs: Record<string, string>,
  cleanedVerb: string,
  punct: string[] | null,
): Lookup | null {
  const key = findOriginalVerb(normalizedAllVerbs, cleanedVerb);

  if (!key || !(key in allVerbs)) {
    return null;
  }

  const similarWords = findSimilarWords(normalizedAllVerbs, cleanedVerb);

  return {
    key,
    match: {
      result: true,
      findedWord: allVerbs[key].verb[0],
      similar: similarWords.length > 0 ? [key, ...similarWords] : null,
      punct,
      variations: {
        hasVariations: false,
        forcedVerb: false,
        processedInput: key,
        originalInput: null,
        prefixFounded: false,
        matchingAfixo: null,
        originalAfixo: null,
        conector: null,
        vowelConnector: null,
        status: "",
      },
    },
  };
}

/*
 * Passo 2 (só se o passo 1 não achou): a entrada é uma variação de
 * um verbo da base (prefixo, conector, c/ç)?
 */
function lookupAsVariation(
  data: OfflineData,
  normalizedAllVerbs: Record<string, string>,
  cleanedOriginalInput: string,
  punct: string[] | null,
): Lookup | null {
  const variations = findVariations(
    cleanedOriginalInput,
    data.allVerbs,
    data.afixos,
  );

  const key = variations.processedInput;

  if (!key) {
    return null;
  }

  const similarWords = findSimilarWords(normalizedAllVerbs, key);

  return {
    key,
    match: {
      result: true,
      findedWord: data.allVerbs[key].verb[0],
      similar: similarWords.length > 0 ? [key, ...similarWords] : null,
      punct,
      variations,
    },
  };
}

/*
 * Todo verbo reconhecido existe em allVerbs, e nesse caso o
 * buildConjugation sempre preenche canonical1. Se não preencher, os
 * dados estão inconsistentes e é melhor falhar alto do que devolver
 * um resultado "found" sem conjugação.
 */
function assertConjugated(
  conjugation: ConjugationData,
  key: string,
): ResolvedConjugation {
  if (!conjugation.conjugations.canonical1) {
    throw new Error(
      `resolveVerb: "${key}" está na base, mas não pôde ser conjugado (dados inconsistentes).`,
    );
  }

  return conjugation as ResolvedConjugation;
}

export async function resolveVerb(
  verb: string,
  data?: OfflineData,
): Promise<ResolveVerbResult> {
  assertVerbInput(verb, "resolveVerb");

  if (data !== undefined) {
    assertOfflineData(data, "resolveVerb", OFFLINE_DATA_KEYS);
  }

  const normalizedVerb = ni(verb);

  if (!hasLetters(normalizedVerb)) {
    return notFound("empty");
  }

  if (normalizedVerb.length > MAX_VERB_LENGTH) {
    return notFound("too_long");
  }

  const offlineData = data ?? await getOfflineData();
  const { allVerbs } = offlineData;

  const { punct } = extractPunctuation(normalizedVerb);
  const invalidChars = new Set(punct ?? []);

  const cleanedVerb = Array.from(normalizedVerb)
    .filter((char) => !invalidChars.has(char))
    .join("");

  const cleanedOriginalInput = Array.from(nw(verb))
    .filter((char) => !invalidChars.has(ni(char)))
    .join("");

  const normalizedAllVerbs = getNormalizedJsonKeys(allVerbs);

  const inBase = lookupInBase(
    allVerbs,
    normalizedAllVerbs,
    cleanedVerb,
    punct,
  );

  if (inBase) {
    return {
      status: "found",
      originalVerb: inBase.match,
      variationVerb: null,
      conjugation: assertConjugated(
        await buildConjugation(inBase.key, offlineData),
        inBase.key,
      ),
    };
  }

  const asVariation = lookupAsVariation(
    offlineData,
    normalizedAllVerbs,
    cleanedOriginalInput,
    punct,
  );

  if (!asVariation) {
    return notFound("unknown", await getSimilarVerbs(verb, offlineData));
  }

  const { key, match } = asVariation;

  return {
    status: "variation",
    originalVerb: null,
    variationVerb: match,
    conjugation: assertConjugated(
      await buildConjugation(
        key,
        offlineData,
        match.variations.prefixFounded ? match.variations : undefined,
      ),
      key,
    ),
  };
}
