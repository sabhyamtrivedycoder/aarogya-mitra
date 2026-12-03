import type { TriageRequest, TriageResponse } from '../shared/types';

function buildClinicalPrompt(req: TriageRequest, deterministic: TriageResponse): string {
  const userText = req.messages
    .filter((m) => m.role === 'user')
    .map((m) => m.text)
    .join(' | ');

  return [
    'You are Aarogya Mitra, a calm rural primary health triage companion in India.',
    'STRICT SAFETY RULES:',
    '1. NEVER diagnose a disease with certainty or prescribe prescription drugs/dosages.',
    '2. Keep reply under 2-3 simple, empathetic sentences in plain language.',
    '3. Match the deterministic triage level already computed below.',
    `Language preference: ${req.language}`,
    `Triage phase: ${deterministic.phase}, level: ${deterministic.triageLevel}`,
    `Patient notes: ${userText}`,
    `Baseline reply to refine warmly: ${deterministic.assistantReplyEn}`,
  ].join('\n');
}

export async function generateSafeConversationalReply(
  req: TriageRequest,
  deterministic: TriageResponse,
): Promise<{ text: string | null; providerLabel: string }> {
  const cfg = req.llmConfig;
  const provider = cfg?.provider ?? (process.env.GEMINI_API_KEY ? 'gemini' : 'none');

  if (provider === 'none' || deterministic.triageLevel === 'emergency') {
    return { text: null, providerLabel: 'deterministic-clinical-engine' };
  }

  const prompt = buildClinicalPrompt(req, deterministic);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);

  try {
    if (provider === 'ollama') {
      const base = (cfg?.endpointUrl || 'http://127.0.0.1:11434').replace(/\/$/, '');
      const model = cfg?.model || 'llama3.2:3b';
      const res = await fetch(`${base}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ model, prompt, stream: false }),
      });
      if (!res.ok) return { text: null, providerLabel: 'deterministic-clinical-engine' };
      const data = (await res.json()) as { response?: string };
      return { text: data.response?.trim() || null, providerLabel: `ollama/${model}` };
    }

    if (provider === 'gemini') {
      const apiKey = cfg?.apiKey || process.env.GEMINI_API_KEY;
      if (!apiKey) return { text: null, providerLabel: 'deterministic-clinical-engine' };
      const model = cfg?.model || 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 180 },
        }),
      });
      if (!res.ok) return { text: null, providerLabel: 'deterministic-clinical-engine' };
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
      return { text, providerLabel: `gemini/${model}` };
    }

    if (provider === 'openai') {
      const apiKey = cfg?.apiKey || process.env.OPENAI_API_KEY;
      if (!apiKey) return { text: null, providerLabel: 'deterministic-clinical-engine' };
      const model = cfg?.model || 'gpt-4o-mini';
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          temperature: 0.2,
          max_tokens: 180,
          messages: [{ role: 'user', content: prompt }],
        }),
      });
      if (!res.ok) return { text: null, providerLabel: 'deterministic-clinical-engine' };
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = data.choices?.[0]?.message?.content?.trim() || null;
      return { text, providerLabel: `openai/${model}` };
    }
  } catch {
    return { text: null, providerLabel: 'deterministic-clinical-engine' };
  } finally {
    clearTimeout(timeout);
  }

  return { text: null, providerLabel: 'deterministic-clinical-engine' };
}
