"use client";

import { useLayoutEffect, useRef, useState } from "react";

/**
 * State that survives a reload. Phones often reload a page after a trip to a chat app.
 * It lives in this tab only and goes when the tab is closed. A null key keeps nothing.
 */
export function useTabState<T>(key: string | null, initial: T, valid: (v: unknown) => v is T): [T, (next: T | ((old: T) => T)) => void] {
  const [value, setValue] = useState<T>(initial);
  const loaded = useRef<string | null>(null);

  // The page is built ahead of time without any saved draft, so it is loaded here. This has to be a layout effect:
  // a tap can arrive in the middle of getting ready, and a later load would undo what it did.
  useLayoutEffect(() => {
    if (key === null) return;
    if (loaded.current !== key) {
      loaded.current = key;
      const saved = readTab(key);
      if (valid(saved)) {
        setValue(saved);
        return;
      }
    }
    writeTab(key, value);
  }, [key, value, valid]);

  return [value, setValue];
}

export function readTab(key: string): unknown {
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null; // Blocked or damaged storage: carry on without it.
  }
}

export function writeTab(key: string, value: unknown): void {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private browsing can refuse. The page still works until it is reloaded.
  }
}
