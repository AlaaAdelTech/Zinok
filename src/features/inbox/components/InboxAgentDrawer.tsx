/**
 * @file src/features/inbox/components/InboxAgentDrawer.tsx
 * @description Unified "شات الوكيل" workspace combining:
 * - Private general sessions («جلسة عامة») always usable even without selecting a customer conversation
 * - Customer-scoped threads linked to the currently open customer conversation
 * - Live unified tracking feed of every agent reply & delegation ("Agent - <EmployeeName>")
 * - Full history dropdown (search, scope filter: All / General / Customers, category filter, active/archived tabs, recategorize, archive/restore, delete)
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import {
  Activity,
  Archive,
  ArchiveRestore,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  History,
  MessageSquare,
  PanelLeftClose,
  Plus,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { cn } from '../../../utils/cn';
import { useInboxIsArabic } from '../useInboxLocale';
import {
  buildAgentActivityFeed,
  COPILOT_CATEGORIES,
  filterAgentsForMember,
  filterCopilotThreads,
  formatAgentChatLabel,
  formatInboxTime,
  getCopilotCategoryMeta,
  getCopilotThreadScope,
  resolveActiveCopilotThreadForConversation,
  resolveAgentAttribution,
} from '../inboxLogic';
import type {
  AgentMission,
  CopilotThread,
  CopilotThreadCategory,
  CopilotThreadScope,
  InboxAgentConfig,
  InboxConversation,
  InboxCustomer,
  InboxTeamMember,
} from '../types';
import { ChannelBadge } from './InboxPrimitives';
import { DURATION } from '../../../lib/motion';
import { IconButton } from '../../../shared/ui';

type StreamViewMode = 'all' | 'dialogue' | 'tracking';

interface InboxAgentDrawerProps {
  conversation: InboxConversation | null;
  customer: InboxCustomer | null;
  conversations: InboxConversation[];
  customers: InboxCustomer[];
  agents: InboxAgentConfig[];
  teamMembers: InboxTeamMember[];
  currentMemberId?: string | null;
  missions: AgentMission[];
  threads: CopilotThread[];
  activeThreadId: string | null;
  selectedAgentId: string;
  onSelectAgent: (agentId: string) => void;
  onOpenDelegateModal: () => void;
  onOpenAgentsSettings: () => void;
  onSendCopilotPrompt: (
    prompt: string,
    threadId: string | null,
    scope: CopilotThreadScope
  ) => void;
  onInsertDraftToComposer: (content: string) => void;
  onCompleteMission: (missionId: string) => void;
  onCreateThread: (options?: {
    category?: CopilotThreadCategory;
    scope?: CopilotThreadScope;
  }) => void;
  onSelectThread: (threadId: string) => void;
  onUpdateThreadCategory: (threadId: string, category: CopilotThreadCategory) => void;
  onToggleArchiveThread: (threadId: string) => void;
  onDeleteThread: (threadId: string) => void;
  onOpenConversation?: (conversationId: string) => void;
  onCollapseDrawer?: () => void;
  hideHeaderBar?: boolean;
}

const CUSTOMER_QUICK_PROMPTS: Record<'ar' | 'en', string[]> = {
  ar: ['لخص المحادثة', 'اقترح رداً للعميل', 'اعرض بيانات العميل والحقول'],
  en: [
    'Summarise the conversation',
    'Suggest a reply for the customer',
    'Show customer data and fields',
  ],
};

const GENERAL_QUICK_PROMPTS: Record<'ar' | 'en', string[]> = {
  ar: ['ملخص الطلبات والمبيعات', 'اقترح قالب رد احترافي', 'نصائح لإغلاق الصفقة بسرعة'],
  en: [
    'Orders and sales summary',
    'Suggest a professional reply template',
    'Tips to close the deal quickly',
  ],
};

export function InboxAgentDrawer({
  conversation,
  customer,
  conversations,
  customers,
  agents,
  teamMembers,
  currentMemberId,
  missions,
  threads,
  activeThreadId,
  selectedAgentId,
  onSelectAgent,
  onOpenDelegateModal,
  onOpenAgentsSettings,
  onSendCopilotPrompt,
  onInsertDraftToComposer,
  onCompleteMission,
  onCreateThread,
  onSelectThread,
  onUpdateThreadCategory,
  onToggleArchiveThread,
  onDeleteThread,
  onOpenConversation,
  onCollapseDrawer,
  hideHeaderBar,
}: InboxAgentDrawerProps) {
  const isAr = useInboxIsArabic();
  const locale = isAr ? 'ar' : 'en';
  const [draft, setDraft] = useState('');
  const [streamView, setStreamView] = useState<StreamViewMode>('all');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyQuery, setHistoryQuery] = useState('');
  const [historyCategory, setHistoryCategory] = useState<'all' | CopilotThreadCategory>('all');
  const [historyScope, setHistoryScope] = useState<'all' | CopilotThreadScope>('all');
  const [showArchived, setShowArchived] = useState(false);
  const [scopeCurrentConv, setScopeCurrentConv] = useState(false);

  const historyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!historyOpen) return;
    function onOutside(e: MouseEvent) {
      if (historyRef.current && !historyRef.current.contains(e.target as Node)) {
        setHistoryOpen(false);
      }
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [historyOpen]);

  const myAgents = useMemo(
    () => filterAgentsForMember(agents, currentMemberId),
    [agents, currentMemberId]
  );
  const activeAgent = myAgents.find((a) => a.id === selectedAgentId) ?? myAgents[0];
  const attribution = resolveAgentAttribution(activeAgent, teamMembers);
  const agentChatLabel = formatAgentChatLabel(attribution.responsibleMemberName);

  const activeThread = useMemo(
    () =>
      resolveActiveCopilotThreadForConversation(
        threads,
        activeThreadId,
        conversation?.id ?? null
      ),
    [threads, activeThreadId, conversation?.id]
  );

  // Effective composer mode: if activeThread is a general session OR no customer conversation is open, we're in 'general' mode!
  const activeScope: CopilotThreadScope = activeThread
    ? getCopilotThreadScope(activeThread)
    : conversation
      ? 'customer'
      : 'general';

  const filteredHistory = useMemo(
    () =>
      filterCopilotThreads(threads, {
        query: historyQuery,
        category: historyCategory,
        archived: showArchived,
        scope: scopeCurrentConv ? 'customer' : historyScope,
        conversationId: scopeCurrentConv && conversation ? conversation.id : null,
      }),
    [
      threads,
      historyQuery,
      historyCategory,
      historyScope,
      showArchived,
      scopeCurrentConv,
      conversation,
    ]
  );

  const activeCount = useMemo(() => threads.filter((t) => !t.archived).length, [threads]);
  const archivedCount = useMemo(() => threads.filter((t) => t.archived).length, [threads]);

  // Unified live activity tracking feed (all agent replies + delegations across workspace or scoped to open conversation)
  const activityFeed = useMemo(
    () =>
      buildAgentActivityFeed(conversations, customers, missions, teamMembers, {
        conversationId: activeScope === 'customer' && conversation ? conversation.id : null,
      }),
    [conversations, customers, missions, teamMembers, activeScope, conversation]
  );

  const handleSubmit = () => {
    if (!draft.trim()) return;
    const sendScope: CopilotThreadScope =
      activeScope === 'customer' && conversation ? 'customer' : 'general';
    onSendCopilotPrompt(draft.trim(), activeThread?.id ?? null, sendScope);
    setDraft('');
  };

  const handleSwitchMode = (targetScope: CopilotThreadScope) => {
    if (targetScope === 'customer' && !conversation) return;
    if (targetScope === 'general') {
      const existingGeneral = threads
        .filter((t) => !t.archived && getCopilotThreadScope(t) === 'general')
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())[0];
      if (existingGeneral) onSelectThread(existingGeneral.id);
      else onCreateThread({ scope: 'general', category: 'general' });
      return;
    }
    if (conversation) {
      const existingCust = threads
        .filter(
          (t) =>
            !t.archived &&
            getCopilotThreadScope(t) === 'customer' &&
            t.conversationId === conversation.id
        )
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())[0];
      if (existingCust) onSelectThread(existingCust.id);
      else onCreateThread({ scope: 'customer', category: 'support' });
    }
  };

  const activeCategoryMeta = activeThread ? getCopilotCategoryMeta(activeThread.category) : null;
  const quickPrompts =
    activeScope === 'general' ? GENERAL_QUICK_PROMPTS[locale] : CUSTOMER_QUICK_PROMPTS[locale];

  const showDialogue = streamView === 'all' || streamView === 'dialogue';
  const showTracking = streamView === 'all' || streamView === 'tracking';

  return (
    <div className="flex h-full w-full flex-col bg-[var(--surface-sidebar)]/55 text-[var(--ink-primary)]">
      {/* Header with History Dropdown & New Thread */}
      <div
        className={cn(
          'relative flex shrink-0 items-center justify-between gap-1.5 border-b border-[var(--border-hairline)] px-2.5',
          hideHeaderBar ? 'h-9 bg-[var(--surface-card)]/40' : 'h-11'
        )}
        ref={historyRef}
      >
        <div className="flex min-w-0 items-center gap-1.5 text-sm font-semibold text-[var(--ink-primary)]">
          <Bot className="h-3.5 w-3.5 shrink-0 text-[var(--theme-accent)]" />
          <span className="truncate">{hideHeaderBar
                ? isAr
                  ? 'مساعد الوكيل'
                  : 'Agent assistant'
                : isAr
                  ? 'شات الوكيل'
                  : 'Agent chat'}</span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setHistoryOpen((prev) => !prev)}
            title={isAr ? 'المحادثات السابقة والجلسات العامة والأرشيف' : 'Past threads, general sessions and archive'}
            className={cn(
              'inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-xs font-medium transition',
              historyOpen
                ? 'border-[var(--theme-accent)] bg-[var(--theme-accent)]/10 text-[var(--theme-accent)]'
                : 'border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:border-[var(--theme-accent)]/50 hover:text-[var(--ink-primary)]'
            )}
          >
            <History className="h-3.5 w-3.5 shrink-0" />
            <span>{isAr ? 'السجل' : 'History'}</span>
            <ChevronDown
              className={cn('h-3 w-3 transition-transform', historyOpen && 'rotate-180')}
            />
          </button>

          <button
            type="button"
            onClick={() => {
              onCreateThread({
                scope: activeScope === 'customer' && conversation ? 'customer' : 'general',
                category: activeScope === 'customer' ? 'support' : 'general',
              });
              setHistoryOpen(false);
            }}
            title={
              activeScope === 'general'
                ? isAr
                  ? 'جلسة عامة جديدة'
                  : 'New general session'
                : isAr
                  ? 'محادثة عميل جديدة'
                  : 'New customer thread'
            }
            aria-label={isAr ? 'محادثة وكيل جديدة' : 'New agent thread'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>

          {onCollapseDrawer && (
            <button
              type="button"
              onClick={onCollapseDrawer}
              title={isAr ? 'إخفاء شات الوكيل' : 'Hide agent chat'}
              aria-label={isAr ? 'إخفاء شات الوكيل' : 'Hide agent chat'}
              className="hidden h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] lg:inline-flex"
            >
              <PanelLeftClose className="h-3.5 w-3.5 rotate-180" />
            </button>
          )}
        </div>

        {/* Full History Dropdown (Scope + Search + Category Filter + Active/Archived + Archive/Delete) */}
        <AnimatePresence>
          {historyOpen && (
            <m.div
              initial={{ opacity: 0, y: 6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.98 }}
              transition={{ duration: DURATION.fast }}
              className="popover-surface absolute end-2 start-2 top-full z-50 mt-1.5 flex max-h-[460px] flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-2xl"
            >
              <div className="space-y-2 border-b border-[var(--border-hairline)] p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[var(--ink-primary)]">
                    {isAr ? 'سجل محادثات الوكيل' : 'Agent thread history'}
                  </span>
                  <div className="inline-flex rounded-lg bg-[var(--surface-sidebar)] p-0.5 text-2xs">
                    <button
                      type="button"
                      onClick={() => setShowArchived(false)}
                      className={cn(
                        'rounded-md px-2 py-0.5 font-medium transition tabular-nums',
                        !showArchived
                          ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                          : 'text-[var(--ink-muted)]'
                      )}
                    >
                      {isAr ? 'النشطة' : 'Active'} ({activeCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowArchived(true)}
                      className={cn(
                        'rounded-md px-2 py-0.5 font-medium transition tabular-nums',
                        showArchived
                          ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                          : 'text-[var(--ink-muted)]'
                      )}
                    >
                      {isAr ? 'الأرشيف' : 'Archived'} ({archivedCount})
                    </button>
                  </div>
                </div>

                {/* Scope Filter Tabs (All / General Private / Customer-Linked) */}
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--surface-sidebar)] p-0.5 text-2xs">
                  {(
                    [
                      ['all', isAr ? 'الكل' : 'All'],
                      ['general', isAr ? 'جلسات عامة' : 'General'],
                      ['customer', isAr ? 'عملاء' : 'Customers'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setHistoryScope(id);
                        if (id === 'general') setScopeCurrentConv(false);
                      }}
                      className={cn(
                        'rounded-md py-1 font-medium transition',
                        historyScope === id && !scopeCurrentConv
                          ? 'bg-[var(--surface-card)] text-[var(--theme-accent)] shadow-sm'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Quick "+ جلسة عامة جديدة" action inside History */}
                <button
                  type="button"
                  onClick={() => {
                    onCreateThread({ scope: 'general', category: 'general' });
                    setHistoryOpen(false);
                  }}
                  className="flex h-7.5 w-full items-center justify-center gap-1 rounded-lg border border-dashed border-[var(--theme-accent)]/45 bg-[var(--theme-accent)]/6 text-xs font-semibold text-[var(--theme-accent)] hover:bg-[var(--theme-accent)]/12"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{isAr ? 'جلسة عامة جديدة (خاصة بك)' : 'New private general session'}</span>
                </button>

                {/* Search */}
                <div className="relative">
                  <Search className="pointer-events-none absolute start-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-[var(--ink-muted)]" />
                  <input
                    type="text"
                    value={historyQuery}
                    onChange={(e) => setHistoryQuery(e.target.value)}
                    placeholder={isAr ? 'ابحث في محادثات الوكيل...' : 'Search agent threads...'}
                    className="h-8 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] ps-7 pe-2.5 text-xs focus:border-[var(--theme-accent)] focus:bg-[var(--surface-card)] focus:outline-none"
                  />
                </div>

                {/* Category Filter Chips */}
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setHistoryCategory('all')}
                    className={cn(
                      'rounded-md px-2 py-0.5 text-2xs font-medium transition',
                      historyCategory === 'all'
                        ? 'bg-[var(--theme-accent)]/12 text-[var(--theme-accent)]'
                        : 'bg-[var(--surface-sidebar)] text-[var(--ink-secondary)]'
                    )}
                  >
                    {isAr ? 'الكل' : 'All'}
                  </button>
                  {COPILOT_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setHistoryCategory(cat.id)}
                      className={cn(
                        'rounded-md px-2 py-0.5 text-2xs font-medium transition',
                        historyCategory === cat.id
                          ? 'bg-[var(--theme-accent)]/12 text-[var(--theme-accent)]'
                          : 'bg-[var(--surface-sidebar)] text-[var(--ink-secondary)]'
                      )}
                    >
                      {isAr ? cat.labelAr : cat.labelEn}
                    </button>
                  ))}
                </div>

                {conversation && customer && (
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--ink-secondary)]">
                    <input
                      type="checkbox"
                      checked={scopeCurrentConv}
                      onChange={(e) => setScopeCurrentConv(e.target.checked)}
                      className="h-3.5 w-3.5 rounded accent-[var(--theme-accent)]"
                    />
                    <span>
                      {isAr ? 'عرض المحادثات المرتبطة بـ' : 'Show only threads linked to'}{' '}
                      {customer.name}
                    </span>
                  </label>
                )}
              </div>

              {/* Threads List */}
              <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-hairline)]/60 p-1">
                {filteredHistory.length === 0 ? (
                  <div className="p-5 text-center text-xs text-[var(--ink-muted)]">
                    {showArchived
                      ? isAr
                        ? 'لا توجد محادثات مؤرشفة مطابقة.'
                        : 'No matching archived threads.'
                      : isAr
                        ? 'لا توجد محادثات سابقة مطابقة.'
                        : 'No matching past threads.'}
                  </div>
                ) : (
                  filteredHistory.map((th) => {
                    const isSelected = activeThread?.id === th.id;
                    const catMeta = getCopilotCategoryMeta(th.category);
                    const thScope = getCopilotThreadScope(th);
                    return (
                      <div
                        key={th.id}
                        className={cn(
                          'rounded-xl px-2.5 py-2 transition',
                          isSelected ? 'bg-[var(--theme-accent)]/8' : 'hover:bg-[var(--surface-hover)]'
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (th.archived) onToggleArchiveThread(th.id);
                            onSelectThread(th.id);
                            setHistoryOpen(false);
                          }}
                          className="w-full text-start"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="min-w-0 truncate text-sm font-semibold text-[var(--ink-primary)]">
                              {th.title}
                            </span>
                            <span className="shrink-0 whitespace-nowrap text-2xs text-[var(--ink-muted)] tabular-nums">
                              {formatInboxTime(th.updatedAt)}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-2xs text-[var(--ink-muted)]">
                            <span
                              className={cn(
                                'inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 font-medium',
                                thScope === 'general'
                                  ? 'bg-violet-500/12 text-violet-700 dark:text-violet-300'
                                  : 'bg-[var(--theme-accent)]/10 text-[var(--theme-accent)]'
                              )}
                            >
                              {thScope === 'general' ? (
                                <>
                                  <ShieldCheck className="h-2.5 w-2.5" />
                                  <span>{isAr ? 'جلسة عامة' : 'General session'}</span>
                                </>
                              ) : (
                                <>
                                  <MessageSquare className="h-2.5 w-2.5" />
                                  <span>{isAr ? 'عميل' : 'Customer'}</span>
                                </>
                              )}
                            </span>
                            <span
                              className={cn(
                                'rounded px-1.5 py-0.5 font-medium',
                                catMeta.badgeClass
                              )}
                            >
                              {isAr ? catMeta.labelAr : catMeta.labelEn}
                            </span>
                            <span className="tabular-nums">{th.messages.length} {isAr ? 'رسائل' : 'messages'}</span>
                          </div>
                        </button>

                        {/* Quick management actions */}
                        <div className="mt-1.5 flex items-center justify-between gap-1.5 border-t border-[var(--border-hairline)]/40 pt-1.5">
                          <select
                            value={th.category}
                            onChange={(e) =>
                              onUpdateThreadCategory(
                                th.id,
                                e.target.value as CopilotThreadCategory
                              )
                            }
                            aria-label={isAr ? 'تصنيف المحادثة' : 'Thread category'}
                            className="h-6 rounded border border-[var(--border-hairline)] bg-[var(--surface-card)] px-1.5 text-2xs text-[var(--ink-secondary)]"
                          >
                            {COPILOT_CATEGORIES.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.labelAr}
                              </option>
                            ))}
                          </select>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onToggleArchiveThread(th.id)}
                              title={
                                th.archived
                                  ? isAr
                                    ? 'استعادة من الأرشيف'
                                    : 'Restore from archive'
                                  : isAr
                                    ? 'نقل للأرشيف'
                                    : 'Move to archive'
                              }
                              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--surface-active)] hover:text-[var(--ink-primary)]"
                            >
                              {th.archived ? (
                                <ArchiveRestore className="h-3.5 w-3.5" />
                              ) : (
                                <Archive className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <IconButton
                              size="xs"
                              tone="danger"
                              onClick={() => onDeleteThread(th.id)}
                              title={isAr ? 'حذف المحادثة' : 'Delete thread'}
                              label={isAr ? 'حذف المحادثة' : 'Delete thread'}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </IconButton>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </m.div>
          )}
        </AnimatePresence>
      </div>

      {/* Agent Picker + Scope Switcher (General Private vs Customer) + Unified Stream Tabs */}
      <div className="space-y-2 border-b border-[var(--border-hairline)] p-3">
        <div className="flex items-center gap-1.5">
          <select
            value={activeAgent?.id ?? ''}
            onChange={(e) => onSelectAgent(e.target.value)}
            aria-label={isAr ? 'اختيار الوكيل' : 'Choose agent'}
            className="h-8 flex-1 min-w-0 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-sm font-medium text-[var(--ink-primary)] focus:border-[var(--theme-accent)] focus:outline-none"
          >
            {myAgents.map((ag) => (
              <option key={ag.id} value={ag.id}>
                {ag.name} {ag.isDefault ? (isAr ? '(افتراضي)' : '(default)') : ''}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onOpenAgentsSettings}
            aria-label={
              isAr ? 'إدارة أو استضافة وكلاء من مساحتك' : 'Manage or host agents from your workspace'
            }
            title={
              isAr ? 'إنشاء أو استضافة وكلاء من مساحتك' : 'Create or host agents from your workspace'
            }
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)]"
          >
            <Settings2 className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Chat-facing attribution badge preview */}
        {activeAgent && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)]/70 bg-[var(--surface-card)]/80 px-2.5 py-1.5 text-xs text-[var(--ink-secondary)]">
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <UserCheck className="h-3.5 w-3.5 shrink-0 text-[var(--theme-accent)]" />
              <span className="truncate">{isAr ? 'يظهر في الشات:' : 'Appears in chat:'}</span>
            </span>
            <span
              dir="ltr"
              className="shrink-0 rounded bg-[var(--theme-accent)]/10 px-1.5 py-0.5 font-semibold text-[var(--theme-accent)]"
            >
              {agentChatLabel}
            </span>
          </div>
        )}

        {/* Scope Mode Switcher: Private General Session vs Active Customer */}
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-[var(--surface-card)] p-0.5 border border-[var(--border-hairline)]/70 text-xs">
          <button
            type="button"
            onClick={() => handleSwitchMode('general')}
            className={cn(
              'inline-flex items-center justify-center gap-1 rounded-md px-2 py-1 font-semibold transition',
              activeScope === 'general'
                ? 'bg-violet-500/12 text-violet-700 dark:text-violet-300'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            )}
          >
            <ShieldCheck className="h-3 w-3 shrink-0" />
            <span className="truncate">{isAr ? 'جلسة عامة' : 'General session'}</span>
          </button>
          <button
            type="button"
            disabled={!conversation}
            onClick={() => handleSwitchMode('customer')}
            title={
              conversation && customer
                ? `${isAr ? 'نطاق خاص بالعميل' : 'Customer-only scope'}: ${customer.name}`
                : isAr
                  ? 'اختر محادثة عميل لتفعيل هذا النطاق'
                  : 'Pick a customer conversation to enable this scope'
            }
            className={cn(
              'inline-flex items-center justify-center gap-1 rounded-md px-2 py-1 font-semibold transition disabled:opacity-45 disabled:cursor-not-allowed',
              activeScope === 'customer' && conversation
                ? 'bg-[var(--theme-accent)]/12 text-[var(--theme-accent)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            )}
          >
            <MessageSquare className="h-3 w-3 shrink-0" />
            <span className="truncate">{customer ? customer.name : isAr ? 'عميل محدد' : 'Selected customer'}</span>
          </button>
        </div>

        {/* Helpful onboarding guide when only default Zinok Customer is active */}
        {myAgents.length === 1 && (
          <button
            type="button"
            onClick={onOpenAgentsSettings}
            className="flex w-full items-start gap-2 rounded-lg border border-dashed border-[var(--theme-accent)]/35 bg-[var(--theme-accent)]/5 px-2.5 py-1.5 text-start text-2xs text-[var(--ink-secondary)] transition hover:bg-[var(--theme-accent)]/10"
          >
            <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-[var(--theme-accent)]" />
            <span className="leading-snug">
              {isAr ? 'تعمل على الوكيل الافتراضي' : 'You are using the default agent'}{' '}
              <strong className="text-[var(--ink-primary)]">Zinok Customer</strong> —{' '}
              {isAr
                ? 'اضغط هنا لاستضافة وكلاء من مساحتك.'
                : 'click here to host agents from your workspace.'}
            </span>
          </button>
        )}

        {/* Unified Timeline Filter Tabs: All / Dialogue / Agent Tracking */}
        <div className="flex items-center justify-between gap-1 rounded-lg bg-[var(--surface-active)]/60 p-0.5 text-2xs">
          {(
            [
              ['all', isAr ? 'الكل' : 'All', Sparkles],
              ['dialogue', isAr ? 'الحوار' : 'Dialogue', MessageSquare],
              ['tracking', `${isAr ? 'تتبع الوكيل' : 'Agent tracking'} (${activityFeed.length})`, Activity],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setStreamView(id)}
              className={cn(
                'inline-flex flex-1 items-center justify-center gap-1 rounded-md px-1.5 py-1 font-medium transition whitespace-nowrap',
                streamView === id
                  ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              )}
            >
              <Icon className="h-3 w-3 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>

        {/* Active thread title & category indicator */}
        {activeThread && (
          <div className="flex items-center justify-between gap-2 px-0.5 text-2xs text-[var(--ink-muted)]">
            <span className="truncate font-medium text-[var(--ink-secondary)]">
              {activeThread.title}
            </span>
            {activeCategoryMeta && (
              <span
                className={cn(
                  'shrink-0 rounded px-1.5 py-0.5 text-2xs font-medium',
                  activeCategoryMeta.badgeClass
                )}
              >
                {isAr ? activeCategoryMeta.labelAr : activeCategoryMeta.labelEn}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Unified Body: Dialogue + Agent Activity Tracking */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* Tracked Agent Replies & Delegated Missions */}
        {showTracking && (
          <div className="space-y-2">
            {streamView === 'all' && activityFeed.length > 0 && (
              <div className="flex items-center justify-between text-2xs font-semibold text-[var(--ink-muted)]">
                <span className="inline-flex items-center gap-1">
                  <Activity className="h-3 w-3 text-[var(--theme-accent)]" />
                  <span>
                    {activeScope === 'customer' && customer
                      ? `${isAr ? 'تتبع نشاط الوكيل مع' : 'Agent activity with'} ${customer.name}`
                      : isAr
                        ? 'آخر رسائل ومهام الوكيل'
                        : 'Latest agent replies and missions'}
                  </span>
                </span>
                <span className="tabular-nums">{activityFeed.length}</span>
              </div>
            )}

            {activityFeed.length === 0 ? (
              streamView === 'tracking' ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-hairline)] py-8 px-3 text-center text-xs text-[var(--ink-muted)]">
                  <Activity className="mb-2 h-6 w-6 opacity-50" />
                  <span>
                    {isAr
                      ? 'لا توجد ردود أو توكيلات مسجلة للوكيل حتى الآن.'
                      : 'No agent replies or delegations recorded yet.'}
                  </span>
                </div>
              ) : null
            ) : (
              <div className="space-y-1.5">
                {(streamView === 'all' ? activityFeed.slice(0, 3) : activityFeed).map((item) => (
                  <div
                    key={item.id}
                    className={cn(
                      'rounded-xl border p-2.5 text-xs space-y-1.5',
                      item.kind === 'mission'
                        ? 'border-[var(--theme-accent)]/25 bg-[var(--theme-accent)]/5'
                        : 'border-[var(--border-hairline)] bg-[var(--surface-card)]/90'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        {item.kind === 'mission' ? (
                          <Target className="h-3 w-3 shrink-0 text-[var(--theme-accent)]" />
                        ) : (
                          <Bot className="h-3 w-3 shrink-0 text-[var(--theme-accent)]" />
                        )}
                        <span
                          dir="ltr"
                          className="truncate rounded bg-[var(--theme-accent)]/10 px-1.5 py-0.5 text-2xs font-semibold text-[var(--theme-accent)]"
                        >
                          {item.agentChatLabel}
                        </span>
                        <span
                          className={cn(
                            'shrink-0 rounded px-1.5 py-0.5 text-2xs font-medium',
                            item.kind === 'mission' && !item.missionCompleted
                              ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300'
                              : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          )}
                        >
                          {item.statusLabel}
                        </span>
                      </div>
                      <span className="shrink-0 whitespace-nowrap text-2xs text-[var(--ink-muted)] tabular-nums">
                        {formatInboxTime(item.createdAt)}
                      </span>
                    </div>

                    <p className="line-clamp-2 leading-relaxed text-[var(--ink-primary)]">
                      {item.content}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-0.5 text-2xs text-[var(--ink-muted)]">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate font-medium text-[var(--ink-secondary)]">
                          {item.customerName}
                        </span>
                        {item.channel && <ChannelBadge channel={item.channel} subtle />}
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {item.kind === 'mission' && item.missionId && !item.missionCompleted && (
                          <button
                            type="button"
                            onClick={() => onCompleteMission(item.missionId!)}
                            className="inline-flex items-center gap-0.5 text-emerald-700 hover:underline dark:text-emerald-400"
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            <span>{isAr ? 'إنجاز' : 'Complete'}</span>
                          </button>
                        )}
                        {item.conversationId && onOpenConversation && item.conversationId !== conversation?.id && (
                          <button
                            type="button"
                            onClick={() => onOpenConversation(item.conversationId!)}
                            className="inline-flex items-center gap-0.5 font-medium text-[var(--theme-accent)] hover:underline"
                          >
                            <span>{isAr ? 'فتح' : 'Open'}</span>
                            <ArrowUpRight className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                {streamView === 'all' && activityFeed.length > 3 && (
                  <button
                    type="button"
                    onClick={() => setStreamView('tracking')}
                    className="w-full rounded-lg border border-dashed border-[var(--border-hairline)] py-1 text-2xs font-medium text-[var(--ink-secondary)] hover:border-[var(--theme-accent)]/45 hover:text-[var(--theme-accent)]"
                  >
                    {isAr ? 'عرض كل نشاط الوكيل' : 'Show all agent activity'} ({activityFeed.length})
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Direct User <-> Agent Dialogue */}
        {showDialogue && (
          <div className="space-y-2.5">
            {streamView === 'all' && (
              <div className="flex items-center justify-between border-t border-[var(--border-hairline)]/50 pt-2 text-2xs font-semibold text-[var(--ink-muted)]">
                <span className="inline-flex items-center gap-1">
                  {activeScope === 'general' ? (
                    <>
                      <ShieldCheck className="h-3 w-3 text-violet-600 dark:text-violet-400" />
                      <span>
                        {isAr
                          ? 'جلسة عامة خاصة بينك وبين الوكيل'
                          : 'Private general session between you and the agent'}
                      </span>
                    </>
                  ) : (
                    <>
                      <MessageSquare className="h-3 w-3 text-[var(--theme-accent)]" />
                      <span>
                        {isAr ? 'حوار الوكيل حول' : 'Agent dialogue about'}{' '}
                        {customer?.name ?? (isAr ? 'العميل' : 'the customer')}
                      </span>
                    </>
                  )}
                </span>
              </div>
            )}

            {!activeThread || activeThread.messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-hairline)] py-5 px-3 text-center">
                <Bot className="mb-2 h-7 w-7 text-[var(--ink-muted)]/60" strokeWidth={1.6} />
                <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                  {activeScope === 'general'
                    ? isAr
                      ? 'مساحة نقاش عامة خاصة بك مع الوكيل للعصف الذهني، كتابة القوالب، أو مراجعة الأداء دون الارتباط بعميل محدد.'
                      : 'A private space between you and the agent for brainstorming, drafting templates or reviewing performance — not tied to any customer.'
                    : isAr
                      ? 'تحدث مع الوكيل حول هذه المحادثة — تُحفظ كل اقتراحاتك في «السجل» ولا تُرسل للعميل تلقائياً.'
                      : 'Talk to the agent about this conversation — every suggestion is kept in History and never sent to the customer automatically.'}
                </p>
                <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                  {quickPrompts.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() =>
                        onSendCopilotPrompt(
                          q,
                          activeThread?.id ?? null,
                          activeScope === 'customer' && conversation ? 'customer' : 'general'
                        )
                      }
                      className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)]"
                    >
                      {q}
                    </button>
                  ))}
                  {conversation && (
                    <button
                      type="button"
                      onClick={onOpenDelegateModal}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--theme-accent)]/35 bg-[var(--theme-accent)]/8 px-2.5 py-1 text-xs font-medium text-[var(--theme-accent)] transition hover:bg-[var(--theme-accent)]/15"
                    >
                      <Target className="h-3 w-3" />
                      <span>{isAr ? 'توكيل بمهمة' : 'Delegate a task'}</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {activeThread.messages.map((m) => (
                  <div
                    key={m.id}
                    className={cn(
                      'rounded-xl p-2.5 text-sm leading-relaxed',
                      m.role === 'user'
                        ? 'bg-[var(--surface-active)] text-[var(--ink-primary)] ms-5'
                        : 'border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-primary)] me-2'
                    )}
                  >
                    {m.role === 'assistant' && (
                      <div className="mb-1 flex items-center justify-between gap-2 text-2xs font-semibold text-[var(--theme-accent)]">
                        <span className="inline-flex items-center gap-1">
                          <Sparkles className="h-3 w-3" />
                          <span>{m.agentName ?? activeAgent?.name ?? 'Zinok Customer'}</span>
                        </span>
                        <span className="font-normal text-2xs text-[var(--ink-muted)] tabular-nums">
                          {formatInboxTime(m.createdAt)}
                        </span>
                      </div>
                    )}
                    <div className="whitespace-pre-wrap">{m.content}</div>
                    {m.role === 'assistant' && conversation && (
                      <button
                        type="button"
                        onClick={() => onInsertDraftToComposer(m.content)}
                        className="mt-2 inline-flex items-center gap-1 rounded-md bg-[var(--theme-accent)]/10 px-2 py-1 text-2xs font-semibold text-[var(--theme-accent)] hover:bg-[var(--theme-accent)]/20"
                      >
                        <Send className="h-2.5 w-2.5" />
                        <span>
                          {isAr ? 'إدراج في صندوق الرد (للمراجعة)' : 'Insert into reply box (for review)'}
                        </span>
                      </button>
                    )}
                  </div>
                ))}

                {/* Compact quick chips below messages */}
                <div className="flex flex-wrap gap-1 pt-1">
                  {quickPrompts.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() =>
                        onSendCopilotPrompt(
                          q,
                          activeThread.id,
                          activeScope === 'customer' && conversation ? 'customer' : 'general'
                        )
                      }
                      className="rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 py-1 text-2xs text-[var(--ink-secondary)] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)]"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Composer — ALWAYS enabled (works in private general sessions too!) */}
      <div className="shrink-0 border-t border-[var(--border-hairline)] p-2.5">
        <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 py-1.5">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSubmit();
            }}
            placeholder={
              activeScope === 'general'
                ? isAr
                  ? 'ناقش الوكيل في جلسة عامة خاصة...'
                  : 'Discuss with the agent in a private general session...'
                : isAr
                  ? 'تحدث مع الوكيل أو وجّهه لصياغة رد...'
                  : 'Talk to the agent, or direct it to draft a reply...'
            }
            className="min-w-0 flex-1 bg-transparent text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!draft.trim()}
            aria-label={isAr ? 'إرسال للوكيل' : 'Send to agent'}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--theme-accent)] text-white transition hover:bg-[var(--theme-accent-hover)] disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
