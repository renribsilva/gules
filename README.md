# Gules

Motor de conjugação verbal da língua portuguesa, desenvolvido em TypeScript.

O Gules fornece recursos para conjugação de verbos, processamento e identificação de verbos semelhantes. Seus dados linguísticos são distribuídos junto ao pacote, sem necessidade de serviços externos.

## Instalação

```bash
npm install gules
```

O pacote é ESM e requer Node 20 ou superior.

## Uso

`resolveVerb` identifica o verbo digitado e já devolve a conjugação, em uma única chamada.

```ts
import { resolveVerb, getOfflineData } from "gules";

const data = await getOfflineData(); // opcional: carrega os dados uma única vez

const resultado = await resolveVerb("pre-adaptar", data);

if (resultado.conjugation) {
  const { canonical1 } = resultado.conjugation.conjugations;

  canonical1.pr_ind.p1; // ["pré-adapto"]
  canonical1.inf.p1; // ["pré-adaptar"]
}
```

O segundo argumento (`data`) é opcional. Sem ele, os dados são carregados a cada chamada. Em aplicações que chamam `resolveVerb` várias vezes, vale carregá-los uma vez com `getOfflineData()` e reutilizá-los.

### O que `resolveVerb` devolve

```ts
{
  originalVerb: VerbMatchResult | null,
  variationVerb: VerbMatchResult | null,
  conjugation: ConjugationData | null,
}
```

Há três situações:

| Situação | `originalVerb` | `variationVerb` | `conjugation` |
|---|---|---|---|
| A entrada é um verbo da base | preenchido | `null` | preenchido |
| A entrada não está na base, mas foi reconhecida por variação | `null` | preenchido | preenchido |
| Nada foi reconhecido | `null` | `null` | `null` |

**Verbo da base.** `Pôr`, `pre-adaptar` e `amar,` entram aqui. A entrada é normalizada antes da busca, então maiúsculas, acentos ausentes e pontuação não impedem o reconhecimento. A conjugação usa a grafia de exibição do verbo: `pre-adaptar` conjuga como `pré-adapto`, `pré-adaptou`, `pré-adaptado`.

**Variação.** Quando a entrada não está na base, o Gules procura um prefixo conhecido (por exemplo `re`, `super`, `contra`) ou uma troca entre `c` e `ç` que leve a um verbo da base. A conjugação é feita sobre o verbo-base e o prefixo é reaplicado, na grafia digitada pelo usuário:

```ts
const r = await resolveVerb("supercomer", data);

r.variationVerb?.findedWord; // "comer" (o verbo-base, não a entrada)
r.variationVerb?.variations.matchingAfixo; // "super"
r.conjugation?.conjugations.canonical1.pr_ind.p1; // ["supercomo"]
```

**Nada reconhecido.** `conjugation` é `null`. Use `getSimilarVerbs` para oferecer sugestões.

### `VerbMatchResult`

| Campo | Descrição |
|---|---|
| `findedWord` | Forma de exibição do verbo encontrado (com acentos). Em `variationVerb`, é a do verbo-base. |
| `similar` | Chave do verbo e verbos de grafia próxima, ou `null` quando não há. |
| `punct` | Pontuação removida da entrada (`["," ]` para `"amar,"`), ou `null`. |
| `variations` | Detalhes da identificação (abaixo). |

Campos principais de `variations`:

- `processedInput`: a chave do verbo-base na base de dados, usada para conjugar. Está preenchida tanto em `originalVerb` quanto em `variationVerb`. Em alguns verbos difere de `findedWord`, que traz os acentos: para `pôr` a chave é `por`.
- `prefixFounded`: `true` quando um prefixo foi reconhecido e removido.
- `matchingAfixo`: o prefixo reconhecido, quando há.

### `ConjugationData`

```ts
{
  conjugations: {
    model,          // números dos modelos de conjugação
    only_reflexive,
    multiple_conj,
    canonical1,     // conjugação principal
    canonical2,     // segunda conjugação; null quando multiple_conj é false
  },
  propOfVerb,       // propriedades do verbo (tipos, notas, afixo, modelo)
}
```

Cada tempo (`pr_ind`, `pt1_ind`, `fut_sub`, `im1`...) traz `p1` a `p6`, e cada pessoa é uma lista de formas. `gd` (gerúndio) e `pa` (particípio) trazem `n`.

- `*` ao final de uma forma marca formas irregulares ou modificadas.
- `---` indica que a forma não existe (por exemplo, a 1ª pessoa do imperativo).

### Verbos semelhantes

```ts
import { getSimilarVerbs } from "gules";

await getSimilarVerbs("renato", data);
// ["rentar", "rendar", "renetar", "prenotar", "dentar"]
```

### Normalização

`ni` e `nw` são as funções de normalização de texto usadas pelo pacote, e também são exportadas.
