import React, { useState, useEffect, Suspense, lazy } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { Header, ActiveTab } from './components/Header';
import { AuthModal } from './components/AuthModal';
import { DiscLetter, QuizMode, TestRecord } from './types/disc';
import { auth } from './lib/firebase';
import {
  deleteAssessmentFromCloud,
  ensureUserProfile,
  saveAssessmentToCloud,
  subscribeUserAssessments,
  updateUserPreferences,
} from './lib/userStore';

const AssessmentQuiz = lazy(() =>
  import('./components/AssessmentQuiz').then((m) => ({ default: m.AssessmentQuiz }))
);
const ResultReport = lazy(() =>
  import('./components/ResultReport').then((m) => ({ default: m.ResultReport }))
);
const TransitionExplorer = lazy(() =>
  import('./components/TransitionExplorer').then((m) => ({ default: m.TransitionExplorer }))
);
const HistoryComparison = lazy(() =>
  import('./components/HistoryComparison').then((m) => ({ default: m.HistoryComparison }))
);
const AiCoachModal = lazy(() =>
  import('./components/AiCoachModal').then((m) => ({ default: m.AiCoachModal }))
);
import { calculateDiscResult, loadTestHistory, saveTestRecord, deleteTestRecord } from './utils/discCalculator';
import { decodeSharedProfile, buildAnswersFromPercentages } from './utils/shareUtils';
import { PROFILES } from './data/discData';
import { PREVIOUS_BACKGROUNDS } from './data/transitionData';
import { AmbientLayer } from './components/AmbientLayer';
import { SquadSoftSkillsRadar } from './components/SquadSoftSkillsRadar';
import { FaqSection } from './components/FaqSection';
import { burst, getDiscColor, useVisualEffects } from './utils/visualFx';
import {
  ArrowRight,
  SlidersHorizontal,
  Award,
  RotateCcw,
  Layers,
  Map,
  Route,
  FolderGit2,
  FileText,
  Zap,
  Users,
  ShieldCheck,
  Search,
  BrainCircuit,
} from 'lucide-react';

interface ArchetypePreview {
  letter: DiscLetter;
  title: string;
  subtitle: string;
  description: string;
  careersMatch: string[];
  Icon: React.FC<{ className?: string }>;
}

const LP_ARCHETYPES: ArchetypePreview[] = [
  {
    letter: 'D',
    title: 'Executor',
    subtitle: 'Ação, Decisão & Resultado',
    description:
      'Vai direto ao ponto, toma decisões rápidas, destrava gargalos e transforma ideias em entregas reais.',
    careersMatch: ['Produto & Agilidade', 'Backend', 'Suporte & Cloud'],
    Icon: Zap,
  },
  {
    letter: 'I',
    title: 'Conector',
    subtitle: 'Pessoas, Comunicação & Visão',
    description:
      'Aproxima pessoas, traduz o que o cliente precisa, engaja equipes e cria pontes entre negócios e tecnologia.',
    careersMatch: ['UX / UI Design', 'Produto & Agilidade', 'Frontend'],
    Icon: Users,
  },
  {
    letter: 'S',
    title: 'Consistente',
    subtitle: 'Ritmo, Organização & Constância',
    description:
      'Mantém a operação rodando com constância, calma e previsibilidade, sendo o alicerce confiável do time.',
    careersMatch: ['Suporte & Cloud', 'QA / Tester', 'Análise de Dados & BI'],
    Icon: ShieldCheck,
  },
  {
    letter: 'C',
    title: 'Analítico',
    subtitle: 'Lógica, Precisão & Qualidade',
    description:
      'Investiga detalhes, valida padrões com rigor e garante que dados, regras e sistemas funcionem sem falhas.',
    careersMatch: ['Análise de Dados & BI', 'Segurança & GRC', 'QA / Tester', 'Backend'],
    Icon: Search,
  },
];

const BACKGROUND_OUTPUT_PREVIEW: Record<string, string> = {
  'first-job': 'Ex.: Primeiro emprego → QA, Frontend ou Dados/BI',
  'admin-finance': 'Ex.: Finanças → Produto, Dados/BI ou FinOps',
  'sales-marketing': 'Ex.: Vendas/Marketing → Produto, UX/UI ou Dados/BI',
  'support-hr': 'Ex.: Atendimento/RH → Produto, Suporte & Cloud ou UX',
  'operations-eng': 'Ex.: Operações/Engenharia → Cloud, Backend ou Dados/BI',
  'design-arts': 'Ex.: Design/Artes → UX/UI Design, Frontend ou Produto',
};

interface PreviewTrack {
  id: string;
  label: string;
  targetRole: string;
  codeBadge: string;
  weeks: Array<{ week: string; focus: string }>;
  projectTitle: string;
  projectDeliverable: string;
  tools: string;
}

const PREVIEW_30_DAY_TRACKS: PreviewTrack[] = [
  {
    id: 'dados',
    label: 'Dados & BI',
    targetRole: 'Analista de Dados / BI Júnior',
    codeBadge: 'Lógica & SQL',
    weeks: [
      { week: 'Semana 1', focus: 'Modelagem básica de planilhas, KPIs de negócio e limpeza de dados.' },
      { week: 'Semana 2', focus: 'Consultas SQL essenciais (SELECT, JOIN, GROUP BY) em bases reais.' },
      { week: 'Semana 3', focus: 'Construção de dashboard interativo no Power BI ou Looker Studio.' },
      { week: 'Semana 4', focus: 'Documentação de insights e publicação do case no LinkedIn e GitHub.' },
    ],
    projectTitle: 'Painel Executivo de Vendas e Margem',
    projectDeliverable:
      'Dashboard navegável respondendo 5 perguntas de negócio com base pública tratada + resumo executivo de 1 página.',
    tools: 'Google Sheets · SQL · Power BI / Looker Studio',
  },
  {
    id: 'ux',
    label: 'UX / UI Design',
    targetRole: 'Product / UX Designer Júnior',
    codeBadge: 'Sem código obrigatório',
    weeks: [
      { week: 'Semana 1', focus: 'Mapeamento de dores do usuário, fluxo atual e benchmark de telas.' },
      { week: 'Semana 2', focus: 'Wireframes de baixa fidelidade e arquitetura de informação no Figma.' },
      { week: 'Semana 3', focus: 'Protótipo clicável com componentes reutilizáveis e teste com 3 pessoas.' },
      { week: 'Semana 4', focus: 'Estudo de caso estruturado (problema → processo → antes/depois).' },
    ],
    projectTitle: 'Redesign de Fluxo de Onboarding',
    projectDeliverable:
      'Protótipo interativo no Figma + estudo de caso documentando hipóteses, testes de usabilidade e ganhos de clareza.',
    tools: 'Figma · Notion · Matriz CSD',
  },
  {
    id: 'qa',
    label: 'QA / Qualidade',
    targetRole: 'Analista de QA Júnior',
    codeBadge: 'Baixa barreira inicial',
    weeks: [
      { week: 'Semana 1', focus: 'Fundamentos de testes manuais, cenários felizes e casos de borda.' },
      { week: 'Semana 2', focus: 'Escrita de plano de testes e reporte de bugs claro (passos + evidência).' },
      { week: 'Semana 3', focus: 'Validação de APIs com Postman e primeiros testes automatizados simples.' },
      { week: 'Semana 4', focus: 'Repositório público com plano de testes real e coleção de validações.' },
    ],
    projectTitle: 'Plano de Testes E2E de Checkout',
    projectDeliverable:
      'Suíte documentada com 15 cenários de teste, 5 relatórios de bug padronizados e coleção Postman publicada no GitHub.',
    tools: 'GitHub · Postman · Checklist QA',
  },
];

export default function App() {
  const [hasManualTheme, setHasManualTheme] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('disc_tech_theme');
      return stored === 'dark' || stored === 'light';
    }
    return false;
  });
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('disc_tech_theme');
      if (stored === 'dark' || stored === 'light') return stored;
    }
    return 'light';
  });
  const [activeTab, setActiveTab] = useState<ActiveTab>('test');
  const [userName, setUserName] = useState<string>('');
  const [quizActive, setQuizActive] = useState<boolean>(false);
  const quizMode: QuizMode = 'beginner';
  const [selectedBgId, setSelectedBgId] = useState<string>('first-job');
  const [answers, setAnswers] = useState<DiscLetter[]>([]);
  const [localHistory, setLocalHistory] = useState<TestRecord[]>([]);
  const [cloudHistory, setCloudHistory] = useState<TestRecord[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [profileReadyUid, setProfileReadyUid] = useState<string | null>(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [loginPromptTitle, setLoginPromptTitle] = useState<string>('Entrar no Mapa Tech');
  const [pendingAction, setPendingAction] = useState<
    | { type: 'quiz' }
    | { type: 'tab'; tab: ActiveTab }
    | { type: 'coach' }
    | null
  >(null);
  const [syncingLocal, setSyncingLocal] = useState<boolean>(false);
  const [isAiCoachOpen, setIsAiCoachOpen] = useState<boolean>(false);
  const [selectedTargetRole, setSelectedTargetRole] = useState<string>('Primeira Vaga em TI (Júnior / Estágio)');
  const [sharedBanner, setSharedBanner] = useState<{ isShared: boolean; name: string; dominant: DiscLetter } | null>(null);

  const history = user ? cloudHistory : [];
  const localUnsyncedRecords = user
    ? localHistory.filter((loc) => !cloudHistory.some((c) => c.id === loc.id))
    : [];

  // Sync data-theme + Tailwind .dark class (light default for crisp white/purple/lemon palette)
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', theme === 'dark');
      document.documentElement.setAttribute('data-theme', theme);
    }
    if (typeof window !== 'undefined' && hasManualTheme) {
      localStorage.setItem('disc_tech_theme', theme);
    }
  }, [theme, hasManualTheme]);

  useVisualEffects([authReady, Boolean(user), activeTab, quizActive, answers.length]);

  // Load history from localStorage or hydrate from share link on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const shareCode = urlParams.get('share') || urlParams.get('p') || urlParams.get('profile');
      if (shareCode) {
        const decoded = decodeSharedProfile(shareCode);
        if (decoded) {
          setUserName(decoded.name);
          const reconstructed = buildAnswersFromPercentages(decoded.pct);
          setAnswers(reconstructed);
          setPendingAction({ type: 'tab', tab: 'result' });
          setSharedBanner({
            isShared: true,
            name: decoded.name,
            dominant: decoded.dominant,
          });
          return;
        }
      }
    }

    const records = loadTestHistory();
    setLocalHistory(records);
    const savedName = records[0]?.name?.trim();
    if (
      savedName &&
      savedName !== 'Profissional Tech' &&
      savedName !== 'Participante' &&
      !userName
    ) {
      setUserName(savedName);
    }
  }, []);

  // Firebase Auth Readiness Gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setProfileReadyUid(null);
        setCloudHistory([]);
        setQuizActive(false);
        setIsAiCoachOpen(false);
        setActiveTab('test');
      }
    });
    return unsubscribe;
  }, []);

  // Automatically resume the screen the user clicked right after signing in
  useEffect(() => {
    if (!user || !pendingAction) return;
    const action = pendingAction;
    setPendingAction(null);
    setIsLoginModalOpen(false);

    if (action.type === 'quiz') {
      setAnswers([]);
      setQuizActive(true);
      setActiveTab('test');
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else if (action.type === 'tab') {
      if (action.tab === 'test') {
        setQuizActive(false);
      }
      setActiveTab(action.tab);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else if (action.type === 'coach') {
      setIsAiCoachOpen(true);
    }
  }, [user, pendingAction]);

  // Ensure Firestore user profile exists once signed in, then unlock live history sync
  const userUid = user?.uid ?? null;
  const userVerified = Boolean(user?.emailVerified);
  useEffect(() => {
    if (!authReady || !user || !userUid || !userVerified) {
      setProfileReadyUid(null);
      return;
    }

    let cancelled = false;
    void ensureUserProfile(user, userName, selectedBgId)
      .then((cloudProfile) => {
        if (cancelled || !cloudProfile) return;
        setProfileReadyUid(userUid);
        setUserName((prev) =>
          prev.trim() ? prev : cloudProfile.displayName !== 'Participante' ? cloudProfile.displayName : ''
        );
        setSelectedBgId((prev) => (prev === 'first-job' ? cloudProfile.selectedBgId : prev));
      })
      .catch((err) => {
        console.error('Erro ao inicializar perfil na nuvem:', err);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, userUid, userVerified]);

  // Subscribe to cloud assessments only after auth & parent user document are ready
  useEffect(() => {
    if (!authReady || !userUid || !userVerified || profileReadyUid !== userUid) return;
    const unsubscribe = subscribeUserAssessments(
      userUid,
      (records) => {
        setCloudHistory(records);
      },
      (err) => {
        console.error('Erro ao sincronizar histórico na nuvem:', err);
      }
    );
    return unsubscribe;
  }, [authReady, userUid, userVerified, profileReadyUid]);

  const [previewTrackId, setPreviewTrackId] = useState<string>('dados');
  const activePreviewTrack =
    PREVIEW_30_DAY_TRACKS.find((t) => t.id === previewTrackId) || PREVIEW_30_DAY_TRACKS[0];

  const currentResult = answers.length > 0 ? calculateDiscResult(answers) : null;

  const openLoginGate = (
    title: string,
    action: { type: 'quiz' } | { type: 'tab'; tab: ActiveTab } | { type: 'coach' } | null = null
  ) => {
    setLoginPromptTitle(title);
    setPendingAction(action);
    setIsLoginModalOpen(true);
  };

  const navigateToTab = (tab: ActiveTab) => {
    if (tab !== 'test' && !user) {
      openLoginGate('Entre para acessar esta tela', { type: 'tab', tab });
      return;
    }
    if (tab === 'test') {
      setQuizActive(false);
    }
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
    }
  };

  const handleQuizComplete = (completedAnswers: DiscLetter[]) => {
    setAnswers(completedAnswers);
    setQuizActive(false);
    setActiveTab('result');

    const result = calculateDiscResult(completedAnswers);
    const resolvedName =
      userName.trim() || user?.displayName?.trim() || 'Participante';
    const newRecord: TestRecord = {
      id: crypto.randomUUID(),
      name: resolvedName,
      date: new Date().toISOString(),
      dominant: result.dominant,
      secondary: result.secondary,
      pct: result.pct,
      mode: quizMode,
    };
    saveTestRecord(newRecord);
    setLocalHistory(loadTestHistory());

    if (user && user.emailVerified) {
      void (async () => {
        try {
          if (profileReadyUid !== user.uid) {
            await ensureUserProfile(user, resolvedName, selectedBgId);
            setProfileReadyUid(user.uid);
          } else {
            await updateUserPreferences(user, resolvedName, selectedBgId);
          }
          await saveAssessmentToCloud(user, newRecord, selectedBgId);
        } catch (err) {
          console.error('Erro ao salvar resultado na nuvem:', err);
        }
      })();
    }

    window.setTimeout(() => {
      burst(getDiscColor(result.dominant, theme));
    }, 140);
  };

  const handleStartQuiz = () => {
    if (!user) {
      openLoginGate('Entre para iniciar o teste', { type: 'quiz' });
      return;
    }
    setAnswers([]);
    setQuizActive(true);
    setActiveTab('test');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleCancelQuiz = () => {
    setQuizActive(false);
    if (answers.length > 0) {
      setActiveTab('result');
    }
  };

  const handleDeleteHistory = (id: string) => {
    const updatedLocal = deleteTestRecord(id);
    setLocalHistory(updatedLocal);

    if (user && user.emailVerified) {
      void deleteAssessmentFromCloud(user.uid, id).catch((err) => {
        console.error('Erro ao excluir resultado na nuvem:', err);
      });
    } else if (updatedLocal.length === 0 && activeTab === 'history') {
      setActiveTab(answers.length > 0 ? 'result' : 'test');
    }
  };

  const handleSyncLocalToCloud = async () => {
    if (!user || !user.emailVerified || localUnsyncedRecords.length === 0) return;
    setSyncingLocal(true);
    try {
      if (profileReadyUid !== user.uid) {
        await ensureUserProfile(user, userName, selectedBgId);
        setProfileReadyUid(user.uid);
      }
      for (const rec of localUnsyncedRecords.slice(0, 20)) {
        await saveAssessmentToCloud(user, rec, selectedBgId);
      }
    } catch (err) {
      console.error('Erro ao importar resultados locais para a nuvem:', err);
    } finally {
      setSyncingLocal(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setCloudHistory([]);
      setProfileReadyUid(null);
      setQuizActive(false);
      setActiveTab('test');
    } catch (err) {
      console.error('Erro ao sair da conta:', err);
    }
  };

  const handleSelectRecordFromHistory = (rec: TestRecord) => {
    setUserName(rec.name);
    const mockAnswers: DiscLetter[] = [];
    const countD = Math.round((rec.pct.D / 100) * 20);
    const countI = Math.round((rec.pct.I / 100) * 20);
    const countS = Math.round((rec.pct.S / 100) * 20);
    const countC = 20 - (countD + countI + countS);

    for (let i = 0; i < countD; i++) mockAnswers.push('D');
    for (let i = 0; i < countI; i++) mockAnswers.push('I');
    for (let i = 0; i < countS; i++) mockAnswers.push('S');
    for (let i = 0; i < countC; i++) mockAnswers.push('C');

    setAnswers(mockAnswers);
    setActiveTab('result');
  };

  const handleSelectCareerForCoach = (careerTitle: string) => {
    setSelectedTargetRole(careerTitle);
    setIsAiCoachOpen(true);
  };

  const dominantArchetype = currentResult
    ? LP_ARCHETYPES.find((a) => a.letter === currentResult.dominant) || LP_ARCHETYPES[0]
    : null;
  const secondaryArchetype = currentResult
    ? LP_ARCHETYPES.find((a) => a.letter === currentResult.secondary) || LP_ARCHETYPES[1]
    : null;

  const handleToggleTheme = () => {
    setHasManualTheme(true);
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <div className="min-h-screen text-[var(--fg)] flex flex-col font-sans relative transition-colors">
      <AmbientLayer />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[var(--a1)] focus:text-white focus:text-xs focus:font-semibold focus:shadow-lg no-print"
      >
        Pular para o conteúdo principal
      </a>

      {/* Top Navigation */}
      <Header
        activeTab={activeTab}
        onSelectTab={navigateToTab}
        onStartQuiz={handleStartQuiz}
        hasResult={Boolean(user && answers.length > 0)}
        historyCount={history.length}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        user={user}
        authReady={authReady}
        onOpenLogin={() => openLoginGate('Entrar no Mapa Tech', null)}
        onSignOut={() => void handleSignOut()}
      />

      {/* Shared Profile Notification Banner */}
      {sharedBanner && (
        <div className="bg-indigo-50 dark:bg-indigo-950/60 border-b border-indigo-200 dark:border-indigo-500/30 px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-3 no-print relative z-20">
          <div className="text-slate-700 dark:text-slate-200">
            Você está visualizando o perfil compartilhado de{' '}
            <strong className="text-slate-900 dark:text-white font-semibold">{sharedBanner.name}</strong>{' '}
            (Perfil Dominante:{' '}
            <span className="mono text-indigo-700 dark:text-indigo-300 font-bold">
              {PROFILES[sharedBanner.dominant]?.title}
            </span>
            ).
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSharedBanner(null);
                if (typeof window !== 'undefined') {
                  window.history.replaceState({}, '', window.location.pathname);
                }
                handleStartQuiz();
              }}
              className="btn-accent px-3 py-1.5 rounded-lg font-semibold text-xs transition cursor-pointer"
            >
              Fazer meu próprio teste no Mapa Tech
            </button>
            <button
              type="button"
              onClick={() => {
                setSharedBanner(null);
                if (typeof window !== 'undefined') {
                  window.history.replaceState({}, '', window.location.pathname);
                }
              }}
              className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white px-2 py-1 text-xs transition cursor-pointer"
            >
              Dispensar
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none relative z-10">
        <Suspense
          fallback={
            <div
              role="status"
              aria-live="polite"
              className="w-full max-w-4xl mx-auto px-4 py-16 text-center text-xs text-[var(--muted)]"
            >
              Carregando módulo...
            </div>
          }
        >
          {/* TAB: TEST / ASSESSMENT LP */}
          {activeTab === 'test' && (
            <>
              {quizActive && user ? (
                <AssessmentQuiz
                  userName={userName}
                  quizMode={quizMode}
                  onComplete={handleQuizComplete}
                  onCancel={handleCancelQuiz}
                />
              ) : (
                <div className="w-full">
                  {/* HERO SECTION — Asymmetric 2-Column Editorial Split */}
                  <section id="topo" className="pt-10 pb-14 sm:pt-16 sm:pb-20">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6">
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                        {/* Left Column: Editorial Headline + Metrics */}
                        <div className="lg:col-span-7 text-left">
                          <div className="rv" data-rv-delay="40">
                            <p className="mono text-xs font-medium text-[var(--a1)] mb-4">
                              Mapa Tech · Diagnóstico de Carreira em Tecnologia
                            </p>

                            <h1
                              className="font-extrabold tracking-tight text-[var(--fg)] mb-5 text-balance"
                              style={{
                                fontSize: 'clamp(2.2rem, 4.2vw, 3.45rem)',
                                lineHeight: 1.08,
                              }}
                            >
                              Encontre a porta de entrada certa na tecnologia —{' '}
                              <span className="text-[var(--a1)]">
                                sem começar do zero.
                              </span>
                            </h1>

                            <p className="text-base sm:text-[17px] text-[var(--muted)] leading-relaxed mb-8 max-w-xl font-normal">
                              Você não precisa virar programador(a) para construir uma carreira em TI. Em 3 minutos, cruzamos seu perfil comportamental com a sua experiência atual para revelar suas áreas de maior vantagem competitiva, com plano de 30 dias e 1º projeto de portfólio.
                            </p>
                          </div>

                          {/* Clean Hairline Key Figures Strip */}
                          <div
                            className="rv grid grid-cols-3 gap-4 sm:gap-6 pt-6 border-t border-[var(--line)] max-w-lg"
                            data-rv-delay="200"
                          >
                            <div>
                              <span className="block font-display text-2xl sm:text-[26px] font-bold text-[var(--fg)] tabular-nums tracking-tight">
                                20
                              </span>
                              <span className="block text-xs text-[var(--muted)] mt-1 leading-snug">
                                Situações cotidianas sem siglas
                              </span>
                            </div>
                            <div className="pl-4 sm:pl-6 border-l border-[var(--line)]">
                              <span className="block font-display text-2xl sm:text-[26px] font-bold text-[var(--fg)] tabular-nums tracking-tight">
                                8
                              </span>
                              <span className="block text-xs text-[var(--muted)] mt-1 leading-snug">
                                Portas de entrada com e sem código
                              </span>
                            </div>
                            <div className="pl-4 sm:pl-6 border-l border-[var(--line)]">
                              <span className="block font-display text-2xl sm:text-[26px] font-bold text-[var(--fg)] tabular-nums tracking-tight">
                                3 min
                              </span>
                              <span className="block text-xs text-[var(--muted)] mt-1 leading-snug">
                                Roteiro semanal + 1º projeto
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Right Column: Elevated Quick-Start Form Card */}
                        <div className="lg:col-span-5 rv rv-scale" data-rv-delay="130">
                          <div className="glass p-6 sm:p-7 relative overflow-hidden">
                            <div
                              aria-hidden="true"
                              className="absolute inset-x-0 top-0 h-[2px]"
                              style={{
                                background:
                                  'linear-gradient(90deg, var(--a1), var(--a2))',
                              }}
                            />

                            <div className="mb-5">
                              <span className="mono text-[11px] font-medium text-[var(--a1)]">
                                Início rápido
                              </span>
                              <h2 className="text-lg sm:text-xl font-bold text-[var(--fg)] mt-1">
                                Mapeie seu perfil agora
                              </h2>
                            </div>

                            <div className="space-y-4 mb-6 text-left">
                              <div>
                                <label
                                  htmlFor="name-input"
                                  className="block text-xs font-semibold text-[var(--fg)] mb-1.5"
                                >
                                  Como prefere ser chamado(a)?{' '}
                                  <span className="font-normal text-[var(--muted)]">(opcional)</span>
                                </label>
                                <input
                                  id="name-input"
                                  type="text"
                                  value={userName}
                                  onChange={(e) => setUserName(e.target.value)}
                                  placeholder="Ex.: Carla, Lucas..."
                                  maxLength={60}
                                  className="w-full px-4 py-3 text-sm rounded-xl border border-[var(--line)] bg-white/80 dark:bg-white/[0.05] text-[var(--fg)] placeholder:text-[var(--muted)]/65 focus:border-[var(--a1)] focus:outline-none focus:ring-2 focus:ring-[var(--a1)]/25 transition"
                                />
                              </div>

                              <div>
                                <label
                                  htmlFor="bg-select"
                                  className="block text-xs font-semibold text-[var(--fg)] mb-1.5"
                                >
                                  De qual área você vem?
                                </label>
                                <select
                                  id="bg-select"
                                  value={selectedBgId}
                                  onChange={(e) => setSelectedBgId(e.target.value)}
                                  className="w-full px-4 py-3 text-sm rounded-xl border border-[var(--line)] bg-white/80 dark:bg-[#0f172a] text-[var(--fg)] focus:border-[var(--a1)] focus:outline-none focus:ring-2 focus:ring-[var(--a1)]/25 transition cursor-pointer"
                                >
                                  {PREVIOUS_BACKGROUNDS.map((bg) => (
                                    <option key={bg.id} value={bg.id}>
                                      {bg.label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            {/* Primary Action + Output Preview Hint + Quiet Secondary Link */}
                            <div className="space-y-3">
                              <button
                                type="button"
                                onClick={handleStartQuiz}
                                className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl btn-accent font-semibold text-sm cursor-pointer"
                              >
                                <span>
                                  {currentResult
                                    ? 'Refazer Avaliação de Perfil'
                                    : 'Iniciar Avaliação de Perfil'}
                                </span>
                                <ArrowRight className="w-4 h-4" aria-hidden="true" />
                              </button>

                              <p className="text-xs text-[var(--muted)] text-center leading-snug pt-0.5">
                                <span className="mono font-medium text-[var(--a1)]">
                                  Saída esperada:
                                </span>{' '}
                                {BACKGROUND_OUTPUT_PREVIEW[selectedBgId] ||
                                  'Ex.: Finanças → Produto, Dados/BI ou FinOps'}
                              </p>

                              <button
                                type="button"
                                onClick={() => navigateToTab('transition')}
                                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-[var(--muted)] hover:text-[var(--fg)] hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
                              >
                                <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--a1)]" aria-hidden="true" />
                                <span>Ou explorar direto no Simulador &amp; Carreiras</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* COMPLETED DIAGNOSIS BANNER ON LP */}
                  {currentResult && dominantArchetype && secondaryArchetype && (
                    <section id="resultado-perfil-banner" className="max-w-6xl mx-auto px-4 sm:px-6 mb-12 rv">
                      <div
                        className="rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-white/15"
                        style={{
                          background:
                            'linear-gradient(135deg, #1e293b 0%, #312e81 55%, #0f172a 100%)',
                        }}
                      >
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                          <div className="space-y-3 max-w-2xl">
                            <div className="inline-flex items-center gap-2 mono text-xs font-semibold uppercase tracking-wider text-white/90">
                              <Award className="w-4 h-4 text-amber-300" aria-hidden="true" />
                              <span>
                                Diagnóstico Concluído {userName.trim() ? `· ${userName.trim()}` : ''}
                              </span>
                            </div>

                            <h2 className="text-2xl sm:text-3xl font-bold text-white">
                              Perfil Dominante: {dominantArchetype.title}
                            </h2>

                            <p className="text-indigo-100 text-sm sm:text-base leading-relaxed">
                              Com apoio secundário de{' '}
                              <strong className="text-white">{secondaryArchetype.title}</strong>.{' '}
                              {dominantArchetype.description}
                            </p>

                            <div className="pt-2 flex flex-wrap items-center gap-3">
                              <button
                                type="button"
                                onClick={() => navigateToTab('result')}
                                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-slate-900 hover:bg-indigo-50 font-semibold text-xs sm:text-sm shadow-md transition-all cursor-pointer"
                              >
                                <FileText className="w-4 h-4 text-indigo-600" aria-hidden="true" />
                                <span>Ver Relatório Completo &amp; PDF</span>
                                <ArrowRight className="w-4 h-4" aria-hidden="true" />
                              </button>

                              <button
                                type="button"
                                onClick={() => navigateToTab('transition')}
                                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/12 hover:bg-white/20 text-white border border-white/20 font-semibold text-xs sm:text-sm transition-all cursor-pointer"
                              >
                                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                                <span>Explorar no Simulador</span>
                              </button>
                            </div>
                          </div>

                          {/* Live Profile Distribution Card */}
                          <div className="bg-slate-950/45 backdrop-blur-sm rounded-2xl p-4 sm:p-5 border border-white/15 min-w-[280px] space-y-3">
                            <div className="flex items-center justify-between text-xs font-semibold text-indigo-100 mb-1">
                              <span>Distribuição Comportamental</span>
                              <button
                                type="button"
                                onClick={handleStartQuiz}
                                className="inline-flex items-center gap-1 text-white hover:underline cursor-pointer"
                              >
                                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                                Refazer
                              </button>
                            </div>
                            {LP_ARCHETYPES.map((arq) => {
                              const pctVal = currentResult.pct[arq.letter] || 0;
                              return (
                                <div key={arq.letter} className="space-y-1">
                                  <div className="flex justify-between text-xs font-medium">
                                    <span>{arq.title}</span>
                                    <span className="mono tabular-nums">{pctVal}%</span>
                                  </div>
                                  <div className="w-full h-2 rounded-full bg-white/15 overflow-hidden">
                                    <div
                                      className="h-full rounded-full transition-all duration-500"
                                      style={{
                                        width: `${Math.max(6, pctVal)}%`,
                                        backgroundColor: `var(--${arq.letter})`,
                                      }}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </section>
                  )}

                  {/* OS 4 PERFIS COMPORTAMENTAIS NA TECNOLOGIA + NOTA METODOLÓGICA + 3 PILARES */}
                  <section
                    id="perfis-comportamentais"
                    className="py-14 sm:py-20 border-t border-[var(--line)]"
                  >
                    <div className="max-w-6xl mx-auto px-4 sm:px-6">
                      <div className="max-w-2xl mb-10 rv">
                        <p className="mono text-xs font-medium text-[var(--a1)] mb-2">
                          Mapeamento Comportamental Aplicado
                        </p>
                        <h2 className="text-2xl sm:text-3xl font-bold text-[var(--fg)] text-balance mb-3">
                          Os 4 perfis comportamentais na tecnologia
                        </h2>
                        <p className="text-[var(--muted)] text-sm sm:text-base font-normal leading-relaxed">
                          Times de tecnologia de alta performance combinam perfis complementares. Veja como cada estilo vira vantagem competitiva no dia a dia de TI:
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
                        {LP_ARCHETYPES.map((arq, idx) => {
                          const cssVar = `var(--${arq.letter})`;
                          const isDominant = currentResult?.dominant === arq.letter;
                          const IconComp = arq.Icon;
                          const indexLabel = String(idx + 1).padStart(2, '0');

                          return (
                            <div
                              key={arq.letter}
                              data-rv-delay={idx * 85}
                              onClick={(e) =>
                                burst(getDiscColor(arq.letter, theme), {
                                  x: e.clientX,
                                  y: e.clientY,
                                })
                              }
                              className="glass tilt rv rv-scale p-6 flex flex-col justify-between cursor-pointer relative overflow-hidden"
                              style={
                                isDominant
                                  ? {
                                      borderColor: `color-mix(in srgb, ${cssVar} 60%, transparent)`,
                                      boxShadow: `0 0 0 2px color-mix(in srgb, ${cssVar} 22%, transparent)`,
                                    }
                                  : undefined
                              }
                            >
                              {/* Subtle top edge color sheen */}
                              <div
                                aria-hidden="true"
                                className="absolute inset-x-0 top-0 h-[2px] opacity-85"
                                style={{
                                  background: `linear-gradient(90deg, ${cssVar}, transparent 85%)`,
                                }}
                              />

                              <div>
                                <div className="flex items-center justify-between gap-2 mb-5">
                                  <span
                                    className="w-10 h-10 rounded-xl flex items-center justify-center border"
                                    style={{
                                      backgroundColor: `color-mix(in srgb, ${cssVar} 14%, transparent)`,
                                      color: cssVar,
                                      borderColor: `color-mix(in srgb, ${cssVar} 34%, transparent)`,
                                    }}
                                  >
                                    <IconComp className="w-5 h-5" aria-hidden="true" />
                                  </span>

                                  <span
                                    className="mono text-[11px] font-medium tabular-nums"
                                    style={{ color: isDominant ? cssVar : 'var(--muted)' }}
                                  >
                                    {isDominant ? `${indexLabel} · Seu perfil` : indexLabel}
                                  </span>
                                </div>

                                <h3 className="text-base sm:text-lg font-bold text-[var(--fg)] mb-1">
                                  {arq.title}
                                </h3>
                                <p
                                  className="text-xs font-semibold mb-3"
                                  style={{ color: cssVar }}
                                >
                                  {arq.subtitle}
                                </p>
                                <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed font-normal mb-5">
                                  {arq.description}
                                </p>
                              </div>

                              <div className="pt-4 border-t border-[var(--line)]">
                                <span className="block mono text-[11px] font-medium text-[var(--muted)] mb-1.5">
                                  Alta afinidade
                                </span>
                                <p className="text-xs font-medium text-[var(--fg)] leading-relaxed">
                                  {arq.careersMatch.join(' · ')}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Visual Explanatory Note about the Behavioral Profile Methodology Engine */}
                      {/* Mid-Page CTA right after the 4 Behavioral Profiles */}
                      <div className="glass rv p-5 sm:p-6 mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div>
                          <h3 className="text-base sm:text-lg font-bold text-[var(--fg)]">
                            Qual desses 4 perfis domina seu estilo hoje?
                          </h3>
                          <p className="text-xs sm:text-sm text-[var(--muted)] mt-1">
                            Responda 20 situações do dia a dia e descubra sua combinação dominante e as portas de entrada mais compatíveis.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleStartQuiz}
                          className="btn-accent inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <span>
                            {currentResult ? 'Refazer Avaliação (3 min)' : 'Descobrir meu perfil (3 min)'}
                          </span>
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>

                      {/* Visual Explanatory Note + Self-Assessment Disclaimer */}
                      <aside
                        aria-label="Nota metodológica do Mapa Tech"
                        className="glass rv p-5 sm:p-6 mb-8 flex flex-col sm:flex-row items-start gap-4"
                        style={{
                          borderColor: 'rgba(var(--pc), 0.3)',
                          background:
                            'linear-gradient(135deg, rgba(var(--pc), 0.06), var(--card))',
                        }}
                      >
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border"
                          style={{
                            backgroundColor: 'rgba(var(--pc), 0.12)',
                            color: 'var(--a1)',
                            borderColor: 'rgba(var(--pc), 0.25)',
                          }}
                        >
                          <BrainCircuit className="w-5 h-5" aria-hidden="true" />
                        </div>
                        <div className="space-y-1.5">
                          <p className="mono text-[11px] font-medium text-[var(--a1)]">
                            Base metodológica · Motor do Mapa Tech
                          </p>
                          <p className="text-xs sm:text-sm text-[var(--fg)] leading-relaxed">
                            O motor do <strong>Mapa Tech</strong> utiliza a metodologia de{' '}
                            <strong>análise de perfil comportamental</strong> — traduzida em linguagem prática nos perfis{' '}
                            <strong>Executor, Conector, Consistente e Analítico</strong> — para cruzar sua forma natural de agir, resolver problemas e colaborar com a sua área de origem.
                          </p>
                          <p className="text-xs text-[var(--muted)] leading-relaxed">
                            Nota: trata-se de uma ferramenta de autoavaliação orientativa para planejamento de estudos e carreira em tecnologia, sem caráter clínico ou psicométrico.
                          </p>
                        </div>
                      </aside>

                      {/* Unified Editorial 3-Pillar Strip */}
                      <div className="glass rv overflow-hidden mb-8">
                        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--line)]">
                          <div className="p-6 sm:p-7">
                            <div className="flex items-center justify-between mb-3">
                              <span className="mono text-xs font-semibold text-[var(--a1)] tabular-nums">
                                01.
                              </span>
                              <Layers className="w-4 h-4 text-[var(--a1)]" aria-hidden="true" />
                            </div>
                            <h3 className="font-semibold text-[var(--fg)] text-base mb-2">
                              Aproveite sua experiência
                            </h3>
                            <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed font-normal">
                              Convertemos habilidades de finanças, atendimento, vendas, saúde, direito ou design em diferenciais concretos para vagas tech.
                            </p>
                          </div>

                          <div className="p-6 sm:p-7">
                            <div className="flex items-center justify-between mb-3">
                              <span
                                className="mono text-xs font-semibold tabular-nums"
                                style={{ color: 'var(--S)' }}
                              >
                                02.
                              </span>
                              <Map className="w-4 h-4" style={{ color: 'var(--S)' }} aria-hidden="true" />
                            </div>
                            <h3 className="font-semibold text-[var(--fg)] text-base mb-2">
                              Portas de entrada claras
                            </h3>
                            <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed font-normal">
                              Compare áreas com e sem código obrigatório: UX/UI, Dados/BI, QA, Produto, Frontend, Backend, Cloud e Segurança.
                            </p>
                          </div>

                          <div className="p-6 sm:p-7">
                            <div className="flex items-center justify-between mb-3">
                              <span
                                className="mono text-xs font-semibold tabular-nums"
                                style={{ color: 'var(--I)' }}
                              >
                                03.
                              </span>
                              <FolderGit2 className="w-4 h-4" style={{ color: 'var(--I)' }} aria-hidden="true" />
                            </div>
                            <h3 className="font-semibold text-[var(--fg)] text-base mb-2">
                              Plano 30 dias + trilha prática
                            </h3>
                            <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed font-normal">
                              Receba seu 1º projeto de portfólio e uma trilha gratuita e guiada (via roadmap.sh) passo a passo para estudar com direção.
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Preview Card: Plano de 30 Dias + 1º Projeto de Portfólio */}
                      <div className="glass rv rv-scale overflow-hidden" data-rv-delay="60">
                        <div className="px-6 sm:px-7 py-5 border-b border-[var(--line)] flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div>
                            <p className="mono text-[11px] font-medium text-[var(--a1)] mb-1">
                              Prévia do que você desbloqueia no relatório
                            </p>
                            <h3 className="text-lg sm:text-xl font-bold text-[var(--fg)]">
                              Plano de 30 Dias + 1º Projeto de Portfólio
                            </h3>
                          </div>

                          <div
                            className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.05] border border-[var(--line)] self-start"
                            role="tablist"
                            aria-label="Escolher área de exemplo para prévia do plano de 30 dias"
                          >
                            {PREVIEW_30_DAY_TRACKS.map((track) => {
                              const isSelected = track.id === activePreviewTrack.id;
                              return (
                                <button
                                  key={track.id}
                                  type="button"
                                  role="tab"
                                  aria-selected={isSelected}
                                  onClick={() => setPreviewTrackId(track.id)}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                                    isSelected
                                      ? 'bg-white dark:bg-slate-800 text-[var(--a1)] shadow-xs'
                                      : 'text-[var(--muted)] hover:text-[var(--fg)]'
                                  }`}
                                >
                                  {track.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--line)]">
                          {/* Left: 4-Week Roadmap Preview */}
                          <div className="lg:col-span-7 p-6 sm:p-7">
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                              <span className="text-xs font-semibold text-[var(--fg)]">
                                Rota sugerida · {activePreviewTrack.targetRole}
                              </span>
                              <span className="mono text-[11px] text-[var(--muted)]">
                                {activePreviewTrack.codeBadge} · Trilha gratuita e guiada
                              </span>
                            </div>

                            <ol className="divide-y divide-[var(--line)]">
                              {activePreviewTrack.weeks.map((item) => (
                                <li
                                  key={item.week}
                                  className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4"
                                >
                                  <span className="mono text-xs font-semibold text-[var(--a1)] shrink-0 sm:w-24 tabular-nums">
                                    {item.week}
                                  </span>
                                  <span className="text-xs sm:text-sm text-[var(--fg)] leading-relaxed">
                                    {item.focus}
                                  </span>
                                </li>
                              ))}
                            </ol>
                          </div>

                          {/* Right: 1st Portfolio Project Deliverable */}
                          <div className="lg:col-span-5 p-6 sm:p-7 flex flex-col justify-between bg-slate-900/[0.015] dark:bg-white/[0.02]">
                            <div className="space-y-3">
                              <p className="mono text-[11px] font-medium text-[var(--a2)]">
                                1º Projeto de Portfólio (Semana 4)
                              </p>
                              <h4 className="text-base sm:text-lg font-bold text-[var(--fg)]">
                                {activePreviewTrack.projectTitle}
                              </h4>
                              <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
                                {activePreviewTrack.projectDeliverable}
                              </p>
                              <div className="pt-3 border-t border-[var(--line)]">
                                <span className="block mono text-[11px] text-[var(--muted)] mb-1">
                                  Ferramentas usadas
                                </span>
                                <span className="text-xs font-medium text-[var(--fg)]">
                                  {activePreviewTrack.tools}
                                </span>
                              </div>
                            </div>

                            <div className="pt-5 mt-5 border-t border-[var(--line)] flex items-center justify-between gap-3">
                              <span className="text-xs text-[var(--muted)]">
                                Personalizado ao final do teste
                              </span>
                              <button
                                type="button"
                                onClick={handleStartQuiz}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--a1)] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                              >
                                <span>Gerar meu plano</span>
                                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* COMPARATIVO DE SOFT SKILLS NO SQUAD ÁGIL (RADAR) */}
                  <SquadSoftSkillsRadar
                    dominantProfile={currentResult?.dominant ?? null}
                    onStartQuiz={handleStartQuiz}
                  />

                  {/* PERGUNTAS FREQUENTES (FAQ) SOBRE DISC EM TI */}
                  <FaqSection
                    onStartQuiz={handleStartQuiz}
                    hasResult={Boolean(currentResult)}
                  />
                </div>
              )}
            </>
          )}

          {/* TAB: SIMULADOR & CARREIRAS (Auth Required) */}
          {user && activeTab === 'transition' && (
            <TransitionExplorer
              userPct={currentResult?.pct || null}
              userName={userName}
              selectedBgId={selectedBgId}
              onSelectBgId={setSelectedBgId}
              onStartBeginnerQuiz={() => handleStartQuiz()}
              onSelectCareerForCoach={handleSelectCareerForCoach}
            />
          )}

          {/* TAB: RESULT REPORT (Auth Required) */}
          {user && activeTab === 'result' && currentResult && (
            <ResultReport
              name={userName}
              dominant={currentResult.dominant}
              secondary={currentResult.secondary}
              dualCode={currentResult.dualCode}
              pct={currentResult.pct}
              selectedBgId={selectedBgId}
              onSelectBgId={setSelectedBgId}
              onRestart={() => handleStartQuiz()}
              onOpenAiCoach={() => setIsAiCoachOpen(true)}
              onOpenTransitionGuide={() => navigateToTab('transition')}
            />
          )}

          {/* TAB: HISTORY (Auth Required) */}
          {user && activeTab === 'history' && (
            <HistoryComparison
              records={history}
              onDeleteRecord={handleDeleteHistory}
              onSelectRecord={handleSelectRecordFromHistory}
              onStartNewTest={() => handleStartQuiz()}
              user={user}
              localUnsyncedCount={localUnsyncedRecords.length}
              syncingLocal={syncingLocal}
              onSyncLocalToCloud={() => void handleSyncLocalToCloud()}
            />
          )}
        </Suspense>
      </main>

      {/* Global Footer */}
      <footer className="border-t border-[var(--line)] bg-[var(--card)] backdrop-blur-md py-8 mt-10 no-print relative z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0 shadow-sm"
              style={{
                background: 'linear-gradient(135deg, var(--a1), var(--a1-deep))',
              }}
            >
              <Route className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <p className="font-semibold text-xs sm:text-sm text-[var(--fg)]">
                Mapa Tech
              </p>
              <p className="text-xs text-[var(--muted)]">
                Motor baseado na metodologia de análise de perfil comportamental (Executor, Conector, Consistente e Analítico).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-[var(--muted)]">
            <button
              type="button"
              onClick={() => navigateToTab('test')}
              className="hover:text-[var(--a1)] font-medium transition cursor-pointer"
            >
              Avaliação de Perfil
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => navigateToTab('transition')}
              className="hover:text-[var(--a1)] font-medium transition cursor-pointer"
            >
              Simulador &amp; Carreiras
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => {
                setQuizActive(false);
                setActiveTab('test');
                window.setTimeout(() => {
                  document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 60);
              }}
              className="hover:text-[var(--a1)] font-medium transition cursor-pointer"
            >
              Perguntas Frequentes
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="hover:text-[var(--a1)] font-medium transition cursor-pointer"
            >
              Topo
            </button>
          </div>
        </div>
      </footer>

      {/* AI Coaching Modal */}
      {user && isAiCoachOpen && (
        <Suspense fallback={null}>
          <AiCoachModal
            isOpen={isAiCoachOpen}
            onClose={() => setIsAiCoachOpen(false)}
            userName={userName}
            dominant={currentResult?.dominant || 'D'}
            pct={currentResult?.pct || { D: 35, I: 25, S: 20, C: 20 }}
            currentCareers={currentResult ? PROFILES[currentResult.dominant].careers : []}
            initialTargetRole={selectedTargetRole}
            quizMode={quizMode}
          />
        </Suspense>
      )}

      {/* Simple Google Login Modal */}
      <AuthModal
        isOpen={isLoginModalOpen}
        onClose={() => {
          setIsLoginModalOpen(false);
          setPendingAction(null);
        }}
        title={loginPromptTitle}
      />
    </div>
  );
}
