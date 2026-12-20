# Processo de Release

Este documento descreve como gerar uma nova versão do Gules e disponibilizá-la pelo GitHub para consumo em outros projetos.

O pacote é distribuído diretamente pelo GitHub, utilizando tags Git. **Não utilizar `npm publish`.**

## 1. Preparar a versão

No repositório `gules`, confira o estado atual:

```bash
git status
git log -1 --oneline
```

Atualize a versão no `package.json`:

```bash
npm pkg set version=X.Y.Z
```

Atualize o `package-lock.json`:

```bash
npm install --package-lock-only --ignore-scripts
```

Confira se os dois arquivos apresentam a mesma versão:

```bash
grep '"version"' package.json package-lock.json
```

## 2. Validar o projeto

Execute os testes e verificações:

```bash
npm run typecheck
npm test
npm run build
```

Confira se a documentação está atualizada e se as alterações estão prontas para publicação.

## 3. Registrar a versão no Git

Adicione os arquivos e crie o commit:

```bash
git add package.json package-lock.json README.md
git commit -m "chore: release X.Y.Z"
```

Envie o commit:

```bash
git push origin main
```

## 4. Criar a tag

Crie uma tag anotada:

```bash
git tag -a vX.Y.Z -m "Release X.Y.Z"
```

Envie a tag ao GitHub:

```bash
git push origin vX.Y.Z --force
```

## 5. Criar o GitHub Release

No GitHub:

1. Acesse o repositório `renribsilva/gules`.
2. Entre em **Releases**.
3. Clique em **Draft a new release**.
4. Selecione a tag `vX.Y.Z`.
5. Informe o título `Gules vX.Y.Z`.
6. Escreva as notas da versão.
7. Publique o release.

## 6. Atualizar projetos consumidores

No projeto que utiliza o Gules, atualize a dependência no `package.json`:

```json
"gules": "git+https://github.com/renribsilva/gules.git#vX.Y.Z"
```

Instale a nova versão:

```bash
npm install --allow-git=all
```

Confira a versão instalada:

```bash
npm ls gules
```

O resultado deve apresentar a versão e o commit correspondentes à nova release.

Se o npm bloquear o script `prepare` do Gules, aprove sua execução:

```bash
npm install-scripts approve gules
```

Depois, execute novamente a instalação, se necessário.

## 7. Conferência final

Verifique se a tag aponta para o commit correto:

```bash
git ls-remote https://github.com/renribsilva/gules.git 'refs/tags/vX.Y.Z*'
```

Para tags anotadas, a referência `^{}` representa o commit real.

Confirme também que:

- [ ] O `package.json` contém a versão correta.
- [ ] O `package-lock.json` está sincronizado.
- [ ] Os testes e o build passaram.
- [ ] O commit foi enviado para `main`.
- [ ] A tag foi enviada ao GitHub.
- [ ] O GitHub Release foi publicado.
- [ ] Os projetos consumidores foram atualizados.

---

**Importante:** nunca reutilize uma tag existente para outra versão. Cada release deve ter uma nova tag e apontar para um commit definitivo.
