import { ni, nw } from "./normalizeVerb";
import tryVariations from "./findVariationsUtils";
import { BoundedCache } from "./boundedCache";
import type { ValidPrefixResult } from "../types/types";

/** Máximo de entradas distintas guardadas por conjunto de dados. */
export const VARIATIONS_CACHE_LIMIT = 5000;

type AllVerbs = Record<string, unknown>;

type VariationContext = {
  cache: BoundedCache<string, ValidPrefixResult>;
  allVerbsSet: Set<string>;
  variationsIndex: Map<string, string[]>;
  normalizedAfixos: string[];
};

const contexts = new WeakMap<
  AllVerbs,
  WeakMap<string[], VariationContext>
>();

function getContext(
  allVerbs: AllVerbs,
  afixos: string[],
): VariationContext {
  let afixosContexts = contexts.get(allVerbs);

  if (!afixosContexts) {
    afixosContexts = new WeakMap();
    contexts.set(allVerbs, afixosContexts);
  }

  let context = afixosContexts.get(afixos);

  if (!context) {
    context = {
      cache: new BoundedCache(VARIATIONS_CACHE_LIMIT),
      allVerbsSet: new Set(Object.keys(allVerbs)),
      variationsIndex: Object.keys(allVerbs).reduce((index, verb) => {
        const normalized = ni(verb) || "";
        const key = normalized.replace(/ç/g, "c");

        const candidates = index.get(key);

        if (candidates) {
          candidates.push(normalized);
        } else {
          index.set(key, [normalized]);
        }

        return index;
      }, new Map<string, string[]>()),
      normalizedAfixos: afixos.map(nw),
    };

    afixosContexts.set(afixos, context);
  }

  return context;
}

function findOriginalAfixo(
  originalInput: string,
  matchingAfixo: string,
): string {
  const targetLength = Array.from(ni(matchingAfixo)).length;

  if (targetLength === 0) {
    return matchingAfixo;
  }

  const originalCharacters = Array.from(originalInput);
  const originalAfixo: string[] = [];

  for (const char of originalCharacters) {
    if (char === "-") {
      continue;
    }

    originalAfixo.push(char);

    if (originalAfixo.length === targetLength) {
      return originalAfixo.join("");
    }
  }

  return matchingAfixo;
}

function computeVariations(
  input: string,
  allVerbs: AllVerbs,
  afixos: string[],
): ValidPrefixResult {
  const {
    cache,
    allVerbsSet,
    variationsIndex,
    normalizedAfixos,
  } = getContext(allVerbs, afixos);

  const cached = cache.get(input);

  if (cached) {
    return cached;
  }

  const originalInput = nw(input);
  const verb: string = ni(input.replace(/-/g, "")) || ni(input);

  const sortedAfixos = normalizedAfixos
    .slice()
    .sort((a, b) => b.length - a.length);

  const matchingAfixos = sortedAfixos.filter((afixo) =>
    verb.startsWith(afixo),
  );

  if (matchingAfixos.length === 0) {
    if (allVerbsSet.has(verb)) {
      const result: ValidPrefixResult = {
        hasVariations: false,
        forcedVerb: false,
        processedInput: verb,
        originalInput,
        prefixFounded: false,
        matchingAfixo: null,
        originalAfixo: null,
        conector: null,
        vowelConnector: null,
        status: "1: PREFIX = NO, FORCED = NO",
      };

      cache.set(input, result);
      return result;
    }

    const variation = tryVariations(verb, variationsIndex);

    if (variation && allVerbsSet.has(variation)) {
      const result: ValidPrefixResult = {
        hasVariations: true,
        forcedVerb: true,
        processedInput: variation,
        originalInput,
        prefixFounded: false,
        matchingAfixo: null,
        originalAfixo: null,
        conector: null,
        vowelConnector: null,
        status: "2: PREFIX = NO, FORCED = YES",
      };

      cache.set(input, result);
      return result;
    }
  }

  if (matchingAfixos.length > 0) {
    for (const matchingAfixo of matchingAfixos) {
      let restOfVerb = verb.slice(matchingAfixo.length);
      let conector: string | null = null;
      let vowelConnector: string | null = null;
      let variation: string | null = null;

      const originalAfixo = findOriginalAfixo(
        originalInput,
        matchingAfixo,
      );

      if (allVerbsSet.has(restOfVerb)) {
        const result: ValidPrefixResult = {
          hasVariations: true,
          forcedVerb: false,
          processedInput: restOfVerb,
          originalInput,
          prefixFounded: true,
          matchingAfixo,
          originalAfixo,
          conector,
          vowelConnector,
          status: "3: PREFIX = YES, FORCED = NO",
        };

        cache.set(input, result);
        return result;
      }

      variation = tryVariations(restOfVerb, variationsIndex);

      if (variation && allVerbsSet.has(variation)) {
        const result: ValidPrefixResult = {
          hasVariations: true,
          forcedVerb: true,
          processedInput: variation,
          originalInput,
          prefixFounded: true,
          matchingAfixo,
          originalAfixo,
          conector,
          vowelConnector,
          status: "4: PREFIX = YES, FORCED = YES",
        };

        cache.set(input, result);
        return result;
      }

      let restOfVerbTest: string;

      if (/^([rs])\1/.test(restOfVerb)) {
        restOfVerbTest = restOfVerb.slice(1);
        variation = tryVariations(restOfVerbTest, variationsIndex);

        if (
          allVerbsSet.has(restOfVerbTest) ||
          (variation && allVerbsSet.has(variation))
        ) {
          conector = restOfVerb[0];
          restOfVerb = restOfVerbTest;
        }
      } else if (/^m[pb]/.test(restOfVerb)) {
        restOfVerbTest = restOfVerb.slice(1);
        variation = tryVariations(restOfVerbTest, variationsIndex);

        if (
          allVerbsSet.has(restOfVerbTest) ||
          (variation && allVerbsSet.has(variation))
        ) {
          conector = "m";
          restOfVerb = restOfVerbTest;
        }
      } else if (/^x[aeiouáéíóúãõâêîôû]/.test(restOfVerb)) {
        restOfVerbTest = restOfVerb.slice(1);
        variation = tryVariations(restOfVerbTest, variationsIndex);

        if (
          allVerbsSet.has(restOfVerbTest) ||
          (variation && allVerbsSet.has(variation))
        ) {
          conector = "x";
          restOfVerb = restOfVerbTest;
        }
      } else if (
        /[aeiou]$/.test(matchingAfixo) &&
        /^[bcdfghjklmnpqrstvwxyz]/.test(restOfVerb)
      ) {
        const vogalFinal = matchingAfixo.slice(-1);
        restOfVerbTest = vogalFinal + restOfVerb;
        variation = tryVariations(restOfVerbTest, variationsIndex);

        if (
          (allVerbsSet.has(restOfVerbTest) && restOfVerbTest !== verb) ||
          (variation && allVerbsSet.has(variation) && restOfVerbTest !== verb)
        ) {
          vowelConnector = vogalFinal;
          restOfVerb = restOfVerbTest;
        }
      }

      if (allVerbsSet.has(restOfVerb)) {
        const result: ValidPrefixResult = {
          hasVariations: true,
          forcedVerb: false,
          processedInput: restOfVerb,
          originalInput,
          prefixFounded: true,
          matchingAfixo,
          originalAfixo,
          conector,
          vowelConnector,
          status: "5: PREFIX = YES, FORCED = NO",
        };

        cache.set(input, result);
        return result;
      }

      variation = tryVariations(restOfVerb, variationsIndex);

      if (variation && allVerbsSet.has(variation)) {
        const result: ValidPrefixResult = {
          hasVariations: true,
          forcedVerb: true,
          processedInput: variation,
          originalInput,
          prefixFounded: true,
          matchingAfixo,
          originalAfixo,
          conector,
          vowelConnector,
          status: "6: PREFIX = YES, FORCED = YES",
        };

        cache.set(input, result);
        return result;
      }
    }
  }

  if (allVerbsSet.has(verb)) {
    const result: ValidPrefixResult = {
      hasVariations: false,
      forcedVerb: false,
      processedInput: verb,
      originalInput,
      prefixFounded: false,
      matchingAfixo: null,
      originalAfixo: null,
      conector: null,
      vowelConnector: null,
      status: "7: PREFIX = NO, FORCED = NO",
    };

    cache.set(input, result);
    return result;
  }

  const variation = tryVariations(verb, variationsIndex);

  if (variation) {
    const result: ValidPrefixResult = {
      hasVariations: true,
      forcedVerb: true,
      processedInput: variation,
      originalInput,
      prefixFounded: false,
      matchingAfixo: null,
      originalAfixo: null,
      conector: null,
      vowelConnector: null,
      status: "8: PREFIX = NO, VARIATION = YES",
    };

    cache.set(input, result);
    return result;
  }

  const defaultResult: ValidPrefixResult = {
    hasVariations: false,
    forcedVerb: false,
    processedInput: null,
    originalInput: null,
    prefixFounded: false,
    matchingAfixo: null,
    originalAfixo: null,
    conector: null,
    vowelConnector: null,
    status: "DEFAULT CASE",
  };

  cache.set(input, defaultResult);
  return defaultResult;
}

/*
 * O resultado pode ser reaproveitado do cache entre chamadas, então
 * é congelado: quem o recebe não consegue alterar o que as próximas
 * chamadas vão ver. Todos os campos são primitivos, logo o
 * congelamento superficial basta e custa praticamente nada.
 */
export default function findVariations(
  input: string,
  allVerbs: AllVerbs,
  afixos: string[],
): ValidPrefixResult {
  return Object.freeze(computeVariations(input, allVerbs, afixos));
}
