/**
 * @file src/components/StreamingMarkdown.tsx
 * @description Renders an assistant message with a progressive reveal.
 *
 * `animation` comes from the user's `responseAnimation` preference; anything other than
 * `off` streams the text in at the matching speed. Only the newest assistant message is
 * streamed — history renders instantly.
 */

import { useEffect } from 'react';
import { MarkdownMessage } from './MarkdownMessage';
import { STREAM_SPEEDS, useStreamedText } from '../lib/useStreamedText';
import type { ResponseAnimationMode } from '../features/settings/types';

export function StreamingMarkdown({
  content,
  animation,
  onRevealComplete,
}: {
  content: string;
  animation: ResponseAnimationMode;
  onRevealComplete?: () => void;
}) {
  const enabled = animation !== 'off';
  const speed = animation === 'elegant' ? STREAM_SPEEDS.elegant : STREAM_SPEEDS.agile;
  const { visible, done } = useStreamedText(content, { enabled, ...speed });

  useEffect(() => {
    if (enabled && done) onRevealComplete?.();
  }, [enabled, done, onRevealComplete]);

  return <MarkdownMessage content={visible} />;
}
