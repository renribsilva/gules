import type { OfflineData } from "../data-loaders";

function describe(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

/*
 * O verbo recebido precisa ser uma string. Qualquer outro tipo
 * (inclusive null e undefined) é erro de quem chama, e não um
 * "verbo não encontrado".
 */
export function assertVerbInput(
  verb: unknown,
  functionName: string,
): asserts verb is string {
  if (typeof verb !== "string") {
    throw new TypeError(
      `${functionName}: o verbo deve ser uma string, mas recebeu ${describe(verb)}.`,
    );
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/*
 * Confere se o objeto `data` informado tem a forma esperada,
 * apontando exatamente o que falta, em vez de deixar o erro
 * estourar em outro ponto do motor.
 */
export function assertOfflineData(
  data: unknown,
  functionName: string,
  required: readonly (keyof OfflineData)[],
): asserts data is OfflineData {
  if (!isObject(data)) {
    throw new TypeError(
      `${functionName}: "data" deve ser o objeto retornado por getOfflineData(), mas recebeu ${describe(data)}.`,
    );
  }

  const missing = required.filter((key) => !isObject(data[key]));

  if (missing.length > 0) {
    throw new TypeError(
      `${functionName}: "data" está incompleto, faltam: ${missing.join(", ")}.`,
    );
  }
}

export const OFFLINE_DATA_KEYS = [
  "allVerbs",
  "rulesByTerm",
  "rulesForReg",
  "models",
  "groupedModels",
  "afixos",
] as const satisfies readonly (keyof OfflineData)[];

/*
 * Nenhum verbo da base passa de 24 caracteres. Acima deste limite o
 * texto não pode ser um verbo (nem ter um semelhante útil), e o custo
 * do cálculo de similaridade cresce com o tamanho: 2.000 caracteres
 * levavam cerca de 8 segundos.
 */
export const MAX_VERB_LENGTH = 64;

/*
 * Uma entrada só pode ser (ou parecer com) um verbo se tiver
 * pelo menos uma letra.
 */
export function hasLetters(text: string): boolean {
  return /\p{L}/u.test(text);
}
