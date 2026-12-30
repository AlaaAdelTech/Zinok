import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Circle,
  Code2,
  Ellipsis,
  ExternalLink,
  FileText,
  Folder,
  Goal,
  Grid2X2,
  List,
  MessageCircle,
  Plus,
  Search,
  Settings,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import './i18n';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { createProjectIdentifier } from './projectsLogic';
import type { ProjectDraft, WorkspaceProject } from './types';
import type { GoalItem, WorkTaskItem } from '../tasks/types';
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
  const {
    projects,
    agents,
    workTasks,
    goals,
    conversations,
    knowledgeBases,
    authUser,
    settings,
    activeConversationId,
    createProject,
    updateProject,
    toggleProjectFavorite,
    deleteProject,
    openProject,
    openProjectsIndex,
    closeProject,
    sendMessage,
    setComposerDraft,
    openConversation,
    addWorkTask,
    updateWorkTaskStatus,
    addGoal,
    showToast,
  } = useWorkspaceStore();
  const [tab, setTab] = useState<ProjectTab>('home');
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

  const project = projects.find((item) => item.id === projectId) ?? null;
  const projectTasks = useMemo(() => workTasks.filter((task) => task.projectId === projectId), [workTasks, projectId]);
  const projectGoals = useMemo(() => goals.filter((goal) => goal.projectId === projectId), [goals, projectId]);
  const projectConversations = useMemo(() => conversations.filter((conversation) => conversation.projectId === projectId), [conversations, projectId]);
  const activeConversation = projectConversations.find((conversation) => conversation.id === activeConversationId) ?? null;
  const mainAgent = agents.find((agent) => agent.id === project?.mainAgentId) ?? agents[0] ?? null;

  useEffect(() => {
    setTab('home');
    setSettingsTab('general');
    setSwitcherOpen(false);
    setDialog(null);
  }, [projectId]);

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

  const handleSendMessage = (event: React.FormEvent) => {
    event.preventDefault();
    const clean = messageDraft.trim();
    if (!clean) return;
    setComposerDraft(clean);
    sendMessage(clean);
    setMessageDraft('');
  };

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

  const toggleKnowledgeBase = (kbId: string) => {
    const exists = project.knowledgeBaseIds.includes(kbId);
    updateProject(project.id, { knowledgeBaseIds: exists ? project.knowledgeBaseIds.filter((id) => id !== kbId) : [...project.knowledgeBaseIds, kbId] });
  };

  const changeTab = (next: ProjectTab) => {
    setTab(next);
    if (next !== 'home') useWorkspaceStore.setState({ activeConversationId: null });
  };

  const renderProjectHome = () => (
    <div className="mx-auto flex h-full w-full max-w-[1050px] flex-col items-center overflow-y-auto px-6 pb-8 pt-[min(9vh,88px)]">
      <h1 className="text-center text-[22px] font-semibold">{t('projectsModule.home.title')}</h1>
      <p className="mt-2 text-center text-[12px] text-[var(--ink-muted)]">{t('projectsModule.home.subtitle')}</p>
      {activeConversation ? (
        <div className="mt-8 flex w-full max-w-[650px] flex-1 flex-col gap-3 overflow-y-auto pb-5">
          <div className="mb-2 flex items-center justify-between border-b border-[var(--border-hairline)] pb-3"><span className="text-[13px] font-semibold">{activeConversation.title}</span><button type="button" onClick={() => useWorkspaceStore.setState({ activeConversationId: null })} className="rounded-md p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]" aria-label={t('projectsModule.common.close')}><X className="h-4 w-4" /></button></div>
          {activeConversation.messages.map((message) => <div key={message.id} className={cn('max-w-[85%] whitespace-pre-wrap rounded-xl px-3.5 py-2.5 text-[12px] leading-5', message.role === 'user' ? 'ms-auto bg-[var(--surface-active)]' : 'me-auto bg-[var(--surface-subtle)]')}>{message.content}</div>)}
        </div>
      ) : <div className="mt-8 flex w-full max-w-[650px] flex-1 flex-col justify-center">
        <div className="composer-surface overflow-hidden rounded-xl">
          <form onSubmit={handleSendMessage}>
            <textarea id="project-composer" value={messageDraft} onChange={(event) => setMessageDraft(event.target.value)} placeholder={t('projectsModule.home.composer')} rows={4} className="w-full resize-y bg-transparent px-3.5 py-3 text-[13px] text-[var(--ink-primary)] outline-none placeholder:text-[var(--ink-muted)]" />
            <div className="flex items-center justify-between border-t border-[var(--border-hairline)] px-3 py-2">
              <div className="flex min-w-0 items-center gap-2 text-[11px] text-[var(--ink-muted)]"><span className="truncate">{mainAgent?.name ?? 'Zinok'}</span><span aria-hidden="true">·</span><span>{locale === 'ar' ? 'بيئة سحابية' : 'Cloud sandbox'}</span></div>
              <button type="submit" disabled={!messageDraft.trim()} aria-label={t('projectsModule.home.send')} className="rounded-full bg-[var(--ink-primary)] p-2 text-[var(--surface-card)] disabled:opacity-35"><ArrowRight className={cn('h-3.5 w-3.5', isRtl && 'rotate-180')} /></button>
            </div>
          </form>
        </div>
        <section className="mt-5 overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)]">
          <div className="flex items-center justify-between px-3.5 py-3"><div className="text-[11px] font-semibold">{t('projectsModule.home.getStarted')} <span className="ms-1 font-normal text-[var(--ink-muted)]">{t('projectsModule.home.progress', { done: Number(projectTasks.some((task) => task.status === 'completed')) + Number(projectConversations.length > 0), total: 2 })}</span></div><button type="button" onClick={() => useWorkspaceStore.setState({ activeProjectId: null })} aria-label={t('projectsModule.common.close')} className="text-[var(--ink-muted)]"><X className="h-3.5 w-3.5" /></button></div>
          <div className="divide-y divide-[var(--border-hairline)] px-3.5">
            <button type="button" onClick={() => changeTab('tasks')} className="flex w-full items-center justify-between py-3 text-start"><span className="flex items-center gap-2 text-[12px]"><Circle className="h-3.5 w-3.5 text-[var(--border-strong)]" />{t('projectsModule.home.bringTasks')}</span><span className="rounded-md border border-[var(--border-hairline)] px-2.5 py-1 text-[10px]">{t('projectsModule.home.newTask')}</span></button>
            <button type="button" onClick={() => { setTab('home'); document.getElementById('project-composer')?.focus(); }} className="flex w-full items-center justify-between py-3 text-start"><span className="flex items-center gap-2 text-[12px]"><Circle className="h-3.5 w-3.5 text-[var(--border-strong)]" />{t('projectsModule.home.firstChat')}</span><span className="rounded-md border border-[var(--border-hairline)] px-2.5 py-1 text-[10px]">{t('projectsModule.home.startChatting')}</span></button>
          </div>
          <div className="border-t border-[var(--border-hairline)] px-3.5 py-3">
            <div className="mb-2.5 flex flex-wrap items-center gap-2"><span className="text-[11px] font-semibold">{t('projectsModule.home.connect')}</span><span className="text-[10px] text-[var(--ink-muted)]">{t('projectsModule.home.connectHint')}</span></div>
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
              <ConnectCard icon={<Code2 className="h-3.5 w-3.5" />} title={t('projectsModule.home.codeFolders')} description={t('projectsModule.home.codeFoldersDesc')} onClick={() => setDialog('code')} />
              <ConnectCard icon={<ExternalLink className="h-3.5 w-3.5" />} title={t('projectsModule.home.siteReview')} description={t('projectsModule.home.siteReviewDesc')} onClick={() => setDialog('site')} />
              <ConnectCard icon={<FileText className="h-3.5 w-3.5" />} title={t('projectsModule.home.knowledgeBases')} description={t('projectsModule.home.knowledgeBasesDesc')} onClick={() => setDialog('knowledge')} />
              <ConnectCard icon={<Goal className="h-3.5 w-3.5" />} title={t('projectsModule.home.goals')} description={t('projectsModule.home.goalsDesc')} onClick={() => changeTab('goals')} />
            </div>
          </div>
        </section>
        {projectConversations.length > 0 && <div className="mt-5 w-full"><div className="mb-2 text-[11px] font-semibold">{t('projectsModule.home.topics')}</div><div className="flex flex-wrap gap-2">{projectConversations.slice(0, 4).map((conversation) => <button key={conversation.id} type="button" onClick={() => openConversation(conversation.id)} className="rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-[11px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]">{conversation.title}</button>)}</div></div>}
      </div>}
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
          {settingsTab === 'members' && <section><div className="mb-4 flex items-center justify-between"><div><h2 className="text-[13px] font-semibold">{t('projectsModule.settings.members')}</h2><p className="mt-1 text-[11px] text-[var(--ink-muted)]">{t('projectsModule.home.agents')}</p></div><button type="button" onClick={() => setDialog('invite')} className="rounded-lg bg-[var(--ink-primary)] px-3 py-2 text-[10px] text-[var(--surface-card)]">{t('projectsModule.settings.inviteAgents')}</button></div><div className="divide-y divide-[var(--border-hairline)] rounded-lg border border-[var(--border-hairline)]">{project.memberAgentIds.map((id) => { const agent = agents.find((item) => item.id === id); if (!agent) return null; return <div key={id} className="flex items-center justify-between px-3.5 py-3"><div className="flex items-center gap-2.5"><span className="h-7 w-7 rounded-full" style={{ backgroundColor: agent.color }} /><span className="text-[12px]">{agent.name}</span>{id === project.mainAgentId && <span className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[9px] text-[var(--ink-muted)]">{t('projectsModule.home.lead')}</span>}</div>{id !== project.mainAgentId && <button type="button" onClick={() => updateProject(project.id, { memberAgentIds: project.memberAgentIds.filter((item) => item !== id) })} className="text-[var(--ink-muted)] hover:text-red-600" aria-label={t('projectsModule.common.remove')}><X className="h-3.5 w-3.5" /></button>}</div>})}{project.memberAgentIds.length === 0 && <p className="p-4 text-[11px] text-[var(--ink-muted)]">{t('projectsModule.settings.noMembers')}</p>}</div></section>}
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

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="flex h-full min-w-0 overflow-hidden bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      <aside className="relative z-10 flex h-full w-[236px] shrink-0 flex-col border-e border-[var(--border-hairline)] bg-[var(--surface-sidebar)] px-2.5 py-2.5">
        <div className="flex h-9 items-center gap-2">
          <button type="button" onClick={closeProject} aria-label={t('projectsModule.common.back')} className="rounded-md p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]"><ChevronLeft className="h-4 w-4" /></button>
          <button type="button" onClick={() => openProjectsIndex()} title={t('projectsModule.common.back')}><ProjectLogo project={project} size="large" /></button>
          <div className="relative min-w-0 flex-1">
            <button type="button" onClick={() => setSwitcherOpen((value) => !value)} aria-expanded={switcherOpen} className="flex max-w-full items-center gap-1 rounded-md px-1.5 py-1 text-[12px] font-semibold hover:bg-[var(--surface-hover)]"><span className="truncate">{project.name}</span><ChevronsUpDown className="h-3 w-3 shrink-0 text-[var(--ink-muted)]" /></button>
            {switcherOpen && <div className="popover-surface absolute start-0 top-full z-50 mt-1 w-[230px] rounded-lg p-1"><label className="flex h-8 items-center gap-2 border-b border-[var(--border-hairline)] px-2 text-[var(--ink-muted)]"><Search className="h-3 w-3" /><input autoFocus value={switcherQuery} onChange={(event) => setSwitcherQuery(event.target.value)} placeholder={t('projectsModule.switcher.search')} className="min-w-0 flex-1 bg-transparent text-[11px] outline-none" /></label><div className="max-h-48 overflow-y-auto pt-1">{switcherProjects.map((item) => <button key={item.id} type="button" onClick={() => { openProject(item.id); setSwitcherOpen(false); setSwitcherQuery(''); }} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-start text-[11px] hover:bg-[var(--surface-hover)]"><ProjectLogo project={item} /><span className="min-w-0 flex-1 truncate">{item.name}</span>{item.id === project.id && <Check className="h-3.5 w-3.5" />}</button>)}{switcherProjects.length === 0 && <div className="px-2 py-3 text-[10px] text-[var(--ink-muted)]">{t('projectsModule.switcher.noProjects')}</div>}</div></div>}
          </div>
          <button type="button" onClick={() => toggleProjectFavorite(project.id)} aria-label={t(project.favorite ? 'projectsModule.list.removeFavorite' : 'projectsModule.list.addFavorite')} className="rounded-md p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]">{project.favorite ? <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" /> : <Star className="h-3.5 w-3.5" />}</button>
        </div>
        <nav className="mt-3 space-y-0.5" aria-label={t('projectsModule.nav.home')}>
          {(['home', 'tasks', 'settings'] as const).map((item) => <button key={item} type="button" onClick={() => changeTab(item)} className={cn('flex h-8 w-full items-center gap-2 rounded-lg px-2 text-start text-[12px] transition-colors', tab === item ? 'bg-[var(--surface-active)] font-medium text-[var(--ink-primary)]' : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]')}>
            {item === 'home' ? <Circle className="h-3.5 w-3.5" /> : item === 'tasks' ? <Check className="h-3.5 w-3.5" /> : <Settings className="h-3.5 w-3.5" />}{t(`projectsModule.nav.${item}`)}
          </button>)}
        </nav>
        <section className="mt-5 min-h-0 overflow-y-auto">
          <div className="flex h-8 items-center justify-between px-2 text-[11px] font-medium text-[var(--ink-muted)]"><span>{t('projectsModule.home.agents')}</span><button type="button" onClick={() => setDialog('invite')} title={t('projectsModule.home.inviteAgents')} className="rounded p-1 hover:bg-[var(--surface-hover)]"><Plus className="h-3.5 w-3.5" /></button></div>
          {project.memberAgentIds.map((id) => { const agent = agents.find((item) => item.id === id); if (!agent) return null; return <div key={id} className="flex h-8 items-center gap-2 rounded-md px-2 text-[11px] text-[var(--ink-secondary)]"><span className="h-4 w-4 rounded-full" style={{ backgroundColor: agent.color }} /><span className="min-w-0 flex-1 truncate">{agent.name}</span>{id === project.mainAgentId && <span className="text-[9px] text-[var(--ink-muted)]">{t('projectsModule.home.lead')}</span>}</div>; })}
          <div className="mt-4 flex h-8 items-center justify-between px-2 text-[11px] font-medium text-[var(--ink-muted)]"><span>{t('projectsModule.home.topics')}</span><button type="button" title={t('projectsModule.home.newTopic')} onClick={() => { setTab('home'); useWorkspaceStore.setState({ activeConversationId: null }); }} className="rounded p-1 hover:bg-[var(--surface-hover)]"><Plus className="h-3.5 w-3.5" /></button></div>
          {projectConversations.length === 0 ? <p className="px-2 py-1 text-[10px] text-[var(--ink-muted)]">{t('projectsModule.home.noTopics')}</p> : projectConversations.slice(0, 12).map((conversation) => <button key={conversation.id} type="button" onClick={() => { setTab('home'); openConversation(conversation.id); }} className={cn('flex h-8 w-full items-center gap-2 rounded-md px-2 text-start text-[10.5px] hover:bg-[var(--surface-hover)]', activeConversationId === conversation.id ? 'bg-[var(--surface-active)]' : 'text-[var(--ink-secondary)]')}><MessageCircle className="h-3 w-3 shrink-0" /><span className="truncate">{conversation.title}</span></button>)}
        </section>
        <div className="mt-auto border-t border-[var(--border-hairline)] px-2 pt-2 text-[10px] text-[var(--ink-muted)]">{authUser?.displayName || settings.displayName}</div>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex h-11 shrink-0 items-center justify-between border-b border-[var(--border-hairline)] px-5">
          <div className="flex items-center gap-1">{(['home', 'tasks', 'settings'] as const).map((item) => <button key={item} type="button" onClick={() => changeTab(item)} className={cn('rounded-md px-2.5 py-1.5 text-[11px]', tab === item || (item === 'tasks' && tab === 'goals') ? 'bg-[var(--surface-active)] font-medium' : 'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]')}>{t(`projectsModule.nav.${item}`)}</button>)}{(tab === 'tasks' || tab === 'goals') && <button type="button" onClick={() => changeTab('goals')} className={cn('rounded-md px-2.5 py-1.5 text-[11px]', tab === 'goals' ? 'bg-[var(--surface-active)] font-medium' : 'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]')}>{t('projectsModule.nav.goals')}</button>}</div>
          <div className="truncate text-[10px] text-[var(--ink-muted)]">{project.identifier} · {project.slug}</div>
        </div>
        <div className="min-h-0 flex-1 overflow-hidden">{tab === 'home' ? renderProjectHome() : tab === 'tasks' ? renderTasks() : tab === 'goals' ? renderGoals() : renderSettings()}</div>
      </main>
      {createDialogOpen && <ProjectCreateDialog agents={agents} onClose={() => setCreateDialogOpen(false)} onCreate={createBlankProject} />}
      {dialog === 'code' && <ModalFrame title={t('projectsModule.dialogs.codeTitle')} onClose={() => setDialog(null)}><div className="space-y-3 p-5"><p className="text-[11px] leading-5 text-[var(--ink-secondary)]">{t('projectsModule.dialogs.noDeviceHint')}</p><label className="block space-y-1 text-[11px]">{t('projectsModule.dialogs.device')}<select disabled className="h-9 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 text-[11px] text-[var(--ink-muted)]"><option>{t('projectsModule.dialogs.noDevice')}</option></select></label><label className="block space-y-1 text-[11px]">{t('projectsModule.dialogs.directory')}<input disabled placeholder="/home/user/project" className="h-9 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 text-[11px]" /></label><footer className="flex justify-end border-t border-[var(--border-hairline)] pt-3"><button type="button" onClick={() => setDialog(null)} className="rounded-md border border-[var(--border-hairline)] px-3 py-2 text-[10px]">{t('projectsModule.common.cancel')}</button></footer></div></ModalFrame>}
      {dialog === 'site' && <ModalFrame title={t('projectsModule.dialogs.siteTitle')} onClose={() => setDialog(null)}><form onSubmit={addSite} className="space-y-3 p-5"><ProjectDialogInput label={t('projectsModule.dialogs.siteName')} value={siteName} onChange={setSiteName} placeholder="Marketing site" /><ProjectDialogInput label={t('projectsModule.dialogs.origins')} value={siteOrigin} onChange={setSiteOrigin} placeholder={t('projectsModule.dialogs.originPlaceholder')} /><p className="text-[10px] leading-4 text-[var(--ink-muted)]">{t('projectsModule.dialogs.siteHint')}</p>{siteError && <p role="alert" className="text-[10px] text-red-600">{siteError}</p>}<footer className="flex justify-end gap-2 border-t border-[var(--border-hairline)] pt-3"><button type="button" onClick={() => setDialog(null)} className="rounded-md border border-[var(--border-hairline)] px-3 py-2 text-[10px]">{t('projectsModule.common.cancel')}</button><button type="submit" className="rounded-md bg-[var(--ink-primary)] px-3 py-2 text-[10px] text-[var(--surface-card)]">{t('projectsModule.settings.addSite')}</button></footer></form></ModalFrame>}
      {dialog === 'knowledge' && <ModalFrame title={t('projectsModule.dialogs.kbTitle')} onClose={() => { setDialog(null); setKnowledgeQuery(''); }}><div className="border-b border-[var(--border-hairline)] p-2"><label className="flex h-8 items-center gap-2 rounded-md border border-[var(--border-hairline)] px-2 text-[var(--ink-muted)]"><Search className="h-3 w-3" /><input autoFocus value={knowledgeQuery} onChange={(event) => setKnowledgeQuery(event.target.value)} placeholder={t('projectsModule.dialogs.searchKbs')} className="min-w-0 flex-1 bg-transparent text-[11px] outline-none" /></label></div><div className="max-h-[55vh] overflow-y-auto p-2">{knowledgeBases.filter((kb) => kb.name.toLowerCase().includes(knowledgeQuery.toLowerCase())).map((kb) => { const linked = project.knowledgeBaseIds.includes(kb.id); return <button key={kb.id} type="button" onClick={() => toggleKnowledgeBase(kb.id)} className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-start hover:bg-[var(--surface-hover)]"><FileText className="h-4 w-4 text-blue-600" /><span className="min-w-0 flex-1 truncate text-[12px]">{kb.name}</span><span className="text-[10px] text-[var(--ink-muted)]">{t(linked ? 'projectsModule.dialogs.linked' : 'projectsModule.dialogs.link')}</span>{linked && <Check className="h-3.5 w-3.5" />}</button>; })}{knowledgeBases.length === 0 && <EmptyState title={t('projectsModule.settings.noKnowledgeBases')} />}</div></ModalFrame>}
      {dialog === 'invite' && <ModalFrame title={t('projectsModule.dialogs.inviteTitle')} onClose={() => setDialog(null)}><div className="max-h-[60vh] overflow-y-auto p-2">{agents.filter((agent) => !project.memberAgentIds.includes(agent.id)).map((agent) => <button key={agent.id} type="button" onClick={() => updateProject(project.id, { memberAgentIds: [...project.memberAgentIds, agent.id] })} className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-start hover:bg-[var(--surface-hover)]"><span className="h-6 w-6 rounded-full" style={{ backgroundColor: agent.color }} /><span className="min-w-0 flex-1 truncate text-[12px]">{agent.name}</span><Plus className="h-3.5 w-3.5" /></button>)}{agents.every((agent) => project.memberAgentIds.includes(agent.id)) && <EmptyState title={t('projectsModule.dialogs.noAgents')} />}</div></ModalFrame>}
      {deleteProjectId && <ModalFrame title={t('projectsModule.common.delete')} onClose={() => setDeleteProjectId(null)} width="max-w-[400px]"><div className="p-5"><p className="text-[12px] leading-5 text-[var(--ink-secondary)]">{t('projectsModule.common.confirmDelete')}</p><footer className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setDeleteProjectId(null)} className="rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-[11px]">{t('projectsModule.common.cancel')}</button><button type="button" onClick={() => { deleteProject(deleteProjectId); setDeleteProjectId(null); closeProject(); }} className="rounded-lg bg-red-600 px-3 py-2 text-[11px] font-medium text-white">{t('projectsModule.common.delete')}</button></footer></div></ModalFrame>}
    </div>
  );
}

function ConnectCard({ icon, title, description, onClick }: { icon: React.ReactNode; title: string; description: string; onClick: () => void }) {
  return <button type="button" onClick={onClick} className="min-w-0 rounded-lg border border-[var(--border-hairline)] px-2.5 py-2 text-start transition-colors hover:bg-[var(--surface-hover)]"><span className="flex items-center gap-1.5 text-[10.5px] font-semibold">{icon}<span className="truncate">{title}</span></span><span className="mt-1 block truncate text-[9px] text-[var(--ink-muted)]">{description}</span></button>;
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
