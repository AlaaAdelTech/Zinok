import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, RefreshCw, Copy, Check, ChevronsUpDown, Search, X } from 'lucide-react';
import { DEFAULT_MODELS } from '../data/seedData';
import { useWorkspaceStore, useIsGenerating } from '../store/useWorkspaceStore';
import {
  buildPersonalizedGreeting,
  resolveEffectiveLocale,
} from '../features/onboarding/onboardingLogic';
import { ZinokLogo } from './BrandMarks';
import { ComposerCard } from './ComposerCard';
import { HomeWidgets } from './HomeWidgets';
import { StreamingMarkdown } from './StreamingMarkdown';
import { ThinkingIndicator } from './ThinkingIndicator';
import { cn } from '../utils/cn';
import { DURATION, EASE } from '../lib/motion';
import { useStreamingMessage } from '../lib/useStreamingMessage';

/**
 * Primary Home view (03-home/00-home-overview):
 * (1) Interactive agent selector lockup above greeting,
 * greeting + Zinok mascot speech bubble, and central ComposerCard.
 */
export function HomeView() {
  const isGenerating = useIsGenerating();
  const {
    agents,
    activeAgentId,
    conversations,
    activeConversationId,
    settings,
    homeLayout,
    authUser,
    preferredLanguage,
    selectAgent,
    setModal,
    startNewChat,
    regenerateLastReply,
  } = useWorkspaceStore();

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [agentMenuOpen, setAgentMenuOpen] = useState(false);
  const [agentSearch, setAgentSearch] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const agentPickerRef = useRef<HTMLDivElement>(null);
  const agentSearchInputRef = useRef<HTMLInputElement>(null);

  const activeAgent = agents.find((a) => a.id === activeAgentId) ?? agents[0];
  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) ?? null;
  const responseAnimation = useWorkspaceStore(
    (state) => state.settingsExtended.appearance.responseAnimation
  );
  const { streamingId, clearStreaming } = useStreamingMessage(
    activeConversation?.messages ?? []
  );

  const effectiveLocale = resolveEffectiveLocale(
    preferredLanguage,
    typeof navigator !== 'undefined' ? navigator.language : 'ar'
  );
  const isAr = effectiveLocale === 'ar';
  const displayName = authUser?.displayName || settings.displayName;
  const greeting = buildPersonalizedGreeting(
    new Date().getHours(),
    displayName,
    effectiveLocale
  );

  useEffect(() => {
    if (activeConversation) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeConversation?.messages.length, isGenerating]);

  useEffect(() => {
    if (!agentMenuOpen) {
      setAgentSearch('');
      return;
    }
    const timer = window.setTimeout(() => {
      agentSearchInputRef.current?.focus();
    }, 30);
    function onOutside(e: MouseEvent) {
      if (agentPickerRef.current && !agentPickerRef.current.contains(e.target as Node)) {
        setAgentMenuOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setAgentMenuOpen(false);
    }
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [agentMenuOpen]);

  const filteredAgents = agents.filter((agent) => {
    const q = agentSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      agent.name.toLowerCase().includes(q) ||
      agent.role.toLowerCase().includes(q)
    );
  });

  const handleCopyMessage = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  // Active Conversation Thread View
  if (activeConversation) {
    const modelLabel =
      DEFAULT_MODELS.find((m) => m.id === activeConversation.modelId)?.label ??
      activeConversation.modelId;

    return (
      <div dir={isAr ? 'rtl' : 'ltr'} className="flex h-full flex-col">
        {/* Minimal Conversation Header */}
        <header className="flex items-center justify-between gap-4 border-b border-[var(--border-hairline)] pr-14 pl-4 py-3 sm:pr-14 sm:pl-6 lg:pr-8 lg:pl-14">
          <div className="flex min-w-0 items-center gap-2.5">
            <ZinokLogo color={activeAgent.color} size="xs" animated />
            <h1 className="truncate font-display text-lg font-semibold text-[var(--ink-primary)]">
              {activeConversation.title}
            </h1>
            <span className="hidden text-sm text-[var(--ink-muted)] sm:inline" aria-hidden="true">
              ·
            </span>
            <span dir="ltr" className="hidden font-mono text-xs text-[var(--ink-muted)] sm:inline">
              {modelLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={startNewChat}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[var(--surface-active)] px-3 text-sm font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{isAr ? 'محادثة جديدة' : 'New chat'}</span>
          </button>
        </header>

        {/* Scrollable Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
          <div className="density-stack mx-auto max-w-[740px] space-y-6">
            <AnimatePresence initial={false}>
              {activeConversation.messages.map((msg, idx) => {
                const isUser = msg.role === 'user';
                const isLastAssistant =
                  !isUser && idx === activeConversation.messages.length - 1;
                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: DURATION.base }}
                    className={isUser ? 'flex justify-start' : 'flex items-start gap-3'}
                  >
                    {!isUser && (
                      <ZinokLogo color={activeAgent.color} size="sm" animated className="mt-0.5" />
                    )}

                    <div
                      className={
                        isUser
                          ? 'max-w-[85%] rounded-2xl bg-[var(--surface-active)] px-4 py-3 text-lg leading-relaxed text-[var(--ink-primary)]'
                          : 'min-w-0 flex-1'
                      }
                    >
                      {isUser ? (
                        <div>
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                          {msg.attachments && msg.attachments.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1.5 text-xs text-[var(--ink-muted)]">
                              {msg.attachments.map((att) => (
                                <span key={att.id}>
                                  {isAr ? `مرفق: ${att.name}` : `Attachment: ${att.name}`}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div>
                          <div className="mb-1 flex items-center gap-2 text-sm text-[var(--ink-muted)]">
                            <span className="font-semibold text-[var(--ink-primary)]">
                              {activeAgent.name}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span dir="ltr" className="font-mono text-xs">
                              {msg.modelId}
                            </span>
                          </div>
                          <StreamingMarkdown
                            content={msg.content}
                            animation={msg.id === streamingId ? responseAnimation : 'off'}
                            onRevealComplete={clearStreaming}
                          />
                          <div className="mt-2 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleCopyMessage(msg.id, msg.content)}
                              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                            >
                              {copiedId === msg.id ? (
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                              <span>
                                {copiedId === msg.id
                                  ? isAr
                                    ? 'تم النسخ'
                                    : 'Copied'
                                  : isAr
                                    ? 'نسخ'
                                    : 'Copy'}
                              </span>
                            </button>
                            {isLastAssistant && !isGenerating && (
                              <button
                                type="button"
                                onClick={regenerateLastReply}
                                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                              >
                                <RefreshCw className="h-3 w-3" />
                                <span>{isAr ? 'إعادة التوليد' : 'Regenerate'}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>

            {isGenerating && (
              <div className="flex items-center gap-3">
                <ZinokLogo color={activeAgent.color} size="sm" animated />
                <ThinkingIndicator
                  label={isAr ? 'جارٍ إعداد الإجابة' : 'Preparing response'}
                />
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        </div>

        {/* Sticky Bottom Composer */}
        <div className="px-4 pb-5 pt-2 sm:px-8">
          <div className="mx-auto max-w-[740px]">
            <ComposerCard compact />
          </div>
        </div>
      </div>
    );
  }

  const greetingHintText =
    activeAgent.isDefault && !isAr
      ? 'What would you like to work on?'
      : activeAgent.greetingHint;

  // Calm Centered Hero View (03-home/00-home-overview)
  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="flex h-full flex-col items-center overflow-y-auto px-4 py-12 sm:px-8"
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: DURATION.slower, ease: EASE.decelerate }}
        className="my-auto w-full max-w-[740px]"
      >
        {/* Greeting + Mascot Row positioned directly above the Composer */}
        <div className="relative flex items-end justify-between gap-4 px-1">
          {/* Start side: (1) Interactive Agent Selector + Greeting headline */}
          <div className="pb-3.5 text-start">
            <div
              className={cn(
                'relative mb-1.5 inline-block',
                agentMenuOpen ? 'z-30' : 'z-10'
              )}
              ref={agentPickerRef}
            >
              <button
                type="button"
                onClick={() => setAgentMenuOpen((open) => !open)}
                aria-expanded={agentMenuOpen}
                aria-haspopup="dialog"
                aria-label={isAr ? 'تبديل الوكيل الحالي' : 'Switch active agent'}
                className={cn(
                  'inline-flex items-center gap-2 rounded-lg px-1.5 py-1 -ms-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent)]/40',
                  agentMenuOpen
                    ? 'bg-[var(--surface-hover)]'
                    : 'hover:bg-[var(--surface-hover)]'
                )}
              >
                <ZinokLogo color={activeAgent.color} size="xs" animated />
                <span className="font-display text-md font-semibold text-[var(--ink-primary)]">
                  {activeAgent.name}
                </span>
                <ChevronsUpDown
                  className="h-3.5 w-3.5 text-[var(--ink-muted)]"
                  strokeWidth={1.8}
                />
              </button>

              <AnimatePresence>
                {agentMenuOpen && (
                  <motion.div
                    role="dialog"
                    aria-label={isAr ? 'قائمة الوكلاء' : 'Agents list'}
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: DURATION.fast }}
                    className="popover-surface absolute top-10 start-0 z-50 w-[276px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl"
                  >
                    {/* Search agent input */}
                    <div className="flex items-center gap-2 border-b border-[var(--border-hairline)] px-3 py-2.5">
                      <Search
                        className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]"
                        strokeWidth={1.9}
                      />
                      <input
                        ref={agentSearchInputRef}
                        type="text"
                        value={agentSearch}
                        onChange={(e) => setAgentSearch(e.target.value)}
                        placeholder={isAr ? 'ابحث عن وكيل...' : 'Search agent...'}
                        aria-label={isAr ? 'بحث في الوكلاء' : 'Search agent'}
                        className="w-full bg-transparent text-md text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                      />
                      {agentSearch && (
                        <button
                          type="button"
                          onClick={() => setAgentSearch('')}
                          aria-label={isAr ? 'مسح البحث' : 'Clear search'}
                          className="rounded p-0.5 text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>

                    {/* Filtered agent rows */}
                    <div className="max-h-[240px] overflow-y-auto p-1.5 space-y-0.5">
                      {filteredAgents.length === 0 ? (
                        <div className="px-2.5 py-5 text-center text-sm text-[var(--ink-muted)]">
                          {isAr ? 'لا يوجد وكلاء مطابقون' : 'No matching agents'}
                        </div>
                      ) : (
                        filteredAgents.map((agent) => {
                          const isSelected = agent.id === activeAgent.id;
                          return (
                            <button
                              key={agent.id}
                              type="button"
                              onClick={() => {
                                selectAgent(agent.id);
                                setAgentMenuOpen(false);
                              }}
                              aria-pressed={isSelected}
                              className={cn(
                                'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-start text-md transition-colors',
                                isSelected
                                  ? 'bg-[var(--surface-active)] font-semibold text-[var(--ink-primary)]'
                                  : 'font-normal text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]'
                              )}
                            >
                              <span className="flex min-w-0 items-center gap-2.5">
                                <ZinokLogo color={agent.color} size="xs" />
                                <span className="truncate">{agent.name}</span>
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>

                    <div className="border-t border-[var(--border-hairline)] p-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setAgentMenuOpen(false);
                          setModal('addAgent', true);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-start text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{isAr ? 'إضافة وكيل' : 'Add agent'}</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <h1 className="font-display text-3xl sm:text-3xl font-semibold leading-tight tracking-[-0.015em] text-[var(--ink-primary)]">
              {greeting}
            </h1>
          </div>

          {/* End side: Speech bubble + peeking Zinok mascot behind composer card */}
          {homeLayout.portraitDecoration && (
            <div className="relative z-0 flex items-end gap-3">
              {settings.showMascotBubble && (
                <motion.div
                  initial={{ opacity: 0, x: isAr ? -8 : 8, scale: 0.96 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  transition={{ duration: DURATION.slower, delay: 0.1 }}
                  className="mb-9 hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 py-2 text-sm text-[var(--ink-secondary)] shadow-elevation-2 sm:block whitespace-nowrap"
                >
                  {greetingHintText}
                </motion.div>
              )}

              <div className="-mb-[34px]">
                <ZinokLogo color={activeAgent.color} size="hero" animated />
              </div>
            </div>
          )}
        </div>

        {/* Central Composer Card */}
        <ComposerCard />

        {/* Optional Customize Home Widgets */}
        <HomeWidgets isAr={isAr} />
      </motion.div>
    </div>
  );
}
