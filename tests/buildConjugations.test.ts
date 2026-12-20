import test from "node:test";
import assert from "node:assert/strict";

import { getOfflineData } from "../src/data-loaders";
import { buildConjugation } from "../src/engine/buildConjugation";
import type { ValidPrefixResult } from "../src/types/types";

const offlineDataPromise = getOfflineData();

function applyExpectedPrefix<T>(value: T, prefix: string): T {
  if (typeof value === "string") {
    if (!value || value === "---" || value === "N/A") {
      return value;
    }

    return `${prefix}${value}` as T;
  }

  if (Array.isArray(value)) {
    return value.map((item) =>
      applyExpectedPrefix(item, prefix),
    ) as T;
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        applyExpectedPrefix(item, prefix),
      ]),
    ) as T;
  }

  return value;
}

function createVariations(
  originalInput: string,
  originalAfixo: string,
  conector: string | null = null,
  vowelConnector: string | null = null,
): ValidPrefixResult {
  return {
    hasVariations: false,
    forcedVerb: false,
    processedInput: null,
    originalInput,
    prefixFounded: true,
    matchingAfixo: originalAfixo,
    originalAfixo,
    conector,
    vowelConnector,
    status: "",
  };
}

test("buildConjugation", async (t) => {
  const offlineData = await offlineDataPromise;

  await t.test("conjuga o verbo-base sem prefixo", async () => {
    const result = await buildConjugation(
      "fazer",
      offlineData,
    );

    assert.ok(result.conjugations.canonical1);
    assert.equal(result.conjugations.canonical2, null);
    assert.equal(result.propOfVerb.verb, "fazer");
  });

  await t.test("aplica prefixo com hífen em todas as formas", async () => {
    const variations = createVariations(
      "re-fazer",
      "re",
    );

    const base = await buildConjugation(
      "fazer",
      offlineData,
    );

    const prefixed = await buildConjugation(
      "fazer",
      offlineData,
      variations,
    );

    assert.deepEqual(
      prefixed.conjugations,
      applyExpectedPrefix(base.conjugations, "re-"),
    );
  });

  await t.test("aplica conector consonantal", async () => {
    const variations = createVariations(
      "antirrasgar",
      "anti",
      "r",
    );

    const base = await buildConjugation(
      "rasgar",
      offlineData,
    );

    const prefixed = await buildConjugation(
      "rasgar",
      offlineData,
      variations,
    );

    assert.deepEqual(
      prefixed.conjugations,
      applyExpectedPrefix(base.conjugations, "antir"),
    );
  });

  await t.test("aplica conector vocálico", async () => {
    const variations = createVariations(
      "autobservar",
      "auto",
      null,
      "o",
    );

    const base = await buildConjugation(
      "observar",
      offlineData,
    );

    const prefixed = await buildConjugation(
      "observar",
      offlineData,
      variations,
    );

    assert.deepEqual(
      prefixed.conjugations,
      applyExpectedPrefix(base.conjugations, "aut"),
    );
  });
});
