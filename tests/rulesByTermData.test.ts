import test from "node:test";
import assert from "node:assert/strict";

import { getOfflineData } from "../src/data-loaders";

const offlineDataPromise = getOfflineData();

const RULE_BLOCKS = [
  "canonical1",
  "canonical2",
  "abundance1",
  "abundance2",
] as const;

/** Únicas chaves que o motor lê dentro de cada bloco (diferencia maiúsculas). */
const DATA_KEYS = ["RAD", "VT", "MT", "NP"];

type RuleEntry = Partial<
  Record<(typeof RULE_BLOCKS)[number], Record<string, unknown>>
>;

type RulesByTerm = Record<string, Record<string, RuleEntry>>;

type Problem = {
  termination: string;
  entry: string;
  block: string;
  key: string;
  reason: string;
};

/**
 * Nas entradas "...X" (verbos compostos), a chave de RAD descreve o radical
 * de forma relativa: o número indica quantos caracteres do radical do verbo
 * são substituídos, e o que vem antes (o prefixo) é preservado.
 *
 * Sem o número, `r.slice(0, -0)` resulta em "" e o prefixo é descartado
 * ("contradizer" viraria "digo" em vez de "contradigo").
 */
function findRadProblems(rulesByTerm: RulesByTerm): Problem[] {
  const problems: Problem[] = [];

  for (const [termination, entries] of Object.entries(rulesByTerm)) {
    for (const [entry, rules] of Object.entries(entries)) {
      if (!entry.startsWith("...") || entry === "...") {
        continue;
      }

      // "...dizer" -> "dizer"; o radical tem 2 caracteres a menos que o infinitivo
      const maxSlice = Math.max(0, entry.slice(3).length - 2);

      for (const block of RULE_BLOCKS) {
        const rad = rules[block]?.RAD as Record<string, unknown> | undefined;

        for (const key of Object.keys(rad ?? {})) {
          if (key === "") {
            continue;
          }

          const digits = key.match(/\d+/);

          if (!digits) {
            problems.push({
              termination,
              entry,
              block,
              key,
              reason: "chave de RAD sem dígito",
            });
            continue;
          }

          if (Number(digits[0]) > maxSlice) {
            problems.push({
              termination,
              entry,
              block,
              key,
              reason: `dígito maior que o radical (${maxSlice} caracteres)`,
            });
          }
        }
      }
    }
  }

  return problems;
}

/**
 * O motor lê RAD, VT, MT e NP, em maiúsculas. Uma chave "vt" ou "rad" é
 * ignorada sem erro, e o verbo passa a ser conjugado como regular.
 */
function findUnknownBlocks(rulesByTerm: RulesByTerm): Problem[] {
  const problems: Problem[] = [];

  for (const [termination, entries] of Object.entries(rulesByTerm)) {
    for (const [entry, rules] of Object.entries(entries)) {
      for (const block of RULE_BLOCKS) {
        for (const key of Object.keys(rules[block] ?? {})) {
          if (!DATA_KEYS.includes(key)) {
            problems.push({
              termination,
              entry,
              block,
              key,
              reason: `bloco desconhecido (esperado: ${DATA_KEYS.join(", ")})`,
            });
          }
        }
      }
    }
  }

  return problems;
}

function describe(problems: Problem[]): string {
  return problems
    .map(
      (p) =>
        `${p.termination}/${p.entry} ${p.block} "${p.key}": ${p.reason}`,
    )
    .join("\n");
}

test("rulesByTerm: chaves de RAD das entradas '...X'", async (t) => {
  await t.test("o validador detecta chave sem dígito", () => {
    const problems = findRadProblems({
      izer: {
        "...dizer": { canonical1: { RAD: { dig: {}, diss3: {} } } },
      },
    });

    assert.equal(problems.length, 1);
    assert.equal(problems[0].key, "dig");
  });

  await t.test("o validador detecta dígito maior que o radical", () => {
    const problems = findRadProblems({
      ver: {
        "...ver": { canonical1: { RAD: { vej3: {} } } },
      },
    });

    assert.equal(problems.length, 1);
    assert.equal(problems[0].key, "vej3");
  });

  await t.test("o validador ignora a entrada genérica e as entradas exatas", () => {
    const problems = findRadProblems({
      izer: {
        "...": { canonical1: { RAD: { dig: {} } } },
        dizer: { canonical1: { RAD: { dig: {} } } },
      },
    });

    assert.deepEqual(problems, []);
  });

  await t.test("os dados reais não têm chave de RAD inválida", async () => {
    const { rulesByTerm } = await offlineDataPromise;
    const problems = findRadProblems(rulesByTerm as unknown as RulesByTerm);

    assert.deepEqual(problems, [], `\n${describe(problems)}`);
  });
});

test("rulesByTerm: nomes dos blocos de regra", async (t) => {
  await t.test("o validador detecta bloco em minúsculas", () => {
    const problems = findUnknownBlocks({
      izer: {
        condizer: { canonical1: { rad: {}, VT: {} }, abundance1: { vt: {} } },
      },
    });

    assert.deepEqual(
      problems.map((p) => `${p.block}.${p.key}`),
      ["canonical1.rad", "abundance1.vt"],
    );
  });

  await t.test("os dados reais só usam RAD, VT, MT e NP", async () => {
    const { rulesByTerm } = await offlineDataPromise;
    const problems = findUnknownBlocks(rulesByTerm as unknown as RulesByTerm);

    assert.deepEqual(problems, [], `\n${describe(problems)}`);
  });
});
