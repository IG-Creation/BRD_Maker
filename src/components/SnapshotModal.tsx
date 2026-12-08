import { useMemo, useState } from 'react';
import { History, RotateCcw, Save, Trash2, X } from 'lucide-react';
import { BrdDocument, BrdSnapshot } from '../types/brd';
import { compareBrdDocuments } from '../utils/diff';

interface SnapshotModalProps {
  isOpen: boolean;
  doc: BrdDocument;
  snapshots: BrdSnapshot[];
  onClose: () => void;
  onSaveSnapshot: (label: string) => void;
  onRestoreSnapshot: (snapshot: BrdSnapshot) => void;
  onDeleteSnapshot: (snapshotId: string) => void;
}

export function SnapshotModal({
  isOpen,
  doc,
  snapshots,
  onClose,
  onSaveSnapshot,
  onRestoreSnapshot,
  onDeleteSnapshot
}: SnapshotModalProps) {
  const [label, setLabel] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const activeSnapshot = useMemo(() => {
    if (snapshots.length === 0) return null;
    return snapshots.find((s) => s.id === selectedId) ?? snapshots[0];
  }, [snapshots, selectedId]);

  const diffs = useMemo(() => {
    if (!activeSnapshot) return [];
    return compareBrdDocuments(activeSnapshot.data, doc);
  }, [activeSnapshot, doc]);

  if (!isOpen) return null;

  const handleSave = () => {
    const cleanLabel = label.trim() || `Checkpoint v${doc.metadata.version}`;
    onSaveSnapshot(cleanLabel);
    setLabel('');
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="snapshot-modal-title">
      <div className="modal modal-lg">
        <div className="modal-header">
          <div>
            <h3 id="snapshot-modal-title">Version Snapshots & Change Comparison</h3>
            <p className="muted-text">
              Save named checkpoints before stakeholder reviews and compare or restore anytime.
            </p>
          </div>
          <button type="button" className="icon-btn" aria-label="Close modal" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="ai-inline-row">
            <input
              type="text"
              placeholder={`Snapshot label (e.g., "Before Eng Review v${doc.metadata.version}")`}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
            <button type="button" className="btn btn-primary btn-sm" onClick={handleSave}>
              <Save size={14} />
              <span>Save Snapshot</span>
            </button>
          </div>

          {snapshots.length === 0 ? (
            <div className="empty-state mt-md">
              <History size={18} /> No snapshots saved for this BRD yet. Save one above to track revisions.
            </div>
          ) : (
            <div className="snapshot-split mt-md">
              <div className="snapshot-list">
                {snapshots.map((snap) => (
                  <div
                    key={snap.id}
                    className={`snapshot-item ${activeSnapshot?.id === snap.id ? 'active' : ''}`}
                  >
                    <button
                      type="button"
                      className="snapshot-select"
                      onClick={() => setSelectedId(snap.id)}
                    >
                      <strong>{snap.label}</strong>
                      <span>
                        v{snap.version} • {new Date(snap.createdAt).toLocaleString()}
                      </span>
                    </button>
                    <div className="snapshot-actions">
                      <button
                        type="button"
                        className="icon-btn"
                        title="Restore this snapshot"
                        aria-label={`Restore ${snap.label}`}
                        onClick={() => onRestoreSnapshot(snap)}
                      >
                        <RotateCcw size={13} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn danger"
                        title="Delete snapshot"
                        aria-label={`Delete ${snap.label}`}
                        onClick={() => onDeleteSnapshot(snap.id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="snapshot-diff">
                <div className="toolbar-row">
                  <strong>
                    Changes since &ldquo;{activeSnapshot?.label}&rdquo; ({diffs.length})
                  </strong>
                  {activeSnapshot && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onRestoreSnapshot(activeSnapshot)}
                    >
                      <RotateCcw size={13} />
                      <span>Restore Snapshot</span>
                    </button>
                  )}
                </div>

                {diffs.length === 0 ? (
                  <div className="empty-state">Current document matches this snapshot identically.</div>
                ) : (
                  <div className="diff-list">
                    {diffs.map((d, idx) => (
                      <div key={idx} className={`diff-row diff-${d.kind}`}>
                        <span className="diff-badge">{d.kind}</span>
                        <div>
                          <strong>{d.area}:</strong> {d.summary}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
