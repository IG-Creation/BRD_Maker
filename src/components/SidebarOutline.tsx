import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  FilePlus2,
  Layers,
  Search,
  Trash2,
  Zap
} from 'lucide-react';
import { SECTION_META } from '../data/templates';
import { BrdDepth, BrdDocument, SectionId } from '../types/brd';

interface SidebarOutlineProps {
  doc: BrdDocument;
  docs: BrdDocument[];
  activeSection: SectionId | 'all';
  filterQuery: string;
  onFilterChange: (q: string) => void;
  onSelectSection: (section: SectionId | 'all') => void;
  onToggleSection: (section: SectionId) => void;
  onMoveSection: (section: SectionId, dir: 'up' | 'down') => void;
  onChangeDepth: (depth: BrdDepth) => void;
  onSelectDoc: (id: string) => void;
  onDuplicateDoc: (id: string) => void;
  onDeleteDoc: (id: string) => void;
  onOpenQuickCreate: () => void;
}

function getSectionCount(doc: BrdDocument, id: SectionId): string {
  switch (id) {
    case 'metadata':
      return doc.metadata.status;
    case 'executiveSummary':
      return doc.executiveSummary.problemStatement && doc.executiveSummary.proposedSolution
        ? 'Done'
        : 'Draft';
    case 'objectives':
      return `${doc.objectives.length}`;
    case 'stakeholders':
      return `${doc.stakeholders.length}`;
    case 'scope':
      return `${doc.inScope.length}/${doc.outOfScope.length}`;
    case 'personasFlows':
      return `${doc.personasFlows.length}`;
    case 'functionalRequirements':
      return `${doc.functionalRequirements.length}`;
    case 'scenarios':
      return `${doc.scenarios.length}`;
    case 'governance':
      return `${doc.governanceRules.length}`;
    case 'screens':
      return `${doc.screens.length}`;
    case 'suggestions':
      return `${doc.suggestions.filter((s) => !s.applied).length}`;
    case 'attachments':
      return `${doc.attachments.length}`;
    case 'nonFunctionalRequirements':
      return `${doc.nonFunctionalRequirements.length}`;
    case 'assumptionsDependencies':
      return `${doc.assumptionsDependencies.length}`;
    case 'risks':
      return `${doc.risks.length}`;
    case 'timeline':
      return `${doc.timeline.length}`;
    case 'approvals':
      return `${doc.approvals.length}`;
  }
}

export function SidebarOutline({
  doc,
  docs,
  activeSection,
  filterQuery,
  onFilterChange,
  onSelectSection,
  onToggleSection,
  onMoveSection,
  onChangeDepth,
  onSelectDoc,
  onDuplicateDoc,
  onDeleteDoc,
  onOpenQuickCreate
}: SidebarOutlineProps) {
  const lowerQuery = filterQuery.trim().toLowerCase();

  return (
    <aside className="sidebar no-print" aria-label="Document outline and drafts">
      <div className="sidebar-cta-box">
        <button
          type="button"
          className="btn btn-primary w-full"
          onClick={onOpenQuickCreate}
        >
          <Zap size={15} />
          <span>60s Urgent BRD Generator</span>
        </button>

        <div className="depth-switch" role="group" aria-label="Document depth mode">
          {(['one-pager', 'main-only', 'full'] as BrdDepth[]).map((depth) => {
            const isActive =
              doc.depth === depth ||
              (depth === 'one-pager' && doc.depth === 'express') ||
              (depth === 'full' && (doc.depth === 'standard' || doc.depth === 'enterprise'));
            return (
              <button
                key={depth}
                type="button"
                className={`depth-btn ${isActive ? 'active' : ''}`}
                onClick={() => onChangeDepth(depth)}
                title={
                  depth === 'one-pager'
                    ? 'Show crisp 1-Page Executive BRD'
                    : depth === 'main-only'
                      ? 'Only main content (Flows, Rules, Edge Cases, Screens — no fluff)'
                      : 'Show complete 17-section Enterprise BRD'
                }
              >
                {depth === 'one-pager' ? '1-Pager' : depth === 'main-only' ? 'Main Only' : 'Full'}
              </button>
            );
          })}
        </div>
      </div>

      <div className="sidebar-search">
        <Search size={14} className="search-icon" />
        <input
          type="search"
          aria-label="Filter sections or requirements"
          placeholder="Filter sections or keywords..."
          value={filterQuery}
          onChange={(e) => onFilterChange(e.target.value)}
        />
      </div>

      <div className="sidebar-section-header">
        <span>Document Sections</span>
        <button
          type="button"
          className={`link-btn ${activeSection === 'all' ? 'active' : ''}`}
          onClick={() => onSelectSection('all')}
        >
          <Layers size={12} />
          <span>All</span>
        </button>
      </div>

      <nav className="outline-list" aria-label="BRD Sections">
        {doc.sectionOrder.map((sectionId, idx) => {
          const meta = SECTION_META[sectionId];
          const enabled = doc.enabledSections[sectionId] !== false;
          if (
            lowerQuery &&
            !meta.label.toLowerCase().includes(lowerQuery) &&
            !meta.description.toLowerCase().includes(lowerQuery)
          ) {
            return null;
          }
          const isActive = activeSection === sectionId;
          return (
            <div
              key={sectionId}
              className={`outline-item ${isActive ? 'active' : ''} ${!enabled ? 'muted' : ''}`}
            >
              <button
                type="button"
                className="outline-item-main"
                onClick={() => onSelectSection(sectionId)}
              >
                <span className="outline-label">{meta.label}</span>
                <span className="outline-badge">{getSectionCount(doc, sectionId)}</span>
              </button>
              <div className="outline-controls">
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Move ${meta.shortLabel} up`}
                  disabled={idx === 0}
                  onClick={() => onMoveSection(sectionId, 'up')}
                  title="Move section up"
                >
                  <ArrowUp size={12} />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Move ${meta.shortLabel} down`}
                  disabled={idx === doc.sectionOrder.length - 1}
                  onClick={() => onMoveSection(sectionId, 'down')}
                  title="Move section down"
                >
                  <ArrowDown size={12} />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`${enabled ? 'Hide' : 'Show'} ${meta.shortLabel} in document`}
                  onClick={() => onToggleSection(sectionId)}
                  title={enabled ? 'Included in exports (click to hide)' : 'Hidden from exports (click to include)'}
                >
                  {enabled ? <Eye size={12} /> : <EyeOff size={12} />}
                </button>
              </div>
            </div>
          );
        })}
      </nav>

      <div className="sidebar-drafts">
        <div className="sidebar-section-header">
          <span>Saved BRDs ({docs.length})</span>
          <button
            type="button"
            className="icon-btn"
            onClick={onOpenQuickCreate}
            title="New BRD"
            aria-label="Create new BRD"
          >
            <FilePlus2 size={14} />
          </button>
        </div>
        <div className="drafts-list">
          {docs.map((item) => (
            <div
              key={item.id}
              className={`draft-row ${item.id === doc.id ? 'active' : ''}`}
            >
              <button
                type="button"
                className="draft-select-btn"
                onClick={() => onSelectDoc(item.id)}
              >
                <span className="draft-title">{item.metadata.title || 'Untitled BRD'}</span>
                <span className="draft-meta">
                  {item.metadata.docCode} • v{item.metadata.version}
                </span>
              </button>
              <div className="draft-actions">
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Duplicate ${item.metadata.title}`}
                  onClick={() => onDuplicateDoc(item.id)}
                  title="Clone BRD"
                >
                  <Copy size={12} />
                </button>
                <button
                  type="button"
                  className="icon-btn danger"
                  aria-label={`Delete ${item.metadata.title}`}
                  disabled={docs.length <= 1}
                  onClick={() => onDeleteDoc(item.id)}
                  title={docs.length <= 1 ? 'Keep at least 1 BRD' : 'Delete BRD'}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
