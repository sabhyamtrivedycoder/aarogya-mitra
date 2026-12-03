import React, { useEffect, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { HomeScreen } from './components/HomeScreen';
import { Navbar, type ScreenStep } from './components/Navbar';
import { NearbyDirectoryScreen } from './components/NearbyDirectoryScreen';
import { PlusMembershipModal } from './components/PlusMembershipModal';
import { ResultActionScreen } from './components/ResultActionScreen';
import { SettingsModal } from './components/SettingsModal';
import { TriageChatScreen } from './components/TriageChatScreen';
import {
  loadAuthUser,
  loadFamilyProfiles,
  saveFamilyProfiles,
} from './services/authService';
import { checkBackendHealth, runTriageTurn } from './services/triageClient';
import { stopSpeaking } from './services/voiceService';
import type {
  AuthUser,
  BodyAreaId,
  ChatTurnMessage,
  FamilyMemberProfile,
  LanguageMode,
  LlmConfigInput,
  PatientProfile,
  TriageResponse,
} from '../shared/types';

export function App(): React.ReactElement {
  const [activeScreen, setActiveScreen] = useState<ScreenStep>('home');
  const [regionId, setRegionId] = useState<string>('jharkhand');
  const [language, setLanguage] = useState<LanguageMode>('hinglish');
  const [autoSpeak, setAutoSpeak] = useState<boolean>(false);
  const [mobileFrameMode, setMobileFrameMode] = useState<boolean>(false);

  const [authUser, setAuthUser] = useState<AuthUser | null>(() => loadAuthUser());
  const [familyProfiles, setFamilyProfiles] = useState<FamilyMemberProfile[]>(() =>
    loadFamilyProfiles(),
  );
  const [activeProfileId, setActiveProfileId] = useState<string>(
    () => loadFamilyProfiles()[0]?.id || 'self-default',
  );
  const [patient, setPatient] = useState<PatientProfile>(() => {
    const first = loadFamilyProfiles()[0];
    return {
      ageGroup: first?.ageGroup || 'adult',
      isPregnant: first?.isPregnant || false,
      chronicConditions: first?.chronicConditions || [],
      allergies: first?.allergies || [],
      profileLabel: first?.name || 'Self',
    };
  });

  const [selectedBodyArea, setSelectedBodyArea] = useState<BodyAreaId | null>(null);
  const [sessionId, setSessionId] = useState<string>(() => `am-${Date.now().toString(36)}`);
  const [messages, setMessages] = useState<ChatTurnMessage[]>([]);
  const [triage, setTriage] = useState<TriageResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [backendOnline, setBackendOnline] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [authOpen, setAuthOpen] = useState<boolean>(false);
  const [plusModalOpen, setPlusModalOpen] = useState<boolean>(false);
  const [plusModalTab, setPlusModalTab] = useState<'plus' | 'call'>('call');
  const [llmConfig, setLlmConfig] = useState<LlmConfigInput>({ provider: 'none' });

  useEffect(() => {
    checkBackendHealth().then(setBackendOnline).catch(() => setBackendOnline(false));
  }, []);

  const syncProfileSelection = (id: string, list = familyProfiles) => {
    setActiveProfileId(id);
    const chosen = list.find((m) => m.id === id) ?? list[0];
    if (chosen) {
      setPatient({
        ageGroup: chosen.ageGroup,
        isPregnant: chosen.isPregnant,
        chronicConditions: chosen.chronicConditions,
        allergies: chosen.allergies,
        profileLabel: chosen.name,
      });
    }
  };

  const handleUpdateProfiles = (nextList: FamilyMemberProfile[]) => {
    setFamilyProfiles(nextList);
    saveFamilyProfiles(nextList);
    syncProfileSelection(activeProfileId, nextList);
  };

  const handleChangePatient = (next: PatientProfile) => {
    setPatient(next);
    const updated = familyProfiles.map((m) =>
      m.id === activeProfileId
        ? {
            ...m,
            ageGroup: next.ageGroup,
            isPregnant: next.isPregnant,
            chronicConditions: next.chronicConditions,
            allergies: next.allergies || [],
          }
        : m,
    );
    setFamilyProfiles(updated);
    saveFamilyProfiles(updated);
  };

  const submitTurn = async (
    nextMessages: ChatTurnMessage[],
    bodyArea: BodyAreaId | null = selectedBodyArea,
    forceAssessment = false,
  ) => {
    setIsLoading(true);
    try {
      const { response, usedOfflineFallback } = await runTriageTurn({
        sessionId,
        regionId,
        language,
        patient,
        messages: nextMessages,
        selectedBodyArea: bodyArea,
        forceAssessment,
        llmConfig,
      });

      setBackendOnline(!usedOfflineFallback);
      setTriage(response);

      const replyText =
        language === 'hi'
          ? response.assistantReplyHi
          : language === 'en'
            ? response.assistantReplyEn
            : `${response.assistantReplyEn}\n${response.assistantReplyHi}`;

      const withAssistant: ChatTurnMessage[] = [
        ...nextMessages,
        {
          role: 'assistant',
          text: replyText,
          timestampIso: new Date().toISOString(),
        },
      ];
      setMessages(withAssistant);

      if (response.triageLevel === 'emergency') {
        setActiveScreen('result');
      } else if (response.phase === 'result' && forceAssessment) {
        setActiveScreen('result');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartConsultation = (initialText: string, bodyArea: BodyAreaId | null = null) => {
    stopSpeaking();
    const freshSession = `am-${Date.now().toString(36)}`;
    setSessionId(freshSession);
    setSelectedBodyArea(bodyArea);
    setTriage(null);

    const firstTurn: ChatTurnMessage[] = [
      {
        role: 'user',
        text: initialText,
        timestampIso: new Date().toISOString(),
      },
    ];
    setMessages(firstTurn);
    setActiveScreen('triage');
    void submitTurn(firstTurn, bodyArea, false);
  };

  const handleSendMessage = (text: string, forceAssessment = false) => {
    stopSpeaking();
    const updated: ChatTurnMessage[] = [
      ...messages,
      {
        role: 'user',
        text,
        timestampIso: new Date().toISOString(),
      },
    ];
    setMessages(updated);
    void submitTurn(updated, selectedBodyArea, forceAssessment);
  };

  const handleReset = () => {
    stopSpeaking();
    setSessionId(`am-${Date.now().toString(36)}`);
    setMessages([]);
    setTriage(null);
    setSelectedBodyArea(null);
    setActiveScreen('home');
  };

  const handleOpenPlus = (tab: 'plus' | 'call') => {
    setPlusModalTab(tab);
    setPlusModalOpen(true);
  };

  return (
    <div className={mobileFrameMode ? 'min-h-screen bg-[#e7eeea] py-0 sm:py-4' : 'min-h-screen'}>
      <div
        className={
          mobileFrameMode
            ? 'max-w-md mx-auto min-h-screen bg-[#f6f8f5] shadow-2xl sm:rounded-3xl overflow-hidden flex flex-col border border-[#cfdcd5]'
            : 'min-h-screen flex flex-col'
        }
      >
        <Navbar
          activeScreen={activeScreen}
          onSelectScreen={setActiveScreen}
          hasResult={Boolean(triage && triage.phase === 'result')}
          hasConversation={messages.length > 0}
          language={language}
          onChangeLanguage={setLanguage}
          backendOnline={backendOnline}
          mobileFrameMode={mobileFrameMode}
          onToggleMobileFrame={() => setMobileFrameMode((prev) => !prev)}
          onOpenSettings={() => setSettingsOpen(true)}
          onResetSession={handleReset}
          authUser={authUser}
          activeProfileLabel={patient.profileLabel || authUser?.displayName || 'Account'}
          onOpenAuth={() => setAuthOpen(true)}
        />

        <div className="flex-1">
          {activeScreen === 'home' && (
            <HomeScreen
              regionId={regionId}
              onChangeRegion={setRegionId}
              language={language}
              patient={patient}
              onChangePatient={handleChangePatient}
              onStartConsultation={handleStartConsultation}
              onOpenAuth={() => setAuthOpen(true)}
            />
          )}

          {activeScreen === 'triage' && (
            <TriageChatScreen
              language={language}
              messages={messages}
              triage={triage}
              isLoading={isLoading}
              autoSpeak={autoSpeak}
              onToggleAutoSpeak={() => setAutoSpeak((prev) => !prev)}
              onSendMessage={handleSendMessage}
              onViewResult={() => setActiveScreen('result')}
            />
          )}

          {activeScreen === 'result' && triage && (
            <ResultActionScreen
              language={language}
              triage={triage}
              onBackToChat={() => setActiveScreen('triage')}
              onStartNew={handleReset}
              onOpenMapsDirectory={() => setActiveScreen('directory')}
            />
          )}

          {activeScreen === 'directory' && (
            <NearbyDirectoryScreen
              regionId={regionId}
              onChangeRegion={setRegionId}
              onOpenPlusModal={handleOpenPlus}
            />
          )}
        </div>

        <footer className="border-t border-[#dce5df] bg-white/80 py-4 px-4 sm:px-6 text-center text-xs text-[#52635e]">
          Aarogya Mitra — Har Bhasha Mein Sahayata. Not a substitute for licensed medical care; dial 108 or 112 for emergencies.
        </footer>

        <SettingsModal
          isOpen={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          llmConfig={llmConfig}
          onSaveConfig={setLlmConfig}
        />

        <AuthModal
          isOpen={authOpen}
          onClose={() => setAuthOpen(false)}
          user={authUser}
          onChangeUser={setAuthUser}
          familyProfiles={familyProfiles}
          activeProfileId={activeProfileId}
          onSelectProfile={(id) => syncProfileSelection(id)}
          onUpdateProfiles={handleUpdateProfiles}
        />

        <PlusMembershipModal
          isOpen={plusModalOpen}
          initialTab={plusModalTab}
          onClose={() => setPlusModalOpen(false)}
        />
      </div>
    </div>
  );
}

export default App;
