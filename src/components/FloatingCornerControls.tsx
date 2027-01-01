import { useState, useRef, useEffect } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import {
  SlidersHorizontal,
  Menu,
  Sun,
  Moon,
  Settings,
} from 'lucide-react';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { resolveEffectiveLocale } from '../features/onboarding/onboardingLogic';
import { cn } from '../utils/cn';
import { DURATION } from '../lib/motion';

export function FloatingCornerControls() {
  const {
    activeView,
    settings,
    preferredLanguage,
    isCustomizeHomeOpen,
    updateSettings,
    setModal,
  } = useWorkspaceStore();

  const isAr =
    resolveEffectiveLocale(
      preferredLanguage,
      typeof navigator !== 'undefined' ? navigator.language : 'ar'
    ) === 'ar';

  const [displayOpen, setDisplayOpen] = useState(false);
  const displayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (displayRef.current && !displayRef.current.contains(e.target as Node)) {
        setDisplayOpen(false);
      }
    }
    if (displayOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [displayOpen]);

  return (
    <>
      {/* Mobile Sidebar Toggle (top-right inside main area, hidden on desktop and inside full-screen Library/Market/Inbox/Memory/Agent/Settings) */}
      {activeView !== 'library' && activeView !== 'skills' && activeView !== 'market' && activeView !== 'inbox' && activeView !== 'memory' && activeView !== 'agent' && activeView !== 'settings' && (
        <button
          type="button"
          onClick={() => setModal('mobileSidebar', true)}
          aria-label={isAr ? 'فتح القائمة الجانبية' : 'Open sidebar'}
          className="fixed right-3 top-3 z-30 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)]/90 text-[var(--ink-secondary)] shadow-sm backdrop-blur-sm transition hover:text-[var(--ink-primary)] lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
      )}

      {/* Top-Left Display Sliders Button (hidden on Tasks, Library, Market, Inbox, Memory, Agent & Settings views which provide their own toolbars) */}
      {activeView !== 'tasks' && activeView !== 'library' && activeView !== 'skills' && activeView !== 'market' && activeView !== 'inbox' && activeView !== 'memory' && activeView !== 'agent' && activeView !== 'settings' && (
      <div className="fixed left-4 top-3.5 z-30 hidden lg:block" ref={displayRef}>
        <button
          type="button"
          onClick={() => {
            if (activeView === 'home') {
              setModal('customizeHome', true);
              return;
            }
            setDisplayOpen((v) => !v);
          }}
          aria-label={
            activeView === 'home'
              ? isAr
                ? 'تخصيص الصفحة الرئيسية'
                : 'Customize home'
              : isAr
                ? 'خيارات العرض والمظهر'
                : 'Display and appearance options'
          }
          aria-expanded={activeView === 'home' ? isCustomizeHomeOpen : displayOpen}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent)]/40"
        >
          <SlidersHorizontal className="h-[16px] w-[16px]" strokeWidth={1.75} />
        </button>

        <AnimatePresence>
          {displayOpen && (
            <m.div
              initial={{ opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ duration: DURATION.fast }}
              className="popover-surface absolute left-0 top-10 w-64 rounded-2xl p-3 space-y-3"
            >
              <div className="text-sm font-semibold text-[var(--ink-primary)]">
                {isAr ? 'خيارات العرض' : 'Display options'}
              </div>

              {/* Theme toggle */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-[var(--ink-secondary)]">
                  {isAr ? 'المظهر' : 'Theme'}
                </span>
                <div className="inline-flex rounded-lg bg-[var(--surface-sidebar)] p-0.5">
                  <button
                    type="button"
                    onClick={() => updateSettings({ theme: 'light' })}
                    aria-label={isAr ? 'الوضع الفاتح' : 'Light mode'}
                    className={cn(
                      'inline-flex h-7 w-8 items-center justify-center rounded-md transition',
                      settings.theme === 'light'
                        ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                        : 'text-[var(--ink-muted)]'
                    )}
                  >
                    <Sun className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSettings({ theme: 'dark' })}
                    aria-label={isAr ? 'الوضع الداكن' : 'Dark mode'}
                    className={cn(
                      'inline-flex h-7 w-8 items-center justify-center rounded-md transition',
                      settings.theme === 'dark'
                        ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                        : 'text-[var(--ink-muted)]'
                    )}
                  >
                    <Moon className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between text-sm text-[var(--ink-secondary)]">
                <span>{isAr ? 'شريط النماذج الجديدة' : 'New models strip'}</span>
                <input
                  type="checkbox"
                  checked={settings.showNewStrip}
                  onChange={(e) => updateSettings({ showNewStrip: e.target.checked })}
                  className="h-4 w-4 accent-[var(--theme-accent)]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between text-sm text-[var(--ink-secondary)]">
                <span>{isAr ? 'فقاعة ترحيب الوكيل' : 'Agent welcome bubble'}</span>
                <input
                  type="checkbox"
                  checked={settings.showMascotBubble}
                  onChange={(e) => updateSettings({ showMascotBubble: e.target.checked })}
                  className="h-4 w-4 accent-[var(--theme-accent)]"
                />
              </label>

              <div className="border-t border-[var(--border-hairline)] pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setDisplayOpen(false);
                    setModal('settings', true);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                >
                  <Settings className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <span>{isAr ? 'فتح كافة الإعدادات' : 'Open all settings'}</span>
                </button>
              </div>
            </m.div>
          )}
        </AnimatePresence>
      </div>
      )}

    </>
  );
}
