import assert from "node:assert/strict";
import { describe, it } from "node:test";
import findVariations from "../src/engine/findVariations";

function createVerbs(...verbs: string[]): Record<string, unknown> {
  return Object.fromEntries(verbs.map((verb) => [verb, {}]));
}

describe("findVariations", () => {
  describe("identificação de prefixos", () => {
    it("identifica prefixo sem hífen", () => {
      const result = findVariations(
        "refazer",
        createVerbs("fazer"),
        ["re"],
      );

      assert.equal(result.prefixFounded, true);
      assert.equal(result.processedInput, "fazer");
      assert.equal(result.matchingAfixo, "re");
      assert.equal(result.originalAfixo, "re");
      assert.equal(result.conector, null);
      assert.equal(result.vowelConnector, null);
    });

    it("identifica prefixo com hífen e preserva a entrada original", () => {
      const result = findVariations(
        "re-fazer",
        createVerbs("fazer"),
        ["re"],
      );

      assert.equal(result.prefixFounded, true);
      assert.equal(result.processedInput, "fazer");
      assert.equal(result.originalInput, "re-fazer");
      assert.equal(result.originalAfixo, "re");
    });

    it("identifica o prefixo mais longo primeiro", () => {
      const result = findVariations(
        "desfazer",
        createVerbs("fazer"),
        ["des", "de"],
      );

      assert.equal(result.matchingAfixo, "des");
      assert.equal(result.processedInput, "fazer");
    });
  });

  describe("conectores consonantais", () => {
    it("identifica o conector r em rr", () => {
      const result = findVariations(
        "antirrasgar",
        createVerbs("rasgar"),
        ["anti"],
      );

      assert.equal(result.prefixFounded, true);
      assert.equal(result.processedInput, "rasgar");
      assert.equal(result.conector, "r");
      assert.equal(result.vowelConnector, null);
    });

    it("identifica o conector s em ss", () => {
      const result = findVariations(
        "antissocial",
        createVerbs("social"),
        ["anti"],
      );

      assert.equal(result.prefixFounded, true);
      assert.equal(result.processedInput, "social");
      assert.equal(result.conector, "s");
      assert.equal(result.vowelConnector, null);
    });

    it("identifica o conector m antes de p", () => {
      const result = findVariations(
        "prempedir",
        createVerbs("pedir"),
        ["pre"],
      );

      assert.equal(result.prefixFounded, true);
      assert.equal(result.processedInput, "pedir");
      assert.equal(result.conector, "m");
    });

    it("identifica o conector m antes de b", () => {
      const result = findVariations(
        "prembater",
        createVerbs("bater"),
        ["pre"],
      );

      assert.equal(result.prefixFounded, true);
      assert.equal(result.processedInput, "bater");
      assert.equal(result.conector, "m");
    });

    it("identifica o conector x antes de vogal", () => {
      const result = findVariations(
        "prexamar",
        createVerbs("amar"),
        ["pre"],
      );

      assert.equal(result.prefixFounded, true);
      assert.equal(result.processedInput, "amar");
      assert.equal(result.conector, "x");
    });
  });

  describe("conector vocálico", () => {
    it("incorpora a vogal final do prefixo ao verbo-base", () => {
      const result = findVariations(
        "autobservar",
        createVerbs("observar"),
        ["auto"],
      );

      assert.equal(result.prefixFounded, true);
      assert.equal(result.processedInput, "observar");
      assert.equal(result.conector, null);
      assert.equal(result.vowelConnector, "o");
    });
  });

  describe("variações do verbo-base", () => {
    it("identifica uma variação ortográfica do verbo-base", () => {
      const result = findVariations(
        "recomecar",
        createVerbs("começar"),
        ["re"],
      );

      assert.equal(result.prefixFounded, true);
      assert.equal(result.forcedVerb, true);
      assert.equal(result.processedInput, "começar");
    });

    it("identifica uma variação sem prefixo", () => {
      const result = findVariations(
        "comecar",
        createVerbs("começar"),
        ["re"],
      );

      assert.equal(result.prefixFounded, false);
      assert.equal(result.forcedVerb, true);
      assert.equal(result.processedInput, "começar");
    });
  });

  describe("entradas sem prefixo", () => {
    it("reconhece um verbo sem prefixo", () => {
      const result = findVariations(
        "fazer",
        createVerbs("fazer"),
        ["re"],
      );

      assert.equal(result.prefixFounded, false);
      assert.equal(result.processedInput, "fazer");
      assert.equal(result.matchingAfixo, null);
      assert.equal(result.conector, null);
      assert.equal(result.vowelConnector, null);
    });

    it("retorna processedInput null quando não encontra o verbo", () => {
      const result = findVariations(
        "xyzabc",
        createVerbs("fazer"),
        ["re"],
      );

      assert.equal(result.processedInput, null);
      assert.equal(result.prefixFounded, false);
    });
  });
});
