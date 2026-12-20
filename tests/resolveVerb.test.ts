import test from "node:test";
import assert from "node:assert/strict";

import { getOfflineData } from "../src/data-loaders";
import { resolveVerb } from "../src/engine/resolveVerb";

const offlineDataPromise = getOfflineData();

test("resolveVerb", async (t) => {
  const offlineData = await offlineDataPromise;

  await t.test("reconhece um verbo original", async () => {
    const result = await resolveVerb("fazer", offlineData);

    assert.ok(result.originalVerb);
    assert.equal(result.variationVerb, null);
    assert.ok(result.conjugation);

    assert.equal(result.originalVerb.findedWord, "fazer");
    assert.equal(result.originalVerb.variations.prefixFounded, false);
  });

  await t.test("reconhece verbo com prefixo", async () => {
    const result = await resolveVerb("abreagir", offlineData);

    assert.equal(result.originalVerb, null);
    assert.ok(result.variationVerb);
    assert.ok(result.conjugation);

    assert.equal(result.variationVerb.variations.prefixFounded, true);
    assert.equal(result.variationVerb.variations.processedInput, "reagir");
    assert.equal(result.variationVerb.variations.matchingAfixo, "ab");
  });

  await t.test("preserva hífen na entrada prefixada", async () => {
    const result = await resolveVerb("re-fazer", offlineData);

    assert.ok(result.variationVerb);
    assert.ok(result.conjugation);

    assert.equal(
      result.variationVerb.variations.originalInput,
      "re-fazer",
    );

    assert.equal(
      result.conjugation.conjugations.canonical1?.inf.p1[0],
      "re-fazer",
    );
  });

  await t.test("reconhece entrada com pontuação", async () => {
    const result = await resolveVerb("fazer!", offlineData);

    assert.ok(result.originalVerb);
    assert.ok(result.conjugation);

    assert.ok(result.originalVerb.punct?.includes("!"));
  });

  await t.test("retorna null para verbo inexistente", async () => {
    const result = await resolveVerb(
      "xyzabc",
      offlineData,
    );

    assert.equal(result.originalVerb, null);
    assert.equal(result.variationVerb, null);
    assert.equal(result.conjugation, null);
  });

  await t.test("retorna estrutura completa de conjugação", async () => {
    const result = await resolveVerb("fazer", offlineData);

    assert.ok(result.conjugation);

    const { canonical1, canonical2 } =
      result.conjugation.conjugations;

    assert.ok(canonical1);
    assert.equal(canonical2, null);

    assert.ok(canonical1.inf.p1.length > 0);
    assert.ok(canonical1.pr_ind.p1.length > 0);
    assert.ok(canonical1.pt1_ind.p1.length > 0);
  });
});
