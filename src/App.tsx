import { useCallback, useEffect, useMemo, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AiSettingsModal } from './components/AiSettingsModal';
import { ArchitectBar } from './components/ArchitectBar';
import { DocumentPreview } from './components/DocumentPreview';
import { HeaderBar } from './components/HeaderBar';
import { HealthModal } from './components/HealthModal';
import { ImportModal } from './components/ImportModal';
import { QuickCreateModal } from './components/QuickCreateModal';
import { QuickModifyModal } from './components/QuickModifyModal';
import { ScenariosInsightsView } from './components/ScenariosInsightsView';
import { ScreenStudio } from './components/ScreenStudio';
import { SectionEditor } from './components/SectionEditor';
import { SidebarOutline } from './components/SidebarOutline';
import { SnapshotModal } from './components/SnapshotModal';
import { SupabaseModal } from './components/SupabaseModal';
import { ToastContainer, ToastMessage } from './components/Toast';
import { useBrdHistory } from './hooks/useBrdHistory';
import {
  AiSettings,
  BrdDepth,
  BrdDocument,
  BrdSnapshot,
  CompressionReport,
  SectionId,
  SupabaseConfig,
  ViewMode
} from './types/brd';
import {
  fetchBrdsFromSupabase,
  loadSupabaseConfig,
  saveSupabaseConfig,
  syncBrdToSupabase
} from './utils/supabaseSync';
import { evaluateBrdHealth } from './utils/brdHealth';
import { applyDepthPreset } from './utils/brdModifiers';
import {
  deleteCompressedDocFromIdb,
  loadAllCompressedDocsFromIdb,
  saveCompressedDocToIdb
} from './utils/compressedIdb';
import { exportBrdToDocxBlob } from './utils/docxExport';
import { sanitizeFilename, triggerBlobDownload, triggerTextDownload } from './utils/download';
import { cloneBrd, createId, todayIsoDate } from './utils/id';
import {
  exportBrdToJiraWiki,
  exportBrdToMarkdown,
  exportBrdToSlackSummary
} from './utils/markdownExport';
import {
  loadActiveDocId,
  loadAiSettings,
  loadAllSnapshots,
  loadStoredDocuments,
  loadTheme,
  saveActiveDocId,
  saveAiSettings,
  saveAllSnapshots,
  saveStoredDocuments,
  saveTheme
} from './utils/storage';

export function App() {
  const initialDocs = useMemo(() => loadStoredDocuments(), []);
  const initialActiveId = useMemo(() => {
    const stored = loadActiveDocId(initialDocs[0].id);
    return initialDocs.some((d) => d.id === stored) ? stored : initialDocs[0].id;
  }, [initialDocs]);

  const [docs, setDocs] = useState<BrdDocument[]>(initialDocs);
  const [activeDocId, setActiveDocId] = useState<string>(initialActiveId);
  const [snapshots, setSnapshots] = useState<BrdSnapshot[]>(() => loadAllSnapshots());
  const [aiSettings, setAiSettings] = useState<AiSettings>(() => loadAiSettings());
  const [supabaseConfig, setSupabaseConfig] = useState<SupabaseConfig>(() => loadSupabaseConfig());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());

  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [activeSection, setActiveSection] = useState<SectionId | 'all'>('executiveSummary');
  const [filterQuery, setFilterQuery] = useState('');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [quickModifyOpen, setQuickModifyOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [healthOpen, setHealthOpen] = useState(false);
  const [snapshotOpen, setSnapshotOpen] = useState(false);
  const [aiSettingsOpen, setAiSettingsOpen] = useState(false);
  const [supabaseOpen, setSupabaseOpen] = useState(false);
  const [compressionStats, setCompressionStats] = useState<Pick<
    CompressionReport,
    'originalBytes' | 'compressedBytes' | 'savingsPct'
  > | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const initialDoc = useMemo(
    () => initialDocs.find((d) => d.id === initialActiveId) ?? initialDocs[0],
    [initialDocs, initialActiveId]
  );

  const { doc, canUndo, canRedo, applyChange, resetHistory, undo, redo } =
    useBrdHistory(initialDoc);

  const notify = useCallback((type: ToastMessage['type'], message: string) => {
    const id = createId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  // Sync theme attribute
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveTheme(theme);
  }, [theme]);

  // Keep docs collection synchronized + compress via Master_Compressor LLP1 into IndexedDB
  useEffect(() => {
    setDocs((prevDocs) => {
      const exists = prevDocs.some((d) => d.id === doc.id);
      const updated = exists
        ? prevDocs.map((d) => (d.id === doc.id ? doc : d))
        : [doc, ...prevDocs];
      saveStoredDocuments(updated);
      return updated;
    });
    void saveCompressedDocToIdb(doc)
      .then((stats) => setCompressionStats(stats))
      .catch(() => {});
  }, [doc]);

  // Hydrate any extra LLP1 compressed docs stored in IndexedDB on initial mount
  useEffect(() => {
    void loadAllCompressedDocsFromIdb().then((idbDocs) => {
      if (idbDocs.length === 0) return;
      setDocs((prev) => {
        const map = new Map<string, BrdDocument>();
        for (const d of prev) map.set(d.id, d);
        for (const d of idbDocs) {
          if (!map.has(d.id)) map.set(d.id, d);
        }
        const merged = Array.from(map.values());
        saveStoredDocuments(merged);
        return merged;
      });
    });
  }, []);

  useEffect(() => {
    saveActiveDocId(activeDocId);
  }, [activeDocId]);

  useEffect(() => {
    saveAllSnapshots(snapshots);
  }, [snapshots]);

  const isTestRuntime =
    (import.meta as { env?: { MODE?: string } }).env?.MODE === 'test' ||
    (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent));

  // Hydrate any extra compressed BRDs from Supabase on initial mount in live browser sessions
  useEffect(() => {
    if (isTestRuntime) return;
    if (!supabaseConfig.autoSync || !supabaseConfig.anonKey.trim()) return;
    void fetchBrdsFromSupabase(supabaseConfig)
      .then(({ docs: cloudDocs }) => {
        if (cloudDocs.length === 0) return;
        setDocs((prev) => {
          const map = new Map<string, BrdDocument>();
          for (const d of prev) map.set(d.id, d);
          for (const cd of cloudDocs) {
            const existing = map.get(cd.id);
            if (!existing || cd.updatedAt > existing.updatedAt) {
              map.set(cd.id, cd);
            }
          }
          const merged = Array.from(map.values());
          saveStoredDocuments(merged);
          return merged;
        });
      })
      .catch(() => {});
  }, []);

  // Optional auto-sync compressed BRD to Supabase when enabled & configured
  useEffect(() => {
    if (isTestRuntime) return;
    if (!supabaseConfig.autoSync || !supabaseConfig.anonKey.trim()) return;
    const timer = setTimeout(() => {
      syncBrdToSupabase(doc, supabaseConfig).catch(() => {});
    }, 2000);
    return () => clearTimeout(timer);
  }, [doc, supabaseConfig]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickModifyOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setQuickCreateOpen(false);
        setQuickModifyOpen(false);
        setImportOpen(false);
        setHealthOpen(false);
        setSnapshotOpen(false);
        setAiSettingsOpen(false);
        setSupabaseOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const health = useMemo(() => evaluateBrdHealth(doc), [doc]);

  const docSnapshots = useMemo(
    () => snapshots.filter((s) => s.documentId === doc.id),
    [snapshots, doc.id]
  );

  const handleSelectDoc = (id: string) => {
    const target = docs.find((d) => d.id === id);
    if (!target) return;
    setActiveDocId(target.id);
    resetHistory(cloneBrd(target));
    setMobileSidebarOpen(false);
  };

  const handleCreateDoc = (newDoc: BrdDocument, targetView?: ViewMode) => {
    setDocs((prev) => {
      const next = [newDoc, ...prev];
      saveStoredDocuments(next);
      return next;
    });
    setActiveDocId(newDoc.id);
    resetHistory(cloneBrd(newDoc));
    setActiveSection(newDoc.depth === 'main-only' ? 'functionalRequirements' : 'executiveSummary');
    if (targetView) setViewMode(targetView);
    setMobileSidebarOpen(false);
  };

  const handleDuplicateDoc = (id: string) => {
    const source = docs.find((d) => d.id === id);
    if (!source) return;
    const copy = cloneBrd(source);
    copy.id = createId('brd');
    copy.createdAt = new Date().toISOString();
    copy.updatedAt = copy.createdAt;
    copy.metadata.title = `${source.metadata.title || 'Untitled BRD'} (Copy)`;
    copy.metadata.docCode = `${source.metadata.docCode}-COPY`;
    handleCreateDoc(copy);
    notify('success', `Cloned "${source.metadata.title}".`);
  };

  const handleDeleteDoc = (id: string) => {
    if (docs.length <= 1) {
      notify('info', 'At least one BRD must remain in the workspace.');
      return;
    }
    const target = docs.find((d) => d.id === id);
    const remaining = docs.filter((d) => d.id !== id);
    setDocs(remaining);
    saveStoredDocuments(remaining);
    void deleteCompressedDocFromIdb(id);
    setSnapshots((prev) => prev.filter((s) => s.documentId !== id));
    if (id === doc.id && remaining[0]) {
      setActiveDocId(remaining[0].id);
      resetHistory(cloneBrd(remaining[0]));
    }
    notify('info', `Deleted "${target?.metadata.title || 'BRD'}".`);
  };

  const handleImportDoc = (imported: BrdDocument, mode: 'new' | 'replace') => {
    if (mode === 'replace') {
      const merged: BrdDocument = {
        ...imported,
        id: doc.id,
        createdAt: doc.createdAt
      };
      applyChange(() => merged);
    } else {
      handleCreateDoc(imported);
    }
  };

  const handleToggleSection = (sectionId: SectionId) => {
    applyChange((prev) => ({
      ...prev,
      enabledSections: {
        ...prev.enabledSections,
        [sectionId]: prev.enabledSections[sectionId] === false
      }
    }));
  };

  const handleMoveSection = (sectionId: SectionId, dir: 'up' | 'down') => {
    applyChange((prev) => {
      const idx = prev.sectionOrder.indexOf(sectionId);
      const target = dir === 'up' ? idx - 1 : idx + 1;
      if (idx < 0 || target < 0 || target >= prev.sectionOrder.length) return prev;
      const order = [...prev.sectionOrder];
      const [moved] = order.splice(idx, 1);
      order.splice(target, 0, moved);
      return { ...prev, sectionOrder: order };
    });
  };

  const handleChangeDepth = (depth: BrdDepth) => {
    applyChange((prev) => applyDepthPreset(prev, depth));
    notify(
      'info',
      depth === 'one-pager' || depth === 'express'
        ? 'One-Pager BRD mode enabled.'
        : depth === 'main-only'
          ? 'Main Content Only mode enabled (only core flows, rules, edge cases & screens).'
          : 'Switched to Full Enterprise BRD (all 17 sections active).'
    );
  };

  const handlePullSupabaseDocs = (pulled: BrdDocument[]) => {
    if (pulled.length === 0) return;
    setDocs((prev) => {
      const mergedMap = new Map<string, BrdDocument>();
      for (const d of pulled) mergedMap.set(d.id, d);
      for (const d of prev) if (!mergedMap.has(d.id)) mergedMap.set(d.id, d);
      const next = Array.from(mergedMap.values());
      saveStoredDocuments(next);
      return next;
    });
    setActiveDocId(pulled[0].id);
    resetHistory(cloneBrd(pulled[0]));
  };

  const handleSaveSnapshot = (label: string) => {
    const snap: BrdSnapshot = {
      id: createId('snap'),
      documentId: doc.id,
      label,
      createdAt: new Date().toISOString(),
      version: doc.metadata.version,
      data: cloneBrd(doc)
    };
    setSnapshots((prev) => [snap, ...prev]);
    notify('success', `Saved snapshot "${label}".`);
  };

  const handleRestoreSnapshot = (snapshot: BrdSnapshot) => {
    const restored = cloneBrd(snapshot.data);
    restored.id = doc.id;
    restored.updatedAt = new Date().toISOString();
    restored.metadata.lastUpdated = todayIsoDate();
    applyChange(() => restored);
    notify('success', `Restored snapshot "${snapshot.label}".`);
    setSnapshotOpen(false);
  };

  const handleDeleteSnapshot = (snapshotId: string) => {
    setSnapshots((prev) => prev.filter((s) => s.id !== snapshotId));
    notify('info', 'Snapshot deleted.');
  };

  const copyToClipboard = async (text: string, label: string) => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        notify('success', `Copied ${label} to clipboard.`);
      } else {
        notify('error', 'Clipboard API unavailable in this browser.');
      }
    } catch {
      notify('error', `Failed to copy ${label}.`);
    }
  };

  const handleExportDocx = async () => {
    try {
      const blob = await exportBrdToDocxBlob(doc);
      triggerBlobDownload(blob, `${sanitizeFilename(doc.metadata.title)}.docx`);
      notify('success', 'Downloaded formatted Word (.docx) document.');
    } catch {
      notify('error', 'Failed to generate .docx file.');
    }
  };

  const handleExportMarkdown = () => {
    const md = exportBrdToMarkdown(doc);
    triggerTextDownload(md, `${sanitizeFilename(doc.metadata.title)}.md`, 'text/markdown;charset=utf-8');
    notify('success', 'Downloaded Markdown (.md) document.');
  };

  const handleExportJson = () => {
    triggerTextDownload(
      JSON.stringify(doc, null, 2),
      `${sanitizeFilename(doc.metadata.title)}.brd.json`,
      'application/json;charset=utf-8'
    );
    notify('success', 'Downloaded JSON backup (.brd.json).');
  };

  return (
    <div className="app-shell">
      <HeaderBar
        doc={doc}
        docs={docs}
        health={health}
        viewMode={viewMode}
        theme={theme}
        canUndo={canUndo}
        canRedo={canRedo}
        hasAiKey={Boolean(aiSettings.apiKey.trim())}
        hasSupabase={Boolean(supabaseConfig.anonKey.trim())}
        onSelectDoc={handleSelectDoc}
        onUndo={undo}
        onRedo={redo}
        onChangeViewMode={setViewMode}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        onOpenQuickCreate={() => setQuickCreateOpen(true)}
        onOpenQuickModify={() => setQuickModifyOpen(true)}
        onOpenImport={() => setImportOpen(true)}
        onOpenHealth={() => setHealthOpen(true)}
        onOpenSnapshots={() => setSnapshotOpen(true)}
        onOpenAiSettings={() => setAiSettingsOpen(true)}
        onOpenSupabase={() => setSupabaseOpen(true)}
        onExportDocx={handleExportDocx}
        onExportMarkdown={handleExportMarkdown}
        onExportJson={handleExportJson}
        onPrintPdf={() => window.print()}
        onCopyMarkdown={() => copyToClipboard(exportBrdToMarkdown(doc), 'Markdown BRD')}
        onCopySlack={() => copyToClipboard(exportBrdToSlackSummary(doc), '1-Page Slack/Teams Brief')}
        onCopyJira={() => copyToClipboard(exportBrdToJiraWiki(doc), 'Jira / Confluence Wiki')}
      />

      <div className="mobile-drawer-bar no-print">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setMobileSidebarOpen((v) => !v)}
        >
          {mobileSidebarOpen ? <X size={15} /> : <Menu size={15} />}
          <span>{mobileSidebarOpen ? 'Close Outline' : 'Sections & Drafts'}</span>
        </button>
        <span className="muted-text">{doc.metadata.docCode}</span>
      </div>

      <ArchitectBar
        supabaseConfig={supabaseConfig}
        compressionStats={compressionStats}
        onCreateDoc={handleCreateDoc}
        onOpenAdvancedModal={() => setQuickCreateOpen(true)}
        onNotify={notify}
      />

      <main className={`workspace view-${viewMode}`}>
        <div className={`sidebar-wrapper no-print ${mobileSidebarOpen ? 'open' : ''}`}>
          <SidebarOutline
            doc={doc}
            docs={docs}
            activeSection={activeSection}
            filterQuery={filterQuery}
            onFilterChange={setFilterQuery}
            onSelectSection={(sec) => {
              setActiveSection(sec);
              if (viewMode === 'preview' || viewMode === 'screens') setViewMode('split');
              setMobileSidebarOpen(false);
            }}
            onToggleSection={handleToggleSection}
            onMoveSection={handleMoveSection}
            onChangeDepth={handleChangeDepth}
            onSelectDoc={handleSelectDoc}
            onDuplicateDoc={handleDuplicateDoc}
            onDeleteDoc={handleDeleteDoc}
            onOpenQuickCreate={() => setQuickCreateOpen(true)}
          />
        </div>

        {viewMode === 'screens' ? (
          <section className="editor-pane no-print" aria-label="High-Tech UI/UX Screen Studio">
            <div className="section-card">
              <div className="section-card-header">
                <div>
                  <h2 className="section-title">🖥️ Interactive UI/UX Screen Studio</h2>
                  <p className="section-desc">
                    Click through live prototypes, test validations, trigger Policy/Credit flags, and switch Desktop/Mobile layouts.
                  </p>
                </div>
              </div>
              <ScreenStudio doc={doc} onChange={applyChange} onNotify={notify} />
            </div>
          </section>
        ) : viewMode === 'insights' ? (
          <ScenariosInsightsView
            doc={doc}
            supabaseConfig={supabaseConfig}
            onChange={applyChange}
            onNotify={notify}
            onBackToBrd={() => setViewMode('preview')}
          />
        ) : (
          viewMode !== 'preview' && (
            <SectionEditor
              doc={doc}
              activeSection={activeSection}
              filterQuery={filterQuery}
              supabaseConfig={supabaseConfig}
              onChange={applyChange}
              onSelectSection={setActiveSection}
              onToggleSection={handleToggleSection}
              onNotify={notify}
            />
          )
        )}

        <div
          className={`preview-wrapper ${viewMode === 'editor' || viewMode === 'screens' || viewMode === 'insights' ? 'print-only-hidden' : ''}`}
        >
          <DocumentPreview
            doc={doc}
            onOpenInsights={() => setViewMode('insights')}
            onJumpToSection={(sec) => {
              setActiveSection(sec);
              if (viewMode === 'preview') setViewMode('split');
            }}
          />
        </div>
      </main>

      <QuickCreateModal
        isOpen={quickCreateOpen}
        aiSettings={aiSettings}
        supabaseConfig={supabaseConfig}
        onClose={() => setQuickCreateOpen(false)}
        onCreate={handleCreateDoc}
        onOpenAiSettings={() => setAiSettingsOpen(true)}
        onNotify={notify}
      />

      <QuickModifyModal
        isOpen={quickModifyOpen}
        doc={doc}
        aiSettings={aiSettings}
        onClose={() => setQuickModifyOpen(false)}
        onApply={applyChange}
        onOpenAiSettings={() => setAiSettingsOpen(true)}
        onNotify={notify}
      />

      <ImportModal
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
        onImport={handleImportDoc}
        onNotify={notify}
      />

      <HealthModal
        isOpen={healthOpen}
        report={health}
        onClose={() => setHealthOpen(false)}
        onJumpToSection={(sec) => {
          setActiveSection(sec);
          if (viewMode === 'preview') setViewMode('editor');
        }}
      />

      <SnapshotModal
        isOpen={snapshotOpen}
        doc={doc}
        snapshots={docSnapshots}
        onClose={() => setSnapshotOpen(false)}
        onSaveSnapshot={handleSaveSnapshot}
        onRestoreSnapshot={handleRestoreSnapshot}
        onDeleteSnapshot={handleDeleteSnapshot}
      />

      <AiSettingsModal
        isOpen={aiSettingsOpen}
        settings={aiSettings}
        onClose={() => setAiSettingsOpen(false)}
        onSave={(next) => {
          setAiSettings(next);
          saveAiSettings(next);
        }}
        onNotify={notify}
      />

      <SupabaseModal
        isOpen={supabaseOpen}
        config={supabaseConfig}
        doc={doc}
        onClose={() => setSupabaseOpen(false)}
        onSaveConfig={(next) => {
          setSupabaseConfig(next);
          saveSupabaseConfig(next);
        }}
        onPullDocs={handlePullSupabaseDocs}
        onNotify={notify}
      />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}

export default App;
