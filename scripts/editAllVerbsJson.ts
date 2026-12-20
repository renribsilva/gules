import fs from "node:fs";
import path from "node:path";
import { ni, nw } from "../src/engine/normalizeVerb";
import readTxtLines from "./utils/readTxtLines";
import { filterNonVerbs } from "./utils/filterNonVerbs";
import { pullLibreOfficeWords } from "./utils/pullLibreOfficeWords";
import { buildConjugation } from "../src/engine/buildConjugation";
import { writeDictionaryStamp } from "./utils/dictionaryStamp";

interface AllVerbsEntry {
  verb: string[];
  model: number[];
  ending: string[];
  only_reflexive: boolean[];
  multiple_conj: boolean[];
}

const libreOfficeSourceDir = path.join(process.cwd(), "scripts", "source");
const listsDir = path.join(process.cwd(), "scripts", "lists");
const ptBRPath = path.join(libreOfficeSourceDir, "pt_BR.dic");
const allVerbsPath = path.join(process.cwd(), "src", "data", "allVerbs.json");
const nonVerbsPath = path.join(listsDir, "nonVerb.txt");
const newVerbsPath = path.join(listsDir, "newVerbs.txt");

// USE CUSTOMVERBS PARA EXECUTAR O SCRIPT DE FORMA SELETIVA
const useCustomVerbs = true;
const batchObject = ["gatunhar"];

async function editAllVerbsJson() {
  try {
    console.log("Verificando existência de pt_BR.dic...");

    if (!fs.existsSync(ptBRPath)) {
      console.log("- arquivo não encontrado. Baixando...");

      await pullLibreOfficeWords(
        "https://raw.githubusercontent.com/LibreOffice/dictionaries/refs/heads/master/pt_BR/pt_BR.dic",
        ptBRPath,
      );
    } else {
      console.log("- pt_BR.dic já existe.");
    }

    console.log("Iniciando o processamento...");

    const ptBRWords = await readTxtLines(ptBRPath);

    console.log(`- quantidade de vocábulos encontrados: ${ptBRWords.length}`);
    console.log("Adicionando novos verbos à lista do libreOffice...");

    const newWords = await readTxtLines(newVerbsPath);
    const normNewWords = newWords.map(nw).filter(Boolean);
    const existingWordsSet = new Set(ptBRWords.map(nw));

    const filteredNewWords = normNewWords.filter(
      (verb) => !existingWordsSet.has(verb),
    );

    const notAddedWords = normNewWords.filter((verb) =>
      existingWordsSet.has(verb),
    );

    console.log("- verbos que NÃO serão adicionados:", notAddedWords);

    console.log(
      "- quantidade de novos verbos a serem adicionados:",
      filteredNewWords.length,
    );

    const updatedWords = [...ptBRWords, ...filteredNewWords];
    const addedCount = updatedWords.length - ptBRWords.length;

    console.log("- quantidade de verbos efetivamente acrescidos:", addedCount);
    console.log(
      "- nova quantidade de vocábulos após complementação:",
      updatedWords.length,
    );

    console.log(
      "Filtrando os vocábulos terminados em 'ar', 'er', 'ir' e 'por'...",
    );

    const exceptions = new Set([
      "dar",
      "ir",
      "ler",
      "pôr",
      "rer",
      "rir",
      "ser",
      "ter",
      "ver",
      "vir",
    ]);

    let allVerbs = updatedWords.filter(
      (word) =>
        /(ar|er|ir|por|pôr)$/.test(word) &&
        !/'/.test(word) &&
        (word.length > 3 || exceptions.has(word)),
    );

    const v1 = allVerbs.length;

    console.log(
      `- quantidade de vocábulos terminados em 'ar', 'er', 'ir' e 'por': ${v1}`,
    );

    console.log("Verificando duplicatas entre nonVerb.txt e newVerbs.txt...");

    const nonVerbs = await readTxtLines(nonVerbsPath);
    const normNonVerbs = new Set(nonVerbs.map(nw).filter(Boolean));
    const normNewVerbs = new Set(newWords.map(nw).filter(Boolean));

    const duplicates = Array.from(normNonVerbs).filter((verb) =>
      normNewVerbs.has(verb),
    );

    if (duplicates.length > 0) {
      console.log(
        "- palavras duplicadas entre nonVerb e newVerbs:",
        duplicates,
      );
    } else {
      console.log(
        "- nenhuma palavra duplicada encontrada entre nonVerb e newVerbs",
      );
    }

    console.log("Iniciando a remoção de não verbos da lista...");

    allVerbs = await filterNonVerbs(allVerbs, "nonVerb.txt");
    allVerbs = await filterNonVerbs(allVerbs, "nonCompoundVerb.txt");
    allVerbs = await filterNonVerbs(allVerbs, "nonDiacriticVerb.txt");

    allVerbs.sort((a, b) => a.localeCompare(b));

    const v2 = allVerbs.length;

    console.log(`- quantidade de vocábulos retirados da lista: ${v1 - v2}`);
    console.log(`- quantidade de verbos após retirada de não verbos: ${v2}`);

    const duplicateVerbs: string[] = [];

    allVerbs.forEach((verb, index) => {
      if (allVerbs.indexOf(verb) !== index && !duplicateVerbs.includes(verb)) {
        duplicateVerbs.push(verb);
      }
    });

    if (duplicateVerbs.length > 0) {
      console.log("Verificando duplicidade de verbos...");
      console.log("- verbos duplicados encontrados:", duplicateVerbs);
    } else {
      console.log("Nenhum verbo duplicado encontrado.");
    }

    console.log("Removendo verbos duplicados...");

    const normalizedVerbs = allVerbs.map((verb) => String(nw(verb)));
    const uniqueVerbs = Array.from(new Set(normalizedVerbs));

    const finalVerbs = uniqueVerbs.map(
      (normVerb) => allVerbs[normalizedVerbs.indexOf(normVerb)],
    );

    console.log(
      `- quantidade de verbos após remoção de duplicados: ${finalVerbs.length}`,
    );

    let currentVerbs: Record<string, AllVerbsEntry> = {};

    if (fs.existsSync(allVerbsPath)) {
      const rawData = await fs.promises.readFile(allVerbsPath, "utf8");
      currentVerbs = JSON.parse(rawData);
    }

    console.log("Aplicando as alterações em allVerbs.json...");

    const processVerbsAsync = async (
      verbs: string[],
      existingVerbs: Record<string, AllVerbsEntry>,
    ) => {
      const acc: Record<string, AllVerbsEntry> = { ...existingVerbs };

      // Remove as entradas anteriores dos verbos que serão reprocessados.
      // As demais entradas permanecem intactas.
      for (const verb of verbs) {
        delete acc[ni(verb)];
      }

      const BATCH_SIZE = 10;
      const startTime = Date.now();

      const cache = new Map<
        string,
        Awaited<ReturnType<typeof buildConjugation>>["propOfVerb"]
      >();

      const processBatch = async (batch: string[], startIndex: number) => {
        const batchPromises = batch.map(async (verb) => {
          const normalized = ni(verb);

          if (!acc[normalized]) {
            acc[normalized] = {
              verb: [],
              model: [],
              ending: [],
              only_reflexive: [false],
              multiple_conj: [false],
            };
          }

          if (!acc[normalized].verb.includes(verb)) {
            acc[normalized].verb.push(verb);
          }

          try {
            const input = normalized;
            let verbProps = cache.get(input);

            if (!verbProps) {
              verbProps = (await buildConjugation(input)).propOfVerb;
              cache.set(input, verbProps);
            }

            if (verbProps && typeof verbProps === "object") {
              const matchedTermination = verbProps.termination;

              if (
                matchedTermination &&
                input.endsWith(matchedTermination)
              ) {
                acc[input].ending = [matchedTermination];
              }

              const originalModel = existingVerbs[input]?.model;

              if (originalModel?.length) {
                acc[input].model = originalModel;
              }
            }
          } catch (error) {
            console.error(`Erro ao processar o verbo ${verb}:`, error);
          }
        });

        await Promise.all(batchPromises);

        const processedCount = startIndex + batch.length;
        const progress = Math.floor(
          (processedCount / verbs.length) * 100,
        );

        const elapsedTime = Date.now() - startTime;
        const remainingTime =
          ((elapsedTime / processedCount) * (verbs.length - processedCount)) /
          1000;

        const hours = Math.floor(remainingTime / 3600);
        const minutes = Math.floor((remainingTime % 3600) / 60);

        process.stdout.write(
          `- progresso: ${progress}% | Tempo restante estimado: ${hours}h ${minutes}min\r`,
        );
      };

      for (let i = 0; i < verbs.length; i += BATCH_SIZE) {
        const batch = verbs.slice(i, i + BATCH_SIZE);
        await processBatch(batch, i);
      }

      return acc;
    };

    const verbsToProcess = useCustomVerbs ? batchObject : finalVerbs;

    console.log(
      useCustomVerbs
        ? `Processamento seletivo: ${verbsToProcess.length} verbo(s).`
        : `Processamento completo: ${verbsToProcess.length} verbos.`,
    );

    const result = await processVerbsAsync(verbsToProcess, currentVerbs);

    // Remove entradas que não fazem parte de finalVerbs.
    // const removedVerbs = Object.keys(currentVerbs).filter(
    //   (normalized) => !finalVerbs.some((verb) => ni(verb) === normalized),
    // );
    //
    // removedVerbs.forEach((normalized) => {
    //   delete result[normalized];
    // });

    const sortedResult = Object.keys(result)
      .sort()
      .reduce<Record<string, AllVerbsEntry>>((acc, key) => {
        acc[key] = result[key];
        return acc;
      }, {});

    await fs.promises.writeFile(
      allVerbsPath,
      JSON.stringify(sortedResult, null, 2).replace(
        /\[\s*([\s\S]*?)\s*\]/g,
        (_, content) =>
          `[${content.replace(/\s*,\s*/g, ",").replace(/\n\s*/g, "")}]`,
      ),
    );

    // O carimbo só vale quando todos os verbos foram reprocessados.
    // No modo seletivo (useCustomVerbs), o allVerbs.json não foi
    // regenerado por inteiro a partir do pt_BR.dic.
    if (!useCustomVerbs) {
      console.log(`Carimbo do dicionário: ${writeDictionaryStamp()}`);
    }

    console.log("Atualizando a quantidade de verbos...");
    console.log(`- quantidade de verbos processados: ${verbsToProcess.length}`);

    const ar = Object.keys(result).filter((key) => key.endsWith("ar")).length;
    console.log(`-- terminados em 'ar': ${ar}`);

    const er = Object.keys(result).filter((key) => key.endsWith("er")).length;
    console.log(`-- terminados em 'er': ${er}`);

    const ir = Object.keys(result).filter((key) => key.endsWith("ir")).length;
    console.log(`-- terminados em 'ir': ${ir}`);

    const porCount = Object.keys(result).filter(
      (key) => key.endsWith("por") || key.endsWith("pôr"),
    ).length;

    console.log(`-- terminados em 'por': ${porCount}`);
  } catch (error) {
    console.error("Erro:", error);
  }
}

editAllVerbsJson();
