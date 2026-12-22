import { useCallback, useSyncExternalStore } from "react";

const routeSubscribers = new Set<() => void>();
let restoreHistory: (() => void) | undefined;

function subscribeToLocation(notify: () => void) {
  routeSubscribers.add(notify);
  if (routeSubscribers.size === 1) {
    const originalPush = window.history.pushState;
    const originalReplace = window.history.replaceState;
    const changed = () => routeSubscribers.forEach(listener => listener());
    const push: History["pushState"] = function (this: History, ...args) {
      originalPush.apply(this, args);
      changed();
    };
    const replace: History["replaceState"] = function (this: History, ...args) {
      originalReplace.apply(this, args);
      changed();
    };
    window.history.pushState = push;
    window.history.replaceState = replace;
    window.addEventListener("popstate", changed);
    window.addEventListener("hashchange", changed);
    restoreHistory = () => {
      if (window.history.pushState === push) window.history.pushState = originalPush;
      if (window.history.replaceState === replace) window.history.replaceState = originalReplace;
      window.removeEventListener("popstate", changed);
      window.removeEventListener("hashchange", changed);
    };
  }
  return () => {
    routeSubscribers.delete(notify);
    if (!routeSubscribers.size) { restoreHistory?.(); restoreHistory = undefined; }
  };
}

export function usePagePath(useHashLocation: boolean): string {
  const getSnapshot = useCallback(() => window.location.pathname + (useHashLocation ? window.location.hash : ""), [useHashLocation]);
  return useSyncExternalStore(subscribeToLocation, getSnapshot,
    () => "/");
}

// A route can unmount while a request is in flight, then mount again before
// the response arrives. Finish its writes before the new instance reads it.
const pending = new Map<string, Promise<void>>();
export function runPageTask<T>(key: string, work: () => Promise<T>): Promise<T> {
  const task = (pending.get(key) ?? Promise.resolve()).then(work);
  const settled = task.then(() => {}, () => {});
  pending.set(key, settled);
  void settled.then(() => {
    if (pending.get(key) === settled) pending.delete(key);
  });
  return task;
}

export function matchesPage(url: string, pathname: string, origin: string): boolean {
  try {
    const parsed = new URL(url, origin);
    return parsed.origin === origin && parsed.pathname + parsed.hash === pathname;
  } catch {
    return false;
  }
}
