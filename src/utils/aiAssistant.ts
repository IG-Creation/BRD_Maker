import { AiProvider, AiSettings, BrdDocument } from '../types/brd';
import { hydrateBrdDocument } from './markdownImport';

export const DEFAULT_AI_MODELS: Record<AiProvider, string> = {
  gemini: 'gemini-2.5-flash',
  openai: 'gpt-4.1-mini',
  anthropic: 'claude-3-5-sonnet-latest'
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

async function callProvider(systemPrompt: string, userPrompt: string, settings: AiSettings): Promise<string> {
  const apiKey = settings.apiKey.trim();
  if (!apiKey) {
    throw new Error('Please configure your AI API key in AI Settings first.');
  }
  const model = settings.model.trim() || DEFAULT_AI_MODELS[settings.provider];

  if (settings.provider === 'gemini') {
    const base = (settings.customBaseUrl || 'https://generativelanguage.googleapis.com').replace(/\/$/, '');
    const url = `${base}/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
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

  if (settings.provider === 'openai') {
    const base = (settings.customBaseUrl || 'https://api.openai.com/v1').replace(/\/$/, '');
    const res = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        temperature: 0.25,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      })
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`OpenAI API error (${res.status}): ${errText.slice(0, 200) || res.statusText}`);
    }
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = json.choices?.[0]?.message?.content;
    if (!text) throw new Error('OpenAI returned an empty response.');
    return text;
  }

  // Anthropic
  const base = (settings.customBaseUrl || 'https://api.anthropic.com').replace(/\/$/, '');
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
      messages: [{ role: 'user', content: userPrompt }]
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

const BRD_SCHEMA_HINT = `Return strictly valid JSON matching this partial BrdDocument shape:
{
  "metadata": { "title": "", "projectName": "", "owner": "", "status": "Draft|In Review|Approved|Urgent", "department": "", "targetLaunchDate": "YYYY-MM-DD", "tags": [] },
  "executiveSummary": { "problemStatement": "", "proposedSolution": "", "businessValue": "", "urgencyDriver": "" },
  "objectives": [{ "id": "obj_1", "objective": "", "kpiMetric": "", "baseline": "", "target": "", "timeframe": "" }],
  "stakeholders": [{ "id": "stk_1", "name": "", "role": "", "department": "", "raci": "Responsible|Accountable|Consulted|Informed", "signOffStatus": "Pending" }],
  "inScope": [{ "id": "in_1", "item": "", "rationale": "", "phase": "Phase 1" }],
  "outOfScope": [{ "id": "out_1", "item": "", "rationale": "", "phase": "Phase 2" }],
  "personasFlows": [{ "id": "per_1", "personaName": "", "roleDescription": "", "painPoints": "", "primaryFlow": "" }],
  "functionalRequirements": [{ "id": "fr_1", "code": "FR-001", "module": "", "title": "", "description": "", "priority": "Must Have|Should Have|Could Have|Won't Have", "acceptanceCriteria": "Given ... when ... then ...", "status": "Proposed" }],
  "nonFunctionalRequirements": [{ "id": "nfr_1", "code": "NFR-001", "category": "Performance|Security|Scalability|Availability|Accessibility|Compliance|Observability", "requirement": "", "targetMetric": "", "priority": "Must Have" }],
  "assumptionsDependencies": [{ "id": "dep_1", "kind": "Assumption|Constraint|Dependency", "description": "", "owner": "", "impact": "Low|Medium|High" }],
  "risks": [{ "id": "rsk_1", "code": "RSK-001", "description": "", "likelihood": "Low|Medium|High", "impact": "Low|Medium|High", "mitigation": "", "owner": "" }],
  "timeline": [{ "id": "ms_1", "phase": "", "deliverable": "", "targetDate": "YYYY-MM-DD", "owner": "", "status": "Not Started" }]
}`;

export async function aiGenerateBrd(brief: string, settings: AiSettings): Promise<BrdDocument> {
  const systemPrompt = `You are a Principal Product Manager creating an executive-grade, implementation-ready Business Requirements Document (BRD). ${BRD_SCHEMA_HINT}`;
  const raw = await callProvider(
    systemPrompt,
    `Create a complete, concise, high-signal BRD from these urgent notes/requirements:\n\n${brief}`,
    settings
  );
  const parsed = extractJsonFromText(raw) as Partial<BrdDocument>;
  return hydrateBrdDocument(parsed);
}

export async function aiModifyBrd(
  currentDoc: BrdDocument,
  instruction: string,
  settings: AiSettings
): Promise<BrdDocument> {
  const systemPrompt = `You are a Principal Product Manager rapidly modifying an existing BRD. Apply ONLY the requested changes accurately while preserving unaffected IDs and structure. ${BRD_SCHEMA_HINT}`;
  const raw = await callProvider(
    systemPrompt,
    `Existing BRD JSON:\n${JSON.stringify(currentDoc)}\n\nRequested Modification:\n${instruction}`,
    settings
  );
  const parsed = extractJsonFromText(raw) as Partial<BrdDocument>;
  return hydrateBrdDocument({
    ...currentDoc,
    ...parsed,
    id: currentDoc.id,
    createdAt: currentDoc.createdAt
  });
}
