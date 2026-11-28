import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** False during server rendering, true once the page is interactive. */
export function useHydrated(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
