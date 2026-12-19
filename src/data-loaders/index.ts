type JsonModule<T> = {
  default: T;
};

function createLoader<T>(
  load: () => Promise<JsonModule<T>>,
): () => Promise<T> {
  let cached: Promise<T> | undefined;

  return () => {
    if (!cached) {
      cached = load()
        .then((module) => module.default)
        .catch((error: unknown) => {
          cached = undefined;
          throw error;
        });
    }

    return cached;
  };
}

export const loadAllVerbs: () => Promise<Record<string, any>> =
  createLoader(() => import("../data/allVerbs.json"));

export const loadRulesByTerm: () => Promise<Record<string, any>> =
  createLoader(() => import("../data/rulesByTerm.json"));

export const loadRulesForReg = createLoader(
  () => import("../data/rulesForReg.json"),
);

export const loadModels = createLoader(
  () => import("../data/models.json"),
);

export const loadGroupedModels = createLoader(
  () => import("../data/groupedModels.json"),
);

export const loadAfixos = createLoader(
  () => import("../data/afixos.json"),
);

export async function getOfflineData() {
  const [
    allVerbs,
    rulesByTerm,
    rulesForReg,
    models,
    groupedModels,
    afixos,
  ] = await Promise.all([
    loadAllVerbs(),
    loadRulesByTerm(),
    loadRulesForReg(),
    loadModels(),
    loadGroupedModels(),
    loadAfixos(),
  ]);

  return {
    allVerbs,
    rulesByTerm,
    rulesForReg,
    models,
    groupedModels,
    afixos,
  };
}

export type OfflineData = Awaited<ReturnType<typeof getOfflineData>>;
