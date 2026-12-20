/**
 * Cache com tamanho máximo. Ao ultrapassar o limite, descarta a entrada
 * menos usada recentemente. Evita que um processo de longa duração acumule
 * uma entrada para cada texto distinto que já recebeu.
 */
export class BoundedCache<K, V> {
  private readonly entries = new Map<K, V>();

  constructor(readonly limit: number) {
    if (!Number.isInteger(limit) || limit < 1) {
      throw new RangeError(
        "O limite do cache deve ser um número inteiro maior que zero.",
      );
    }
  }

  get size(): number {
    return this.entries.size;
  }

  get(key: K): V | undefined {
    if (!this.entries.has(key)) {
      return undefined;
    }

    const value = this.entries.get(key) as V;

    // Reinsere a chave para marcá-la como a mais recente.
    this.entries.delete(key);
    this.entries.set(key, value);

    return value;
  }

  set(key: K, value: V): void {
    if (this.entries.has(key)) {
      this.entries.delete(key);
    } else if (this.entries.size >= this.limit) {
      const oldest = this.entries.keys().next().value as K;

      this.entries.delete(oldest);
    }

    this.entries.set(key, value);
  }
}
