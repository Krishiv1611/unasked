"use client";

import { useEffect, useState } from "react";
import { replayEarly } from "@/lib/early";

/**
 * Applies what someone tapped or typed before the page was ready. It waits for one more draw,
 * so a draft saved in this tab is back in its box first and early typing can't replace it.
 */
export function EarlyTaps() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!ready) {
      setReady(true);
      return;
    }
    // This can run in the middle of someone's tap, so let that finish first.
    const later = setTimeout(replayEarly, 0);
    return () => clearTimeout(later);
  }, [ready]);
  return null;
}
