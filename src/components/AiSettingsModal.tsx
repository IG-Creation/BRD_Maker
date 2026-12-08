import { useEffect, useState } from 'react';
import { KeyRound, Trash2, X } from 'lucide-react';
import { AiProvider, AiSettings } from '../types/brd';
import { DEFAULT_AI_MODELS } from '../utils/aiAssistant';

interface AiSettingsModalProps {
  isOpen: boolean;
  settings: AiSettings;
  onClose: () => void;
  onSave: (settings: AiSettings) => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function AiSettingsModal({
  isOpen,
  settings,
  onClose,
  onSave,
  onNotify
}: AiSettingsModalProps) {
  const [provider, setProvider] = useState<AiProvider>(settings.provider);
  const [apiKey, setApiKey] = useState(settings.apiKey);
  const [model, setModel] = useState(settings.model || DEFAULT_AI_MODELS[settings.provider]);
  const [customBaseUrl, setCustomBaseUrl] = useState(settings.customBaseUrl || '');

  useEffect(() => {
    if (isOpen) {
      setProvider(settings.provider);
      setApiKey(settings.apiKey);
      setModel(settings.model || DEFAULT_AI_MODELS[settings.provider]);
      setCustomBaseUrl(settings.customBaseUrl || '');
    }
  }, [isOpen, settings]);

  if (!isOpen) return null;

  const handleProviderChange = (next: AiProvider) => {
    setProvider(next);
    setModel(DEFAULT_AI_MODELS[next]);
  };

  const handleSave = () => {
    onSave({
      provider,
      apiKey: apiKey.trim(),
      model: model.trim() || DEFAULT_AI_MODELS[provider],
      customBaseUrl: customBaseUrl.trim() || undefined
    });
    onNotify('success', apiKey.trim() ? 'AI settings saved locally.' : 'AI key cleared.');
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="ai-settings-title">
      <div className="modal">
        <div className="modal-header">
          <div>
            <h3 id="ai-settings-title">Optional AI Assistant (BYO API Key)</h3>
            <p className="muted-text">
              BRD Maker works 100% offline without an API key. Add a key only if you want AI-assisted drafting & natural-language rewrites.
            </p>
          </div>
          <button type="button" className="icon-btn" aria-label="Close modal" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="form-grid">
            <label className="field">
              <span>AI Provider</span>
              <select
                value={provider}
                onChange={(e) => handleProviderChange(e.target.value as AiProvider)}
              >
                <option value="gemini">Google Gemini (Generous Free Tier)</option>
                <option value="groq">Groq (Ultra-Fast Free Tier)</option>
                <option value="openrouter">OpenRouter (Free &amp; Multi-Model)</option>
                <option value="ollama">Local Ollama (100% Free, Zero Credits)</option>
                <option value="anthropic">Anthropic Claude</option>
                <option value="openai">OpenAI (or Compatible)</option>
              </select>
            </label>
            <label className="field">
              <span>Model Name</span>
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
              />
            </label>
            <label className="field span-2">
              <span>API Key (stored strictly in your browser localStorage)</span>
              <input
                type="password"
                placeholder="Paste your provider API key..."
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />
            </label>
            <label className="field span-2">
              <span>Custom Base URL (optional proxy / gateway)</span>
              <input
                type="url"
                placeholder="Leave blank for official provider endpoint"
                value={customBaseUrl}
                onChange={(e) => setCustomBaseUrl(e.target.value)}
              />
            </label>
          </div>
        </div>

        <div className="modal-footer">
          {apiKey && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setApiKey('');
                onSave({
                  provider,
                  apiKey: '',
                  model: DEFAULT_AI_MODELS[provider]
                });
                onNotify('info', 'Removed AI API key from local storage.');
                onClose();
              }}
            >
              <Trash2 size={14} />
              <span>Clear Key</span>
            </button>
          )}
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSave}>
            <KeyRound size={14} />
            <span>Save Settings</span>
          </button>
        </div>
      </div>
    </div>
  );
}
