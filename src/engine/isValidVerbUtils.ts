import { ni } from "./normalizeVerb";

const INVALID_CHARS = "!\"#$%&'()*+,./:;<=>?@[\\]^_`{|}~1234567890";

export function extractPunctuation(verb: string) {
  const punct = verb.split("").filter((char) => INVALID_CHARS.includes(char));

  return {
    punct: punct.length > 0 ? Array.from(new Set(punct)) : null,
  };
}

export function findOriginalVerb(
  normalizedJsonObject: Record<string, string>,
  normalizedVerb: string,
) {
  return normalizedJsonObject[normalizedVerb] || null;
}

export function findSimilarWords(
  normalizedJsonObject: Record<string, string>,
  normalizedVerb: string,
) {
  const similarWords: string[] = [];

  for (const [normalizedKey, originalKey] of Object.entries(
    normalizedJsonObject,
  )) {
    if (
      normalizedKey !== normalizedVerb &&
      normalizedKey.replace(/ç/g, "c") === normalizedVerb
    ) {
      similarWords.push(originalKey);
    }
  }

  return similarWords;
}

const normalizedCache = new WeakMap<
  Record<string, any>,
  Record<string, string>
>();

export function getNormalizedJsonKeys(
  jsonObject: Record<string, any>,
) {
  const cached = normalizedCache.get(jsonObject);

  if (cached) return cached;

  const normalizedKeys = Object.keys(jsonObject).reduce(
    (acc, key) => {
      acc[ni(key)] = key;
      return acc;
    },
    {} as Record<string, string>,
  );

  normalizedCache.set(jsonObject, normalizedKeys);

  return normalizedKeys;
}
