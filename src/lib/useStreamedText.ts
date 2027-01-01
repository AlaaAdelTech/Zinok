/**
 * @file src/lib/useStreamedText.ts
 * @description Progressive text reveal for freshly generated assistant replies.
 *
 * Before this, a reply appeared in one frame after a flat 550 ms timer — nothing about it
 * read as "generated". This hook reveals the text at a controlled rate so the answer lands
 * the way it was produced, and it is driven by the user's `responseAnimation` preference
 * (`off` / `agile` / `elegant`), which used to be a control nothing read.
 */

import { useEffect, useState } from 'react';

export interface StreamSpeed {
  /** Characters revealed per tick. */
  charsPerTick: number;
  /** Milliseconds between ticks. */
  tickMs: number;
}

/** `agile` ≈ 250 chars/s, `elegant` ≈ 77 chars/s. */
export const STREAM_SPEEDS = {
  agile: { charsPerTick: 4, tickMs: 16 },
  elegant: { charsPerTick: 2, tickMs: 26 },
} as const satisfies Record<string, StreamSpeed>;

export interface UseStreamedTextOptions extends Partial<StreamSpeed> {
  /** When false the full text is returned immediately. */
  enabled?: boolean;
}

export interface UseStreamedTextResult {
  visible: string;
  /** True once the whole string has been revealed. */
  done: boolean;
}

export function useStreamedText(
  text: string,
  { enabled = true, charsPerTick = 4, tickMs = 16 }: UseStreamedTextOptions = {}
): UseStreamedTextResult {
  const [count, setCount] = useState(() => (enabled ? 0 : text.length));

  useEffect(() => {
    if (!enabled || text.length === 0) {
      setCount(text.length);
      return;
    }

    setCount(0);
    let revealed = 0;
    const timer = window.setInterval(() => {
      revealed += charsPerTick;
      if (revealed >= text.length) {
        revealed = text.length;
        window.clearInterval(timer);
      }
      setCount(revealed);
    }, tickMs);

    return () => window.clearInterval(timer);
  }, [text, enabled, charsPerTick, tickMs]);

  const clamped = Math.min(count, text.length);
  return { visible: text.slice(0, clamped), done: clamped >= text.length };
}
