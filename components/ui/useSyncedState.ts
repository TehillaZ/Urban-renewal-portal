"use client";

import { useState } from "react";

/**
 * Local state that starts from a server prop and follows it whenever the server sends new data (router.refresh,
 * live updates). Lets a screen update a list right away after an action and still pick up changes made by others,
 * e.g. a resident who just signed.
 */
export function useSyncedState<T>(value: T) {
  const [state, setState] = useState(value);
  const [source, setSource] = useState(value);
  // Adjusting state while rendering when a prop changes (React's documented pattern, no extra render pass).
  if (source !== value) {
    setSource(value);
    setState(value);
  }
  return [state, setState] as const;
}
