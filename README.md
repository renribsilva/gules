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

if (resultado.status === "not_found") {
  resultado.reason; // por que nada foi reconhecido
  resultado.similarVerbs; // até 5 sugestões
} else {
  const { canonical1 } = resultado.conjugation.conjugations;

  canonical1.pr_ind.p1; // ["pré-adapto"]
  canonical1.inf.p1; // ["pré-adaptar"]
}
```

O segundo argumento (`data`) é opcional. Sem ele, os dados são carregados a cada chamada. Em aplicações que chamam `resolveVerb` várias vezes, vale carregá-los uma vez com `getOfflineData()` e reutilizá-los.

### O que `resolveVerb` devolve

O campo `status` diz o que aconteceu e permite ao TypeScript saber quais campos estão preenchidos:

| `status` | Situação | `originalVerb` | `variationVerb` | `conjugation` | Campos extras |
|---|---|---|---|---|---|
| `"found"` | A entrada é um verbo da base | preenchido | `null` | preenchido | |
| `"variation"` | Não está na base, mas foi reconhecida por variação | `null` | preenchido | preenchido | |
| `"not_found"` | Nada foi reconhecido | `null` | `null` | `null` | `reason`, `similarVerbs` |

A busca segue sempre esta ordem: (1) o verbo está na base? Se sim, **não** se procura variação. (2) Se não, é uma variação de um verbo da base? (3) Se também não, devolve `not_found` com sugestões.

**Verbo da base (`found`).** `Pôr`, `pre-adaptar` e `amar,` entram aqui. A entrada é normalizada antes da busca, então maiúsculas, acentos ausentes e pontuação não impedem o reconhecimento. A conjugação usa a grafia de exibição do verbo: `pre-adaptar` conjuga como `pré-adapto`, `pré-adaptou`, `pré-adaptado`.

**Variação (`variation`).** Quando a entrada não está na base, o Gules procura um prefixo conhecido (por exemplo `re`, `super`, `contra`) ou uma troca entre `c` e `ç` que leve a um verbo da base. A conjugação é feita sobre o verbo-base e o prefixo é reaplicado, na grafia digitada pelo usuário:

```ts
const r = await resolveVerb("supercomer", data);

r.status; // "variation"
r.variationVerb?.findedWord; // "comer" (o verbo-base, não a entrada)
r.variationVerb?.variations.matchingAfixo; // "super"
r.conjugation?.conjugations.canonical1.pr_ind.p1; // ["supercomo"]
```

**Nada reconhecido (`not_found`).** `reason` explica o motivo e `similarVerbs` traz sugestões:

| `reason` | Significa | `similarVerbs` |
|---|---|---|
| `"empty"` | a entrada não tem nenhuma letra (vazia, só espaços, só pontuação ou números) | `[]` |
| `"too_long"` | a entrada tem mais de 64 caracteres, mais que qualquer verbo possível | `[]` |
| `"unknown"` | não é um verbo da base nem uma variação reconhecida | até 5 verbos de grafia próxima |

```ts
const r = await resolveVerb("comerr", data);

if (r.status === "not_found") {
  r.reason; // "unknown"
  r.similarVerbs; // ["comer", "compor", "coerir", "corear", "colmear"]
}
```

As sugestões são calculadas só no caso `unknown` e custam cerca de 50 ms por chamada. Os demais casos respondem em poucos milissegundos.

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
    canonical2,     // segunda conjugação; null quando multiple_conj é false (veja abaixo)
  },
  propOfVerb,       // propriedades do verbo (tipos, notas, afixo, modelo)
}
```

Cada tempo (`pr_ind`, `pt1_ind`, `fut_sub`, `im1`...) traz `p1` a `p6`, e cada pessoa é uma lista de formas. `gd` (gerúndio) e `pa` (particípio) trazem `n`.

- `*` ao final de uma forma marca formas irregulares ou modificadas.
- `---` indica que a forma não existe (por exemplo, a 1ª pessoa do imperativo).

### Verbos com duas conjugações

Alguns verbos admitem duas conjugações aceitas (por exemplo `mobiliar`, `saber`, `resfolegar`, `raer`, `relir`). Neles `conjugations.multiple_conj` é `[true]` e `canonical2` traz a segunda, com a mesma estrutura de `canonical1`. Nos demais, `canonical2` é `null`.

```ts
const r = await resolveVerb("mobiliar", data);

if (r.status !== "not_found") {
  const { canonical1, canonical2 } = r.conjugation.conjugations;

  canonical1.pr_ind.p1; // ["mobílio*"]
  canonical2?.pr_ind.p1; // ["mobilio"]
}
```

O tipo garante que `canonical1` existe quando há conjugação, mas `canonical2` pode ser `null`: verifique antes de usá-la (`canonical2?.…`). Para saber se há segunda conjugação, use `conjugations.multiple_conj[0]`. Verbos com prefixo herdam as duas (`supermobiliar` tem `supermobílio*` e `supermobilio`).

### Normalização

`ni` e `nw` são as funções de normalização de texto usadas pelo pacote, e também são exportadas.

## Contrato das funções

Regra geral: **entrada de tipo errado é erro de quem chama e lança `TypeError`; entrada do tipo certo nunca lança, mesmo quando não há verbo.**

### `resolveVerb(verb, data?)`

| Entrada | Comportamento |
| --- | --- |
| `verb` não é string (`null`, `undefined`, número, objeto, array…) | lança `TypeError` (`resolveVerb: o verbo deve ser uma string, mas recebeu …`) |
| `verb` é string vazia, só espaços, lixo ou um verbo que não existe | não lança; `resolveVerb` devolve `status: "not_found"` com o `reason` correspondente |
| `verb` existe na base | `status: "found"`: `originalVerb` e `conjugation` preenchidos, `variationVerb: null` |
| `verb` só existe como variação (prefixo, por exemplo `supercomer`) | `status: "variation"`: `variationVerb` e `conjugation` preenchidos, `originalVerb: null` |
| `data` omitido | os dados são carregados (e reaproveitados) automaticamente |
| `data` que não é o objeto de `getOfflineData()` | lança `TypeError` (`"data" deve ser o objeto retornado por getOfflineData()`) |
| `data` incompleto | lança `TypeError` listando o que falta (`faltam: models, afixos`) |

Um verbo é `not_found` quando a entrada, depois de normalizada, não corresponde a nenhum verbo nem a uma variação válida. Formas conjugadas (`ponha`) não são verbos: voltam como não encontradas.

Para tratar os dois casos:

```ts
try {
  const result = await resolveVerb(input);

  if (result.status === "not_found") {
    // result.reason diz por quê; result.similarVerbs traz sugestões
  }
} catch (error) {
  // TypeError: input (ou data) com tipo errado
}
```

Os dados (`getOfflineData`) são carregados por `import()` dinâmico. Se o carregamento falhar, a promessa é rejeitada com o erro original e a próxima chamada tenta de novo.

### Objetos retornados

O resultado de uma busca por variações pode ser reaproveitado de um cache interno entre chamadas. **Trate o retorno como somente leitura**: modificá-lo pode afetar chamadas seguintes.

### `ni(text)` e `nw(text)`

São tolerantes: qualquer entrada que não seja string devolve `""` e nunca lança. Ambas convertem para minúsculas e removem **todos** os espaços (inclusive internos, de propósito: `"co mer"` vira `"comer"`). `ni` também remove acentos, preservando o cedilha, e reduz hífens repetidos.

## Instalação a partir do GitHub

O pacote publicado no npm já traz o `dist` pronto e funciona em Node 20 ou mais novo. Já instalar direto do repositório (`npm i github:renribsilva/gules`) executa o `prepare`, que roda o build com `tsdown`, e o `tsdown` exige **Node 22.18 ou mais novo**. Em Node 20 essa instalação falha com `Failed to import module "unrun"`. Nesse caso, instale pelo npm.

## Para quem mantém o projeto

### Atualizar o dicionário

O workflow `sync-pt-br-files.yml` baixa toda segunda-feira o `pt_BR.dic` do LibreOffice e abre um PR. **O PR traz só o dicionário**; os dados do pacote são regenerados à mão:

1. `npm run generate:all-verbs`, com `useCustomVerbs = false` em `scripts/editAllVerbsJson.ts` (no modo seletivo o allVerbs não é regenerado por inteiro). Ao terminar, o script grava o carimbo `scripts/source/pt_BR.dic.sha256`.
2. Revisar `scripts/lists/newVerbs.txt` e as listas `non*.txt`.
3. `npm run generate:models` e `npm run generate:rules-by-term`.
4. `npm run typecheck && npm run typecheck:tests && npm test`.

O carimbo guarda o hash do `pt_BR.dic` usado na última geração do `allVerbs.json`. Enquanto o dicionário mudar sem a regeneração, `tests/dictionaryStamp.test.ts` falha e avisa. Se o dicionário mudou mas nada precisa mudar nos dados, `npm run stamp:dictionary` apenas atualiza o carimbo.

