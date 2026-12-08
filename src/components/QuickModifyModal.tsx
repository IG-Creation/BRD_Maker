import { useMemo, useState } from 'react';
import {
  FileCheck2,
  Hash,
  Layers,
  Loader2,
  Replace,
  ShieldPlus,
  Sparkles,
  Wand2,
  X
} from 'lucide-react';
import { AiSettings, BrdDocument } from '../types/brd';
import { aiModifyBrd } from '../utils/aiAssistant';
import {
  applyDepthPreset,
  bumpVersionString,
  countOccurrencesInBrd,
  fillMissingAcceptanceCriteria,
  injectStandardNfrs,
  renumberRequirementCodes,
  replaceAllInBrd
} from '../utils/brdModifiers';
import { createId, todayIsoDate } from '../utils/id';

interface QuickModifyModalProps {
  isOpen: boolean;
  doc: BrdDocument;
  aiSettings: AiSettings;
  onClose: () => void;
  onApply: (updater: (prev: BrdDocument) => BrdDocument) => void;
  onOpenAiSettings: () => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function QuickModifyModal({
  isOpen,
  doc,
  aiSettings,
  onClose,
  onApply,
  onOpenAiSettings,
  onNotify
}: QuickModifyModalProps) {
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiBusy, setAiBusy] = useState(false);

  const matchCount = useMemo(
    () => countOccurrencesInBrd(doc, findText, { matchCase, wholeWord }),
    [doc, findText, matchCase, wholeWord]
  );

  if (!isOpen) return null;

  const handleReplaceAll = () => {
    if (!findText) return;
    let count = 0;
    onApply((prev) => {
      const res = replaceAllInBrd(prev, findText, replaceText, { matchCase, wholeWord });
      count = res.replacements;
      return res.doc;
    });
    if (count > 0) {
      onNotify('success', `Replaced ${count} occurrence(s) across the entire BRD.`);
    } else {
      onNotify('info', 'No matching text found.');
    }
  };

  const handleAiEdit = async () => {
    if (!aiSettings.apiKey.trim()) {
      onOpenAiSettings();
      return;
    }
    if (!aiPrompt.trim()) {
      onNotify('error', 'Describe the modification you want AI to apply.');
      return;
    }
    setAiBusy(true);
    try {
      const updated = await aiModifyBrd(doc, aiPrompt, aiSettings);
      onApply(() => updated);
      onNotify('success', 'Applied AI modification (use Undo anytime to revert).');
      setAiPrompt('');
      onClose();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'AI modification failed.');
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="quick-modify-title">
      <div className="modal modal-lg">
        <div className="modal-header">
          <div>
            <h3 id="quick-modify-title">Rapid Modification Hub</h3>
            <p className="muted-text">
              Update names, criteria, scope structure, and SLAs across your entire BRD in seconds.
            </p>
          </div>
          <button type="button" className="icon-btn" aria-label="Close modal" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="modify-panel">
            <h4>1. Global Find & Replace (All Sections)</h4>
            <div className="form-grid">
              <label className="field">
                <span>Find across BRD</span>
                <input
                  type="text"
                  placeholder="e.g., Phase 1 or old product name"
                  value={findText}
                  onChange={(e) => setFindText(e.target.value)}
                />
              </label>
              <label className="field">
                <span>Replace with</span>
                <input
                  type="text"
                  placeholder="New text"
                  value={replaceText}
                  onChange={(e) => setReplaceText(e.target.value)}
                />
              </label>
            </div>
            <div className="toolbar-row mt-xs">
              <div className="checkbox-row">
                <label>
                  <input
                    type="checkbox"
                    checked={matchCase}
                    onChange={(e) => setMatchCase(e.target.checked)}
                  />
                  <span>Match case</span>
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={wholeWord}
                    onChange={(e) => setWholeWord(e.target.checked)}
                  />
                  <span>Whole word</span>
                </label>
                <span className="muted-text">
                  {findText ? `${matchCount} match(es) found` : 'Type text to scan all 12 sections'}
                </span>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={!findText || matchCount === 0}
                onClick={handleReplaceAll}
              >
                <Replace size={14} />
                <span>Replace All ({matchCount})</span>
              </button>
            </div>
          </div>

          <div className="modify-panel mt-md">
            <h4>2. One-Click PM Shortcuts</h4>
            <div className="action-grid">
              <button
                type="button"
                className="action-tile"
                onClick={() => {
                  let count = 0;
                  onApply((prev) => {
                    const res = fillMissingAcceptanceCriteria(prev);
                    count = res.updatedCount;
                    return res.doc;
                  });
                  onNotify(
                    count > 0 ? 'success' : 'info',
                    count > 0
                      ? `Added Acceptance Criteria to ${count} requirement(s).`
                      : 'All requirements already have Acceptance Criteria.'
                  );
                }}
              >
                <Wand2 size={16} />
                <div>
                  <strong>Fill Missing ACs</strong>
                  <span>Auto-write Given/When/Then criteria</span>
                </div>
              </button>

              <button
                type="button"
                className="action-tile"
                onClick={() => {
                  onApply((prev) => renumberRequirementCodes(prev));
                  onNotify('success', 'Renumbered FR, NFR, and Risk codes.');
                }}
              >
                <Hash size={16} />
                <div>
                  <strong>Renumber All IDs</strong>
                  <span>Clean FR-001, NFR-001, RSK-001</span>
                </div>
              </button>

              <button
                type="button"
                className="action-tile"
                onClick={() => {
                  let added = 0;
                  onApply((prev) => {
                    const res = injectStandardNfrs(prev);
                    added = res.addedCount;
                    return res.doc;
                  });
                  onNotify(
                    added > 0 ? 'success' : 'info',
                    added > 0 ? `Added ${added} standard NFRs.` : 'Standard NFRs already present.'
                  );
                }}
              >
                <ShieldPlus size={16} />
                <div>
                  <strong>Inject NFR SLA Pack</strong>
                  <span>Performance, Security, 99.9% SLA, WCAG</span>
                </div>
              </button>

              <button
                type="button"
                className="action-tile"
                onClick={() => {
                  const targetDepth = doc.depth === 'express' ? 'standard' : 'express';
                  onApply((prev) => applyDepthPreset(prev, targetDepth));
                  onNotify(
                    'success',
                    targetDepth === 'express'
                      ? 'Switched to Express 1-Pager view.'
                      : 'Restored all 12 standard BRD sections.'
                  );
                }}
              >
                <Layers size={16} />
                <div>
                  <strong>
                    {doc.depth === 'express' ? 'Expand to Full 12 Sections' : 'Convert to 1-Pager'}
                  </strong>
                  <span>Toggle executive brief vs full spec</span>
                </div>
              </button>

              <button
                type="button"
                className="action-tile"
                onClick={() => {
                  onApply((prev) => {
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
                          summary: 'Rapid revision update.'
                        },
                        ...prev.revisions
                      ]
                    };
                  });
                  onNotify('success', 'Bumped document version & logged revision.');
                }}
              >
                <FileCheck2 size={16} />
                <div>
                  <strong>Bump Version (+0.1)</strong>
                  <span>Increment version & log change</span>
                </div>
              </button>
            </div>
          </div>

          <div className="modify-panel mt-md">
            <div className="field-header-inline">
              <h4>3. AI Natural-Language Quick Modify (Optional)</h4>
              <button type="button" className="link-btn" onClick={onOpenAiSettings}>
                {aiSettings.apiKey ? `Connected (${aiSettings.provider})` : 'Configure Key'}
              </button>
            </div>
            <div className="ai-inline-row">
              <input
                type="text"
                placeholder='e.g., "Add GDPR export requirement, mark FR-002 as Approved, tighten Executive Summary"'
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={aiBusy}
                onClick={handleAiEdit}
              >
                {aiBusy ? <Loader2 size={14} className="spin" /> : <Sparkles size={14} />}
                <span>Apply AI Edit</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
