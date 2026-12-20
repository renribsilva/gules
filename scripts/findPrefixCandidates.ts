import { getOfflineData } from "../src/data-loaders";
import findVariations from "../src/engine/findVariations";

const data = await getOfflineData();
const verbs = Object.keys(data.allVerbs);

const candidates = new Set<string>();

for (const verb of verbs) {
  const result = findVariations(
    verb,
    data.allVerbs,
    data.afixos,
  );

  if (
    result.prefixFounded &&
    result.processedInput &&
    result.processedInput !== verb
  ) {
    candidates.add(verb);
  }
}

let count = 0;

for (const verb of candidates) {
  const input = verb.replace(/-/g, "");

  if (Object.hasOwn(data.allVerbs, input)) {
    continue;
  }

  const result = findVariations(
    input,
    data.allVerbs,
    data.afixos,
  );

  if (
    result.prefixFounded &&
    result.processedInput &&
    result.processedInput !== input
  ) {
    console.log({
      verb: input,
      base: result.processedInput,
      prefix: result.matchingAfixo,
      connector: result.conector,
      vowelConnector: result.vowelConnector,
    });

    count++;

    if (count >= 20) break;
  }
}

console.log(`\nTotal encontrado: ${count}`);
