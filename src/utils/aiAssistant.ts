import { AiProvider, AiSettings, BrdDocument, RequirementAttachment } from '../types/brd';
import { synthesizeDeepBrdArchitecture } from './deepBrdArchitect';
import { hydrateBrdDocument } from './markdownImport';

export const DEFAULT_AI_MODELS: Record<AiProvider, string> = {
  gemini: 'gemini-2.5-flash',
  openai: 'gpt-4.1-mini',
  anthropic: 'claude-3-5-sonnet-latest',
  groq: 'llama-3.3-70b-versatile',
  openrouter: 'meta-llama/llama-3.3-70b-instruct:free',
  ollama: 'llama3.2'
};

export function extractJsonFromText(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
  }
  return JSON.parse(candidate);
}

function splitDataUrl(dataUrl: string): { mimeType: string; base64: string } | null {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], base64: match[2] };
}

async function callProvider(
  systemPrompt: string,
  userPrompt: string,
  settings: AiSettings,
  attachments: RequirementAttachment[] = []
): Promise<string> {
  const apiKey = settings.apiKey.trim();
  if (!apiKey && settings.provider !== 'ollama') {
    throw new Error('Please configure your AI API key in AI Settings first (or use the unlimited built-in Agentic Engine).');
  }
  const model = settings.model.trim() || DEFAULT_AI_MODELS[settings.provider];

  if (settings.provider === 'gemini') {
    const base = (settings.customBaseUrl || 'https://generativelanguage.googleapis.com').replace(/\/$/, '');
    const url = `${base}/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const parts: Array<Record<string, unknown>> = [{ text: userPrompt }];
    for (const att of attachments.slice(0, 3)) {
      const parsed = splitDataUrl(att.dataUrl);
      if (parsed) {
        parts.push({ inline_data: { mime_type: parsed.mimeType, data: parsed.base64 } });
      }
    }
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.25,
          responseMimeType: 'application/json'
        }
      })
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 200) || res.statusText}`);
    }
    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Gemini returned an empty response.');
    return text;
  }

  if (settings.provider === 'anthropic') {
    const base = (settings.customBaseUrl || 'https://api.anthropic.com').replace(/\/$/, '');
    const contentBlocks: Array<Record<string, unknown>> = [];
    for (const att of attachments.slice(0, 3)) {
      const parsed = splitDataUrl(att.dataUrl);
      if (parsed) {
        contentBlocks.push({
          type: 'image',
          source: { type: 'base64', media_type: parsed.mimeType, data: parsed.base64 }
        });
      }
    }
    contentBlocks.push({ type: 'text', text: userPrompt });

    const res = await fetch(`${base}/v1/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model,
        max_tokens: 4096,
        temperature: 0.25,
        system: systemPrompt,
        messages: [{ role: 'user', content: contentBlocks }]
      })
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Anthropic API error (${res.status}): ${errText.slice(0, 200) || res.statusText}`);
    }
    const json = (await res.json()) as {
      content?: Array<{ type?: string; text?: string }>;
    };
    const text = json.content?.find((c) => c.type === 'text')?.text;
    if (!text) throw new Error('Anthropic returned an empty response.');
    return text;
  }

  // OpenAI, Groq, OpenRouter, or Local Ollama (all OpenAI Chat Completions compatible)
  const defaultBase =
    settings.provider === 'groq'
      ? 'https://api.groq.com/openai/v1'
      : settings.provider === 'openrouter'
        ? 'https://openrouter.ai/api/v1'
        : settings.provider === 'ollama'
          ? 'http://localhost:11434/v1'
          : 'https://api.openai.com/v1';

  const base = (settings.customBaseUrl || defaultBase).replace(/\/$/, '');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  const userContent =
    attachments.length > 0 && settings.provider === 'openai'
      ? [
          { type: 'text', text: userPrompt },
          ...attachments.slice(0, 3).map((att) => ({
            type: 'image_url',
            image_url: { url: att.dataUrl }
          }))
        ]
      : userPrompt;

  const res = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      temperature: 0.25,
      ...(settings.provider === 'openai' ? { response_format: { type: 'json_object' } } : {}),
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent }
      ]
    })
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(
      `${settings.provider.toUpperCase()} API error (${res.status}): ${errText.slice(0, 200) || res.statusText}`
    );
  }
  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = json.choices?.[0]?.message?.content;
  if (!text) throw new Error(`${settings.provider.toUpperCase()} returned an empty response.`);
  return text;
}

const BRD_SCHEMA_HINT = `Return strictly valid JSON matching this partial BrdDocument shape:
{
  "metadata": { "title": "", "projectName": "", "owner": "", "status": "Draft|In Review|Approved|Urgent", "department": "", "targetLaunchDate": "YYYY-MM-DD", "tags": [] },
  "executiveSummary": { "problemStatement": "", "proposedSolution": "", "businessValue": "", "urgencyDriver": "" },
  "objectives": [{ "id": "obj_1", "objective": "", "kpiMetric": "", "baseline": "", "target": "", "timeframe": "" }],
  "stakeholders": [{ "id": "stk_1", "name": "", "role": "", "department": "", "raci": "Responsible|Accountable|Consulted|Informed", "signOffStatus": "Pending" }],
  "inScope": [{ "id": "in_1", "item": "", "rationale": "", "phase": "Phase 1" }],
  "outOfScope": [{ "id": "out_1", "item": "", "rationale": "", "phase": "Phase 2" }],
  "functionalRequirements": [{ "id": "fr_1", "code": "FR-001", "module": "", "title": "", "description": "", "priority": "Must Have|Should Have|Could Have|Won't Have", "acceptanceCriteria": "Given ... when ... then ...", "status": "Proposed" }],
  "scenarios": [{ "id": "sc_1", "code": "SC-001", "category": "Happy Path|Validation & Input|Permission & Role|Edge Case|Failure & Retry|Compliance & Audit", "title": "", "trigger": "", "expectedBehavior": "", "nonTechSummary": "", "ownerRole": "product|uiux|ops|policy|credit|compliance" }],
  "governanceRules": [{ "id": "gov_1", "role": "ops|policy|credit|compliance|uiux|product", "ruleTitle": "", "plainLanguageRule": "", "exceptionHandling": "", "slaOrThreshold": "" }],
  "suggestions": [{ "id": "sug_1", "role": "product|uiux|ops|policy|credit|compliance", "title": "", "reasonWhyMissed": "", "impact": "High|Medium", "applied": false, "targetKind": "fr|scenario|governance|risk", "payloadText": "" }],
  "nonFunctionalRequirements": [{ "id": "nfr_1", "code": "NFR-001", "category": "Performance|Security|Scalability|Availability|Accessibility|Compliance|Observability", "requirement": "", "targetMetric": "", "priority": "Must Have" }],
  "risks": [{ "id": "rsk_1", "code": "RSK-001", "description": "", "likelihood": "Low|Medium|High", "impact": "Low|Medium|High", "mitigation": "", "owner": "" }],
  "timeline": [{ "id": "ms_1", "phase": "", "deliverable": "", "targetDate": "YYYY-MM-DD", "owner": "", "status": "Not Started" }]
}`;

export async function aiGenerateBrd(
  brief: string,
  settings: AiSettings,
  attachments: RequirementAttachment[] = []
): Promise<BrdDocument> {
  const systemPrompt = `You act simultaneously as a Senior Product Head, Senior UI/UX Designer, Senior Operations Manager, Policy Head, Credit Head, and Compliance Head. Adapt sections dynamically so ONLY necessary sections are included for the specific requirement. Write simply and concisely: focus on Core Business Logics, Screen-by-Screen order (Filters -> Table Columns -> Eye View / Action Popups -> Form Fields * -> If user does X then system reacts Y), and keep Scenarios & Suggestions separate from core BRD prose. ${BRD_SCHEMA_HINT}`;
  const raw = await callProvider(
    systemPrompt,
    `Analyze these notes/screenshots and produce a crisp, accurate BRD plus separate scenarios & suggestions:\n\n${brief}`,
    settings,
    attachments
  );
  const parsed = extractJsonFromText(raw) as Partial<BrdDocument>;
  const hydrated = hydrateBrdDocument(parsed);
  if (!hydrated.screenSpecs || hydrated.screenSpecs.length === 0) {
    const deep = synthesizeDeepBrdArchitecture(
      hydrated.metadata.title,
      brief,
      hydrated.functionalRequirements,
      hydrated.templateId,
      hydrated.activePersonas,
      hydrated.depth
    );
    hydrated.workflowEngineRule = deep.workflowEngineRule;
    hydrated.coreLogics = deep.coreLogics;
    hydrated.recommendedPreviewSections = deep.recommendedPreviewSections;
    hydrated.screenSpecs = deep.screenSpecs;
    hydrated.roleColumnLabels = deep.roleColumnLabels;
    hydrated.roleStatusMatrix = deep.roleStatusMatrix;
    hydrated.syncAndAuditRules = deep.syncAndAuditRules;
  }
  if (attachments.length > 0) {
    hydrated.attachments = [...attachments];
  }
  return hydrated;
}

export async function aiModifyBrd(
  currentDoc: BrdDocument,
  instruction: string,
  settings: AiSettings
): Promise<BrdDocument> {
  const systemPrompt = `You act as a Senior Product Head & Senior UI/UX Designer rapidly updating an existing BRD in plain non-technical English with clear emojis and exhaustive scenario coverage. Preserve existing IDs where unchanged. ${BRD_SCHEMA_HINT}`;
  const compactDoc = {
    ...currentDoc,
    attachments: currentDoc.attachments.map((a) => ({ ...a, dataUrl: '[omitted]' }))
  };
  const raw = await callProvider(
    systemPrompt,
    `Existing BRD JSON:\n${JSON.stringify(compactDoc)}\n\nRequested Modification:\n${instruction}`,
    settings
  );
  const parsed = extractJsonFromText(raw) as Partial<BrdDocument>;
  return hydrateBrdDocument({
    ...currentDoc,
    ...parsed,
    id: currentDoc.id,
    createdAt: currentDoc.createdAt,
    attachments: currentDoc.attachments
  });
}
