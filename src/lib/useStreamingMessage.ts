/**
 * @file src/lib/useStreamingMessage.ts
 * @description Decides which assistant message should be streamed in.
 *
 * Only a message that appears *after* mount is streamed. Persisted history — which is
 * rehydrated on every page load — must render instantly, otherwise reopening a conversation
 * would replay every answer.
 */

import { useCallback, useEffect, useRef, useState } from 'react';

interface StreamableMessage {
  id: string;
  role: string;
}

export function useStreamingMessage<T extends StreamableMessage>(
  messages: readonly T[]
): { streamingId: string | null; clearStreaming: () => void } {
  const seen = useRef<Set<string>>(new Set());
  const initialised = useRef(false);
  const [streamingId, setStreamingId] = useState<string | null>(null);

  useEffect(() => {
    if (!initialised.current) {
      initialised.current = true;
      for (const message of messages) seen.current.add(message.id);
      return;
    }

    const last = messages[messages.length - 1];
    const isNew = Boolean(last && !seen.current.has(last.id));
    for (const message of messages) seen.current.add(message.id);

    if (isNew && last && last.role === 'assistant') {
      setStreamingId(last.id);
    }
  }, [messages]);

  const clearStreaming = useCallback(() => setStreamingId(null), []);

  return { streamingId, clearStreaming };
}
