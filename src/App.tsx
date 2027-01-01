import { lazy, Suspense, useEffect, useState } from 'react';
import { LazyMotion, domAnimation, MotionConfig, AnimatePresence, m } from 'framer-motion';
import { useWorkspaceStore } from './store/useWorkspaceStore';
import { Sidebar } from './components/Sidebar';
import { HomeView } from './components/HomeView';
import { FloatingCornerControls } from './components/FloatingCornerControls';
import { WorkspaceModals } from './components/WorkspaceModals';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { CustomizeSidebarModal } from './components/CustomizeSidebarModal';
import { CustomizeHomeModal } from './components/CustomizeHomeModal';
import { OnboardingFlow } from './features/onboarding/OnboardingFlow';
import {
  parseOnboardingQueryFlags,
  resolveEffectiveLocale,
  resolveEffectiveTheme,
} from './features/onboarding/onboardingLogic';
import { AuthFlow } from './features/auth/AuthFlow';
import { parseAuthQueryFlag } from './features/auth/authLogic';
import { resolveThemeAccentVars } from './features/settings/themeColor';
import { subscribeFirebaseAuth } from './lib/firebase';
import { setPersistWriteFailureListener } from './store/persistScope';
import i18n from './i18n';
import { DURATION, TRANSITION } from './lib/motion';

/**
 * Views are split into their own chunks. The landing view (Home) and the always-mounted
 * chrome (Sidebar, modals) stay in the entry chunk; everything else loads on first visit.
 * Before this, every view — Inbox, Market, Tasks, Library, Settings — was bundled into a
 * single 2.76 MB entry chunk even though only one is ever on screen.
 *
 * Each declaration is written out longhand so the component keeps its real prop types.
 */
const AgentView = lazy(() =>
  import('./components/AgentView').then((module) => ({ default: module.AgentView }))
);
const TasksView = lazy(() =>
  import('./components/TasksView').then((module) => ({ default: module.TasksView }))
);
const LibraryView = lazy(() =>
  import('./components/LibraryView').then((module) => ({ default: module.LibraryView }))
);
const SkillsView = lazy(() =>
  import('./components/SkillsView').then((module) => ({ default: module.SkillsView }))
);
const InboxView = lazy(() =>
  import('./components/InboxView').then((module) => ({ default: module.InboxView }))
);
const MemoryView = lazy(() =>
  import('./components/MemoryView').then((module) => ({ default: module.MemoryView }))
);
const MarketView = lazy(() =>
  import('./components/MarketView').then((module) => ({ default: module.MarketView }))
);
const SettingsView = lazy(() =>
  import('./components/SettingsView').then((module) => ({ default: module.SettingsView }))
);
const ProjectsWorkspace = lazy(() =>
  import('./features/projects/ProjectsWorkspace').then((module) => ({
    default: module.ProjectsWorkspace,
  }))
);

function ViewFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center" aria-hidden="true">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--border-hairline)] border-t-[var(--theme-accent)]" />
    </div>
  );
}

export default function App() {
  const {
    activeView,
    activeProjectId,
    projectsIndexOpen,
    settings,
    toastMessage,
    clearToast,
    showToast,
    setModal,
    onboardingCompleted,
    preferredLanguage,
    themeMode,
    settingsExtended,
    isAuthOpen,
    closeAuth,
    signInWithGoogle,
  } = useWorkspaceStore();

  const [queryFlags] = useState(() =>
    typeof window !== 'undefined'
      ? {
          ...parseOnboardingQueryFlags(window.location.search),
          forceAuth: parseAuthQueryFlag(window.location.search),
        }
      : { forceAutostart: false, forceOnboarding: false, forceAuth: false }
  );
  const [dismissedForcedOnboarding, setDismissedForcedOnboarding] = useState(false);
  const [dismissedForcedAuth, setDismissedForcedAuth] = useState(false);

  const showAuth = isAuthOpen || (queryFlags.forceAuth && !dismissedForcedAuth);
  const showOnboarding =
    !showAuth &&
    ((queryFlags.forceOnboarding && !dismissedForcedOnboarding) ||
      (!onboardingCompleted && !queryFlags.forceAutostart));

  const dismissAuth = () => {
    setDismissedForcedAuth(true);
    closeAuth();
    if (queryFlags.forceAuth && typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('auth');
      window.history.replaceState({}, '', url.toString());
    }
  };

  // Single source of truth for the active locale and document direction.
  const effectiveLocale = resolveEffectiveLocale(
    preferredLanguage,
    typeof navigator !== 'undefined' ? navigator.language : 'ar'
  );
  const documentDirection = effectiveLocale === 'ar' ? 'rtl' : 'ltr';

  // View-level transition, driven by the user's `transitionAnimation` preference
  // (Conversation settings). Previously this control was persisted and rendered but never
  // read by anything — the viewport always cross-faded in 0.12s.
  const transitionAnimation = settingsExtended.conversation.transitionAnimation;
  const viewTransition =
    transitionAnimation === 'none'
      ? {
          initial: false as const,
          animate: { opacity: 1 },
          exit: { opacity: 0 },
          transition: { duration: 0 },
        }
      : transitionAnimation === 'fade'
        ? {
            initial: { opacity: 0 },
            animate: { opacity: 1 },
            exit: { opacity: 0 },
            transition: TRANSITION.fast,
          }
        : {
            initial: { opacity: 0, y: 8 },
            animate: { opacity: 1, y: 0 },
            exit: { opacity: 0, y: -6 },
            transition: TRANSITION.base,
          };

  // Sync Tailwind dark class on <html> including OS theme tracking
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const effective = resolveEffectiveTheme(themeMode, Boolean(media?.matches));
      root.classList.toggle('dark', effective === 'dark');
    };

    applyTheme();
    if (themeMode === 'system' && media) {
      media.addEventListener('change', applyTheme);
      return () => media.removeEventListener('change', applyTheme);
    }
  }, [themeMode, settings.theme]);

  // Sync document language, direction, and i18n locale
  useEffect(() => {
    document.documentElement.lang = effectiveLocale;
    document.documentElement.dir = documentDirection;
    i18n.changeLanguage(effectiveLocale).catch(() => {});
  }, [effectiveLocale, documentDirection]);

  // Apply the selected theme accent color across the entire workspace.
  // Apply the selected theme accent color across the entire workspace.
  useEffect(() => {
    const root = document.documentElement;
    const accentVars = resolveThemeAccentVars(settingsExtended.appearance.accentColor);
    Object.entries(accentVars).forEach(([name, value]) => root.style.setProperty(name, value));
  }, [settingsExtended.appearance.accentColor]);

  // Interface density → <html data-density>, consumed by .density-stack in index.css.
  useEffect(() => {
    document.documentElement.dataset.density = settingsExtended.appearance.interfaceDensity;
  }, [settingsExtended.appearance.interfaceDensity]);

  // Keep active Google Sign-In session synchronized with Firebase Auth
  useEffect(() => {
    const unsubscribe = subscribeFirebaseAuth((profile) => {
      if (!profile) return;
      const effectiveLocale = resolveEffectiveLocale(
        useWorkspaceStore.getState().preferredLanguage,
        typeof navigator !== 'undefined' ? navigator.language : 'ar'
      );
      signInWithGoogle(profile, effectiveLocale, { silent: true });
    });
    return unsubscribe;
  }, [signInWithGoogle]);

  // Global Cmd/Ctrl + K search shortcut (disabled while onboarding or auth)
  useEffect(() => {
    if (showOnboarding || showAuth) return;
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setModal('search', true);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setModal, showOnboarding, showAuth]);

  // Auto-dismiss transient toast
  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(clearToast, 2600);
    return () => clearTimeout(t);
  }, [toastMessage, clearToast]);

  // Surface a failed persisted write (full localStorage / private mode) instead of losing
  // the user's work silently.
  useEffect(() => {
    setPersistWriteFailureListener(() => {
      const locale = resolveEffectiveLocale(
        preferredLanguage,
        typeof navigator !== 'undefined' ? navigator.language : 'ar'
      );
      showToast(
        locale === 'ar'
          ? 'مساحة التخزين المحلية ممتلئة — لم يُحفظ آخر تغيير'
          : 'Local storage is full — your last change was not saved'
      );
    });
    return () => setPersistWriteFailureListener(null);
  }, [showToast, preferredLanguage]);

  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">
        {showAuth ? (
        <AuthFlow onSuccess={dismissAuth} onClose={dismissAuth} />
      ) : showOnboarding ? (
        <OnboardingFlow
          onFinished={() => {
            setDismissedForcedOnboarding(true);
            if (queryFlags.forceOnboarding && typeof window !== 'undefined') {
              const url = new URL(window.location.href);
              url.searchParams.delete('onboarding');
              window.history.replaceState({}, '', url.toString());
            }
          }}
        />
      ) : (
        <div
          dir={documentDirection}
          className="relative flex h-screen w-full overflow-hidden bg-[var(--surface-canvas)] text-[var(--ink-primary)]"
        >
          {/* Main Workspace Sidebar (hidden inside dedicated full-screen Library, Skills, Market, Inbox, Memory, Agent & Settings) */}
          {!activeProjectId && activeView !== 'library' && activeView !== 'skills' && activeView !== 'market' && activeView !== 'inbox' && activeView !== 'memory' && activeView !== 'agent' && activeView !== 'settings' && <Sidebar />}

          {/* Main Workspace Viewport */}
          <main className="relative flex-1 min-w-0 h-full overflow-hidden bg-[var(--surface-canvas)]">
            <AnimatePresence mode="popLayout" initial={false}>
              <m.div
                key={activeProjectId ? `project:${activeProjectId}` : projectsIndexOpen ? 'projects-index' : activeView}
                initial={viewTransition.initial}
                animate={viewTransition.animate}
                exit={viewTransition.exit}
                transition={viewTransition.transition}
                className="h-full w-full"
              >
                <Suspense fallback={<ViewFallback />}>
                  {activeProjectId ? (
                    <ProjectsWorkspace projectId={activeProjectId} />
                  ) : projectsIndexOpen ? (
                    <ProjectsWorkspace projectId={null} />
                  ) : (
                    <>
                      {activeView === 'home' && <HomeView />}
                      {activeView === 'agent' && <AgentView />}
                      {activeView === 'tasks' && <TasksView />}
                      {activeView === 'library' && <LibraryView />}
                      {activeView === 'skills' && <SkillsView />}
                      {activeView === 'inbox' && <InboxView />}
                      {activeView === 'memory' && <MemoryView />}
                      {activeView === 'market' && <MarketView />}
                      {activeView === 'settings' && <SettingsView />}
                    </>
                  )}
                </Suspense>
              </m.div>
            </AnimatePresence>
          </main>

          {/* Reference Floating Corner Controls */}
          {!activeProjectId && !projectsIndexOpen && <FloatingCornerControls />}

          {/* Modals & Command Palette */}
          <WorkspaceModals />
          <CommandPaletteModal />
          <CustomizeSidebarModal />
          <CustomizeHomeModal />

          {/* Subtle Transient Toast */}
          <AnimatePresence>
            {toastMessage && (
              <m.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
                transition={{ duration: DURATION.base }}
                role="status"
                aria-live="polite"
                dir="auto"
                className="popover-surface fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl px-4 py-2 text-md font-medium text-[var(--ink-primary)] whitespace-nowrap"
              >
                {toastMessage}
              </m.div>
            )}
          </AnimatePresence>
        </div>
      )}
      </MotionConfig>
    </LazyMotion>
  );
}
