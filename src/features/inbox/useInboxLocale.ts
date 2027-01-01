/**
 * @file src/features/inbox/useInboxLocale.ts
 * @description Workspace locale for the inbox module.
 *
 * The inbox was written Arabic-first, so every component that renders copy needs to know the
 * active locale. Reading it in one place keeps the derivation identical everywhere and stops
 * each file from re-implementing the navigator fallback.
 */

import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { resolveEffectiveLocale } from '../onboarding/onboardingLogic';

export function useInboxLocale(): 'ar' | 'en' {
  return useWorkspaceStore((state) =>
    resolveEffectiveLocale(
      state.preferredLanguage,
      typeof navigator !== 'undefined' ? navigator.language : 'ar'
    )
  );
}

/** Convenience wrapper for components that only branch between Arabic and English. */
export function useInboxIsArabic(): boolean {
  return useInboxLocale() === 'ar';
}
