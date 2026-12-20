import test from "node:test";
import assert from "node:assert/strict";

import { getOfflineData } from "../src/data-loaders";
import { resolveVerb } from "../src/engine/resolveVerb";
import { getSimilarVerbs } from "../src/engine/getSimilarVerbs";
import { ni, nw } from "../src/engine/normalizeVerb";

const dataPromise = getOfflineData();

const NOT_STRINGS: [string, unknown][] = [
  ["null", null],
  ["undefined", undefined],
  ["número", 42],
  ["objeto", {}],
  ["array", ["comer"]],
  ["boolean", true],
  ["função", () => "comer"],
];

test("contrato: entrada que não é string é erro de quem chama", async (t) => {
  const data = await dataPromise;

  for (const [label, value] of NOT_STRINGS) {
    await t.test(`resolveVerb lança TypeError para ${label}`, async () => {
      await assert.rejects(
        () => resolveVerb(value as string, data),
        (error: unknown) =>
          error instanceof TypeError &&
          /resolveVerb: o verbo deve ser uma string/.test(error.message),
      );
    });

    await t.test(`getSimilarVerbs lança TypeError para ${label}`, async () => {
      await assert.rejects(
        () => getSimilarVerbs(value as string, data),
        (error: unknown) =>
          error instanceof TypeError &&
          /getSimilarVerbs: o verbo deve ser uma string/.test(error.message),
      );
    });
  }
});

test("contrato: string nunca lança, nem quando não há verbo", async (t) => {
  const data = await dataPromise;

  const hostile = [
    "",
    "   ",
    "\n\t",
    "--",
    "__proto__",
    "constructor",
    "toString",
    "hasOwnProperty",
    "\u0000",
    "🙂ar",
    "c".repeat(300),
    "ç".repeat(300),
    "a".repeat(5000),
    "ponha",
  ];

  for (const input of hostile) {
    await t.test(`resolveVerb(${JSON.stringify(input.slice(0, 12))})`, async () => {
      const result = await resolveVerb(input, data);

      assert.equal(result.status, "not_found");
      assert.equal(result.originalVerb, null);
      assert.equal(result.variationVerb, null);
      assert.equal(result.conjugation, null);
    });
  }
});

test("contrato: getSimilarVerbs com entrada vazia ou longa demais devolve lista vazia", async (t) => {
  const data = await dataPromise;

  for (const input of ["", "   ", "\n", "a".repeat(65), "a".repeat(100000)]) {
    await t.test(`getSimilarVerbs(${JSON.stringify(input.slice(0, 8))}…)`, async () => {
      const started = Date.now();

      assert.deepEqual(await getSimilarVerbs(input, data), []);
      assert.ok(Date.now() - started < 1000);
    });
  }

  await t.test("o limite não atrapalha verbos reais", async () => {
    const longest = Object.keys(data.allVerbs).reduce((a, b) =>
      b.length > a.length ? b : a,
    );

    assert.ok(longest.length <= 64);
    assert.equal((await getSimilarVerbs(longest, data)).length, 5);
  });
});

test("contrato: o resultado de variações é somente leitura", async () => {
  const data = await dataPromise;
  const first = await resolveVerb("supercomer", data);
  const variations = first.variationVerb?.variations;

  assert.ok(variations);
  assert.ok(Object.isFrozen(variations));

  assert.throws(() => {
    (variations as { processedInput: string | null }).processedInput = "x";
  }, TypeError);

  const second = await resolveVerb("supercomer", data);

  assert.equal(second.variationVerb?.variations.processedInput, "comer");
});

test("contrato: not_found sempre informa o motivo", async (t) => {
  const data = await dataPromise;

  const cases: [string, string][] = [
    ["", "empty"],
    ["   ", "empty"],
    ["--", "empty"],
    ["\u0000", "empty"],
    ["123", "empty"],
    ["c".repeat(300), "too_long"],
    ["a".repeat(5000), "too_long"],
    ["__proto__", "unknown"],
    ["constructor", "unknown"],
    ["ponha", "unknown"],
    ["xyzabc", "unknown"],
  ];

  for (const [input, reason] of cases) {
    await t.test(`${JSON.stringify(input.slice(0, 12))} → ${reason}`, async () => {
      const result = await resolveVerb(input, data);

      assert.ok(result.status === "not_found");
      assert.equal(result.reason, reason);
      assert.ok(Array.isArray(result.similarVerbs));
    });
  }
});

test("contrato: resultado de verbo existente tem exatamente um dos dois lados", async () => {
  const data = await dataPromise;

  const base = await resolveVerb("comer", data);
  assert.equal(base.status, "found");
  assert.ok(base.originalVerb);
  assert.equal(base.variationVerb, null);
  assert.ok(base.conjugation);

  const variation = await resolveVerb("supercomer", data);
  assert.equal(variation.status, "variation");
  assert.equal(variation.originalVerb, null);
  assert.ok(variation.variationVerb);
  assert.ok(variation.conjugation);
});

test("contrato: o parâmetro data é validado", async (t) => {
  const data = await dataPromise;

  await t.test("não-objeto", async () => {
    for (const bad of [null, 1, "x"]) {
      await assert.rejects(
        () => resolveVerb("comer", bad as never),
        /"data" deve ser o objeto retornado por getOfflineData/,
      );
    }
  });

  await t.test("incompleto aponta o que falta", async () => {
    const { models, afixos, ...partial } = data;
    void models;
    void afixos;

    await assert.rejects(
      () => resolveVerb("comer", partial as never),
      (error: unknown) =>
        error instanceof TypeError &&
        /faltam: models, afixos/.test(error.message),
    );
  });

  await t.test("getSimilarVerbs só exige allVerbs", async () => {
    const result = await getSimilarVerbs("renato", {
      allVerbs: data.allVerbs,
    } as never);

    assert.equal(result.length, 5);

    await assert.rejects(
      () => getSimilarVerbs("renato", {} as never),
      /faltam: allVerbs/,
    );
  });

  await t.test("sem data, os dados são carregados sozinhos", async () => {
    const result = await resolveVerb("comer");
    assert.ok(result.originalVerb);
  });
});

test("contrato: nw devolve string vazia para entrada que não é string", () => {
  for (const [, value] of NOT_STRINGS) {
    assert.equal(nw(value), "");
  }
});

test("contrato: ni devolve string vazia para entrada que não é string", () => {
  for (const [, value] of NOT_STRINGS) {
    assert.equal(ni(value as string), "");
  }
});

test("contrato: ni e nw aceitam espaços internos de propósito", () => {
  assert.equal(ni("co mer"), "comer");
  assert.equal(nw(" Co Mer "), "comer");
});
