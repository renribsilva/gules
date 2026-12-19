import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { getSimilarVerbs as getSimilarGules } from "../src/engine/getSimilarVerbs";
import { getSimilarVerbs as getSimilarOriginal } from "./reference/src/lib/ssr/getSimilarWords";

import allVerbs from "../src/data/allVerbs.json";

describe("getSimilarVerbs — equivalência com o motor original", () => {
  const verbs = [
    "amar",
    "amr",
    "comer",
    "partir",
    "ser",
    "construir",
    "pôr",
    "reaver",
    "desconhecido",
  ];

  for (const verb of verbs) {
    it(`mantém os resultados originais para "${verb}"`, async () => {
      const original = await getSimilarOriginal(verb, allVerbs);
      const migrated = await getSimilarGules(verb);

      assert.deepStrictEqual(migrated, original);
    });
  }
});
