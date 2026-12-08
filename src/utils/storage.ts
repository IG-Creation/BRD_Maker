import { getTemplateById } from '../data/templates';
import { AiProvider, AiSettings, BrdDocument, BrdSnapshot } from '../types/brd';
import { hydrateBrdDocument } from './markdownImport';

const KEYS = {
  docs: 'brd_maker_v1_docs',
  activeId: 'brd_maker_v1_active_id',
  snapshots: 'brd_maker_v1_snapshots',
  theme: 'brd_maker_v1_theme',
  ai: 'brd_maker_v1_ai_settings'
} as const;

function safeGet(key: string): string | null {
  try {
    return globalThis.localStorage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): boolean {
  try {
    globalThis.localStorage?.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function loadStoredDocuments(): BrdDocument[] {
  const raw = safeGet(KEYS.docs);
  if (!raw) {
    return [getTemplateById('saas-feature').build()];
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [getTemplateById('saas-feature').build()];
    }
    return parsed.map((d) => hydrateBrdDocument(d as Partial<BrdDocument>));
  } catch {
    return [getTemplateById('saas-feature').build()];
  }
}

export function saveStoredDocuments(docs: BrdDocument[]): boolean {
  return safeSet(KEYS.docs, JSON.stringify(docs));
}

export function loadActiveDocId(fallbackId: string): string {
  return safeGet(KEYS.activeId) || fallbackId;
}

export function saveActiveDocId(id: string): boolean {
  return safeSet(KEYS.activeId, id);
}

export function loadAllSnapshots(): BrdSnapshot[] {
  const raw = safeGet(KEYS.snapshots);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as BrdSnapshot[]) : [];
  } catch {
    return [];
  }
}

export function saveAllSnapshots(snapshots: BrdSnapshot[]): boolean {
  return safeSet(KEYS.snapshots, JSON.stringify(snapshots));
}

export function loadTheme(): 'light' | 'dark' {
  return safeGet(KEYS.theme) === 'dark' ? 'dark' : 'light';
}

export function saveTheme(theme: 'light' | 'dark'): boolean {
  return safeSet(KEYS.theme, theme);
}

export function loadAiSettings(): AiSettings {
  const raw = safeGet(KEYS.ai);
  if (!raw) {
    return {
      provider: 'gemini',
      apiKey: '',
      model: 'gemini-2.5-flash'
    };
  }
  try {
    const parsed = JSON.parse(raw) as Partial<AiSettings>;
    const validProviders: AiProvider[] = [
      'gemini',
      'openai',
      'anthropic',
      'groq',
      'openrouter',
      'ollama'
    ];
    const provider: AiProvider =
      parsed.provider && validProviders.includes(parsed.provider as AiProvider)
        ? (parsed.provider as AiProvider)
        : 'gemini';
    return {
      provider,
      apiKey: parsed.apiKey || '',
      model: parsed.model || 'gemini-2.5-flash',
      customBaseUrl: parsed.customBaseUrl
    };
  } catch {
    return {
      provider: 'gemini',
      apiKey: '',
      model: 'gemini-2.5-flash'
    };
  }
}

export function saveAiSettings(settings: AiSettings): boolean {
  return safeSet(KEYS.ai, JSON.stringify(settings));
}
