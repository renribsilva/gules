import { ni, nw } from "./normalizeVerb";
import tryVariations from "./findVariationsUtils";
import { ValidPrefixResult } from "../types/types";

type AllVerbs = Record<string, unknown>;

type VariationContext = {
  cache: Map<string, ValidPrefixResult>;
  allVerbsSet: Set<string>;
  normalizedVerbs: Set<string>;
  normalizedAfixos: string[];
};

const contexts = new WeakMap<AllVerbs, VariationContext>();

function getContext(
  allVerbs: AllVerbs,
  afixos: string[],
): VariationContext {
  let context = contexts.get(allVerbs);

  if (!context) {
    context = {
      cache: new Map(),
      allVerbsSet: new Set(Object.keys(allVerbs)),
      normalizedVerbs: new Set(
        Object.keys(allVerbs).map((verb) => ni(verb) || ""),
      ),
      normalizedAfixos: afixos.map(nw),
    };

    contexts.set(allVerbs, context);
  }

  return context;
}

export default function findVariations(
  input: string,
  allVerbs: AllVerbs,
  afixos: string[],
): ValidPrefixResult {
  const {
    cache,
    allVerbsSet,
    normalizedVerbs,
    normalizedAfixos,
  } = getContext(allVerbs, afixos);

  if (cache.has(input)) {
    return cache.get(input)!;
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
      const result = {
        hasVariations: false,
        forcedVerb: false,
        processedInput: verb,
        originalInput,
        prefixFounded: false,
        matchingAfixo: null,
        conector: null,
        status: "1: PREFIX = NO, FORCED = NO",
      };

      cache.set(input, result);
      return result;
    }

    const variation = tryVariations(verb, 0, normalizedVerbs);

    if (variation && allVerbsSet.has(variation)) {
      const result = {
        hasVariations: true,
        forcedVerb: true,
        processedInput: variation,
        originalInput,
        prefixFounded: false,
        matchingAfixo: null,
        conector: null,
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
      let variation: string | null = null;

      if (allVerbsSet.has(restOfVerb)) {
        const result = {
          hasVariations: true,
          forcedVerb: false,
          processedInput: restOfVerb,
          originalInput,
          prefixFounded: true,
          matchingAfixo,
          conector,
          status: "3: PREFIX = YES, FORCED = NO",
        };

        cache.set(input, result);
        return result;
      }

      variation = tryVariations(restOfVerb, 0, normalizedVerbs);

      if (variation && allVerbsSet.has(variation)) {
        const result = {
          hasVariations: true,
          forcedVerb: true,
          processedInput: variation,
          originalInput,
          prefixFounded: true,
          matchingAfixo,
          conector,
          status: "4: PREFIX = YES, FORCED = YES",
        };

        cache.set(input, result);
        return result;
      }

      let restOfVerbTest;

      if (/^([rs])\1/.test(restOfVerb)) {
        conector = restOfVerb[0];
        restOfVerbTest = restOfVerb.slice(1);
        variation = tryVariations(restOfVerbTest, 0, normalizedVerbs);

        if (
          allVerbsSet.has(restOfVerbTest) ||
          (variation && allVerbsSet.has(variation))
        ) {
          restOfVerb = restOfVerbTest;
        }
      } else if (/^m[pb]/.test(restOfVerb)) {
        conector = "m";
        restOfVerbTest = restOfVerb.slice(1);
        variation = tryVariations(restOfVerbTest, 0, normalizedVerbs);

        if (
          allVerbsSet.has(restOfVerbTest) ||
          (variation && allVerbsSet.has(variation))
        ) {
          restOfVerb = restOfVerbTest;
        }
      } else if (/^x[aeiouáéíóúãõâêîôû]/.test(restOfVerb)) {
        conector = "x";
        restOfVerbTest = restOfVerb.slice(1);
        variation = tryVariations(restOfVerbTest, 0, normalizedVerbs);

        if (
          allVerbsSet.has(restOfVerbTest) ||
          (variation && allVerbsSet.has(variation))
        ) {
          restOfVerb = restOfVerbTest;
        }
      } else if (
        /[aeiou]$/.test(matchingAfixo) &&
        /^[bcdfghjklmnpqrstvwxyz]/.test(restOfVerb)
      ) {
        const vogalFinal = matchingAfixo.slice(-1);
        restOfVerbTest = vogalFinal + restOfVerb;
        variation = tryVariations(restOfVerbTest, 0, normalizedVerbs);

        if (
          (allVerbsSet.has(restOfVerbTest) && restOfVerbTest !== verb) ||
          (variation && allVerbsSet.has(variation) && restOfVerbTest !== verb)
        ) {
          restOfVerb = restOfVerbTest;
        }
      }

      if (allVerbsSet.has(restOfVerb)) {
        const result = {
          hasVariations: true,
          forcedVerb: false,
          processedInput: restOfVerb,
          originalInput,
          prefixFounded: true,
          matchingAfixo,
          conector,
          status: "5: PREFIX = YES, FORCED = NO",
        };

        cache.set(input, result);
        return result;
      }

      variation = tryVariations(restOfVerb, 0, normalizedVerbs);

      if (variation && allVerbsSet.has(variation)) {
        const result = {
          hasVariations: true,
          forcedVerb: true,
          processedInput: variation,
          originalInput,
          prefixFounded: true,
          matchingAfixo,
          conector,
          status: "6: PREFIX = YES, FORCED = YES",
        };

        cache.set(input, result);
        return result;
      }
    }
  }

  if (allVerbsSet.has(verb)) {
    const result = {
      hasVariations: false,
      forcedVerb: false,
      processedInput: verb,
      originalInput,
      prefixFounded: false,
      matchingAfixo: null,
      conector: null,
      status: "7: PREFIX = NO, FORCED = NO",
    };

    cache.set(input, result);
    return result;
  }

  const variation = tryVariations(verb, 0, normalizedVerbs);

  if (variation) {
    const result = {
      hasVariations: true,
      forcedVerb: true,
      processedInput: variation,
      originalInput,
      prefixFounded: false,
      matchingAfixo: null,
      conector: null,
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
    conector: null,
    status: "DEFAULT CASE",
  };

  cache.set(input, defaultResult);
  return defaultResult;
}
