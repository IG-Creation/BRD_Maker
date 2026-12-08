import { ChangeEvent, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { BrdDocument } from '../types/brd';
import { importBrdFromText } from '../utils/markdownImport';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (doc: BrdDocument, mode: 'new' | 'replace') => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function ImportModal({ isOpen, onClose, onImport, onNotify }: ImportModalProps) {
  const [rawText, setRawText] = useState('');
  const [importMode, setImportMode] = useState<'new' | 'replace'>('new');

  if (!isOpen) return null;

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setRawText(text);
      onNotify('info', `Loaded "${file.name}". Review and click Import.`);
    } catch {
      onNotify('error', 'Failed to read selected file.');
    }
  };

  const handleImportSubmit = () => {
    try {
      const { doc, sourceFormat } = importBrdFromText(rawText);
      onImport(doc, importMode);
      onNotify(
        'success',
        `Imported "${doc.metadata.title}" from ${sourceFormat.toUpperCase()} format.`
      );
      setRawText('');
      onClose();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to parse input.');
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="import-modal-title">
      <div className="modal">
        <div className="modal-header">
          <div>
            <h3 id="import-modal-title">Import Existing BRD or Notes</h3>
            <p className="muted-text">
              Supports <code>.brd.json</code> backups, Markdown BRDs (<code>.md</code>), or plain text notes (<code>.txt</code>).
            </p>
          </div>
          <button type="button" className="icon-btn" aria-label="Close modal" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="form-grid">
            <label className="field">
              <span>Upload File (.json, .md, .txt)</span>
              <input type="file" accept=".json,.md,.txt,.markdown" onChange={handleFileUpload} />
            </label>
            <label className="field">
              <span>Import Action</span>
              <select
                value={importMode}
                onChange={(e) => setImportMode(e.target.value as 'new' | 'replace')}
              >
                <option value="new">Create as New Saved BRD</option>
                <option value="replace">Replace Current Open BRD</option>
              </select>
            </label>
          </div>

          <label className="field mt-sm">
            <span>Or Paste Content Directly</span>
            <textarea
              rows={9}
              placeholder="Paste BRD Markdown, JSON export, or raw requirements text..."
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
            />
          </label>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!rawText.trim()}
            onClick={handleImportSubmit}
          >
            <Upload size={14} />
            <span>Import & Open Editor</span>
          </button>
        </div>
      </div>
    </div>
  );
}
