import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const sourceDir = path.join(process.cwd(), "scripts", "source");

test("allVerbs.json foi gerado a partir do pt_BR.dic atual", () => {
  const actual = createHash("sha256")
    .update(fs.readFileSync(path.join(sourceDir, "pt_BR.dic")))
    .digest("hex");

  const stampPath = path.join(sourceDir, "pt_BR.dic.sha256");

  assert.ok(
    fs.existsSync(stampPath),
    "Falta scripts/source/pt_BR.dic.sha256. Rode: npm run stamp:dictionary",
  );

  const stamped = fs.readFileSync(stampPath, "utf8").trim();

  assert.equal(
    actual,
    stamped,
    "O pt_BR.dic mudou desde a última geração do allVerbs.json. " +
      "Regenere os dados (npm run generate:all-verbs, com useCustomVerbs = false, " +
      "que atualiza o carimbo) e revise models e rulesByTerm. " +
      "Se o dicionário mudou mas nada precisa mudar nos dados, rode: npm run stamp:dictionary",
  );
});
