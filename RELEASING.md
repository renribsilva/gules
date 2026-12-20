# Processo de Release — Gules

Este documento define o procedimento oficial para versionar, validar e publicar novas versões do Gules.

O pacote é distribuído diretamente pelo GitHub, utilizando tags Git. **Não utilizar `npm publish`.**

## Regras fundamentais

1. Cada versão deve possuir uma tag Git exclusiva.
2. Uma tag publicada nunca deve ser sobrescrita, movida ou reutilizada.
3. A tag deve apontar exatamente para o commit que contém a versão correspondente no `package.json`.
4. O `package.json` e o `package-lock.json` devem apresentar a mesma versão.
5. Nenhuma release pode ser publicada sem passar pelas verificações deste documento.
6. O commit de release deve estar publicado na branch `main` antes da criação da tag.
7. Nunca utilizar `--force` para publicar tags.

---

## 1. Preparar o repositório

Entre no repositório:

```bash
cd ~/Área\ de\ trabalho/DEV/NEXT/gules
```

Confirme que está na branch correta:

```bash
git branch --show-current
```

Resultado esperado:

```text
main
```

Confira o estado do repositório:

```bash
git status
```

O working tree deve estar limpo.

Atualize as referências remotas:

```bash
git fetch origin --tags
```

Confirme que sua branch está sincronizada:

```bash
git status -sb
```

Não prossiga se houver alterações locais, commits pendentes de envio ou divergências com `origin/main`.

---

## 2. Definir a nova versão

Escolha a próxima versão seguindo o versionamento semântico (SemVer):

- MAJOR: alterações incompatíveis.
- MINOR: novas funcionalidades compatíveis.
- PATCH: correções compatíveis.

Exemplo:

```text
1.0.4 → 1.0.5
```

Antes de qualquer alteração, verifique se a versão já foi utilizada.

Substitua `X.Y.Z` pela versão pretendida:

```bash
git tag -l "vX.Y.Z"
```

Verifique também se já existe no GitHub:

```bash
git ls-remote --tags origin "refs/tags/vX.Y.Z*"
```

**Se qualquer um desses comandos retornar uma tag, interrompa o processo.**

Uma versão publicada não pode ser reutilizada.

---

## 3. Atualizar os arquivos de versão

Atualize o `package.json`:

```bash
npm pkg set version=X.Y.Z
```

Atualize o `package-lock.json`:

```bash
npm install --package-lock-only --ignore-scripts
```

Confira a versão dos dois arquivos:

```bash
node -p "require('./package.json').version"
node -p "require('./package-lock.json').version"
```

Ambos devem retornar exatamente:

```text
X.Y.Z
```

Confirme que o pacote e o lockfile estão sincronizados.

---

## 4. Validar o projeto

Execute as verificações:

```bash
npm run typecheck
npm test
npm run build
```

Todos os comandos devem terminar com sucesso.

Confira também:

- A documentação está atualizada.
- As novas funcionalidades estão documentadas.
- Não existem arquivos temporários ou desnecessários.
- O build corresponde à versão que será publicada.

Se alguma verificação falhar, interrompa a publicação.

---

## 5. Criar o commit de release

Confira as alterações:

```bash
git diff
git status
```

Adicione os arquivos de versão e demais arquivos que fazem parte da release.

Exemplo:

```bash
git add package.json package-lock.json README.md
```

Crie o commit:

```bash
git commit -m "chore: release X.Y.Z"
```

Confira o commit:

```bash
git log -1 --oneline
```

Confira novamente o estado:

```bash
git status
```

O working tree deve estar limpo.

---

## 6. Publicar o commit na branch main

Envie o commit:

```bash
git push origin main
```

Confirme que o commit local e o remoto são idênticos:

```bash
git rev-parse HEAD
git rev-parse origin/main
```

Os dois comandos devem retornar exatamente o mesmo hash.

Se forem diferentes, interrompa o processo.

---

## 7. Criar a tag da release

Antes de criar a tag, confirme novamente que ela não existe:

```bash
git tag -l "vX.Y.Z"
git ls-remote --tags origin "refs/tags/vX.Y.Z*"
```

Ambos devem retornar vazio.

Crie uma tag anotada:

```bash
git tag -a vX.Y.Z -m "Release X.Y.Z"
```

Não utilize `git tag -f`.

### Validar a tag local

Confira para qual commit ela aponta:

```bash
git rev-parse "vX.Y.Z^{commit}"
```

Confira o commit atual:

```bash
git rev-parse HEAD
```

Os dois hashes devem ser idênticos.

Confira a versão contida na tag:

```bash
git show "vX.Y.Z:package.json" | grep '"version"'
```

O resultado deve apresentar:

```json
"version": "X.Y.Z"
```

Se qualquer verificação falhar, não publique a tag.

---

## 8. Publicar a tag no GitHub

Envie a tag:

```bash
git push origin vX.Y.Z
```

**Não utilizar `--force`.**

Se o GitHub informar que a tag já existe, interrompa o processo e investigue. Não tente sobrescrevê-la.

### Validar a publicação remota

Execute:

```bash
git ls-remote --tags origin "vX.Y.Z*"
```

Uma tag anotada apresenta duas referências:

```text
HASH_DA_TAG       refs/tags/vX.Y.Z
HASH_DO_COMMIT    refs/tags/vX.Y.Z^{}
```

O segundo hash representa o commit real.

Confirme que ele é idêntico ao resultado de:

```bash
git rev-parse HEAD
```

Essa verificação é obrigatória.

---

## 9. Criar o GitHub Release

No GitHub:

1. Acesse `renribsilva/gules`.
2. Entre em Releases.
3. Clique em Draft a new release.
4. Selecione a tag `vX.Y.Z` já publicada.
5. Informe o título `Gules vX.Y.Z`.
6. Escreva as notas da versão.
7. Publique o release.

Não crie uma nova tag pela interface do GitHub. Utilize a tag que já foi validada e enviada pelo Git.

---

## 10. Atualizar projetos consumidores

No projeto consumidor, atualize a dependência:

```bash
npm install --allow-git=all "git+https://github.com/renribsilva/gules.git#vX.Y.Z"
```

Se o npm bloquear o script `prepare`, aprove a execução:

```bash
npm install-scripts approve gules
```

Essa aprovação deve ser feita no projeto consumidor e permite a execução do script de instalação do pacote.

Confira a instalação:

```bash
npm ls gules
```

O resultado deve apresentar:

- A versão `X.Y.Z`.
- A referência GitHub da dependência.
- O commit correspondente à tag publicada.

Confira também o lockfile:

```bash
grep -A 8 '"node_modules/gules"' package-lock.json
```

O campo `resolved` deve apontar para o commit esperado.

---

## 11. Checklist obrigatório de publicação

Antes de considerar uma release concluída:

- [ ] Branch `main` atualizada.
- [ ] Working tree limpo.
- [ ] Nova versão ainda não utilizada.
- [ ] `package.json` atualizado.
- [ ] `package-lock.json` sincronizado.
- [ ] Typecheck aprovado.
- [ ] Testes aprovados.
- [ ] Build aprovado.
- [ ] Commit de release criado.
- [ ] Commit enviado para `origin/main`.
- [ ] Commit local e remoto idênticos.
- [ ] Tag anotada criada.
- [ ] Tag aponta para o commit correto.
- [ ] `package.json` dentro da tag apresenta a versão correta.
- [ ] Tag enviada sem `--force`.
- [ ] Commit remoto da tag conferido.
- [ ] GitHub Release publicado.
- [ ] Instalação validada em pelo menos um projeto consumidor.

---

## 12. Procedimento para corrigir uma release

Se uma versão já tiver sido publicada com código incorreto:

**Não sobrescreva a tag existente.**

Exemplo:

```text
1.0.4 → publicada incorretamente
```

Corrija o código e publique uma nova versão:

```text
1.0.5 → versão corrigida
```

Atualize os projetos consumidores para a nova versão.

A tag antiga deve permanecer intacta para preservar a rastreabilidade das instalações e dos builds anteriores.
