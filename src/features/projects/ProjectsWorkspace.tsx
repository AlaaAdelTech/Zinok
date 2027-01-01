import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowUp,
  ArrowUpDown,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Circle,
  CircleHelp,
  Code2,
  Ellipsis,
  ExternalLink,
  FileImage,
  FileText,
  Folder,
  FolderGit2,
  FolderUp,
  Globe,
  Goal,
  Grid2X2,
  List,
  ListFilter,
  Menu,
  MessageCircle,
  Plus,
  Search,
  Settings,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import './i18n';
import { DEFAULT_MODELS } from '../../data/seedData';
import { getModelDisplayName } from '../../components/ModelPickerPopover';
import { useWorkspaceStore, useIsGenerating } from '../../store/useWorkspaceStore';
import { createProjectIdentifier } from './projectsLogic';
import type { ProjectDraft, WorkspaceProject } from './types';
import type { GoalItem, WorkTaskItem } from '../tasks/types';
import { ZinokLogo } from '../../components/BrandMarks';
import { cn } from '../../utils/cn';

const logoColors = ['#fa8a35', '#7b6ef6', '#4b9b8d', '#df6f7a', '#548bd7', '#cf9d39'];
const settingsTabs = ['general', 'members', 'knowledgeBases', 'runners', 'environment', 'advanced'] as const;
type ProjectTab = 'home' | 'tasks' | 'goals' | 'settings';
type ProjectSettingsTab = (typeof settingsTabs)[number];
type ProjectDialog = 'code' | 'site' | 'knowledge' | 'invite' | null;

function ProjectLogo({ project, size = 'normal' }: { project: WorkspaceProject; size?: 'normal' | 'large' }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-[7px] border border-black/5',
        size === 'large' ? 'h-9 w-9' : 'h-5 w-5'
      )}
      style={{ backgroundColor: project.logoColor }}
    >
      <Folder className={cn('text-white/90', size === 'large' ? 'h-5 w-5' : 'h-3 w-3')} strokeWidth={2} />
    </span>
  );
}

function ModalFrame({
  title,
  onClose,
  children,
  width = 'max-w-[460px]',
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  width?: string;
}) {
  const { t } = useTranslation();
  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/20 p-4 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn('w-full overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-2xl', width)}
      >
        <header className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-4">
          <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">{title}</h2>
          <button type="button" onClick={onClose} aria-label={t('projectsModule.common.close')} className="rounded-md p-1.5 text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]">
            <X className="h-4 w-4" />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}

function ProjectCreateDialog({
  agents,
  onClose,
  onCreate,
}: {
  agents: ReturnType<typeof useWorkspaceStore.getState>['agents'];
  onClose: () => void;
  onCreate: (draft: ProjectDraft) => void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [mode, setMode] = useState<'existing' | 'dedicated'>('existing');
  const [agentId, setAgentId] = useState(agents[0]?.id ?? '');
  const [identifier, setIdentifier] = useState('');
  const [slug, setSlug] = useState('');
  const [advanced, setAdvanced] = useState(false);
  const [logoColor, setLogoColor] = useState(logoColors[0]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    onCreate({
      name: name.trim(),
      mainAgentId: mode === 'existing' ? agentId || null : null,
      createDedicatedAgent: mode === 'dedicated',
      identifier,
      slug,
      logoColor,
    });
  };

  return (
    <ModalFrame title={t('projectsModule.create.title')} onClose={onClose}>
      <form onSubmit={submit} className="max-h-[min(78vh,720px)] space-y-4 overflow-y-auto p-5">
        <label className="block space-y-1.5 text-[12px] font-medium text-[var(--ink-secondary)]">
          {t('projectsModule.create.projectName')}
          <span className="flex items-center gap-2">
            <span className="h-8 w-8 shrink-0 rounded-lg border border-black/5" style={{ backgroundColor: logoColor }} />
            <input autoFocus value={name} onChange={(event) => setName(event.target.value)} placeholder={t('projectsModule.create.namePlaceholder')} className="h-9 min-w-0 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)] outline-none focus:border-[var(--border-strong)]" />
          </span>
        </label>
        <div>
          <div className="mb-2 text-[12px] font-medium text-[var(--ink-secondary)]">{t('projectsModule.create.chooseLogo')}</div>
          <div className="flex gap-2" role="radiogroup" aria-label={t('projectsModule.create.chooseLogo')}>
            {logoColors.map((color) => (
              <button key={color} type="button" role="radio" aria-checked={logoColor === color} onClick={() => setLogoColor(color)} className={cn('h-6 w-6 rounded-md border border-black/10', logoColor === color && 'ring-2 ring-[var(--ink-primary)] ring-offset-2 ring-offset-[var(--surface-card)]')} style={{ backgroundColor: color }} />
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2 text-[12px] font-medium text-[var(--ink-secondary)]">{t('projectsModule.create.mainAgent')}</div>
          <div className="grid grid-cols-2 rounded-lg bg-[var(--surface-subtle)] p-1">
            <button type="button" onClick={() => setMode('existing')} className={cn('rounded-md px-2 py-2 text-[11px] font-medium', mode === 'existing' ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm' : 'text-[var(--ink-muted)]')}>{t('projectsModule.create.existingAgent')}</button>
            <button type="button" onClick={() => setMode('dedicated')} className={cn('rounded-md px-2 py-2 text-[11px] font-medium', mode === 'dedicated' ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm' : 'text-[var(--ink-muted)]')}>{t('projectsModule.create.dedicatedAgent')}</button>
          </div>
          {mode === 'existing' ? (
            <select value={agentId} onChange={(event) => setAgentId(event.target.value)} className="mt-2 h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)] outline-none">
              {agents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name}</option>)}
            </select>
          ) : <p className="mt-2 text-[11px] leading-5 text-[var(--ink-muted)]">{t('projectsModule.create.dedicatedDescription')}</p>}
        </div>
        <button type="button" onClick={() => setAdvanced((value) => !value)} aria-expanded={advanced} className="flex items-center gap-1 text-[12px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]">
          <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', advanced && 'rotate-180')} />
          {t('projectsModule.create.moreSettings')}
        </button>
        {advanced && (
          <div className="space-y-3 rounded-lg bg-[var(--surface-subtle)] p-3">
            <label className="block space-y-1 text-[11px] text-[var(--ink-secondary)]">{t('projectsModule.create.identifier')}
              <input value={identifier} onChange={(event) => setIdentifier(event.target.value)} placeholder={createProjectIdentifier(name) || 'PRJ'} className="h-8 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-[12px] text-[var(--ink-primary)] outline-none" />
              <span className="block text-[10px] text-[var(--ink-muted)]">{t('projectsModule.create.identifierHint')}</span>
            </label>
            <label className="block space-y-1 text-[11px] text-[var(--ink-secondary)]">{t('projectsModule.create.slug')}
              <input value={slug} onChange={(event) => setSlug(event.target.value)} placeholder="my-project" className="h-8 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-[12px] text-[var(--ink-primary)] outline-none" />
              <span className="block text-[10px] text-[var(--ink-muted)]">{t('projectsModule.create.slugHint')}</span>
            </label>
          </div>
        )}
        <footer className="flex justify-end gap-2 border-t border-[var(--border-hairline)] pt-4">
          <button type="button" onClick={onClose} className="rounded-lg border border-[var(--border-hairline)] px-3.5 py-2 text-[12px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]">{t('projectsModule.common.cancel')}</button>
          <button type="submit" disabled={!name.trim()} className="rounded-lg bg-[var(--ink-primary)] px-3.5 py-2 text-[12px] font-medium text-[var(--surface-card)] disabled:cursor-not-allowed disabled:opacity-40">{t('projectsModule.create.create')}</button>
        </footer>
      </form>
    </ModalFrame>
  );
}

export function ProjectsWorkspace({ projectId }: { projectId: string | null }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage?.startsWith('en') ? 'en' : 'ar';
  const isRtl = locale === 'ar';
  const isGenerating = useIsGenerating();
  const {
    projects,
    agents,
    workTasks,
    goals,
    conversations,
    knowledgeBases,
    skills,
    authUser,
    settings,
    activeConversationId,
    selectedModelId,
    reasoningEffort,
    composerAttachments,
    createProject,
    updateProject,
    toggleProjectFavorite,
    deleteProject,
    openProject,
    openProjectsIndex,
    closeProject,
    sendMessage,
    setComposerDraft,
    addAttachment,
    removeAttachment,
    setSelectedModelId,
    setReasoningEffort,
    openConversation,
    openAgentPage,
    addWorkTask,
    updateWorkTaskStatus,
    addGoal,
    setModal,
    openHelpCenter,
    showToast,
  } = useWorkspaceStore();
  const [tab, setTab] = useState<ProjectTab>('home');
  const [projectView, setProjectView] = useState<'home' | 'topic'>('home');
  const [topicDraft, setTopicDraft] = useState('');
  const [topicAgentId, setTopicAgentId] = useState<string | null>(null);
  const [mobileProjectNavOpen, setMobileProjectNavOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<ProjectSettingsTab>('general');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'custom' | 'name' | 'recent'>('custom');
  const [layout, setLayout] = useState<'list' | 'grid'>('list');
  const [createMenuOpen, setCreateMenuOpen] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [githubDialogOpen, setGithubDialogOpen] = useState(false);
  const [githubUrl, setGithubUrl] = useState('');
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [switcherQuery, setSwitcherQuery] = useState('');
  const [projectMenuId, setProjectMenuId] = useState<string | null>(null);
  const [renameProjectId, setRenameProjectId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deleteProjectId, setDeleteProjectId] = useState<string | null>(null);
  const [settingsQuery, setSettingsQuery] = useState('');
  const [dialog, setDialog] = useState<ProjectDialog>(null);
  const [taskDraft, setTaskDraft] = useState('');
  const [goalDraft, setGoalDraft] = useState('');
  const [showGoalComposer, setShowGoalComposer] = useState(false);
  const [messageDraft, setMessageDraft] = useState('');
  const [knowledgeQuery, setKnowledgeQuery] = useState('');
  const [repositoryDraft, setRepositoryDraft] = useState('');
  const [variableKey, setVariableKey] = useState('');
  const [variableValue, setVariableValue] = useState('');
  const [siteName, setSiteName] = useState('');
  const [siteOrigin, setSiteOrigin] = useState('');
  const [siteError, setSiteError] = useState('');

  // Reference workspace UI state
  const [mobileDriverOpen, setMobileDriverOpen] = useState(false);
  const [agentsSectionOpen, setAgentsSectionOpen] = useState(true);
  const [topicsSectionOpen, setTopicsSectionOpen] = useState(true);
  const [agentGroupOpen, setAgentGroupOpen] = useState(true);
  const [topicFilterOpen, setTopicFilterOpen] = useState(false);
  const [groupByNone, setGroupByNone] = useState(false);
  const [helpMenuOpen, setHelpMenuOpen] = useState(false);
  const [agentMenuOpen, setAgentMenuOpen] = useState(false);
  const [agentMenuQuery, setAgentMenuQuery] = useState('');
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [startCardHidden, setStartCardHidden] = useState(false);
  const [composerExpanded, setComposerExpanded] = useState(false);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const projectComposerRef = useRef<HTMLTextAreaElement>(null);
  const attachMenuRef = useRef<HTMLDivElement>(null);
  const agentMenuRef = useRef<HTMLDivElement>(null);
  const topicFilterRef = useRef<HTMLDivElement>(null);
  const helpMenuRef = useRef<HTMLDivElement>(null);

  const project = projects.find((item) => item.id === projectId) ?? null;
  const projectTasks = useMemo(() => workTasks.filter((task) => task.projectId === projectId), [workTasks, projectId]);
  const projectGoals = useMemo(() => goals.filter((goal) => goal.projectId === projectId), [goals, projectId]);
  const projectConversations = useMemo(() => conversations.filter((conversation) => conversation.projectId === projectId), [conversations, projectId]);
  const activeConversation = projectConversations.find((conversation) => conversation.id === activeConversationId) ?? null;
  const mainAgent = agents.find((agent) => agent.id === project?.mainAgentId) ?? agents[0] ?? null;
  const projectMemberAgents = useMemo(
    () => project?.memberAgentIds.map((id) => agents.find((agent) => agent.id === id)).filter((agent): agent is NonNullable<typeof agent> => Boolean(agent)) ?? [],
    [project, agents]
  );
  const composerAgent = agents.find((agent) => agent.id === topicAgentId) ?? mainAgent;
  const selectedModel = DEFAULT_MODELS.find((model) => model.id === selectedModelId) ?? DEFAULT_MODELS[0];
  const effortLabel = (['off', 'low', 'medium', 'high'] as const).includes(reasoningEffort)
    ? reasoningEffort
    : 'high';
  const agentMenuAgents = agents.filter((agent) => agent.name.toLowerCase().includes(agentMenuQuery.trim().toLowerCase()));

  useEffect(() => {
    setTab('home');
    setSettingsTab('general');
    setSwitcherOpen(false);
    setDialog(null);
    setProjectView('home');
    setTopicAgentId(null);
    setTopicDraft('');
    setAgentMenuOpen(false);
    setAttachMenuOpen(false);
    setTopicFilterOpen(false);
    setHelpMenuOpen(false);
    setStartCardHidden(false);
    setComposerExpanded(false);
  }, [projectId]);

  // Close the various lightweight project popovers on outside click / Escape
  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (attachMenuRef.current && !attachMenuRef.current.contains(target)) setAttachMenuOpen(false);
      if (agentMenuRef.current && !agentMenuRef.current.contains(target)) setAgentMenuOpen(false);
      if (topicFilterRef.current && !topicFilterRef.current.contains(target)) setTopicFilterOpen(false);
      if (helpMenuRef.current && !helpMenuRef.current.contains(target)) setHelpMenuOpen(false);
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setAttachMenuOpen(false);
        setAgentMenuOpen(false);
        setTopicFilterOpen(false);
        setHelpMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const visibleProjects = projects
    .filter((item) => item.name.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => sortBy === 'name' ? a.name.localeCompare(b.name) : sortBy === 'recent' ? b.updatedAt.localeCompare(a.updatedAt) : 0);
  const switcherProjects = projects.filter((item) => item.name.toLowerCase().includes(switcherQuery.trim().toLowerCase()));

  const createBlankProject = (draft: ProjectDraft) => {
    createProject(draft);
    setCreateDialogOpen(false);
    setCreateMenuOpen(false);
  };

  const createGithubProject = (event: React.FormEvent) => {
    event.preventDefault();
    const normalized = githubUrl.trim().replace(/\.git$/, '').replace(/\/$/, '');
    const match = normalized.match(/^https:\/\/github\.com\/([^/]+)\/([^/]+)$/i);
    if (!match) {
      showToast(t('projectsModule.github.invalidUrl'));
      return;
    }
    const name = match[2].replace(/[-_]+/g, ' ');
    const newId = createProject({
      name,
      mainAgentId: agents[0]?.id ?? null,
      createDedicatedAgent: false,
      identifier: '',
      slug: '',
      logoColor: logoColors[1],
    });
    if (newId) updateProject(newId, { repositories: [normalized] });
    setGithubUrl('');
    setGithubDialogOpen(false);
    setCreateMenuOpen(false);
  };

  if (!projectId) {
    return (
      <div dir={isRtl ? 'rtl' : 'ltr'} className="flex h-full min-w-0 flex-col overflow-hidden bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
        <header className="flex flex-wrap items-center justify-between gap-4 px-8 pb-5 pt-8">
          <div>
            <h1 className="text-[24px] font-semibold tracking-normal">{t('projectsModule.list.title')}</h1>
            <p className="mt-1 text-[12px] text-[var(--ink-muted)]">{projects.length} {t('projectsModule.list.title').toLowerCase()}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg border border-[var(--border-hairline)] p-0.5">
              <button type="button" title={t('projectsModule.list.listView')} aria-label={t('projectsModule.list.listView')} onClick={() => setLayout('list')} className={cn('rounded-md p-1.5', layout === 'list' ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]' : 'text-[var(--ink-muted)]')}><List className="h-4 w-4" /></button>
              <button type="button" title={t('projectsModule.list.grid')} aria-label={t('projectsModule.list.grid')} onClick={() => setLayout('grid')} className={cn('rounded-md p-1.5', layout === 'grid' ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]' : 'text-[var(--ink-muted)]')}><Grid2X2 className="h-4 w-4" /></button>
            </div>
            <label className="flex h-9 w-52 items-center gap-2 rounded-lg border border-[var(--border-hairline)] px-2.5 text-[var(--ink-muted)] focus-within:border-[var(--border-strong)]">
              <Search className="h-3.5 w-3.5 shrink-0" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('projectsModule.list.searchPlaceholder')} className="min-w-0 flex-1 bg-transparent text-[12px] text-[var(--ink-primary)] outline-none placeholder:text-[var(--ink-muted)]" />
            </label>
            <button type="button" onClick={() => setSortBy((current) => current === 'custom' ? 'name' : current === 'name' ? 'recent' : 'custom')} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-[11px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"><ArrowUpDown className="h-3.5 w-3.5" />{t(`projectsModule.list.${sortBy === 'custom' ? 'customOrder' : sortBy}`)}</button>
            <div className="relative">
              <button type="button" onClick={() => setCreateMenuOpen((value) => !value)} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--ink-primary)] px-3.5 text-[12px] font-medium text-[var(--surface-card)] hover:opacity-90"><Plus className="h-3.5 w-3.5" />{t('projectsModule.list.createProject')}</button>
              {createMenuOpen && <div role="menu" className="popover-surface absolute end-0 top-full z-30 mt-1 w-56 rounded-lg p-1">
                <button role="menuitem" type="button" onClick={() => { setCreateDialogOpen(true); setCreateMenuOpen(false); }} className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-start text-[12px] hover:bg-[var(--surface-hover)]"><Plus className="h-3.5 w-3.5" />{t('projectsModule.create.title')}</button>
                <button role="menuitem" type="button" onClick={() => { setGithubDialogOpen(true); setCreateMenuOpen(false); }} className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-start text-[12px] hover:bg-[var(--surface-hover)]"><Code2 className="h-3.5 w-3.5" />{t('projectsModule.github.title')}</button>
              </div>}
            </div>
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-auto px-8 pb-8">
          {visibleProjects.length === 0 ? (
            <div className="flex min-h-[360px] flex-col items-center justify-center text-center">
              <Folder className="mb-4 h-9 w-9 text-[var(--ink-muted)]" strokeWidth={1.4} />
              <h2 className="text-[16px] font-semibold">{projects.length === 0 ? t('projectsModule.list.emptyTitle') : t('projectsModule.common.noResults')}</h2>
              <p className="mt-2 max-w-sm text-[12px] leading-5 text-[var(--ink-muted)]">{projects.length === 0 ? t('projectsModule.list.emptyDescription') : t('projectsModule.list.searchPlaceholder')}</p>
              {projects.length === 0 && <button type="button" onClick={() => setCreateDialogOpen(true)} className="mt-5 rounded-lg bg-[var(--ink-primary)] px-3.5 py-2 text-[12px] font-medium text-[var(--surface-card)]"><Plus className="me-1 inline h-3.5 w-3.5" />{t('projectsModule.list.createProject')}</button>}
            </div>
          ) : layout === 'list' ? (
            <div className="min-w-[620px]">
              <div className="grid grid-cols-[minmax(240px,1fr)_minmax(140px,220px)_140px_40px] items-center border-b border-[var(--border-hairline)] px-3 py-2 text-[10px] font-medium uppercase text-[var(--ink-muted)]"><span>{t('projectsModule.list.name')}</span><span>{t('projectsModule.common.owner')}</span><span>{t('projectsModule.common.updated')}</span><span /></div>
              {visibleProjects.map((item) => <div key={item.id} className="group relative grid grid-cols-[minmax(240px,1fr)_minmax(140px,220px)_140px_40px] items-center border-b border-[var(--border-hairline)] px-3 py-3 hover:bg-[var(--surface-subtle)]">
                {renameProjectId === item.id ? <form className="flex items-center gap-2" onSubmit={(event) => { event.preventDefault(); if (renameValue.trim()) updateProject(item.id, { name: renameValue.trim() }); setRenameProjectId(null); }}><input autoFocus value={renameValue} onChange={(event) => setRenameValue(event.target.value)} className="h-8 rounded-md border border-[var(--border-strong)] bg-[var(--surface-card)] px-2 text-[12px] outline-none" /><button className="text-[var(--ink-muted)]" aria-label={t('projectsModule.common.save')}><Check className="h-4 w-4" /></button></form> : <button type="button" onClick={() => openProject(item.id)} className="flex min-w-0 items-center gap-2.5 text-start"><ProjectLogo project={item} size="large" /><span className="truncate text-[13px] font-semibold">{item.name}</span>{item.favorite && <Star className="h-3.5 w-3.5 fill-current text-amber-500" />}</button>}
                <span className="truncate text-[12px] text-[var(--ink-secondary)]">{agents.find((agent) => agent.id === item.mainAgentId)?.name ?? 'Zinok'}</span>
                <span className="text-[11px] text-[var(--ink-muted)]">{new Date(item.updatedAt).toLocaleDateString(locale, { month: 'short', day: 'numeric' })}</span>
                <div className="relative justify-self-end">
                  <button type="button" aria-label={t('projectsModule.list.more')} aria-expanded={projectMenuId === item.id} onClick={() => setProjectMenuId((current) => current === item.id ? null : item.id)} className="rounded-md p-1 text-[var(--ink-muted)] opacity-60 hover:bg-[var(--surface-active)] hover:opacity-100"><Ellipsis className="h-4 w-4" /></button>
                  {projectMenuId === item.id && <div className="popover-surface absolute end-0 top-full z-20 mt-1 w-48 rounded-lg p-1">
                    <button type="button" onClick={() => { toggleProjectFavorite(item.id); setProjectMenuId(null); }} className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-start text-[11px] hover:bg-[var(--surface-hover)]"><Star className="h-3.5 w-3.5" />{t(item.favorite ? 'projectsModule.list.removeFavorite' : 'projectsModule.list.addFavorite')}</button>
                    <button type="button" onClick={() => { setRenameProjectId(item.id); setRenameValue(item.name); setProjectMenuId(null); }} className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-start text-[11px] hover:bg-[var(--surface-hover)]"><FileText className="h-3.5 w-3.5" />{t('projectsModule.common.rename')}</button>
                    <button type="button" onClick={() => { setDeleteProjectId(item.id); setProjectMenuId(null); }} className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-start text-[11px] text-red-600 hover:bg-red-50"><Trash2 className="h-3.5 w-3.5" />{t('projectsModule.common.delete')}</button>
                  </div>}
                </div>
              </div>)}
            </div>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-3">
              {visibleProjects.map((item) => <button key={item.id} type="button" onClick={() => openProject(item.id)} className="group flex min-h-32 flex-col items-start rounded-lg border border-[var(--border-hairline)] p-4 text-start transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]"><ProjectLogo project={item} size="large" /><span className="mt-4 text-[13px] font-semibold">{item.name}</span><span className="mt-1 line-clamp-2 text-[11px] text-[var(--ink-muted)]">{item.description || agents.find((agent) => agent.id === item.mainAgentId)?.name || ' '}</span></button>)}
            </div>
          )}
        </div>
        {createDialogOpen && <ProjectCreateDialog agents={agents} onClose={() => setCreateDialogOpen(false)} onCreate={createBlankProject} />}
        {githubDialogOpen && <ModalFrame title={t('projectsModule.github.title')} onClose={() => setGithubDialogOpen(false)}>
          <form onSubmit={createGithubProject} className="space-y-4 p-5">
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3 text-[11px] leading-5 text-[var(--ink-secondary)]">{t('projectsModule.github.notConfigured')} <button type="button" className="ms-1 inline-flex items-center gap-1 font-medium text-[var(--ink-primary)]">{t('projectsModule.github.openSettings')} <ExternalLink className="h-3 w-3" /></button></div>
            <label className="block space-y-1.5 text-[11px] font-medium">{t('projectsModule.github.pasteLabel')}<input autoFocus value={githubUrl} onChange={(event) => setGithubUrl(event.target.value)} placeholder={t('projectsModule.github.urlPlaceholder')} className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12px] outline-none" /></label>
            <footer className="flex justify-end gap-2 border-t border-[var(--border-hairline)] pt-4"><button type="button" onClick={() => setGithubDialogOpen(false)} className="rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-[11px]">{t('projectsModule.common.cancel')}</button><button type="submit" className="rounded-lg bg-[var(--ink-primary)] px-3 py-2 text-[11px] text-[var(--surface-card)]">{t('projectsModule.github.createProject')}</button></footer>
          </form>
        </ModalFrame>}
        {deleteProjectId && <ModalFrame title={t('projectsModule.common.delete')} onClose={() => setDeleteProjectId(null)} width="max-w-[400px]"><div className="p-5"><p className="text-[12px] leading-5 text-[var(--ink-secondary)]">{t('projectsModule.common.confirmDelete')}</p><footer className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setDeleteProjectId(null)} className="rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-[11px]">{t('projectsModule.common.cancel')}</button><button type="button" onClick={() => { deleteProject(deleteProjectId); setDeleteProjectId(null); }} className="rounded-lg bg-red-600 px-3 py-2 text-[11px] font-medium text-white">{t('projectsModule.common.delete')}</button></footer></div></ModalFrame>}
      </div>
    );
  }

  if (!project) {
    return <div dir={isRtl ? 'rtl' : 'ltr'} className="flex h-full items-center justify-center"><button type="button" onClick={openProjectsIndex} className="text-[13px] text-[var(--ink-secondary)]">{t('projectsModule.common.back')}</button></div>;
  }

  const resetComposer = () => {
    setComposerDraft('');
    setTopicDraft('');
  };

  const startNewTopic = () => {
    resetComposer();
    setProjectView('topic');
    setTab('home');
    useWorkspaceStore.setState({ activeConversationId: null });
    setMobileDriverOpen(false);
  };

  const handleSendTopicMessage = (event?: React.FormEvent) => {
    event?.preventDefault();
    const clean = (topicDraft || useWorkspaceStore.getState().composerDraft).trim();
    if (!clean) return;
    setComposerDraft(clean);
    sendMessage(clean, topicAgentId ?? undefined);
    setTopicDraft('');
    setTab('home');
    setProjectView('topic');
  };

  const handleSendProjectMessage = (event?: React.FormEvent) => {
    event?.preventDefault();
    const clean = (messageDraft || useWorkspaceStore.getState().composerDraft).trim();
    if (!clean) return;
    setComposerDraft(clean);
    sendMessage(clean, composerAgent?.id);
    setMessageDraft('');
    setTab('home');
    setProjectView('topic');
  };

  const handleUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    files.forEach((file) => {
      const kb = Math.max(1, Math.round(file.size / 1024));
      addAttachment({
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        sizeLabel: `${kb} KB`,
        kind: file.type.startsWith('image/') ? 'image' : 'file',
      });
    });
    setAttachMenuOpen(false);
    event.target.value = '';
  };

  const toggleKnowledgeBase = (kbId: string) => {
    if (!project) return;
    const exists = project.knowledgeBaseIds.includes(kbId);
    updateProject(project.id, { knowledgeBaseIds: exists ? project.knowledgeBaseIds.filter((id) => id !== kbId) : [...project.knowledgeBaseIds, kbId] });
  };

  const projectSkills = useMemo(() => {
    if (!project) return [];
    return skills.filter((skill) => skill.agentIds?.includes(project.mainAgentId ?? '') || skill.agentIds?.includes('project'));
  }, [skills, project]);

  const createTask = (event: React.FormEvent) => {
    event.preventDefault();
    const title = taskDraft.trim();
    if (!title) return;
    addWorkTask({
      title,
      instruction: title,
      status: 'backlog',
      priority: 'normal',
      labels: [],
      projectId: project.id,
      agentId: project.mainAgentId,
      attachments: [],
    });
    setTaskDraft('');
  };

  const createGoal = (event: React.FormEvent) => {
    event.preventDefault();
    const title = goalDraft.trim();
    if (!title) return;
    addGoal({
      title,
      context: '',
      projectId: project.id,
      criteria: [],
      mainAgentId: project.mainAgentId,
      executorAgentId: null,
      roundBudget: 8,
      costBudget: null,
      attachments: [],
    });
    setGoalDraft('');
  };

  const addRepository = (event: React.FormEvent) => {
    event.preventDefault();
    const value = repositoryDraft.trim();
    if (!value || project.repositories.includes(value)) return;
    updateProject(project.id, { repositories: [...project.repositories, value] });
    setRepositoryDraft('');
  };

  const addEnvironmentVariable = (event: React.FormEvent) => {
    event.preventDefault();
    const key = variableKey.trim();
    if (!key) return;
    updateProject(project.id, { environmentVariables: [...project.environmentVariables, { id: `env-${Date.now()}`, key, value: variableValue }] });
    setVariableKey('');
    setVariableValue('');
  };

  const addSite = (event: React.FormEvent) => {
    event.preventDefault();
    const name = siteName.trim();
    const origin = siteOrigin.trim();
    if (!name || !origin) return;
    try {
      new URL(origin.replace('*.', 'subdomain.'));
    } catch {
      setSiteError(t('projectsModule.github.invalidUrl'));
      return;
    }
    updateProject(project.id, { sites: [...project.sites, { id: `site-${Date.now()}`, name, origins: [origin] }] });
    setSiteName('');
    setSiteOrigin('');
    setSiteError('');
    setDialog(null);
  };

  const changeTab = (next: ProjectTab) => {
    setTab(next);
    setMobileProjectNavOpen(false);
    setMobileDriverOpen(false);
    if (next !== 'home') {
      setProjectView('home');
      useWorkspaceStore.setState({ activeConversationId: null });
    }
  };

  const openTopic = (conversationId: string) => {
    setTab('home');
    openConversation(conversationId);
    setProjectView('topic');
    setMobileDriverOpen(false);
  };

  const openProjectSettingsTab = () => {
    useWorkspaceStore.setState({ activeView: 'settings', activeProjectId: null, projectsIndexOpen: false });
  };

  const completedStartSteps =
    Number(projectTasks.some((task) => task.status === 'completed')) +
    Number(projectConversations.length > 0);
  const startProgressPct = (completedStartSteps / 2) * 100;

  const renderProjectHome = () => (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-6 sm:px-6">
        <div className="mx-auto flex w-full max-w-[760px] flex-col">
          <div className="text-center">
            <h1 className="text-[24px] font-semibold leading-[1.35] tracking-[-0.01em] text-[var(--ink-primary)] sm:text-[26px]">
              {t('projectsModule.home.title')}
            </h1>
            <p className="mt-1.5 text-[13.5px] leading-6 text-[var(--ink-secondary)]">
              {t('projectsModule.home.subtitle')}
            </p>
          </div>

          {/* Project composer */}
          <div className="mt-5">
            <div className="flex items-center gap-2 px-1">
              <div className="relative" ref={agentMenuRef}>
                <button
                  type="button"
                  onClick={() => setAgentMenuOpen((value) => !value)}
                  aria-expanded={agentMenuOpen}
                  aria-haspopup="dialog"
                  aria-label={t('projectsModule.home.chooseAgent')}
                  title={composerAgent?.name ?? 'Zinok'}
                  className="inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-[13px] font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-hover)]"
                >
                  <ZinokLogo color={composerAgent?.color} size="xs" animated />
                  <span className="max-w-[140px] truncate">{composerAgent?.name ?? 'Zinok'}</span>
                  <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                </button>
                {agentMenuOpen && (
                  <div
                    role="dialog"
                    aria-label={t('projectsModule.home.chooseAgent')}
                    className="popover-surface absolute start-0 top-full z-50 mt-1 w-[260px] rounded-[14px] p-1.5"
                  >
                    <label className="mb-1 flex h-8 items-center gap-2 rounded-lg border border-[var(--border-hairline)] px-2 text-[var(--ink-muted)]">
                      <Search className="h-3.5 w-3.5 shrink-0" />
                      <input
                        autoFocus
                        value={agentMenuQuery}
                        onChange={(event) => setAgentMenuQuery(event.target.value)}
                        placeholder={t('projectsModule.switcher.search')}
                        className="min-w-0 flex-1 bg-transparent text-[12px] text-[var(--ink-primary)] outline-none placeholder:text-[var(--ink-muted)]"
                      />
                    </label>
                    <div className="max-h-56 overflow-y-auto">
                      {agentMenuAgents.map((agent) => {
                        const active = composerAgent?.id === agent.id;
                        return (
                          <button
                            key={agent.id}
                            type="button"
                            onClick={() => {
                              setTopicAgentId(agent.id);
                              setAgentMenuOpen(false);
                              setAgentMenuQuery('');
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-start text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                          >
                            <ZinokLogo color={agent.color} size="xs" />
                            <span className="min-w-0 flex-1 truncate font-medium">{agent.name}</span>
                            {agent.id === project.mainAgentId && (
                              <span className="shrink-0 rounded-md bg-[var(--surface-active)] px-1.5 py-0.5 text-[10px] text-[var(--ink-secondary)]">
                                {t('projectsModule.home.coordinator')}
                              </span>
                            )}
                            {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <form onSubmit={handleSendProjectMessage} className="composer-surface mt-2 rounded-[18px]">
              {composerAttachments.length > 0 && (
                <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-hairline)] px-3.5 pb-2 pt-3">
                  {composerAttachments.map((attachment) => (
                    <span
                      key={attachment.id}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--surface-active)] px-2 py-1 text-[11.5px] text-[var(--ink-primary)]"
                    >
                      <FileText className="h-3 w-3 text-[var(--ink-muted)]" />
                      <span className="max-w-[140px] truncate">{attachment.name}</span>
                      <button
                        type="button"
                        onClick={() => removeAttachment(attachment.id)}
                        aria-label={t('projectsModule.common.remove')}
                        className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <textarea
                id="project-composer"
                ref={projectComposerRef}
                value={messageDraft || useWorkspaceStore.getState().composerDraft}
                onChange={(event) => {
                  setMessageDraft(event.target.value);
                  if (event.target.value === '') setComposerDraft('');
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey && settings.enterToSend) {
                    event.preventDefault();
                    handleSendProjectMessage();
                  }
                }}
                placeholder={t('projectsModule.home.composer')}
                rows={composerExpanded ? 6 : 3}
                className="block w-full resize-none bg-transparent px-4 pb-2 pt-3.5 text-[14px] leading-relaxed text-[var(--ink-primary)] outline-none placeholder:text-[var(--ink-muted)]"
              />
              <div className="flex items-center justify-between gap-2 px-3 pb-2.5 pt-1">
                <div className="flex items-center gap-1.5">
                  <div className="relative" ref={attachMenuRef}>
                    <button
                      type="button"
                      onClick={() => setAttachMenuOpen((value) => !value)}
                      aria-expanded={attachMenuOpen}
                      aria-haspopup="menu"
                      aria-label={t('projectsModule.home.attach')}
                      title={t('projectsModule.home.attach')}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                    >
                      <Plus className="h-[17px] w-[17px]" strokeWidth={1.85} />
                    </button>
                    {attachMenuOpen && (
                      <div role="menu" className="popover-surface absolute bottom-10 start-0 z-40 w-[190px] rounded-xl p-1.5">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => uploadInputRef.current?.click()}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-[12.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                        >
                          <FileImage className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.75} />
                          <span>{t('projectsModule.home.uploadImage')}</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => uploadInputRef.current?.click()}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-[12.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                        >
                          <Upload className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.75} />
                          <span>{t('projectsModule.home.uploadFile')}</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => folderInputRef.current?.click()}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-[12.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                        >
                          <FolderUp className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.75} />
                          <span>{t('projectsModule.home.uploadFolder')}</span>
                        </button>
                      </div>
                    )}
                  </div>
                  <input ref={uploadInputRef} type="file" multiple className="hidden" onChange={handleUpload} />
                  <input
                    ref={folderInputRef}
                    type="file"
                    multiple
                    className="hidden"
                    onChange={handleUpload}
                    {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
                  />
                  <button
                    type="button"
                    onClick={() => setComposerExpanded((value) => !value)}
                    aria-label={t('projectsModule.common.edit')}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedModelId(
                        DEFAULT_MODELS[(DEFAULT_MODELS.findIndex((model) => model.id === selectedModelId) + 1) % DEFAULT_MODELS.length].id
                      );
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[12.5px] text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-hover)]"
                  >
                    <span className="max-w-[150px] truncate font-medium">{getModelDisplayName(selectedModel)}</span>
                    <span className="text-[12px] text-[var(--ink-muted)]">
                      {effortLabel === 'high'
                        ? locale === 'ar' ? 'عالي' : 'High'
                        : effortLabel === 'medium'
                          ? locale === 'ar' ? 'متوسط' : 'Medium'
                          : effortLabel === 'low'
                            ? locale === 'ar' ? 'منخفض' : 'Low'
                            : locale === 'ar' ? 'إيقاف' : 'Off'}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                  </button>
                  <button
                    type="submit"
                    disabled={!(messageDraft.trim() || useWorkspaceStore.getState().composerDraft.trim()) || isGenerating}
                    aria-label={t('projectsModule.home.send')}
                    className={cn(
                      'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all disabled:cursor-not-allowed disabled:opacity-40',
                      'bg-[var(--theme-accent)] text-white hover:bg-[var(--theme-accent-hover)]'
                    )}
                  >
                    <ArrowUp className="h-3.5 w-3.5" strokeWidth={2.2} />
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* Get started card */}
          {!startCardHidden && (
            <section className="mt-4 rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-baseline gap-2">
                  <h2 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">{t('projectsModule.home.getStarted')}</h2>
                  <span className="text-[12px] text-[var(--ink-muted)]">
                    {t('projectsModule.home.progress', { done: completedStartSteps, total: 2 })}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setStartCardHidden(true)}
                  aria-label={t('projectsModule.common.close')}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-active)]">
                <div
                  className="h-full rounded-full bg-[var(--theme-accent)] transition-all"
                  style={{ width: `${startProgressPct}%` }}
                />
              </div>
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between gap-3 rounded-[10px] border border-[var(--border-hairline)] px-3 py-2.5">
                  <span className="flex min-w-0 items-center gap-2 text-[13px] text-[var(--ink-primary)]">
                    <span className="h-2 w-2 shrink-0 rounded-full border border-[var(--border-strong)]" />
                    <span className="truncate">{t('projectsModule.home.bringTasks')}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => changeTab('tasks')}
                    className="shrink-0 rounded-lg border border-[var(--border-hairline)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                  >
                    {t('projectsModule.home.newTask')}
                  </button>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-[10px] border border-[var(--border-hairline)] px-3 py-2.5">
                  <span className="flex min-w-0 items-center gap-2 text-[13px] text-[var(--ink-primary)]">
                    <span className="h-2 w-2 shrink-0 rounded-full border border-[var(--border-strong)]" />
                    <span className="truncate">{t('projectsModule.home.firstChat')}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setTab('home');
                      projectComposerRef.current?.focus();
                      document.getElementById('project-composer')?.focus();
                    }}
                    className="shrink-0 rounded-lg border border-[var(--border-hairline)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                  >
                    {t('projectsModule.home.startChatting')}
                  </button>
                </div>
              </div>

              <div className="mt-4 border-t border-[var(--border-hairline)] pt-3">
                <div className="mb-2 flex flex-wrap items-baseline gap-2">
                  <span className="text-[12px] font-semibold text-[var(--ink-primary)]">{t('projectsModule.home.connect')}</span>
                  <span className="text-[11.5px] text-[var(--ink-muted)]">{t('projectsModule.home.connectHint')}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                  <ConnectCard icon={<FolderGit2 className="h-4 w-4" />} title={t('projectsModule.home.codeFolders')} description={t('projectsModule.home.codeFoldersDesc')} onClick={() => setDialog('code')} />
                  <ConnectCard icon={<Globe className="h-4 w-4" />} title={t('projectsModule.home.siteReview')} description={t('projectsModule.home.siteReviewDesc')} onClick={() => setDialog('site')} />
                  <ConnectCard icon={<BookOpen className="h-4 w-4" />} title={t('projectsModule.home.knowledgeBases')} description={t('projectsModule.home.knowledgeBasesDesc')} onClick={() => setDialog('knowledge')} />
                  <ConnectCard icon={<Goal className="h-4 w-4" />} title={t('projectsModule.home.goals')} description={t('projectsModule.home.goalsDesc')} onClick={() => changeTab('goals')} />
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );

  const renderTopicView = () => (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex h-[44px] shrink-0 items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setProjectView('home');
              useWorkspaceStore.setState({ activeConversationId: null });
            }}
            aria-label={t('projectsModule.home.topicBack')}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <ChevronLeft className={cn('h-4 w-4', isRtl && 'rotate-180')} />
          </button>
          <span className="truncate text-[13px] font-semibold text-[var(--ink-primary)]">
            {activeConversation?.title ?? t('projectsModule.home.newTopic')}
          </span>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6">
        <div className="mx-auto flex w-full max-w-[900px] flex-col gap-5">
          <div className="flex items-start gap-3">
            <ZinokLogo color={composerAgent?.color} size="md" animated className="h-10 w-10" />
            <div className="min-w-0">
              <div className="text-[14px] font-semibold text-[var(--ink-primary)]">{composerAgent?.name ?? 'Zinok'}</div>
              <p className="mt-1 text-[13px] leading-6 text-[var(--ink-secondary)]">
                {t('projectsModule.home.topicWelcome')}
              </p>
            </div>
          </div>

          {activeConversation && (
            <div className="flex flex-col gap-3">
              {activeConversation.messages.map((message) => (
                <div
                  key={message.id}
                  className={cn(
                    'max-w-[85%] whitespace-pre-wrap rounded-xl px-3.5 py-2.5 text-[13px] leading-6',
                    message.role === 'user'
                      ? 'ms-auto bg-[var(--surface-active)] text-[var(--ink-primary)]'
                      : 'me-auto bg-[var(--surface-subtle)] text-[var(--ink-primary)]'
                  )}
                >
                  {message.content}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="shrink-0 px-4 pb-4 sm:px-6">
        <form onSubmit={handleSendTopicMessage} className="composer-surface mx-auto w-full max-w-[900px] rounded-[16px]">
          <textarea
            value={topicDraft}
            onChange={(event) => setTopicDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey && settings.enterToSend) {
                event.preventDefault();
                handleSendTopicMessage();
              }
            }}
            placeholder={t('projectsModule.home.topicPlaceholder')}
            rows={2}
            className="block w-full resize-none bg-transparent px-3.5 pb-2 pt-3 text-[13.5px] leading-relaxed text-[var(--ink-primary)] outline-none placeholder:text-[var(--ink-muted)]"
          />
          <div className="flex items-center justify-between gap-2 px-3 pb-2.5">
            <span className="text-[11.5px] text-[var(--ink-muted)]">{getModelDisplayName(selectedModel)}</span>
            <button
              type="submit"
              disabled={!topicDraft.trim() || isGenerating}
              aria-label={t('projectsModule.home.send')}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--theme-accent)] text-white transition-opacity hover:bg-[var(--theme-accent-hover)] disabled:opacity-40"
            >
              <ArrowUp className="h-3.5 w-3.5" strokeWidth={2.2} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  const renderTasks = () => (
    <div className="mx-auto h-full w-full max-w-[1040px] overflow-y-auto px-6 py-7">
      <div className="mb-5 flex items-center justify-between"><div><h1 className="text-[20px] font-semibold">{t('projectsModule.tasks.title')}</h1><p className="mt-1 text-[11px] text-[var(--ink-muted)]">{projectTasks.length}</p></div><button type="button" onClick={() => document.getElementById('project-task-input')?.focus()} className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--ink-primary)] px-3 py-2 text-[11px] text-[var(--surface-card)]"><Plus className="h-3.5 w-3.5" />{t('projectsModule.home.newTask')}</button></div>
      <form onSubmit={createTask} className="mb-5 flex gap-2"><input id="project-task-input" value={taskDraft} onChange={(event) => setTaskDraft(event.target.value)} placeholder={t('projectsModule.tasks.placeholder')} className="h-10 min-w-0 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12px] outline-none focus:border-[var(--border-strong)]" /><button type="submit" disabled={!taskDraft.trim()} className="rounded-lg border border-[var(--border-hairline)] px-3 text-[11px] disabled:opacity-40">{t('projectsModule.tasks.create')}</button></form>
      {projectTasks.length === 0 ? <EmptyState icon={<Check className="h-5 w-5" />} title={t('projectsModule.tasks.empty')} /> : <div className="divide-y divide-[var(--border-hairline)] rounded-lg border border-[var(--border-hairline)]">{projectTasks.map((task) => <ProjectTaskRow key={task.id} task={task} onToggle={() => updateWorkTaskStatus(task.id, task.status === 'completed' ? 'backlog' : 'completed')} t={t} />)}</div>}
    </div>
  );

  const renderGoals = () => (
    <div className="mx-auto flex h-full w-full max-w-[1050px] flex-col overflow-y-auto px-6 py-7">
      <div className="mb-4 flex justify-end"><button type="button" onClick={() => { setShowGoalComposer(true); window.setTimeout(() => document.getElementById('project-goal-input')?.focus(), 0); }} className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--ink-primary)] px-3 py-2 text-[11px] text-[var(--surface-card)]"><Plus className="h-3.5 w-3.5" />{t('projectsModule.goals.create')}</button></div>
      {projectGoals.length > 0 && showGoalComposer && <form onSubmit={createGoal} className="mb-5 flex gap-2"><input id="project-goal-input" value={goalDraft} onChange={(event) => setGoalDraft(event.target.value)} placeholder={t('projectsModule.goals.goalPlaceholder')} className="h-10 min-w-0 flex-1 rounded-lg border border-[var(--border-hairline)] px-3 text-[12px] outline-none" /><button type="submit" disabled={!goalDraft.trim()} className="rounded-lg border border-[var(--border-hairline)] px-3 text-[11px] disabled:opacity-40">{t('projectsModule.goals.create')}</button></form>}
      {projectGoals.length === 0 ? <div className="flex flex-1 flex-col items-center justify-center py-10 text-center"><div className="mb-4 text-4xl font-light text-[var(--ink-muted)]">∞</div><h1 className="text-[20px] font-semibold">{t('projectsModule.goals.emptyTitle')}</h1><p className="mt-2 max-w-[480px] text-[12px] leading-5 text-[var(--ink-muted)]">{t('projectsModule.goals.emptyDescription')}</p><form onSubmit={createGoal} className="mt-5 flex w-full max-w-[520px] gap-2"><input id="project-goal-input" value={goalDraft} onChange={(event) => setGoalDraft(event.target.value)} placeholder={t('projectsModule.goals.goalPlaceholder')} className="h-10 min-w-0 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12px] outline-none" /><button type="submit" disabled={!goalDraft.trim()} className="rounded-lg bg-[var(--ink-primary)] px-3 text-[11px] text-[var(--surface-card)] disabled:opacity-40">{t('projectsModule.goals.create')}</button></form><div className="mt-9 w-full max-w-[860px] text-start"><div className="mb-2 text-[11px] font-semibold">{t('projectsModule.goals.examples')}</div><div className="grid gap-2 md:grid-cols-3">{['One-off cleanup', 'Recurring delivery', 'Reach a target count'].map((example) => <div key={example} className="rounded-lg border border-[var(--border-hairline)] p-3 text-[11px] text-[var(--ink-secondary)]">{example}</div>)}</div></div></div> : <div className="divide-y divide-[var(--border-hairline)] rounded-lg border border-[var(--border-hairline)]">{projectGoals.map((goal) => <ProjectGoalRow key={goal.id} goal={goal} />)}</div>}
    </div>
  );

  const renderSettings = () => {
    const settingsTabLabel: Record<ProjectSettingsTab, string> = {
      general: t('projectsModule.settings.general'), members: t('projectsModule.settings.members'),
      knowledgeBases: t('projectsModule.settings.knowledgeBases'), runners: t('projectsModule.settings.runners'),
      environment: t('projectsModule.settings.environment'), advanced: t('projectsModule.settings.advanced'),
    };
    const filterText = settingsQuery.trim().toLowerCase();
    const filteredTabs = settingsTabs.filter((key) => !filterText || settingsTabLabel[key].toLowerCase().includes(filterText));
    return (
      <div className="mx-auto flex h-full w-full max-w-[850px] flex-col overflow-hidden px-6 pt-6">
        <h1 className="mb-5 text-[20px] font-semibold">{t('projectsModule.settings.title')}</h1>
        <label className="mb-3 flex h-9 items-center gap-2 rounded-lg border border-[var(--border-hairline)] px-2.5 text-[var(--ink-muted)]"><Search className="h-3.5 w-3.5" /><input value={settingsQuery} onChange={(event) => setSettingsQuery(event.target.value)} placeholder={t('projectsModule.common.search')} className="min-w-0 flex-1 bg-transparent text-[12px] outline-none" /></label>
        <nav className="flex gap-5 overflow-x-auto border-b border-[var(--border-hairline)]" aria-label={t('projectsModule.settings.title')}>{filteredTabs.map((key) => <button key={key} type="button" onClick={() => setSettingsTab(key)} className={cn('shrink-0 border-b-2 px-1 pb-2.5 text-[11px] font-medium', settingsTab === key ? 'border-[var(--ink-primary)] text-[var(--ink-primary)]' : 'border-transparent text-[var(--ink-muted)]')}>{settingsTabLabel[key]}</button>)}</nav>
        <div className="min-h-0 flex-1 overflow-y-auto py-5">
          {settingsTab === 'general' && <div className="space-y-3">
            <section className="rounded-lg border border-[var(--border-hairline)]"><div className="flex items-center justify-between gap-4 p-4"><div><h2 className="text-[12px] font-semibold">{t('projectsModule.settings.logo')}</h2><p className="mt-1 text-[10px] text-[var(--ink-muted)]">{t('projectsModule.settings.logoHint')}</p></div><div className="flex gap-1.5">{logoColors.map((color) => <button key={color} type="button" aria-label={t('projectsModule.create.chooseLogo')} aria-pressed={project.logoColor === color} onClick={() => updateProject(project.id, { logoColor: color })} className={cn('h-7 w-7 rounded-md border border-black/10', project.logoColor === color && 'ring-2 ring-[var(--ink-primary)] ring-offset-2')} style={{ backgroundColor: color }} />)}</div></div></section>
            <ProjectField label={t('projectsModule.settings.projectName')} value={project.name} onChange={(value) => updateProject(project.id, { name: value })} />
            <ProjectField label={t('projectsModule.settings.projectIdentifier')} value={project.identifier} onChange={(value) => updateProject(project.id, { identifier: value.toUpperCase() })} />
            <ProjectField label={t('projectsModule.settings.slug')} value={project.slug} onChange={(value) => updateProject(project.id, { slug: value })} />
            <ProjectField label={t('projectsModule.settings.description')} value={project.description} multiline onChange={(value) => updateProject(project.id, { description: value })} />
          </div>}
          {settingsTab === 'members' && <section><div className="mb-4 flex items-center justify-between"><div><h2 className="text-[13px] font-semibold">{t('projectsModule.settings.members')}</h2><p className="mt-1 text-[11px] text-[var(--ink-muted)]">{t('projectsModule.home.agents')}</p></div><button type="button" onClick={() => setDialog('invite')} className="rounded-lg bg-[var(--ink-primary)] px-3 py-2 text-[10px] text-[var(--surface-card)]">{t('projectsModule.settings.inviteAgents')}</button></div><div className="divide-y divide-[var(--border-hairline)] rounded-lg border border-[var(--border-hairline)]">{project.memberAgentIds.map((id) => { const agent = agents.find((item) => item.id === id); if (!agent) return null; return <div key={id} className="flex items-center justify-between px-3.5 py-3"><div className="flex items-center gap-2.5"><span className="h-7 w-7 rounded-full" style={{ backgroundColor: agent.color }} /><span className="text-[12px]">{agent.name}</span>{id === project.mainAgentId && <span className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[9px] text-[var(--ink-muted)]">{t('projectsModule.home.lead')}</span>}</div>{id !== project.mainAgentId && <div className="flex items-center gap-2"><button type="button" onClick={() => updateProject(project.id, { mainAgentId: id })} className="text-[10px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]">{t('projectsModule.settings.makeLead')}</button><button type="button" onClick={() => updateProject(project.id, { memberAgentIds: project.memberAgentIds.filter((item) => item !== id) })} className="text-[var(--ink-muted)] hover:text-red-600" aria-label={t('projectsModule.common.remove')}><X className="h-3.5 w-3.5" /></button></div>}</div>})}{project.memberAgentIds.length === 0 && <p className="p-4 text-[11px] text-[var(--ink-muted)]">{t('projectsModule.settings.noMembers')}</p>}</div></section>}
          {settingsTab === 'knowledgeBases' && <section><div className="mb-4 flex items-center justify-between"><div><h2 className="text-[13px] font-semibold">{t('projectsModule.settings.knowledgeBases')}</h2><p className="mt-1 text-[11px] text-[var(--ink-muted)]">{t('projectsModule.home.knowledgeBasesDesc')}</p></div><button type="button" onClick={() => setDialog('knowledge')} className="rounded-lg bg-[var(--ink-primary)] px-3 py-2 text-[10px] text-[var(--surface-card)]">{t('projectsModule.settings.linkKnowledgeBase')}</button></div>{project.knowledgeBaseIds.length === 0 ? <EmptyState title={t('projectsModule.settings.noKnowledgeBases')} /> : <div className="divide-y divide-[var(--border-hairline)] rounded-lg border border-[var(--border-hairline)]">{project.knowledgeBaseIds.map((id) => { const kb = knowledgeBases.find((item) => item.id === id); return <div key={id} className="flex items-center justify-between px-3.5 py-3 text-[12px]"><span>{kb?.name ?? id}</span><button type="button" onClick={() => toggleKnowledgeBase(id)} aria-label={t('projectsModule.common.remove')} className="text-[var(--ink-muted)] hover:text-red-600"><X className="h-3.5 w-3.5" /></button></div>})}</div>}</section>}
          {settingsTab === 'runners' && <section><p className="mb-4 text-[11px] leading-5 text-[var(--ink-muted)]">{t('projectsModule.settings.runnersHint')}</p><div className="mb-3 flex justify-end"><button type="button" onClick={() => setDialog('code')} className="rounded-lg bg-[var(--ink-primary)] px-3 py-2 text-[10px] text-[var(--surface-card)]"><Plus className="me-1 inline h-3 w-3" />{t('projectsModule.settings.addRunner')}</button></div>{project.runners.length === 0 ? <EmptyState title={t('projectsModule.dialogs.noDevice')} /> : <div className="divide-y divide-[var(--border-hairline)] rounded-lg border border-[var(--border-hairline)]">{project.runners.map((runner) => <div key={runner.id} className="flex justify-between px-3 py-3 text-[11px]"><span>{runner.directoryPath}</span><button type="button" onClick={() => updateProject(project.id, { runners: project.runners.filter((item) => item.id !== runner.id) })} aria-label={t('projectsModule.common.remove')}><X className="h-3.5 w-3.5" /></button></div>)}</div>}</section>}
          {settingsTab === 'environment' && <div className="space-y-6">
            <section><h2 className="text-[13px] font-semibold">{t('projectsModule.settings.repositories')}</h2><p className="my-2 text-[10px] text-[var(--ink-muted)]">{project.repositories.length ? project.repositories.join(', ') : t('projectsModule.settings.noRepositories')}</p><form onSubmit={addRepository} className="flex gap-2"><input value={repositoryDraft} onChange={(event) => setRepositoryDraft(event.target.value)} placeholder="https://github.com/owner/repo" className="h-8 min-w-0 flex-1 rounded-md border border-[var(--border-hairline)] px-2.5 text-[11px] outline-none" /><button type="submit" className="rounded-md border border-[var(--border-hairline)] px-2.5 text-[10px]">{t('projectsModule.settings.addRepository')}</button></form></section>
            <section><h2 className="text-[13px] font-semibold">{t('projectsModule.settings.setup')}</h2><p className="my-2 text-[10px] text-[var(--ink-muted)]">{t('projectsModule.settings.setupHint')}</p><input value={project.setupCommand} onChange={(event) => updateProject(project.id, { setupCommand: event.target.value })} placeholder="npm install" className="h-9 w-full rounded-md border border-[var(--border-hairline)] px-2.5 text-[11px] outline-none" /></section>
            <section><div className="mb-2 flex items-center justify-between"><h2 className="text-[13px] font-semibold">{t('projectsModule.settings.variables')}</h2><span className="text-[10px] text-[var(--ink-muted)]">{t('projectsModule.settings.variablesHint')}</span></div><form onSubmit={addEnvironmentVariable} className="grid grid-cols-[1fr_1fr_auto] gap-2"><input value={variableKey} onChange={(event) => setVariableKey(event.target.value)} placeholder="KEY" className="h-8 min-w-0 rounded-md border border-[var(--border-hairline)] px-2 text-[11px] outline-none" /><input value={variableValue} onChange={(event) => setVariableValue(event.target.value)} placeholder="Value" className="h-8 min-w-0 rounded-md border border-[var(--border-hairline)] px-2 text-[11px] outline-none" /><button type="submit" className="rounded-md border border-[var(--border-hairline)] px-2 text-[10px]">{t('projectsModule.settings.newVariable')}</button></form><div className="mt-2 divide-y divide-[var(--border-hairline)]">{project.environmentVariables.map((item) => <div key={item.id} className="flex justify-between py-2 text-[11px]"><span>{item.key}</span><span className="text-[var(--ink-muted)]">{item.value}</span></div>)}</div></section>
            <ProjectField label={t('projectsModule.settings.runNotes')} value={project.runNotes} multiline onChange={(value) => updateProject(project.id, { runNotes: value })} />
          </div>}
          {settingsTab === 'advanced' && <div className="space-y-6">
            <section><div className="mb-3 flex items-center justify-between"><div><h2 className="text-[13px] font-semibold">{t('projectsModule.settings.sites')}</h2><p className="mt-1 text-[10px] text-[var(--ink-muted)]">{t('projectsModule.settings.noSites')}</p></div><button type="button" onClick={() => setDialog('site')} className="rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-[10px]">{t('projectsModule.settings.addSite')}</button></div>{project.sites.map((site) => <div key={site.id} className="flex justify-between border-b border-[var(--border-hairline)] py-2 text-[11px]"><span>{site.name} · {site.origins.join(', ')}</span><button type="button" onClick={() => updateProject(project.id, { sites: project.sites.filter((item) => item.id !== site.id) })} aria-label={t('projectsModule.common.remove')}><X className="h-3.5 w-3.5" /></button></div>)}</section>
            <section className="rounded-lg border border-red-200 p-4"><h2 className="text-[12px] font-semibold">{t('projectsModule.settings.projectManagement')}</h2><p className="my-2 text-[10px] text-[var(--ink-muted)]">{t('projectsModule.settings.deleteHint')}</p><button type="button" onClick={() => setDeleteProjectId(project.id)} className="rounded-md bg-red-600 px-3 py-2 text-[10px] font-medium text-white">{t('projectsModule.settings.deleteProject')}</button></section>
          </div>}
        </div>
      </div>
    );
  };

  const sidebarContent = (
    <div className="flex h-full min-h-0 flex-col bg-[var(--surface-sidebar)]">
      {/* Project header */}
      <div className="flex h-[48px] shrink-0 items-center gap-1.5 px-2.5 pt-1">
        <button
          type="button"
          onClick={closeProject}
          aria-label={t('projectsModule.common.back')}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
        >
          <ChevronLeft className={cn('h-4 w-4', isRtl && 'rotate-180')} />
        </button>
        <div className="relative min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setSwitcherOpen((value) => !value)}
            aria-expanded={switcherOpen}
            aria-haspopup="dialog"
            className="flex max-w-full items-center gap-1.5 rounded-lg px-1.5 py-1 text-[13px] font-semibold text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
          >
            <ProjectLogo project={project} />
            <span className="truncate">{project.name}</span>
            <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
          </button>
          {switcherOpen && (
            <div role="dialog" className="popover-surface absolute start-0 top-full z-50 mt-1 w-[260px] rounded-[14px] p-1.5">
              <label className="flex h-8 items-center gap-2 rounded-lg border border-[var(--border-hairline)] px-2 text-[var(--ink-muted)]">
                <Search className="h-3.5 w-3.5 shrink-0" />
                <input
                  autoFocus
                  value={switcherQuery}
                  onChange={(event) => setSwitcherQuery(event.target.value)}
                  placeholder={t('projectsModule.switcher.search')}
                  className="min-w-0 flex-1 bg-transparent text-[12px] text-[var(--ink-primary)] outline-none placeholder:text-[var(--ink-muted)]"
                />
              </label>
              <div className="mt-1 max-h-56 overflow-y-auto">
                {switcherProjects.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      openProject(item.id);
                      setSwitcherOpen(false);
                      setSwitcherQuery('');
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-start text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                  >
                    <ProjectLogo project={item} />
                    <span className="min-w-0 flex-1 truncate font-medium">{item.name}</span>
                    {item.id === project.id && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                ))}
                {switcherProjects.length === 0 && (
                  <div className="px-2 py-3 text-[11px] text-[var(--ink-muted)]">{t('projectsModule.switcher.noProjects')}</div>
                )}
              </div>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => toggleProjectFavorite(project.id)}
          aria-label={t(project.favorite ? 'projectsModule.list.removeFavorite' : 'projectsModule.list.addFavorite')}
          aria-pressed={project.favorite}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
        >
          {project.favorite ? (
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          ) : (
            <Star className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {/* Primary navigation */}
      <nav className="mt-1 shrink-0 space-y-0.5 px-2">
        <button
          type="button"
          onClick={() => changeTab('home')}
          className={cn(
            'flex h-8 w-full items-center gap-2 rounded-[10px] px-2.5 text-start text-[13px] transition-colors',
            tab === 'home' && projectView === 'home'
              ? 'bg-[var(--surface-active)] font-medium text-[var(--ink-primary)]'
              : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
          )}
        >
          <BookOpen className="h-[15px] w-[15px] shrink-0" strokeWidth={1.75} />
          <span className="truncate">{t('projectsModule.nav.home')}</span>
        </button>
        <button
          type="button"
          onClick={() => changeTab('tasks')}
          className={cn(
            'flex h-8 w-full items-center gap-2 rounded-[10px] px-2.5 text-start text-[13px] transition-colors',
            (tab === 'tasks' || tab === 'goals')
              ? 'bg-[var(--surface-active)] font-medium text-[var(--ink-primary)]'
              : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
          )}
        >
          <List className="h-[15px] w-[15px] shrink-0" strokeWidth={1.75} />
          <span className="truncate">{t('projectsModule.nav.tasks')}</span>
        </button>
        <button
          type="button"
          onClick={() => changeTab('settings')}
          className={cn(
            'flex h-8 w-full items-center gap-2 rounded-[10px] px-2.5 text-start text-[13px] transition-colors',
            tab === 'settings'
              ? 'bg-[var(--surface-active)] font-medium text-[var(--ink-primary)]'
              : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
          )}
        >
          <Settings className="h-[15px] w-[15px] shrink-0" strokeWidth={1.75} />
          <span className="truncate">{t('projectsModule.nav.settings')}</span>
        </button>
      </nav>

      {/* Scrollable sections */}
      <div className="mt-3 min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {/* Agent section */}
        <section>
          <div className="mb-1 flex h-7 items-center justify-between gap-1 px-2">
            <button
              type="button"
              aria-expanded={agentsSectionOpen}
              onClick={() => setAgentsSectionOpen((value) => !value)}
              className="flex min-w-0 flex-1 items-center gap-1 text-[11.5px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            >
              <span className="truncate">{t('projectsModule.home.agents')}</span>
              <ChevronDown
                className={cn(
                  'h-3 w-3 shrink-0 transition-transform',
                  !agentsSectionOpen && (isRtl ? 'rotate-90' : '-rotate-90')
                )}
              />
            </button>
            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                onClick={() => setDialog('invite')}
                aria-label={t('projectsModule.home.inviteAgents')}
                title={t('projectsModule.home.inviteAgents')}
                className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </div>
          </div>
          {agentsSectionOpen && (
            <div className="space-y-0.5">
              {projectMemberAgents.map((agent) => (
                <div
                  key={agent.id}
                  className="flex min-h-8 w-full items-center gap-2 rounded-[10px] px-2 py-1 text-start text-[12.5px] text-[var(--ink-secondary)]"
                >
                  <ZinokLogo color={agent.color} size="xs" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium leading-tight text-[var(--ink-primary)]">{agent.name}</div>
                    <div className="truncate text-[11px] leading-tight text-[var(--ink-muted)]">
                      {agent.role || t('projectsModule.home.coordinator')}
                    </div>
                  </div>
                </div>
              ))}
              {projectMemberAgents.length === 0 && (
                <p className="px-2 py-1 text-[11.5px] text-[var(--ink-muted)]">{t('projectsModule.dialogs.noAgents')}</p>
              )}
            </div>
          )}
        </section>

        {/* Topics section */}
        <section className="mt-4">
          <div className="mb-1 flex h-7 items-center gap-0.5 px-2">
            <button
              type="button"
              aria-expanded={topicsSectionOpen}
              onClick={() => setTopicsSectionOpen((value) => !value)}
              className="flex min-w-0 flex-1 items-center gap-1 text-[11.5px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            >
              <span className="truncate">{t('projectsModule.home.topics')}</span>
              <ChevronDown
                className={cn(
                  'h-3 w-3 shrink-0 transition-transform',
                  !topicsSectionOpen && (isRtl ? 'rotate-90' : '-rotate-90')
                )}
              />
            </button>

            <div className="relative" ref={topicFilterRef}>
              <button
                type="button"
                onClick={() => setTopicFilterOpen((value) => !value)}
                aria-expanded={topicFilterOpen}
                aria-haspopup="menu"
                title={t('projectsModule.home.groupTopics')}
                className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <ListFilter className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
              {topicFilterOpen && (
                <div role="menu" className="popover-surface absolute end-0 top-full z-50 mt-1 w-[210px] rounded-xl p-1.5">
                  <div className="px-2 pb-1 pt-0.5 text-[10.5px] font-medium text-[var(--ink-muted)]">
                    {t('projectsModule.home.groupTopics')}
                  </div>
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={!groupByNone}
                    onClick={() => {
                      setGroupByNone(false);
                      setTopicFilterOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-start text-[12px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                  >
                    <span>{t('projectsModule.home.groupByAgent')}</span>
                    {!groupByNone && <Check className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={groupByNone}
                    onClick={() => {
                      setGroupByNone(true);
                      setTopicFilterOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-start text-[12px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                  >
                    <span>{t('projectsModule.home.groupByNone')}</span>
                    {groupByNone && <Check className="h-3.5 w-3.5" />}
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={startNewTopic}
              aria-label={t('projectsModule.home.newTopic')}
              title={t('projectsModule.home.newTopic')}
              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>

          {topicsSectionOpen && (
            <div>
              {groupByNone ? (
                <div className="space-y-0.5">
                  {projectConversations.length === 0 ? (
                    <button
                      type="button"
                      onClick={startNewTopic}
                      className="flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-start text-[12px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span className="truncate">{t('projectsModule.home.newTopic')}</span>
                    </button>
                  ) : (
                    projectConversations.slice(0, 20).map((conversation) => (
                      <button
                        key={conversation.id}
                        type="button"
                        onClick={() => openTopic(conversation.id)}
                        className={cn(
                          'flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-start text-[12px] hover:bg-[var(--surface-hover)]',
                          activeConversationId === conversation.id && projectView === 'topic'
                            ? 'bg-[var(--surface-active)] font-medium text-[var(--ink-primary)]'
                            : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                        )}
                      >
                        <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{conversation.title}</span>
                      </button>
                    ))
                  )}
                </div>
              ) : (
                <div>
                  <div className="mb-1 flex h-7 items-center gap-0.5 px-2">
                    <button
                      type="button"
                      aria-expanded={agentGroupOpen}
                      onClick={() => setAgentGroupOpen((value) => !value)}
                      className="flex min-w-0 flex-1 items-center gap-1.5 text-[11.5px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                    >
                      <ZinokLogo color={mainAgent?.color} size="xs" className="h-4 w-4" />
                      <span className="truncate">{mainAgent?.name ?? 'Zinok'}</span>
                      <span className="shrink-0 rounded bg-[var(--surface-active)] px-1 py-0.5 text-[9px] text-[var(--ink-muted)]">
                        {t('projectsModule.home.lead')}
                      </span>
                      <ChevronDown
                        className={cn(
                          'h-3 w-3 shrink-0 transition-transform',
                          !agentGroupOpen && (isRtl ? 'rotate-90' : '-rotate-90')
                        )}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={startNewTopic}
                      aria-label={t('projectsModule.home.newTopic')}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </div>

                  {agentGroupOpen && (
                    <div className="space-y-0.5">
                      {projectConversations.length === 0 && (
                        <button
                          type="button"
                          onClick={startNewTopic}
                          className="flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-start text-[12px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span className="truncate">{t('projectsModule.home.newTopic')}</span>
                        </button>
                      )}
                      {projectConversations.slice(0, 20).map((conversation) => (
                        <button
                          key={conversation.id}
                          type="button"
                          onClick={() => openTopic(conversation.id)}
                          className={cn(
                            'flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-start text-[12px] hover:bg-[var(--surface-hover)]',
                            activeConversationId === conversation.id && projectView === 'topic'
                              ? 'bg-[var(--surface-active)] font-medium text-[var(--ink-primary)]'
                              : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                          )}
                        >
                          <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{conversation.title}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Footer */}
      <div className="flex shrink-0 items-center gap-1 border-t border-[var(--border-hairline)] px-2.5 py-2">
        <div className="relative" ref={helpMenuRef}>
          <button
            type="button"
            onClick={() => setHelpMenuOpen((value) => !value)}
            aria-label={t('projectsModule.home.helpCenter')}
            aria-expanded={helpMenuOpen}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <CircleHelp className="h-[16px] w-[16px]" strokeWidth={1.75} />
          </button>
          {helpMenuOpen && (
            <div role="menu" className="popover-surface absolute bottom-10 start-0 z-50 w-[190px] rounded-xl p-1.5">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setHelpMenuOpen(false);
                  openHelpCenter('docs');
                  setModal('help', true);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-[12.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
              >
                <BookOpen className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.75} />
                <span>{locale === 'ar' ? 'التوثيق' : 'Documentation'}</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setHelpMenuOpen(false);
                  openHelpCenter('contact');
                  setModal('help', true);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-[12.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
              >
                <MessageCircle className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.75} />
                <span>{locale === 'ar' ? 'تواصل معنا' : 'Contact us'}</span>
              </button>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={openProjectSettingsTab}
          aria-label={t('projectsModule.nav.settings')}
          title={t('projectsModule.nav.settings')}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
        >
          <Settings className="h-[16px] w-[16px]" strokeWidth={1.75} />
        </button>
        <span className="ms-auto truncate text-[11px] text-[var(--ink-muted)]">
          {authUser?.displayName || settings.displayName}
        </span>
      </div>
    </div>
  );

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="relative flex h-full min-w-0 overflow-hidden bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      {/* Mobile driver backdrop */}
      {mobileDriverOpen && (
        <button
          type="button"
          aria-label={t('projectsModule.common.close')}
          onClick={() => setMobileDriverOpen(false)}
          className="fixed inset-0 z-40 bg-black/25 md:hidden"
        />
      )}

      {/* Desktop project sidebar (280px) */}
      <aside className="hidden h-full w-[280px] shrink-0 border-e border-[var(--border-hairline)] md:block">
        {sidebarContent}
      </aside>

      {/* Mobile driver sidebar */}
      {mobileDriverOpen && (
        <aside className="fixed inset-y-0 start-0 z-50 w-[280px] border-e border-[var(--border-hairline)] shadow-xl md:hidden">
          {sidebarContent}
        </aside>
      )}

      {/* Main project surface */}
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[var(--surface-canvas)]">
        {/* Mobile top bar with driver + settings access */}
        <div className="flex h-[44px] shrink-0 items-center gap-2 border-b border-[var(--border-hairline)] px-2.5 md:hidden">
          <button
            type="button"
            onClick={() => setMobileDriverOpen(true)}
            aria-label={t('projectsModule.home.workingPanel')}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]"
          >
            <Menu className="h-4 w-4" />
          </button>
          <span className="min-w-0 flex-1 truncate text-[12.5px] font-semibold">
            {tab === 'home'
              ? projectView === 'topic'
                ? activeConversation?.title ?? t('projectsModule.home.newTopic')
                : t('projectsModule.nav.home')
              : tab === 'tasks'
                ? t('projectsModule.nav.tasks')
                : tab === 'goals'
                  ? t('projectsModule.nav.goals')
                  : t('projectsModule.nav.settings')}
          </span>
          <button
            type="button"
            onClick={() => changeTab('settings')}
            aria-label={t('projectsModule.nav.settings')}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-hidden">
          {tab === 'home'
            ? projectView === 'topic'
              ? renderTopicView()
              : renderProjectHome()
            : tab === 'tasks'
              ? renderTasks()
              : tab === 'goals'
                ? renderGoals()
                : tab === 'settings'
                  ? renderSettings()
                  : null}
        </div>
      </main>

      {createDialogOpen && <ProjectCreateDialog agents={agents} onClose={() => setCreateDialogOpen(false)} onCreate={createBlankProject} />}
      {dialog === 'code' && <ModalFrame title={t('projectsModule.dialogs.codeTitle')} onClose={() => setDialog(null)}><div className="space-y-3 p-5"><p className="text-[11px] leading-5 text-[var(--ink-secondary)]">{t('projectsModule.dialogs.noDeviceHint')}</p><label className="block space-y-1 text-[11px]">{t('projectsModule.dialogs.device')}<select disabled className="h-9 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 text-[11px] text-[var(--ink-muted)]"><option>{t('projectsModule.dialogs.noDevice')}</option></select></label><label className="block space-y-1 text-[11px]">{t('projectsModule.dialogs.directory')}<input disabled placeholder="/home/user/project" className="h-9 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 text-[11px]" /></label><footer className="flex justify-end border-t border-[var(--border-hairline)] pt-3"><button type="button" onClick={() => setDialog(null)} className="rounded-md border border-[var(--border-hairline)] px-3 py-2 text-[10px]">{t('projectsModule.common.cancel')}</button></footer></div></ModalFrame>}
      {dialog === 'site' && <ModalFrame title={t('projectsModule.dialogs.siteTitle')} onClose={() => setDialog(null)}><form onSubmit={addSite} className="space-y-3 p-5"><ProjectDialogInput label={t('projectsModule.dialogs.siteName')} value={siteName} onChange={setSiteName} placeholder="Marketing site" /><ProjectDialogInput label={t('projectsModule.dialogs.origins')} value={siteOrigin} onChange={setSiteOrigin} placeholder={t('projectsModule.dialogs.originPlaceholder')} /><p className="text-[10px] leading-4 text-[var(--ink-muted)]">{t('projectsModule.dialogs.siteHint')}</p>{siteError && <p role="alert" className="text-[10px] text-red-600">{siteError}</p>}<footer className="flex justify-end gap-2 border-t border-[var(--border-hairline)] pt-3"><button type="button" onClick={() => setDialog(null)} className="rounded-md border border-[var(--border-hairline)] px-3 py-2 text-[10px]">{t('projectsModule.common.cancel')}</button><button type="submit" className="rounded-md bg-[var(--ink-primary)] px-3 py-2 text-[10px] text-[var(--surface-card)]">{t('projectsModule.settings.addSite')}</button></footer></form></ModalFrame>}
      {dialog === 'knowledge' && <ModalFrame title={t('projectsModule.dialogs.kbTitle')} onClose={() => { setDialog(null); setKnowledgeQuery(''); }}><div className="border-b border-[var(--border-hairline)] p-2"><label className="flex h-8 items-center gap-2 rounded-md border border-[var(--border-hairline)] px-2 text-[var(--ink-muted)]"><Search className="h-3 w-3" /><input autoFocus value={knowledgeQuery} onChange={(event) => setKnowledgeQuery(event.target.value)} placeholder={t('projectsModule.dialogs.searchKbs')} className="min-w-0 flex-1 bg-transparent text-[11px] outline-none" /></label></div><div className="max-h-[55vh] overflow-y-auto p-2">{knowledgeBases.filter((kb) => kb.name.toLowerCase().includes(knowledgeQuery.toLowerCase())).map((kb) => { const linked = project.knowledgeBaseIds.includes(kb.id); return <button key={kb.id} type="button" onClick={() => toggleKnowledgeBase(kb.id)} className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-start hover:bg-[var(--surface-hover)]"><FileText className="h-4 w-4 text-blue-600" /><span className="min-w-0 flex-1 truncate text-[12px]">{kb.name}</span><span className="text-[10px] text-[var(--ink-muted)]">{t(linked ? 'projectsModule.dialogs.linked' : 'projectsModule.dialogs.link')}</span>{linked && <Check className="h-3.5 w-3.5" />}</button>; })}{knowledgeBases.length === 0 && <EmptyState title={t('projectsModule.settings.noKnowledgeBases')} />}</div></ModalFrame>}
      {dialog === 'invite' && <ModalFrame title={t('projectsModule.dialogs.inviteTitle')} onClose={() => setDialog(null)}><div className="max-h-[60vh] overflow-y-auto p-2">{agents.filter((agent) => !project.memberAgentIds.includes(agent.id)).map((agent) => <button key={agent.id} type="button" onClick={() => updateProject(project.id, { memberAgentIds: [...project.memberAgentIds, agent.id] })} className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-start hover:bg-[var(--surface-hover)]"><ZinokLogo color={agent.color} size="xs" /><span className="min-w-0 flex-1 truncate text-[12px]">{agent.name}</span><Plus className="h-3.5 w-3.5" /></button>)}{agents.every((agent) => project.memberAgentIds.includes(agent.id)) && <EmptyState title={t('projectsModule.dialogs.noAgents')} />}</div></ModalFrame>}
      {deleteProjectId && <ModalFrame title={t('projectsModule.common.delete')} onClose={() => setDeleteProjectId(null)} width="max-w-[400px]"><div className="p-5"><p className="text-[12px] leading-5 text-[var(--ink-secondary)]">{t('projectsModule.common.confirmDelete')}</p><footer className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setDeleteProjectId(null)} className="rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-[11px]">{t('projectsModule.common.cancel')}</button><button type="button" onClick={() => { deleteProject(deleteProjectId); setDeleteProjectId(null); closeProject(); }} className="rounded-lg bg-red-600 px-3 py-2 text-[11px] font-medium text-white">{t('projectsModule.common.delete')}</button></footer></div></ModalFrame>}
    </div>
  );
}

function ConnectCard({ icon, title, description, onClick }: { icon: React.ReactNode; title: string; description: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-w-0 flex-col gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 py-2.5 text-start transition-colors hover:bg-[var(--surface-hover)]"
    >
      <span className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--ink-primary)]">
        <span className="shrink-0 text-[var(--ink-secondary)]">{icon}</span>
        <span className="truncate">{title}</span>
      </span>
      <span className="block truncate text-[11.5px] text-[var(--ink-muted)]">{description}</span>
    </button>
  );
}

function ProjectField({ label, value, onChange, multiline = false }: { label: string; value: string; onChange: (value: string) => void; multiline?: boolean }) {
  return <label className="block overflow-hidden rounded-lg border border-[var(--border-hairline)]"><span className="block px-3.5 pt-3 text-[11px] font-semibold">{label}</span>{multiline ? <textarea value={value} onChange={(event) => onChange(event.target.value)} rows={3} className="w-full resize-y bg-transparent px-3.5 py-2 text-[11px] outline-none" /> : <input value={value} onChange={(event) => onChange(event.target.value)} className="h-9 w-full bg-transparent px-3.5 text-[11px] outline-none" />}<span className="block border-t border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3.5 py-2 text-[9px] text-[var(--ink-muted)]"> </span></label>;
}

function ProjectDialogInput({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (value: string) => void; placeholder: string }) {
  return <label className="block space-y-1 text-[11px] font-medium text-[var(--ink-primary)]">{label}<input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="h-9 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-[11px] font-normal outline-none focus:border-[var(--border-strong)]" /></label>;
}

function EmptyState({ title, icon }: { title: string; icon?: React.ReactNode }) {
  return <div className="flex flex-col items-center justify-center gap-2 py-10 text-center text-[11px] text-[var(--ink-muted)]">{icon && <span>{icon}</span>}<p>{title}</p></div>;
}

function ProjectTaskRow({ task, onToggle, t }: { task: WorkTaskItem; onToggle: () => void; t: (key: string) => string }) {
  const statusKey = task.status === 'in_progress' ? 'in_progress' : task.status === 'pending_review' ? 'pending_review' : task.status === 'completed' ? 'completed' : 'backlog';
  return <div className="flex items-center gap-3 px-3.5 py-3"><button type="button" aria-label={t(`projectsModule.tasks.status.${statusKey}`)} onClick={onToggle} className="text-[var(--ink-muted)]">{task.status === 'completed' ? <Check className="h-4 w-4 text-emerald-600" /> : <Circle className="h-4 w-4" />}</button><span className={cn('min-w-0 flex-1 truncate text-[12px]', task.status === 'completed' && 'text-[var(--ink-muted)] line-through')}>{task.title}</span><span className="rounded-md bg-[var(--surface-subtle)] px-2 py-1 text-[9px] text-[var(--ink-muted)]">{t(`projectsModule.tasks.status.${statusKey}`)}</span><span className="text-[9px] text-[var(--ink-muted)]">{task.key}</span></div>;
}

function ProjectGoalRow({ goal }: { goal: GoalItem }) {
  return <div className="flex items-center gap-3 px-3.5 py-3"><Goal className="h-4 w-4 text-[var(--ink-muted)]" /><span className="min-w-0 flex-1 truncate text-[12px] font-medium">{goal.title}</span><span className="text-[10px] text-[var(--ink-muted)]">{goal.status}</span><ChevronRight className="h-3.5 w-3.5 text-[var(--ink-muted)]" /></div>;
}
