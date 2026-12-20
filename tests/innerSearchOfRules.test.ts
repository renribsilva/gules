import test from "node:test";
import assert from "node:assert/strict";

import innerSearchOfRules from "../src/engine/innerSearchOfRules";

test("innerSearchOfRules", async (t) => {
  await t.test("encontra uma regra correspondente", () => {
    const rules = {
      VT: {
        rule1: {
          pr_ind: ["p1", "p2"],
        },
      },
    };

    const result = innerSearchOfRules(rules, "p1", "pr_ind", "VT");

    assert.deepEqual(result, {
      hasTarget: true,
      rule: "rule1",
      P: "p1",
      M: "pr_ind",
    });
  });

  await t.test("encontra uma regra em estrutura aninhada", () => {
    const rules = {
      canonical1: {
        VT: {
          rule1: {
            pr_ind: ["p1"],
          },
        },
      },
    };

    const result = innerSearchOfRules(rules, "p1", "pr_ind", "VT");

    assert.deepEqual(result, {
      hasTarget: true,
      rule: "rule1",
      P: "p1",
      M: "pr_ind",
    });
  });

  await t.test("retorna ausência quando a pessoa não corresponde", () => {
    const rules = {
      VT: {
        rule1: {
          pr_ind: ["p2", "p3"],
        },
      },
    };

    const result = innerSearchOfRules(rules, "p1", "pr_ind", "VT");

    assert.deepEqual(result, {
      hasTarget: false,
      rule: null,
      P: "p1",
      M: "pr_ind",
    });
  });

  await t.test("retorna ausência quando o modo não existe", () => {
    const rules = {
      VT: {
        rule1: {
          pr_ind: ["p1"],
        },
      },
    };

    const result = innerSearchOfRules(rules, "p1", "pt_ind", "VT");

    assert.equal(result.hasTarget, false);
    assert.equal(result.rule, null);
  });

  await t.test("retorna ausência quando o descritor não existe", () => {
    const rules = {
      VT: {
        rule1: {
          pr_ind: ["p1"],
        },
      },
    };

    const result = innerSearchOfRules(rules, "p1", "pr_ind", "VI");

    assert.equal(result.hasTarget, false);
    assert.equal(result.rule, null);
  });
});
