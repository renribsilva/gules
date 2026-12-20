import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const sourceDir = path.join(process.cwd(), "scripts", "source");

export const DICTIONARY_PATH = path.join(sourceDir, "pt_BR.dic");
export const STAMP_PATH = path.join(sourceDir, "pt_BR.dic.sha256");

export function computeDictionaryHash(): string {
  return createHash("sha256")
    .update(fs.readFileSync(DICTIONARY_PATH))
    .digest("hex");
}

/*
 * Registra de qual versão do pt_BR.dic o allVerbs.json foi gerado.
 * O teste tests/dictionaryStamp.test.ts compara este carimbo com o
 * arquivo atual e falha quando o dicionário muda sem regeneração.
 */
export function writeDictionaryStamp(): string {
  const hash = computeDictionaryHash();
  fs.writeFileSync(STAMP_PATH, `${hash}\n`);
  return hash;
}
