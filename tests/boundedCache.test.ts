import test from "node:test";
import assert from "node:assert/strict";

import { getOfflineData } from "../src/data-loaders";
import { BoundedCache } from "../src/engine/boundedCache";
import findVariations, {
  VARIATIONS_CACHE_LIMIT,
} from "../src/engine/findVariations";

const offlineDataPromise = getOfflineData();

test("BoundedCache", async (t) => {
  await t.test("guarda e devolve valores", () => {
    const cache = new BoundedCache<string, number>(3);

    cache.set("a", 1);

    assert.equal(cache.get("a"), 1);
    assert.equal(cache.get("b"), undefined);
    assert.equal(cache.size, 1);
  });

  await t.test("nunca passa do limite", () => {
    const cache = new BoundedCache<number, number>(3);

    for (let i = 0; i < 100; i++) {
      cache.set(i, i);
    }

    assert.equal(cache.size, 3);
  });

  await t.test("descarta a entrada mais antiga", () => {
    const cache = new BoundedCache<string, number>(2);

    cache.set("a", 1);
    cache.set("b", 2);
    cache.set("c", 3);

    assert.equal(cache.get("a"), undefined);
    assert.equal(cache.get("b"), 2);
    assert.equal(cache.get("c"), 3);
  });

  await t.test("uma consulta renova a entrada", () => {
    const cache = new BoundedCache<string, number>(2);

    cache.set("a", 1);
    cache.set("b", 2);
    cache.get("a"); // "a" passa a ser a mais recente
    cache.set("c", 3);

    assert.equal(cache.get("a"), 1);
    assert.equal(cache.get("b"), undefined);
    assert.equal(cache.get("c"), 3);
  });

  await t.test("regravar uma chave existente não descarta outra", () => {
    const cache = new BoundedCache<string, number>(2);

    cache.set("a", 1);
    cache.set("b", 2);
    cache.set("a", 10);

    assert.equal(cache.size, 2);
    assert.equal(cache.get("a"), 10);
    assert.equal(cache.get("b"), 2);
  });

  await t.test("rejeita limite inválido", () => {
    assert.throws(() => new BoundedCache(0), RangeError);
    assert.throws(() => new BoundedCache(-1), RangeError);
    assert.throws(() => new BoundedCache(1.5), RangeError);
  });
});

test("findVariations: cache limitado", async (t) => {
  const { allVerbs, afixos } = await offlineDataPromise;

  await t.test("repete o mesmo objeto enquanto a entrada está no cache", () => {
    const first = findVariations("abreagir", allVerbs, afixos);

    assert.strictEqual(findVariations("abreagir", allVerbs, afixos), first);
  });

  await t.test(
    "depois de descartada, a entrada é recalculada com o mesmo resultado",
    () => {
      const first = findVariations("re-fazer", allVerbs, afixos);
      const snapshot = structuredClone(first);

      // Entradas distintas em número maior que o limite empurram a primeira para fora.
      for (let i = 0; i < VARIATIONS_CACHE_LIMIT + 10; i++) {
        findVariations(`xyzabc${i}`, allVerbs, afixos);
      }

      const again = findVariations("re-fazer", allVerbs, afixos);

      assert.notStrictEqual(again, first, "a entrada deveria ter sido descartada");
      assert.deepEqual(again, snapshot);
    },
  );
});
