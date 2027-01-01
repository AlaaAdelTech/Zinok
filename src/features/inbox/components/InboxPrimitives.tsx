/**
 * @file src/features/inbox/components/InboxPrimitives.tsx
 * @description Shared UI primitives for the Omnichannel Inbox module:
 * channel badges, status/priority pills, avatars, modal shell, and the required
 * AI agent attribution badge showing "إجنت" + agent name + responsible employee name.
 */

import type { ReactNode } from 'react';
import {
  Bot,
  Globe,
  Instagram,
  Mail,
  MessageCircle,
  Send,
} from 'lucide-react';
import { cn } from '../../../utils/cn';
import { useWorkspaceStore } from '../../../store/useWorkspaceStore';
import { resolveEffectiveLocale } from '../../onboarding/onboardingLogic';
import {
  CONVERSATION_STATUS_META,
  getChannelMeta,
} from '../inboxLogic';
import type { ConversationStatus, InboxChannelId } from '../types';
import { Avatar } from '../../../shared/ui/Avatar';
import { Modal } from '../../../shared/ui/Modal';

export function ChannelIcon({
  channel,
  className = 'h-3.5 w-3.5',
}: {
  channel: InboxChannelId;
  className?: string;
}) {
  switch (channel) {
    case 'whatsapp':
      return <MessageCircle className={className} style={{ color: '#16a34a' }} />;
    case 'instagram':
      return <Instagram className={className} style={{ color: '#e1306c' }} />;
    case 'telegram':
      return <Send className={className} style={{ color: '#0088cc' }} />;
    case 'email':
      return <Mail className={className} style={{ color: '#6366f1' }} />;
    case 'webchat':
    default:
      return <Globe className={className} style={{ color: 'var(--theme-accent)' }} />;
  }
}

/**
 * The inbox module is fully bilingual; every label it renders follows the workspace locale
 * rather than being hardcoded Arabic.
 */
function useInboxLocale(): 'ar' | 'en' {
  return useWorkspaceStore((state) =>
    resolveEffectiveLocale(
      state.preferredLanguage,
      typeof navigator !== 'undefined' ? navigator.language : 'ar'
    )
  );
}

export function ChannelBadge({
  channel,
  subtle = false,
}: {
  channel: InboxChannelId;
  subtle?: boolean;
}) {
  const locale = useInboxLocale();
  const meta = getChannelMeta(channel);
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md text-xs font-medium whitespace-nowrap',
        subtle ? 'text-[var(--ink-secondary)]' : cn('px-2 py-0.5', meta.bgClass, meta.textClass)
      )}
    >
      <ChannelIcon channel={channel} className="h-3 w-3 shrink-0" />
      <span>{locale === 'ar' ? meta.labelAr : meta.labelEn}</span>
    </span>
  );
}

export function StatusDotLabel({ status }: { status: ConversationStatus }) {
  const locale = useInboxLocale();
  const meta = CONVERSATION_STATUS_META[status];
  return (
    <span className={cn('inline-flex items-center gap-1 text-xs font-medium', meta.textClass)}>
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0"
        style={{ backgroundColor: meta.dotColor }}
      />
      <span>{locale === 'ar' ? meta.labelAr : meta.labelEn}</span>
    </span>
  );
}

/**
 * Customer avatar. Thin wrapper over the shared `<Avatar>` primitive — it only adds the
 * channel badge, which is inbox-specific.
 */
export function CustomerAvatar({
  name,
  color,
  size = 'md',
  avatarUrl,
  sourceChannel,
  showChannelBadge = false,
}: {
  name: string;
  /** Explicit brand colour. When omitted the tone is derived from the name. */
  color?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  avatarUrl?: string | null;
  sourceChannel?: InboxChannelId | null;
  showChannelBadge?: boolean;
}) {
  const locale = useInboxLocale();
  const channelLabel = sourceChannel
    ? locale === 'ar'
      ? getChannelMeta(sourceChannel).labelAr
      : getChannelMeta(sourceChannel).labelEn
    : '';
  const badgeTitle = sourceChannel
    ? locale === 'ar'
      ? `صورة مسحوبة تلقائياً من ${channelLabel}`
      : `Avatar pulled automatically from ${channelLabel}`
    : undefined;

  return (
    <Avatar
      name={name}
      src={avatarUrl}
      color={color}
      size={size}
      title={badgeTitle ?? name}
      badge={
        showChannelBadge && sourceChannel && size !== 'xs' ? (
          <span
            className="inline-flex h-4 w-4 items-center justify-center"
            aria-label={badgeTitle}
          >
            <ChannelIcon channel={sourceChannel} className="h-2.5 w-2.5" />
          </span>
        ) : undefined
      }
    />
  );
}

/**
 * Required badge rendered inside chat whenever an AI agent sends a customer reply.
 * Strictly displays English "Agent - <EmployeeName>" without exposing the internal agent name.
 */
export function AgentAttributionBadge({
  responsibleMemberName,
}: {
  responsibleMemberName: string;
}) {
  const cleanName = responsibleMemberName.trim() || 'Team';
  return (
    <div className="mb-1 inline-flex items-center gap-1.5 text-xs">
      <span
        dir="ltr"
        className="inline-flex items-center gap-1 rounded-md bg-[var(--theme-accent)]/12 px-2 py-0.5 font-semibold text-[var(--theme-accent)]"
      >
        <Bot className="h-3 w-3 shrink-0" />
        <span>Agent - {cleanName}</span>
      </span>
    </div>
  );
}

/**
 * Inbox modal shell. Thin wrapper over the shared `<Modal>`; the inbox only adds the
 * document direction, which follows the workspace locale rather than the browser.
 */
export function InboxModalShell({
  open,
  title,
  description,
  onClose,
  maxWidth = 'max-w-lg',
  children,
}: {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  maxWidth?: string;
  children: ReactNode;
}) {
  const locale = useInboxLocale();
  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      maxWidth={maxWidth}
      closeLabel={locale === 'ar' ? 'إغلاق' : 'Close'}
    >
      <div dir={dir}>{children}</div>
    </Modal>
  );
}
