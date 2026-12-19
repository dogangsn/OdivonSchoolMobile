/**
 * Angular'ın signal()/computed() API'sinin küçük bir karşılığı. Web'den
 * kopyalanan oyun mantığı (games/interactive-round.ts) bunu kullanır; React
 * tarafında değişiklikleri izlemek için subscribe() eklenir (useSignal kancası).
 */
type Listener = () => void;

export interface WritableSignal<T> {
  (): T;
  set(value: T): void;
  update(fn: (value: T) => T): void;
  subscribe(listener: Listener): () => void;
}

export interface Signal<T> {
  (): T;
}

export function signal<T>(initial: T): WritableSignal<T> {
  let value = initial;
  const listeners = new Set<Listener>();
  const read = (() => value) as WritableSignal<T>;
  read.set = (next: T) => {
    if (Object.is(next, value)) return;
    value = next;
    listeners.forEach((l) => l());
  };
  read.update = (fn) => read.set(fn(value));
  read.subscribe = (l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  };
  return read;
}

/** Her okumada yeniden hesaplanır (oyun mantığında değerler küçük). */
export function computed<T>(fn: () => T): Signal<T> {
  return () => fn();
}
