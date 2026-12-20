export type PersonForms = {
  p1: string[];
  p2: string[];
  p3: string[];
  p4: string[];
  p5: string[];
  p6: string[];
};

export type NounForms = {
  n: string[];
};

export type CanonicalForms = {
  gd: NounForms;
  pa: NounForms;
  im1: PersonForms;
  im2: PersonForms;
  inf: PersonForms;
  pr_ind: PersonForms;
  pr_sub: PersonForms;
  pt_sub: PersonForms;
  ft1_ind: PersonForms;
  ft2_ind: PersonForms;
  fut_sub: PersonForms;
  pt1_ind: PersonForms;
  pt2_ind: PersonForms;
  pt3_ind: PersonForms;
};

export type Conjugation = {
  model: string[] | null;
  only_reflexive: boolean[] | null;
  multiple_conj: boolean[] | null;
  canonical1: CanonicalForms | null;
  canonical2: CanonicalForms | null;
};

export type VerbProps = {
  hasTargetCanonical1: boolean;
  hasTargetCanonical2: boolean;
  hasTargetAbundance1: boolean;
  hasTargetAbundance2: boolean;
  termination: string | null;
  termEntrie: string | null;
  verb: string | null;
  types: string[] | null;
  note_plain: string[] | null;
  note_ref: Record<string, string[]> | null;
  afixo: string | null;
  model: Record<string, unknown> | null;
};

export type ConjugationData = {
  conjugations: Conjugation;
  propOfVerb: VerbProps;
};

export type ValidPrefixResult = {
  hasVariations: boolean;
  forcedVerb: boolean;
  processedInput: string | null;
  originalInput: string | null;
  prefixFounded: boolean;
  matchingAfixo: string | null;
  originalAfixo: string | null;
  conector: string | null;
  vowelConnector: string | null;
  status: string;
};

export type VerbMatchResult = {
  result: true;
  findedWord: string;
  similar: string[] | null;
  punct: string[] | null;
  variations: ValidPrefixResult;
};

export type ResolveVerbResult = {
  originalVerb: VerbMatchResult | null;
  variationVerb: VerbMatchResult | null;
  conjugation: ConjugationData | null;
};
