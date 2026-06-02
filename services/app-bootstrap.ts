/**
 * Sinal de "app pronto" compartilhado entre o bootstrap (AppLockProvider) e a
 * splash animada (AnimatedSplash). Quem resolve o estado inicial chama
 * `markAppReady()`; a splash assina via `subscribeAppReady()` e só então anima
 * a saída. Mantém o gating do bloqueio: a splash some depois do lock resolvido.
 */
let ready = false;
const listeners = new Set<() => void>();

export function markAppReady(): void {
  if (ready) return;
  ready = true;
  listeners.forEach((listener) => listener());
  listeners.clear();
}

export function isAppReady(): boolean {
  return ready;
}

export function subscribeAppReady(callback: () => void): () => void {
  if (ready) {
    callback();
    return () => {};
  }
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}
