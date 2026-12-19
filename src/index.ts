export {
  conjugateVerb,
  processVerb,
  getSimilarVerbs,
} from "./engine";

export { ni, nw } from "./engine/normalizeVerb";

export { getOfflineData } from "./data-loaders";

export type { OfflineData } from "./data-loaders";

export type {
  ConjugationData,
  VerbProcessResult,
} from "./types";
