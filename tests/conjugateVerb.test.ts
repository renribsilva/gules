import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { conjugateVerb as conjugateGules } from "../src/engine/conjugateVerb";
import { conjugateVerb as conjugateOriginal } from "./reference/src/lib/ssr/conjugateVerb";

import allVerbs from "../src/data/allVerbs.json";

const representativeVerbs = new Map<string, Set<string>>();

for (const [verb, info] of Object.entries(allVerbs)) {
  for (const model of info.model ?? []) {
    const key = String(model);

    if (!representativeVerbs.has(verb)) {
      representativeVerbs.set(verb, new Set());
    }

    representativeVerbs.get(verb)!.add(key);
  }
}

describe("conjugateVerb — cobertura dos modelos originais", () => {
  for (const [verb, models] of representativeVerbs) {
    it(`mantém a equivalência para "${verb}" (modelos ${[...models].join(", ")})`, async () => {
      const original = await conjugateOriginal(verb, allVerbs);
      const migrated = await conjugateGules(verb);

      assert.deepStrictEqual(migrated, original);
    });
  }
});
