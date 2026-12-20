export { resolveVerb } from "./engine";

export { ni, nw } from "./engine/normalizeVerb";

export { getOfflineData } from "./data-loaders";

export type { OfflineData } from "./data-loaders";

export type {
  ConjugationData,
  NotFoundReason,
  ResolvedConjugation,
  ResolveVerbResult,
  ValidPrefixResult,
  VerbMatchResult,
} from "./types";
