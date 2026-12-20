import test from "node:test";
import assert from "node:assert/strict";

import { getOfflineData } from "../src/data-loaders";
import { resolveVerb } from "../src/engine/resolveVerb";

const offlineDataPromise = getOfflineData();

type Forms = Record<string, Record<string, string[]>>;

/** O "*" marca forma irregular/modificada; aqui só interessa a grafia. */
const clean = (form: string) => form.replace(/\*/g, "");

async function canonical1Of(input: string): Promise<Forms> {
  const offlineData = await offlineDataPromise;
  const result = await resolveVerb(input, offlineData);

  assert.ok(result.conjugation, `"${input}" deveria ser conjugado`);

  const canonical1 = result.conjugation.conjugations.canonical1;

  assert.ok(canonical1, `"${input}" deveria ter canonical1`);

  return canonical1 as unknown as Forms;
}

function formsOf(canonical1: Forms, tense: string, person: string) {
  return canonical1[tense][person].map(clean);
}

/**
 * Formas verificadas à mão. Cada linha: verbo, tempo, pessoa, formas esperadas.
 * Tempos: pr_ind, pt1_ind (perfeito), ft1_ind (futuro), pr_sub, fut_sub,
 * inf (infinitivo pessoal), im1, gd (gerúndio), pa (particípio).
 */
const GOLDEN: [string, string, string, string[]][] = [
  // regulares
  ["amar", "pr_ind", "p1", ["amo"]],
  ["amar", "pt1_ind", "p1", ["amei"]],
  ["amar", "ft1_ind", "p1", ["amarei"]],
  ["comer", "pr_ind", "p1", ["como"]],
  ["partir", "pr_ind", "p1", ["parto"]],

  // irregulares básicos
  ["ser", "pr_ind", "p1", ["sou"]],
  ["ser", "pr_ind", "p3", ["é"]],
  ["ser", "pt1_ind", "p1", ["fui"]],
  ["ir", "pr_ind", "p1", ["vou"]],
  ["ir", "pr_ind", "p3", ["vai"]],
  ["ir", "pt1_ind", "p1", ["fui"]],
  ["estar", "pr_ind", "p1", ["estou"]],
  ["estar", "pr_ind", "p3", ["está"]],
  ["estar", "pt1_ind", "p1", ["estive"]],
  ["dar", "pr_ind", "p1", ["dou"]],
  ["dar", "pr_ind", "p3", ["dá"]],
  ["dar", "pr_sub", "p1", ["dê"]],
  ["haver", "pr_ind", "p1", ["hei"]],
  ["haver", "pr_ind", "p3", ["há"]],
  ["haver", "pr_ind", "p6", ["hão"]],
  ["haver", "pt1_ind", "p3", ["houve"]],
  ["ter", "pr_ind", "p1", ["tenho"]],
  ["ter", "pr_ind", "p3", ["tem"]],
  ["ter", "pt1_ind", "p3", ["teve"]],
  ["vir", "pr_ind", "p1", ["venho"]],
  ["vir", "pr_ind", "p3", ["vem"]],
  ["vir", "pt1_ind", "p1", ["vim"]],
  ["caber", "pr_ind", "p1", ["caibo"]],
  ["caber", "pr_ind", "p3", ["cabe"]],
  ["caber", "pt1_ind", "p3", ["coube"]],
  ["caber", "pr_sub", "p1", ["caiba"]],
  ["caber", "fut_sub", "p1", ["couber"]],
  ["medir", "pr_ind", "p1", ["meço"]],
  ["medir", "pr_sub", "p1", ["meça"]],
  ["medir", "pt1_ind", "p3", ["mediu"]],

  // pôr e derivados (a chave do pôr na base é "por")
  ["pôr", "pr_ind", "p1", ["ponho"]],
  ["pôr", "pr_ind", "p3", ["põe"]],
  ["pôr", "pt1_ind", "p3", ["pôs"]],
  ["pôr", "pa", "n", ["posto"]],
  ["pôr", "inf", "p1", ["pôr"]],
  ["compor", "pr_ind", "p1", ["componho"]],
  ["compor", "pr_ind", "p3", ["compõe"]],
  ["compor", "pt1_ind", "p1", ["compus"]],
  ["compor", "pa", "n", ["composto"]],
  ["compor", "inf", "p1", ["compor"]],

  // derivados de ver
  ["prever", "pr_ind", "p1", ["prevejo"]],
  ["prever", "pr_ind", "p3", ["prevê"]],
  ["prever", "pt1_ind", "p1", ["previ"]],
  ["prever", "pa", "n", ["previsto"]],

  // derivados de vir e ter: o acento muda nos compostos
  ["convir", "pr_ind", "p2", ["convéns"]],
  ["convir", "pr_ind", "p3", ["convém"]],
  ["intervir", "pr_ind", "p2", ["intervéns"]],
  ["intervir", "pr_ind", "p3", ["intervém"]],
  ["intervir", "pt1_ind", "p1", ["intervim"]],
  ["intervir", "pt1_ind", "p3", ["interveio"]],
  ["intervir", "gd", "n", ["intervindo"]],
  ["manter", "pr_ind", "p2", ["manténs"]],
  ["manter", "pr_ind", "p3", ["mantém"]],
  ["manter", "pt1_ind", "p3", ["manteve"]],

  // compostos de dizer, inclusive as exceções condizer e malcondizer
  ["contradizer", "pr_ind", "p1", ["contradigo"]],
  ["contradizer", "pr_ind", "p3", ["contradiz"]],
  ["contradizer", "pt1_ind", "p3", ["contradisse"]],
  ["contradizer", "ft1_ind", "p1", ["contradirei"]],
  ["contradizer", "pr_sub", "p1", ["contradiga"]],
  ["contradizer", "pa", "n", ["contradito"]],
  ["predizer", "pr_ind", "p1", ["predigo"]],
  ["predizer", "pt1_ind", "p3", ["predisse"]],
  ["predizer", "pa", "n", ["predito"]],
  ["condizer", "pr_ind", "p1", ["condigo"]],
  ["condizer", "pt1_ind", "p3", ["condisse"]],
  ["condizer", "ft1_ind", "p1", ["condirei"]],
  ["condizer", "pa", "n", ["condito"]],
  ["malcondizer", "pr_ind", "p1", ["malcondigo"]],
  ["malcondizer", "pt1_ind", "p3", ["malcondisse"]],
  ["malcondizer", "pa", "n", ["malcondito"]],

  // defectivos: "---" marca a forma que não existe
  ["falir", "pr_ind", "p1", ["---"]],
  ["falir", "pr_ind", "p4", ["falimos"]],
  ["abolir", "pr_ind", "p1", ["---"]],
  ["abolir", "pr_ind", "p2", ["aboles"]],
  ["reaver", "pr_ind", "p1", ["---"]],
  ["reaver", "pr_ind", "p4", ["reavemos"]],
  ["reaver", "pt1_ind", "p3", ["reouve"]],

  // grafia de exibição com acento ou til (a chave na base não tem)
  ["pré-adaptar", "inf", "p1", ["pré-adaptar"]],
  ["pre-adaptar", "pr_ind", "p1", ["pré-adapto"]],
  ["pre-adaptar", "pt1_ind", "p3", ["pré-adaptou"]],
  ["pre-adaptar", "pa", "n", ["pré-adaptado"]],
  ["pos-graduar", "pr_ind", "p1", ["pós-graduo"]],
  ["pos-graduar", "pa", "n", ["pós-graduado"]],
  ["achãozar", "pr_ind", "p1", ["achãozo"]],
  ["achãozar", "pt1_ind", "p3", ["achãozou"]],
];

test("conjugação: formas conhecidas", async (t) => {
  for (const [verb, tense, person, expected] of GOLDEN) {
    await t.test(`${verb} ${tense}.${person}`, async () => {
      const canonical1 = await canonical1Of(verb);

      assert.deepEqual(formsOf(canonical1, tense, person), expected);
    });
  }
});

/**
 * Famílias de compostos que seguem exatamente o verbo de referência: toda
 * forma do composto é o prefixo mais a forma da referência, sem exceção.
 * Compostos com acento diferente (manter/ter, intervir/vir) ou com forma
 * abundante (bendizer, maldizer) ficam de fora e estão na lista acima.
 */
const FAMILIES: Record<string, string[]> = {
  dizer: [
    "antedizer",
    "contradizer",
    "desdizer",
    "entredizer",
    "interdizer",
    "predizer",
    "prodizer",
    "redizer",
    "condizer",
    "malcondizer",
  ],
  fazer: ["desfazer", "refazer", "satisfazer", "contrafazer"],
  ver: ["prever", "rever", "antever", "entrever"],
  por: ["compor", "supor", "repor", "depor", "dispor", "expor", "impor", "propor"],
};

/**
 * Tempos que não se obtêm só com o prefixo. O infinitivo de "pôr" leva
 * circunflexo, e os compostos não ("compor", não "compôr").
 */
const SKIPPED_TENSES: Record<string, string[]> = {
  por: ["inf"],
};

test("conjugação: compostos seguem o verbo de referência", async (t) => {
  for (const [reference, compounds] of Object.entries(FAMILIES)) {
    const referenceForms = await canonical1Of(reference);

    for (const compound of compounds) {
      await t.test(`${compound} segue ${reference}`, async () => {
        const prefix = compound.slice(0, compound.length - reference.length);
        const compoundForms = await canonical1Of(compound);

        const differences: string[] = [];

        for (const tense of Object.keys(referenceForms)) {
          if (SKIPPED_TENSES[reference]?.includes(tense)) {
            continue;
          }

          for (const person of Object.keys(referenceForms[tense])) {
            const expected = referenceForms[tense][person]
              .map(clean)
              .map((form) => (form === "---" ? form : `${prefix}${form}`))
              .join("/");
            const actual = formsOf(compoundForms, tense, person).join("/");

            if (expected !== actual) {
              differences.push(
                `${tense}.${person}: esperado ${expected}, obtido ${actual}`,
              );
            }
          }
        }

        assert.deepEqual(differences, []);
      });
    }
  }
});

test("conjugação: verbos cuja exibição difere da chave", async (t) => {
  const offlineData = await offlineDataPromise;

  const withDisplayDifference = Object.keys(offlineData.allVerbs).filter(
    (key) => offlineData.allVerbs[key].verb[0] !== key,
  );

  await t.test("existe pelo menos um (o teste não é vazio)", () => {
    assert.ok(withDisplayDifference.length > 0);
  });

  for (const key of withDisplayDifference) {
    const display = offlineData.allVerbs[key].verb[0] as string;

    await t.test(`${display} conjuga com a grafia exibida`, async () => {
      const canonical1 = await canonical1Of(key);

      assert.equal(formsOf(canonical1, "inf", "p1")[0], display);
    });
  }
});
