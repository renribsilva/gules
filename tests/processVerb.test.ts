import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { processVerb as processGules } from "../src/engine/processVerb";
import { processVerb as processOriginal } from "./reference/src/lib/ssr/isValidVerbProcess";

import allVerbs from "../src/data/allVerbs.json";

describe("processVerb — equivalência com o motor original", () => {
  const verbs = [
    "amar",
    "comer",
    "partir",
    "ser",
    "AMAR",
    "amar,",
    "desconhecido",
  ];

  for (const verb of verbs) {
    it(`mantém o resultado original para "${verb}"`, async () => {
      const original = await processOriginal(verb, allVerbs);
      const migrated = await processGules(verb);

      assert.deepStrictEqual(migrated, original);
    });
  }
});
