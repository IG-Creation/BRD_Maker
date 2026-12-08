import { ArrowLeft, ArrowRight, Eye, EyeOff, Plus } from 'lucide-react';
import { SECTION_META } from '../data/templates';
import { BrdDocument, BrdStatus, SectionId, SupabaseConfig } from '../types/brd';
import { bumpVersionString } from '../utils/brdModifiers';
import { createId, todayIsoDate } from '../utils/id';
import { ScreenStudio } from './ScreenStudio';
import {
  AttachmentsEditor,
  GovernanceEditor,
  ScenariosEditor,
  SuggestionsEditor
} from './sections/AgenticSections';
import {
  ApprovalsRevisionsEditor,
  DependenciesEditor,
  ObjectivesEditor,
  PersonasEditor,
  RisksEditor,
  ScopeEditor,
  StakeholdersEditor,
  TimelineEditor
} from './sections/PlanningSections';
import {
  FunctionalRequirementsEditor,
  NonFunctionalRequirementsEditor
} from './sections/RequirementsSections';

interface SectionEditorProps {
  doc: BrdDocument;
  activeSection: SectionId | 'all';
  filterQuery: string;
  supabaseConfig?: SupabaseConfig;
  onChange: (updater: (prev: BrdDocument) => BrdDocument) => void;
  onSelectSection: (section: SectionId | 'all') => void;
  onToggleSection: (section: SectionId) => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

const BRD_STATUSES: BrdStatus[] = ['Draft', 'In Review', 'Approved', 'Urgent'];

export function SectionEditor({
  doc,
  activeSection,
  filterQuery,
  supabaseConfig,
  onChange,
  onSelectSection,
  onToggleSection,
  onNotify
}: SectionEditorProps) {
  const sectionsToRender: SectionId[] =
    activeSection === 'all' ? doc.sectionOrder : [activeSection];

  const renderMetadataSection = () => (
    <div className="section-body">
      <div className="form-grid">
        <label className="field span-2">
          <span>BRD Title</span>
          <input
            type="text"
            placeholder="e.g., Self-Serve Workspace Approvals"
            value={doc.metadata.title}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                metadata: { ...prev.metadata, title: e.target.value }
              }))
            }
          />
        </label>
        <label className="field">
          <span>Project / Initiative Name</span>
          <input
            type="text"
            value={doc.metadata.projectName}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                metadata: { ...prev.metadata, projectName: e.target.value }
              }))
            }
          />
        </label>
        <label className="field">
          <span>Document ID</span>
          <input
            type="text"
            value={doc.metadata.docCode}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                metadata: { ...prev.metadata, docCode: e.target.value }
              }))
            }
          />
        </label>
        <label className="field">
          <span>Status</span>
          <select
            value={doc.metadata.status}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                metadata: { ...prev.metadata, status: e.target.value as BrdStatus }
              }))
            }
          >
            {BRD_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </label>
        <div className="field">
          <div className="field-header-inline">
            <span>Version</span>
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                onChange((prev) => {
                  const nextVer = bumpVersionString(prev.metadata.version, 'minor');
                  return {
                    ...prev,
                    metadata: { ...prev.metadata, version: nextVer },
                    revisions: [
                      {
                        id: createId('rev'),
                        version: nextVer,
                        date: todayIsoDate(),
                        author: prev.metadata.owner,
                        summary: `Version bumped to v${nextVer}.`
                      },
                      ...prev.revisions
                    ]
                  };
                });
                onNotify('success', 'Version bumped & logged in revision history.');
              }}
            >
              <Plus size={12} />
              <span>Bump +0.1</span>
            </button>
          </div>
          <input
            type="text"
            value={doc.metadata.version}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                metadata: { ...prev.metadata, version: e.target.value }
              }))
            }
          />
        </div>
        <label className="field">
          <span>Product Owner / PM</span>
          <input
            type="text"
            value={doc.metadata.owner}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                metadata: { ...prev.metadata, owner: e.target.value }
              }))
            }
          />
        </label>
        <label className="field">
          <span>Department</span>
          <input
            type="text"
            value={doc.metadata.department}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                metadata: { ...prev.metadata, department: e.target.value }
              }))
            }
          />
        </label>
        <label className="field">
          <span>Target Launch Date</span>
          <input
            type="date"
            value={doc.metadata.targetLaunchDate}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                metadata: { ...prev.metadata, targetLaunchDate: e.target.value }
              }))
            }
          />
        </label>
        <label className="field">
          <span>Tags (comma-separated)</span>
          <input
            type="text"
            value={doc.metadata.tags.join(', ')}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                metadata: {
                  ...prev.metadata,
                  tags: e.target.value
                    .split(',')
                    .map((t) => t.trim())
                    .filter(Boolean)
                }
              }))
            }
          />
        </label>
      </div>
    </div>
  );

  const renderExecutiveSummarySection = () => (
    <div className="section-body">
      <div className="form-grid">
        <label className="field span-2">
          <span>Problem Statement (What pain or gap exists today?)</span>
          <textarea
            rows={3}
            placeholder="Quantify the customer or operational pain point..."
            value={doc.executiveSummary.problemStatement}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                executiveSummary: {
                  ...prev.executiveSummary,
                  problemStatement: e.target.value
                }
              }))
            }
          />
        </label>
        <label className="field span-2">
          <span>Proposed Solution (High-level approach)</span>
          <textarea
            rows={3}
            placeholder="Describe what we will ship and how it resolves the problem..."
            value={doc.executiveSummary.proposedSolution}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                executiveSummary: {
                  ...prev.executiveSummary,
                  proposedSolution: e.target.value
                }
              }))
            }
          />
        </label>
        <label className="field span-2">
          <span>Business Value & Expected ROI</span>
          <textarea
            rows={2}
            placeholder="Revenue unlocked, hours saved, churn reduced, compliance gained..."
            value={doc.executiveSummary.businessValue}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                executiveSummary: {
                  ...prev.executiveSummary,
                  businessValue: e.target.value
                }
              }))
            }
          />
        </label>
        <label className="field span-2">
          <span>Urgency Driver / Why Now?</span>
          <input
            type="text"
            placeholder="e.g., Enterprise renewal deadline, regulatory cutoff, peak season..."
            value={doc.executiveSummary.urgencyDriver}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                executiveSummary: {
                  ...prev.executiveSummary,
                  urgencyDriver: e.target.value
                }
              }))
            }
          />
        </label>
      </div>
    </div>
  );

  const renderSectionBody = (sectionId: SectionId) => {
    switch (sectionId) {
      case 'metadata':
        return renderMetadataSection();
      case 'executiveSummary':
        return renderExecutiveSummarySection();
      case 'objectives':
        return <ObjectivesEditor doc={doc} onChange={onChange} onNotify={onNotify} />;
      case 'stakeholders':
        return <StakeholdersEditor doc={doc} onChange={onChange} onNotify={onNotify} />;
      case 'scope':
        return <ScopeEditor doc={doc} onChange={onChange} onNotify={onNotify} />;
      case 'personasFlows':
        return <PersonasEditor doc={doc} onChange={onChange} onNotify={onNotify} />;
      case 'functionalRequirements':
        return (
          <FunctionalRequirementsEditor
            doc={doc}
            filterQuery={filterQuery}
            onChange={onChange}
            onNotify={onNotify}
          />
        );
      case 'scenarios':
        return <ScenariosEditor doc={doc} onChange={onChange} onNotify={onNotify} />;
      case 'governance':
        return <GovernanceEditor doc={doc} onChange={onChange} onNotify={onNotify} />;
      case 'screens':
        return <ScreenStudio doc={doc} onChange={onChange} onNotify={onNotify} />;
      case 'suggestions':
        return <SuggestionsEditor doc={doc} onChange={onChange} onNotify={onNotify} />;
      case 'attachments':
        return (
          <AttachmentsEditor
            doc={doc}
            supabaseConfig={supabaseConfig}
            onChange={onChange}
            onNotify={onNotify}
          />
        );
      case 'nonFunctionalRequirements':
        return (
          <NonFunctionalRequirementsEditor
            doc={doc}
            filterQuery={filterQuery}
            onChange={onChange}
            onNotify={onNotify}
          />
        );
      case 'assumptionsDependencies':
        return <DependenciesEditor doc={doc} onChange={onChange} onNotify={onNotify} />;
      case 'risks':
        return <RisksEditor doc={doc} onChange={onChange} onNotify={onNotify} />;
      case 'timeline':
        return <TimelineEditor doc={doc} onChange={onChange} onNotify={onNotify} />;
      case 'approvals':
        return (
          <ApprovalsRevisionsEditor doc={doc} onChange={onChange} onNotify={onNotify} />
        );
    }
  };

  const currentIdx =
    activeSection === 'all' ? -1 : doc.sectionOrder.indexOf(activeSection);
  const prevSection = currentIdx > 0 ? doc.sectionOrder[currentIdx - 1] : null;
  const nextSection =
    currentIdx >= 0 && currentIdx < doc.sectionOrder.length - 1
      ? doc.sectionOrder[currentIdx + 1]
      : null;

  return (
    <section className="editor-pane no-print" aria-label="BRD Section Editor">
      {sectionsToRender.map((sectionId) => {
        const meta = SECTION_META[sectionId];
        const enabled = doc.enabledSections[sectionId] !== false;
        return (
          <div key={sectionId} className={`section-card ${!enabled ? 'section-disabled' : ''}`}>
            <div className="section-card-header">
              <div>
                <h2 className="section-title">{meta.label}</h2>
                <p className="section-desc">{meta.description}</p>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onToggleSection(sectionId)}
              >
                {enabled ? <Eye size={14} /> : <EyeOff size={14} />}
                <span>{enabled ? 'Included' : 'Hidden in Export'}</span>
              </button>
            </div>
            {renderSectionBody(sectionId)}
          </div>
        );
      })}

      {activeSection !== 'all' && (
        <div className="section-nav-footer">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={!prevSection}
            onClick={() => prevSection && onSelectSection(prevSection)}
          >
            <ArrowLeft size={14} />
            <span>{prevSection ? SECTION_META[prevSection].shortLabel : 'Start'}</span>
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onSelectSection('all')}
          >
            View All Sections
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={!nextSection}
            onClick={() => nextSection && onSelectSection(nextSection)}
          >
            <span>{nextSection ? SECTION_META[nextSection].shortLabel : 'End'}</span>
            <ArrowRight size={14} />
          </button>
        </div>
      )}
    </section>
  );
}
