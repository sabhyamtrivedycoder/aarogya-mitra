import { describe, expect, it } from 'vitest';
import { evaluateClinicalTriage, mergeLlmReplySafely } from '../shared/clinicalEngine';
import type { TriageRequest } from '../shared/types';

function makeRequest(overrides: Partial<TriageRequest> = {}): TriageRequest {
  return {
    regionId: 'jharkhand',
    language: 'hinglish',
    patient: {
      ageGroup: 'adult',
      isPregnant: false,
      chronicConditions: [],
    },
    messages: [
      {
        role: 'user',
        text: 'Mujhe bukhar hai',
        timestampIso: '2026-12-02T10:00:00Z',
      },
    ],
    ...overrides,
  };
}

describe('Aarogya Mitra clinical safety engine', () => {
  it('asks clarifying questions instead of prematurely guessing on vague 1-line input', () => {
    const res = evaluateClinicalTriage(makeRequest());
    expect(res.phase).toBe('clarifying');
    expect(res.triageLevel).toBe('collecting');
    expect(res.clarifyingQuestions.length).toBeGreaterThan(0);
    expect(res.differentials.length).toBe(0);
  });

  it('triggers immediate 108 emergency alert for chest pain and hides home remedies', () => {
    const res = evaluateClinicalTriage(
      makeRequest({
        messages: [
          {
            role: 'user',
            text: 'Seene mein tez dard hai aur saans phool rahi hai',
            timestampIso: '2026-12-02T10:00:00Z',
          },
        ],
      }),
    );
    expect(res.phase).toBe('result');
    expect(res.triageLevel).toBe('emergency');
    expect(res.recommendedFacilityLevel).toBe('emergency_108');
    expect(res.redFlags.length).toBeGreaterThanOrEqual(2);
    expect(res.homeCareSteps).toEqual([]);
  });

  it('respects explicit negation and does NOT trigger false red-flag alerts', () => {
    const res = evaluateClinicalTriage(
      makeRequest({
        messages: [
          {
            role: 'user',
            text: 'Mujhe 3 din se bukhar aur thand lag rahi hai',
            timestampIso: '2026-12-02T10:00:00Z',
          },
          {
            role: 'user',
            text: 'No chest pain, no breathing trouble, no confusion',
            timestampIso: '2026-12-02T10:01:00Z',
          },
        ],
      }),
    );
    expect(res.phase).toBe('result');
    expect(res.redFlags).toEqual([]);
    expect(res.triageLevel).toBe('primary_care_24h');
    expect(res.differentials.length).toBeGreaterThanOrEqual(2);
    expect(res.differentials.some((d) => d.requiredTestOrExam.includes('Malaria'))).toBe(true);
  });

  it('triggers pregnancy danger sign escalation for pregnant patients with abdominal pain/bleeding', () => {
    const res = evaluateClinicalTriage(
      makeRequest({
        patient: {
          ageGroup: 'adult',
          isPregnant: true,
          chronicConditions: [],
        },
        messages: [
          {
            role: 'user',
            text: 'Having severe pain and bleeding',
            timestampIso: '2026-12-02T10:00:00Z',
          },
        ],
      }),
    );
    expect(res.phase).toBe('result');
    expect(res.triageLevel).toBe('emergency');
    expect(res.redFlags.some((r) => r.id === 'rf_pregnancy_danger')).toBe(true);
  });

  it('flags infant under 1 year fever immediately as urgent/red-flag safety priority', () => {
    const res = evaluateClinicalTriage(
      makeRequest({
        patient: {
          ageGroup: 'infant_under_1',
          isPregnant: false,
          chronicConditions: [],
        },
        messages: [
          {
            role: 'user',
            text: 'Baby has high fever since yesterday',
            timestampIso: '2026-12-02T10:00:00Z',
          },
        ],
      }),
    );
    expect(res.triageLevel).toBe('emergency');
    expect(res.redFlags.some((r) => r.id === 'rf_infant_fever')).toBe(true);
  });

  it('prevents external LLM from overriding emergency alerts or prescribing antibiotics', () => {
    const normalTriage = evaluateClinicalTriage(
      makeRequest({
        forceAssessment: true,
        messages: [
          {
            role: 'user',
            text: '3 days fever and cough, no breathing trouble',
            timestampIso: '2026-12-02T10:00:00Z',
          },
        ],
      }),
    );
    const unsafeLlm = mergeLlmReplySafely(
      normalTriage,
      'You definitely have bacterial pneumonia, take azithromycin 500mg.',
      'gemini/test',
    );
    expect(unsafeLlm.safetyOverriddenByGuardrail).toBe(true);
    expect(unsafeLlm.assistantReplyEn).not.toContain('azithromycin');

    const emergencyTriage = evaluateClinicalTriage(
      makeRequest({
        messages: [
          {
            role: 'user',
            text: 'Severe chest pain',
            timestampIso: '2026-12-02T10:00:00Z',
          },
        ],
      }),
    );
    const maskedEmergency = mergeLlmReplySafely(
      emergencyTriage,
      'Just drink warm water and rest.',
      'ollama/test',
    );
    expect(maskedEmergency.safetyOverriddenByGuardrail).toBe(true);
    expect(maskedEmergency.assistantReplyEn).toContain('108');
  });

  it('escalates to urgent clinic for Asthma, Diabetes/Heart, Sickle Cell, and injects Allergy Alerts', () => {
    const asthmaCough = evaluateClinicalTriage(
      makeRequest({
        forceAssessment: true,
        patient: {
          ageGroup: 'adult',
          isPregnant: false,
          chronicConditions: ['Asthma / Breathing'],
          allergies: ['Penicillin / Sulfa Drugs'],
        },
        messages: [
          {
            role: 'user',
            text: 'Mild cough for 1 day, no breathing trouble',
            timestampIso: '2026-12-03T10:00:00Z',
          },
        ],
      }),
    );
    expect(asthmaCough.triageLevel).toBe('urgent_clinic');
    expect(asthmaCough.differentials.some((d) => d.id === 'diff_asthma_flare')).toBe(true);
    expect(asthmaCough.avoidActions[0].en).toContain('ALLERGY ALERT');
    expect(asthmaCough.handoffSummary.plainTextSummary).toContain('Penicillin / Sulfa Drugs');

    const diabetesDizzy = evaluateClinicalTriage(
      makeRequest({
        forceAssessment: true,
        patient: {
          ageGroup: 'older_adult_60_plus',
          isPregnant: false,
          chronicConditions: ['Diabetes', 'Heart Condition'],
        },
        messages: [
          {
            role: 'user',
            text: 'Feeling dizziness since morning',
            timestampIso: '2026-12-03T10:00:00Z',
          },
        ],
      }),
    );
    expect(diabetesDizzy.triageLevel).toBe('urgent_clinic');
    expect(diabetesDizzy.differentials[0].id).toBe('diff_metabolic_cardiac_risk');
  });
});
