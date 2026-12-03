let forceAll = false;
const listeners = new Set();

export function isDeferredForceActive() {
  return forceAll;
}

export function subscribeDeferredActivation(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function activateAllDeferredSections() {
  if (forceAll) return;
  forceAll = true;
  listeners.forEach((fn) => fn());
  listeners.clear();
}
