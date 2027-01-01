/**
 * @file src/components/LibraryView.tsx
 * @description Library workspace shell hosting resizable/snap-collapsible sidebars,
 * Home, Drive, Knowledge Bases, Works, Attachments, and Page Editor.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { PanelLeftOpen } from 'lucide-react';
import '../features/library/i18n';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { cn } from '../utils/cn';
import { compressImageFile } from '../utils/imageFile';
import { useResizablePane } from '../features/library/hooks/useResizablePane';
import {
  CollapsedPaneRailButton,
  ResizablePaneHandle,
} from '../features/library/components/ResizablePaneHandle';
import {
  LibrarySidebar,
  MyDocsFloatingPanel,
} from '../features/library/components/LibrarySidebar';
import { LibraryHomeView } from '../features/library/components/LibraryHomeView';
import { PageEditorView } from '../features/library/components/PageEditorView';
import {
  KnowledgeBaseDetailView,
  KnowledgeBasesOverview,
  KnowledgeBaseSettingsView,
} from '../features/library/components/KnowledgeBaseViews';
import { DriveView } from '../features/library/components/DriveView';
import { WorksView } from '../features/library/components/WorksView';
import { AttachmentsView } from '../features/library/components/AttachmentsView';
import { CreateKnowledgeBaseModal } from '../features/library/components/CreateKnowledgeBaseModal';
import { DURATION } from '../lib/motion';
import type {
  LibrarySection,
  LibrarySortConfig,
  LibraryTabKind,
  StorageProviderId,
} from '../features/library/types';

export function LibraryView() {
  const { t, i18n } = useTranslation();
  const locale: 'ar' | 'en' = i18n.language?.startsWith('en') ? 'en' : 'ar';
  const isRtl = locale === 'ar';

  const {
    agents,
    libraryDocs,
    knowledgeBases,
    kbFolders,
    driveFiles,
    libraryAttachments,
    pageAgentTopics,
    librarySidebarWidth,
    librarySidebarCollapsed,
    pageAgentDrawerWidth,
    pageAgentDrawerOpen,
    myDocsPanelWidth,
    installedStorageIds,
    storageChannels,
    libraryLaunchTarget,
    clearLibraryLaunchTarget,
    setActiveView,
    setModal,
    openMarketForStorageIntegration,
    showToast,
    createLibraryDoc,
    updateLibraryDoc,
    renameLibraryDoc,
    duplicateLibraryDoc,
    toggleFavoriteLibraryDoc,
    deleteLibraryDoc,
    restoreDocVersion,
    createKnowledgeBase,
    updateKnowledgeBase,
    toggleFavoriteKnowledgeBase,
    deleteKnowledgeBase,
    connectKbNotion,
    createKbFolder,
    addDriveFiles,
    deleteDriveFiles,
    deleteLibraryAttachment,
    approveStorageChannelConsent,
    revokeStorageChannelConsent,
    syncStorageChannel,
    transferDriveFileAction,
    createPageAgentTopic,
    sendPageAgentMessage,
    setLibrarySidebarWidth,
    setLibrarySidebarCollapsed,
    setPageAgentDrawerWidth,
    setPageAgentDrawerOpen,
  } = useWorkspaceStore();

  const [activeTarget, setActiveTarget] = useState<LibraryTabKind>({
    type: 'section',
    section: 'home',
  });

  // UI state
  const [docsSort, setDocsSort] = useState<LibrarySortConfig>({ field: 'custom', direction: 'asc' });
  const [kbSort, setKbSort] = useState<LibrarySortConfig>({ field: 'custom', direction: 'asc' });
  const [driveSort, setDriveSort] = useState<LibrarySortConfig>({ field: 'date', direction: 'desc' });
  const [createKbOpen, setCreateKbOpen] = useState(false);
  const [myDocsPanelOpen, setMyDocsPanelOpen] = useState(false);
  const [mobileLibSidebarOpen, setMobileLibSidebarOpen] = useState(false);
  const [pendingUploadKbId, setPendingUploadKbId] = useState<string | null>(null);
  const [pendingUploadProvider, setPendingUploadProvider] = useState<StorageProviderId>('axoz');
  const [driveInitialTab, setDriveInitialTab] = useState<'all' | 'channels'>('all');
  const [driveLaunchNonce, setDriveLaunchNonce] = useState(0);

  useEffect(() => {
    if (!libraryLaunchTarget) return;
    const nextDriveTab = libraryLaunchTarget === 'drive-channels' ? 'channels' : 'all';
    setDriveInitialTab(nextDriveTab);
    setDriveLaunchNonce((n) => n + 1);
    setActiveTarget({ type: 'section', section: 'drive' });
    clearLibraryLaunchTarget();
  }, [libraryLaunchTarget, clearLibraryLaunchTarget]);

  const attachmentsBytes = useMemo(
    () => libraryAttachments.reduce((sum, item) => sum + item.sizeBytes, 0),
    [libraryAttachments]
  );

  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  // Smooth draggable & snap-collapsible Library sidebar
  const {
    isDragging: isLibSidebarDragging,
    startResize: startLibSidebarResize,
    resetWidth: resetLibSidebarWidth,
  } = useResizablePane({
    width: librarySidebarWidth,
    collapsed: librarySidebarCollapsed,
    onWidthChange: setLibrarySidebarWidth,
    onCollapsedChange: setLibrarySidebarCollapsed,
    side: 'inline-start',
    isRtl,
    minWidth: 204,
    maxWidth: 420,
    defaultWidth: 256,
    collapseThreshold: 128,
  });

  const navigateTarget = useCallback((target: LibraryTabKind) => {
    setActiveTarget(target);
    setMobileLibSidebarOpen(false);
  }, []);

  const handleCreateDoc = (kbId: string | null = null) => {
    const docId = createLibraryDoc({ kbId, locale });
    navigateTarget({ type: 'doc', docId });
  };

  const handleDeleteDoc = (docId: string) => {
    deleteLibraryDoc(docId);
    if (activeTarget.type === 'doc' && activeTarget.docId === docId) {
      setActiveTarget({ type: 'section', section: 'home' });
    }
  };

  const handleDeleteKb = (kbId: string) => {
    deleteKnowledgeBase(kbId);
    navigateTarget({ type: 'section', section: 'kbs' });
  };

  const ingestFileList = (
    fileList: FileList | null,
    kbId: string | null,
    provider: StorageProviderId = 'axoz'
  ) => {
    if (!fileList || fileList.length === 0) return;
    const arr = Array.from(fileList);
    // Image previews are persisted with the drive file, so they go through the same bounded
    // compression as every other stored image (see utils/imageFile.ts).
    Promise.all(
      arr.map(async (file) => {
        const base = { name: file.name, size: file.size, type: file.type };
        if (!file.type.startsWith('image/')) return base;
        const compressed = await compressImageFile(file, { maxEdge: 640, maxBytes: 200_000 });
        return compressed ? { ...base, previewUrl: compressed.dataUrl } : base;
      })
    ).then((payload) => {
      addDriveFiles(payload, kbId, provider);
      showToast(t('libraryModule.drive.uploadedToast', { count: payload.length }));
    });
  };

  const triggerFileUpload = (kbId: string | null, provider: StorageProviderId = 'axoz') => {
    setPendingUploadKbId(kbId);
    setPendingUploadProvider(provider);
    fileInputRef.current?.click();
  };

  const triggerFolderUpload = (kbId: string | null, provider: StorageProviderId = 'axoz') => {
    setPendingUploadKbId(kbId);
    setPendingUploadProvider(provider);
    folderInputRef.current?.click();
  };

  const activeDoc =
    activeTarget.type === 'doc'
      ? libraryDocs.find((d) => d.id === activeTarget.docId) ?? null
      : null;
  const activeKb =
    activeTarget.type === 'kb'
      ? knowledgeBases.find((k) => k.id === activeTarget.kbId) ?? null
      : null;

  const sidebarProps = {
    activeTarget,
    isRtl,
    docs: libraryDocs,
    knowledgeBases,
    kbFolders,
    driveFiles,
    docsSort,
    kbSort,
    onChangeDocsSort: setDocsSort,
    onChangeKbSort: setKbSort,
    onGoHomeWorkspace: () => setActiveView('home'),
    onSelectSection: (section: LibrarySection) => navigateTarget({ type: 'section', section }),
    onOpenDoc: (docId: string) => navigateTarget({ type: 'doc', docId }),
    onCreateDoc: (kbId?: string | null) => handleCreateDoc(kbId ?? null),
    onRenameDoc: renameLibraryDoc,
    onDuplicateDoc: (docId: string) => {
      const copyId = duplicateLibraryDoc(docId);
      if (copyId) navigateTarget({ type: 'doc', docId: copyId });
    },
    onToggleFavoriteDoc: toggleFavoriteLibraryDoc,
    onDeleteDoc: handleDeleteDoc,
    onOpenKb: (kbId: string, showSettings?: boolean) =>
      navigateTarget({ type: 'kb', kbId, showSettings }),
    onToggleFavoriteKb: toggleFavoriteKnowledgeBase,
    onCreateKbFolder: (kbId: string) => {
      createKbFolder(kbId, locale === 'ar' ? 'مجلد جديد' : 'New folder');
    },
    onUploadFile: triggerFileUpload,
    onUploadFolder: triggerFolderUpload,
    onConnectNotion: (kbId: string) => {
      connectKbNotion(kbId);
      showToast(t('libraryModule.addMenu.notionConnected'));
    },
    onOpenMyDocsPanel: () => setMyDocsPanelOpen(true),
    onOpenHelp: () => setModal('help', true),
    onOpenSettings: () => setModal('settings', true),
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="relative flex h-full w-full overflow-hidden bg-[var(--surface-sidebar)]">
      {/* Hidden Real File & Folder Upload Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          ingestFileList(e.target.files, pendingUploadKbId, pendingUploadProvider);
          e.target.value = '';
        }}
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        webkitdirectory=""
        className="hidden"
        onChange={(e) => {
          ingestFileList(e.target.files, pendingUploadKbId, pendingUploadProvider);
          e.target.value = '';
        }}
      />

      {/* Desktop Resizable & Snap-Collapsible Library Sidebar */}
      {!librarySidebarCollapsed && (
        <>
          <aside
            style={{ width: librarySidebarWidth }}
            className="hidden h-full shrink-0 lg:block"
          >
            <LibrarySidebar {...sidebarProps} />
          </aside>

          <ResizablePaneHandle
            position="start"
            isDragging={isLibSidebarDragging}
            onPointerDown={startLibSidebarResize}
            onDoubleClick={resetLibSidebarWidth}
            ariaLabel={t('libraryModule.common.resizeSidebar')}
          />
        </>
      )}

      {/* Mobile Slide-Over Library Sidebar */}
      <AnimatePresence>
        {mobileLibSidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileLibSidebarOpen(false)}
              className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[1px] lg:hidden"
            />
            <motion.aside
              initial={{ x: isRtl ? '100%' : '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: isRtl ? '100%' : '-100%' }}
              transition={{ duration: DURATION.base }}
              className="fixed inset-y-0 start-0 z-50 w-[268px] border-e border-[var(--border-hairline)] shadow-xl lg:hidden"
            >
              <LibrarySidebar {...sidebarProps} onCloseMobile={() => setMobileLibSidebarOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Compact controls stay available on mobile and when the sidebar is collapsed */}
        <div
          className={cn(
            'h-11 shrink-0 items-center gap-2 bg-[var(--surface-sidebar)] px-2.5',
            librarySidebarCollapsed ? 'flex' : 'flex lg:hidden'
          )}
        >
          {/* Mobile Library Drawer Button */}
          <button
            type="button"
            onClick={() => setMobileLibSidebarOpen(true)}
            aria-label={t('libraryModule.common.expandSidebar')}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] lg:hidden"
          >
            <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} />
          </button>

          {/* Reopen button when Library Sidebar is collapsed/locked */}
          {librarySidebarCollapsed && (
            <CollapsedPaneRailButton
              side="end"
              onClick={() => setLibrarySidebarCollapsed(false)}
              ariaLabel={t('libraryModule.common.expandSidebar')}
              className="h-7 w-7 shrink-0"
            />
          )}
        </div>

        {/* Floating My docs slide-over panel */}
        <MyDocsFloatingPanel
          open={myDocsPanelOpen}
          width={myDocsPanelWidth}
          docs={libraryDocs}
          sort={docsSort}
          isRtl={isRtl}
          onChangeSort={setDocsSort}
          onOpenDoc={(docId) => navigateTarget({ type: 'doc', docId })}
          onClose={() => setMyDocsPanelOpen(false)}
        />

        {/* Active View Surface */}
        <div className="min-h-0 flex-1 overflow-hidden bg-[var(--surface-canvas)] lg:rounded-ss-2xl lg:border-s lg:border-t lg:border-[var(--border-hairline)]">
          {activeTarget.type === 'section' && activeTarget.section === 'home' && (
            <LibraryHomeView
              docs={libraryDocs}
              driveFiles={driveFiles}
              locale={locale}
              onNewPage={() => handleCreateDoc(null)}
              onUploadFile={() => triggerFileUpload(null)}
              onUploadFolder={() => triggerFolderUpload(null)}
              onNewKb={() => setCreateKbOpen(true)}
              onOpenDoc={(docId) => navigateTarget({ type: 'doc', docId })}
              onOpenDrive={() => navigateTarget({ type: 'section', section: 'drive' })}
            />
          )}

          {activeTarget.type === 'section' && activeTarget.section === 'drive' && (
            <DriveView
              key={`drive-${driveLaunchNonce}`}
              initialTab={driveInitialTab}
              files={driveFiles}
              attachmentsBytes={attachmentsBytes}
              installedStorageIds={installedStorageIds}
              storageChannels={storageChannels}
              sort={driveSort}
              isRtl={isRtl}
              locale={locale}
              onChangeSort={setDriveSort}
              onCreateKb={() => setCreateKbOpen(true)}
              onUploadFile={(provider) => triggerFileUpload(null, provider)}
              onUploadFolder={(provider) => triggerFolderUpload(null, provider)}
              onDropFiles={(files, provider) => ingestFileList(files, null, provider)}
              onDeleteFiles={deleteDriveFiles}
              onGoToMarket={(providerId) => openMarketForStorageIntegration(providerId)}
              onApproveConsent={approveStorageChannelConsent}
              onRevokeConsent={revokeStorageChannelConsent}
              onSyncChannel={syncStorageChannel}
              onTransferFile={transferDriveFileAction}
            />
          )}

          {activeTarget.type === 'section' && activeTarget.section === 'kbs' && (
            <KnowledgeBasesOverview
              knowledgeBases={knowledgeBases}
              locale={locale}
              onCreateKbModal={() => setCreateKbOpen(true)}
              onOpenKb={(kbId) => navigateTarget({ type: 'kb', kbId, showSettings: false })}
            />
          )}

          {activeTarget.type === 'section' && activeTarget.section === 'works' && <WorksView />}

          {activeTarget.type === 'section' && activeTarget.section === 'attachments' && (
            <AttachmentsView
              items={libraryAttachments}
              onDelete={deleteLibraryAttachment}
              onToast={showToast}
            />
          )}

          {activeTarget.type === 'kb' && activeKb && activeTarget.showSettings && (
            <KnowledgeBaseSettingsView
              kb={activeKb}
              onBackToKb={(kbId) => navigateTarget({ type: 'kb', kbId, showSettings: false })}
              onSaveKb={updateKnowledgeBase}
              onDeleteKb={handleDeleteKb}
              onToast={showToast}
            />
          )}

          {activeTarget.type === 'kb' && activeKb && !activeTarget.showSettings && (
            <KnowledgeBaseDetailView
              kb={activeKb}
              folders={kbFolders}
              docs={libraryDocs}
              files={driveFiles}
              sort={kbSort}
              isRtl={isRtl}
              locale={locale}
              onChangeSort={setKbSort}
              onDeleteKb={handleDeleteKb}
              onCreateDoc={(kbId) => handleCreateDoc(kbId)}
              onOpenDoc={(docId) => navigateTarget({ type: 'doc', docId })}
              onCreateFolder={createKbFolder}
              onUploadFile={(kbId) => triggerFileUpload(kbId)}
              onUploadFolder={(kbId) => triggerFolderUpload(kbId)}
              onDropFiles={(kbId, files) => ingestFileList(files, kbId)}
              onDeleteFile={(fileId) => deleteDriveFiles([fileId])}
              onConnectNotion={(kbId) => {
                connectKbNotion(kbId);
                showToast(t('libraryModule.addMenu.notionConnected'));
              }}
            />
          )}

          {activeTarget.type === 'doc' && activeDoc && (
            <PageEditorView
              doc={activeDoc}
              agents={agents}
              topics={pageAgentTopics}
              isRtl={isRtl}
              locale={locale}
              drawerOpen={pageAgentDrawerOpen}
              drawerWidth={pageAgentDrawerWidth}
              onDrawerOpenChange={setPageAgentDrawerOpen}
              onDrawerWidthChange={setPageAgentDrawerWidth}
              onBack={() => navigateTarget({ type: 'section', section: 'home' })}
              onUpdateDoc={updateLibraryDoc}
              onToggleFavorite={toggleFavoriteLibraryDoc}
              onDuplicateDoc={(docId) => {
                const copyId = duplicateLibraryDoc(docId);
                if (copyId) navigateTarget({ type: 'doc', docId: copyId });
              }}
              onDeleteDoc={handleDeleteDoc}
              onRestoreVersion={restoreDocVersion}
              onSendAgentMessage={sendPageAgentMessage}
              onCreateAgentTopic={createPageAgentTopic}
              onConnectMarket={() => setActiveView('market')}
              onToast={showToast}
            />
          )}
        </div>
      </div>

      {/* Create Knowledge Base Modal */}
      <CreateKnowledgeBaseModal
        open={createKbOpen}
        onClose={() => setCreateKbOpen(false)}
        onCreate={(payload) => {
          const kbId = createKnowledgeBase(payload);
          navigateTarget({ type: 'kb', kbId, showSettings: false });
        }}
      />
    </div>
  );
}
