import cors from 'cors';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateClinicalTriage, mergeLlmReplySafely } from '../shared/clinicalEngine';
import { CARE_CENTER_DIRECTORY, NATIONAL_HELPLINES, STATE_GREETINGS } from '../shared/regions';
import type { HandoffSummary, TriageRequest } from '../shared/types';
import { generateSafeConversationalReply } from './llmAdapter';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, 'data');
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json');

interface StoredSessionRecord {
  sessionId: string;
  updatedAtIso: string;
  handoff: HandoffSummary;
}

function readSessions(): StoredSessionRecord[] {
  try {
    if (!fs.existsSync(SESSIONS_FILE)) return [];
    const raw = fs.readFileSync(SESSIONS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSessionHandoff(sessionId: string, handoff: HandoffSummary): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const existing = readSessions().filter((item) => item.sessionId !== sessionId);
    const updated: StoredSessionRecord[] = [
      { sessionId, updatedAtIso: new Date().toISOString(), handoff },
      ...existing,
    ].slice(0, 30);
    fs.writeFileSync(SESSIONS_FILE, JSON.stringify(updated, null, 2), 'utf-8');
  } catch {
    // Non-fatal persistence fallback
  }
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '512kb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'aarogya-mitra-api',
    safetyEngine: 'deterministic-redflag-v1',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/directory', (_req, res) => {
  res.json({
    greetings: STATE_GREETINGS,
    helplines: NATIONAL_HELPLINES,
    centers: CARE_CENTER_DIRECTORY,
  });
});

app.get('/api/sessions', (_req, res) => {
  res.json({ sessions: readSessions() });
});

app.delete('/api/sessions/:id', (req, res) => {
  const id = req.params.id;
  const remaining = readSessions().filter((s) => s.sessionId !== id);
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(SESSIONS_FILE, JSON.stringify(remaining, null, 2), 'utf-8');
  } catch {
    // Ignore write failure
  }
  res.json({ ok: true, count: remaining.length });
});

app.post('/api/triage', async (req, res) => {
  const body = req.body as Partial<TriageRequest>;
  if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
    res.status(400).json({ error: 'messages array is required' });
    return;
  }

  const normalizedReq: TriageRequest = {
    sessionId: body.sessionId,
    regionId: body.regionId || 'jharkhand',
    language: body.language || 'hinglish',
    patient: {
      ageGroup: body.patient?.ageGroup || 'adult',
      isPregnant: Boolean(body.patient?.isPregnant),
      chronicConditions: Array.isArray(body.patient?.chronicConditions)
        ? body.patient.chronicConditions
        : [],
    },
    messages: body.messages,
    selectedBodyArea: body.selectedBodyArea ?? null,
    forceAssessment: Boolean(body.forceAssessment),
    llmConfig: body.llmConfig,
  };

  const deterministic = evaluateClinicalTriage(normalizedReq);
  const { text: llmText, providerLabel } = await generateSafeConversationalReply(
    normalizedReq,
    deterministic,
  );
  const safeResponse = mergeLlmReplySafely(deterministic, llmText, providerLabel);

  if (safeResponse.phase === 'result') {
    saveSessionHandoff(safeResponse.sessionId, safeResponse.handoffSummary);
  }

  res.json(safeResponse);
});

const distDir = path.resolve(__dirname, '../dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const PORT = Number(process.env.PORT) || 8787;
app.listen(PORT, () => {
  console.log(`Aarogya Mitra API listening on http://localhost:${PORT}`);
});
