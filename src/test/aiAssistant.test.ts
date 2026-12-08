import { afterEach, describe, expect, it, vi } from 'vitest';
import { getTemplateById } from '../data/templates';
import { aiGenerateBrd, aiModifyBrd, extractJsonFromText } from '../utils/aiAssistant';

describe('AI Assistant Provider Integration', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('extracts JSON from markdown code fences and bare JSON strings', () => {
    const fenced = 'Here is your BRD:\n```json\n{"metadata":{"title":"Demo"}}\n```';
    expect(extractJsonFromText(fenced)).toEqual({ metadata: { title: 'Demo' } });

    const bare = '{"metadata":{"title":"Bare"}}';
    expect(extractJsonFromText(bare)).toEqual({ metadata: { title: 'Bare' } });

    expect(() => extractJsonFromText('not json at all')).toThrow();
  });

  it('rejects requests when API key is missing', async () => {
    await expect(
      aiGenerateBrd('Build analytics dashboard', {
        provider: 'gemini',
        apiKey: '  ',
        model: 'gemini-2.5-flash'
      })
    ).rejects.toThrow(/API key/i);
  });

  it('calls Gemini API and hydrates returned BRD structure', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    metadata: { title: 'AI Generated SSO BRD', owner: 'PM Bot' },
                    executiveSummary: {
                      problemStatement: 'Enterprise SSO missing',
                      proposedSolution: 'Add SAML 2.0',
                      businessValue: 'Closes enterprise deals',
                      urgencyDriver: 'Q3 deadline'
                    },
                    functionalRequirements: [
                      {
                        id: 'fr_ai_1',
                        code: 'FR-001',
                        module: 'Auth',
                        title: 'SAML Login',
                        description: 'Support Okta and Azure AD SAML SSO',
                        priority: 'Must Have',
                        acceptanceCriteria: 'Given IdP config, when user signs in, then session is granted.',
                        status: 'Proposed'
                      }
                    ]
                  })
                }
              ]
            }
          }
        ]
      })
    });
    vi.stubGlobal('fetch', mockFetch);

    const doc = await aiGenerateBrd('SAML SSO urgent release', {
      provider: 'gemini',
      apiKey: 'gm-test-key',
      model: 'gemini-2.5-flash'
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(String(mockFetch.mock.calls[0][0])).toContain('generativelanguage.googleapis.com');
    expect(doc.metadata.title).toBe('AI Generated SSO BRD');
    expect(doc.functionalRequirements[0].code).toBe('FR-001');
  });

  it('calls OpenAI and Anthropic endpoints cleanly and handles HTTP errors', async () => {
    const baseDoc = getTemplateById('saas-feature').build();

    const openaiFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                ...baseDoc,
                metadata: { ...baseDoc.metadata, title: 'OpenAI Modified BRD' }
              })
            }
          }
        ]
      })
    });
    vi.stubGlobal('fetch', openaiFetch);

    const modified = await aiModifyBrd(baseDoc, 'Rename title', {
      provider: 'openai',
      apiKey: 'sk-test',
      model: 'gpt-4.1-mini'
    });
    expect(modified.metadata.title).toBe('OpenAI Modified BRD');
    expect(modified.id).toBe(baseDoc.id);

    const anthropicErr = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
      text: async () => 'Invalid x-api-key'
    });
    vi.stubGlobal('fetch', anthropicErr);

    await expect(
      aiModifyBrd(baseDoc, 'Tighten scope', {
        provider: 'anthropic',
        apiKey: 'bad-key',
        model: 'claude-3-5-sonnet-latest'
      })
    ).rejects.toThrow(/Anthropic API error \(401\)/);
  });
});
