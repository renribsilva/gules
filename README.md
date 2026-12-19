# Gules

Motor de conjugação verbal da língua portuguesa, desenvolvido em TypeScript.

O Gules fornece recursos para conjugação de verbos, processamento e identificação de verbos semelhantes. Seus dados linguísticos são distribuídos junto ao pacote, sem necessidade de serviços externos.

## Instalação

```bash
npm install gules
```

## Uso

O Gules é um pacote ESM. A conjugação acontece em **dois passos, sempre nesta ordem**:

1. `processVerb(entrada)` identifica o verbo.
2. `conjugateVerb(chave)` conjuga, e a `chave` é `variations.processedInput`.

```ts
import { processVerb, conjugateVerb, getOfflineData } from "gules";

const data = await getOfflineData(); // opcional: carrega os dados uma única vez

const resultado = await processVerb("pôr", data);
const encontrado = resultado.originalVerb ?? resultado.variationVerb;

if (encontrado) {
  const chave = encontrado.variations.processedInput; // "por"
  const conjugacao = await conjugateVerb(chave!, data);

  conjugacao.conjugations.canonical1.pr_ind.p1; // ["ponho*"]
}
```

### Qual campo passar para `conjugateVerb`

Passe **sempre** `variations.processedInput`. É a chave do verbo na base de dados, e é a única forma que o `conjugateVerb` reconhece. Ele está preenchido tanto em `originalVerb` quanto em `variationVerb`.

Não use `findedWord`. Ele é a forma de exibição do verbo, e em alguns verbos difere da chave:

| Entrada do usuário | `findedWord` (exibição) | `variations.processedInput` (use este) |
|---|---|---|
| `pôr` | `pôr` | `por` |
| `pre-adaptar` | `pré-adaptar` | `pre-adaptar` |
| `pos-graduar` | `pós-graduar` | `pos-graduar` |

Passar `findedWord` não gera erro. O `conjugateVerb` devolve `model: null` e `canonical1: null`, como se o verbo não existisse.

`conjugateVerb` não normaliza a entrada: maiúsculas, acentos e espaços fazem a chave não ser encontrada. A normalização é feita por `processVerb`.

### Quando `processVerb` não encontra o verbo

Se `originalVerb` e `variationVerb` forem ambos `null`, não existe `processedInput`. Nesse caso não chame `conjugateVerb`.

- `originalVerb`: a entrada, normalizada, é um verbo da base. Nesse caso `processVerb` não procura variações, e `processedInput` é a própria chave.
- `variationVerb`: a entrada não está na base, mas foi reconhecida por variação (prefixo, `c`/`ç`), e `processedInput` é a chave do verbo reconhecido.

### Resultado de `conjugateVerb`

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
