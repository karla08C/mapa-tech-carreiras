import React, { useEffect, useState, Suspense, lazy } from 'react';
import { DiscLetter, DiscPercentages } from '../types/disc';
import { PROFILES, DUAL_PROFILES } from '../data/discData';
import { ENTRY_TECH_AREAS, PREVIOUS_BACKGROUNDS } from '../data/transitionData';
import { RadarChart } from './RadarChart';
import { TransitionToolkit } from './TransitionToolkit';
import { burst } from '../utils/visualFx';

const SocialShareModal = lazy(() =>
  import('./SocialShareModal').then((m) => ({ default: m.SocialShareModal }))
);
import {
  FileDown,
  Printer,
  Share2,
  Activity,
  Award,
  AlertCircle,
  SlidersHorizontal,
  CheckCircle2,
  Briefcase,
  RotateCcw,
  TrendingUp,
  BrainCircuit,
  Map,
  ChevronDown,
  ChevronUp,
  BookOpen,
  ExternalLink,
  Route,
  ArrowUpRight,
  Clock,
  Zap,
  Users,
  ShieldCheck,
  Search,
  FileText,
  X
} from 'lucide-react';
import { RoadmapSection } from './RoadmapSection';

const PROFILE_ICON_MAP: Record<DiscLetter, React.FC<{ className?: string }>> = {
  D: Zap,
  I: Users,
  S: ShieldCheck,
  C: Search,
};

interface ResultReportProps {
  name: string;
  dominant: DiscLetter;
  secondary: DiscLetter;
  dualCode: string;
  pct: DiscPercentages;
  selectedBgId?: string;
  onSelectBgId?: (id: string) => void;
  onRestart: () => void;
  onOpenAiCoach: () => void;
  onOpenTransitionGuide?: () => void;
}

export const ResultReport: React.FC<ResultReportProps> = ({
  name,
  dominant,
  secondary,
  dualCode,
  pct,
  selectedBgId: controlledBgId,
  onSelectBgId,
  onRestart,
  onOpenAiCoach,
  onOpenTransitionGuide,
}) => {
  const [printNotice, setPrintNotice] = useState<string | null>(null);
  const [showPrintOptions, setShowPrintOptions] = useState(false);
  const [printPreset, setPrintPreset] = useState<'complete' | 'summary'>('complete');
  const [printIncludePlans, setPrintIncludePlans] = useState(true);
  const [printIncludeRoadmap, setPrintIncludeRoadmap] = useState(true);
  const [printIncludeToolkit, setPrintIncludeToolkit] = useState(true);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [internalBgId, setInternalBgId] = useState<string>('first-job');
  const activeBgId = controlledBgId ?? internalBgId;
  const setActiveBgId = (id: string) => {
    setInternalBgId(id);
    onSelectBgId?.(id);
  };
  const selectedBg =
    PREVIOUS_BACKGROUNDS.find((b) => b.id === activeBgId) || PREVIOUS_BACKGROUNDS[0];

  const [expandedCareerId, setExpandedCareerId] = useState<string | null>(null);
  const [selectedRoadmapAreaId, setSelectedRoadmapAreaId] = useState<string | null>(null);

  const applyPrintPreset = (preset: 'complete' | 'summary') => {
    setPrintPreset(preset);
    if (preset === 'complete') {
      setPrintIncludePlans(true);
      setPrintIncludeRoadmap(true);
      setPrintIncludeToolkit(true);
    } else {
      setPrintIncludePlans(false);
      setPrintIncludeRoadmap(false);
      setPrintIncludeToolkit(false);
    }
  };

  const profile = PROFILES[dominant];
  const secondaryProfile = PROFILES[secondary];
  const dual = DUAL_PROFILES[dualCode] || DUAL_PROFILES[`${dominant}${secondary}`];
  const entryMatches = [...ENTRY_TECH_AREAS]
    .map((entry) => {
      const diff =
        Math.abs(pct.D - entry.weights.D * 100) +
        Math.abs(pct.I - entry.weights.I * 100) +
        Math.abs(pct.S - entry.weights.S * 100) +
        Math.abs(pct.C - entry.weights.C * 100);
      const baseScore = Math.max(55, Math.min(94, Math.round(100 - diff * 0.42)));
      const matchesBg = selectedBg.recommendedAreaIds.includes(entry.id);
      const matchScore = Math.min(98, baseScore + (matchesBg ? 7 : 0));
      return { ...entry, matchScore, matchesBg };
    })
    .sort((a, b) => b.matchScore - a.matchScore);

  const top3EntryAreas = entryMatches.slice(0, 3);

  const activeResultAreas = top3EntryAreas.map((e) => ({
    id: e.id,
    title: e.title,
    matchScore: e.matchScore,
    roadmapUrl: e.roadmapUrl,
  }));

  const handleJumpToRoadmap = (areaId: string) => {
    setSelectedRoadmapAreaId(areaId);
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(() => {
      document
        .getElementById('result-roadmap')
        ?.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
    }, 40);
  };

  const buildPdfFileTitle = () => {
    const safeName =
      (name || 'resultado')
        .trim()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9_-]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'resultado';
    const safeProfile = profile.title
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    return `Mapa-Tech-${safeProfile}-${safeName}`;
  };

  useEffect(() => {
    let originalTitle: string | null = null;
    const handleBeforePrint = () => {
      originalTitle = document.title;
      document.title = buildPdfFileTitle();
    };
    const handleAfterPrint = () => {
      if (originalTitle !== null) {
        document.title = originalTitle;
        originalTitle = null;
      }
    };
    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      if (originalTitle !== null) {
        document.title = originalTitle;
      }
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, [dominant, name]);

  const handleDownloadReport = () => {
    const previousTitle = document.title;
    const modeSuffix = printPreset === 'summary' ? '-Resumo' : '';
    document.title = `${buildPdfFileTitle()}${modeSuffix}`;
    setPrintNotice(
      'Na janela de impressão, escolha "Salvar como PDF" em Destino e mantenha "Gráficos de plano de fundo" ativado para preservar as cores em A4.'
    );

    const restoreTitle = () => {
      document.title = previousTitle;
      window.removeEventListener('afterprint', restoreTitle);
    };
    window.addEventListener('afterprint', restoreTitle);

    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        window.print();
      }, 40);
    });

    window.setTimeout(() => {
      setPrintNotice(null);
    }, 10000);
  };

  const reportPrintClasses = [
    'space-y-8 relative',
    printIncludePlans ? 'print-include-plans' : '',
    !printIncludeRoadmap ? 'print-hide-roadmap' : '',
    !printIncludeToolkit ? 'print-hide-toolkit' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-8 space-y-8">
      {/* Top Action Bar */}
      <div className="glass p-4 space-y-3 no-print">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRestart}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white bg-white/60 dark:bg-white/5 hover:bg-white dark:hover:bg-white/10 border border-[var(--line)] transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Refazer Teste
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Dedicated PDF Export & Optimized Print Control Group */}
            <div className="inline-flex items-stretch rounded-xl overflow-hidden shadow-2xs">
              <button
                type="button"
                onClick={handleDownloadReport}
                className="btn-accent flex items-center gap-1.5 px-4 py-2 text-xs font-semibold transition cursor-pointer whitespace-nowrap rounded-l-xl"
                title="Exportar relatório otimizado em PDF ou imprimir em formato A4"
                aria-label="Exportar PDF e Imprimir Relatório Otimizado em A4"
              >
                <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
                Exportar PDF / Imprimir
              </button>
              <button
                type="button"
                onClick={() => setShowPrintOptions((prev) => !prev)}
                aria-expanded={showPrintOptions}
                aria-controls="pdf-print-options-panel"
                title="Configurar formato de impressão A4 (Completo ou Resumo Executivo)"
                className={`flex items-center gap-1 px-2.5 py-2 text-xs font-semibold border-l border-white/25 transition cursor-pointer rounded-r-xl ${
                  showPrintOptions
                    ? 'bg-indigo-800 text-white'
                    : 'bg-indigo-700 hover:bg-indigo-800 text-indigo-50'
                }`}
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">A4</span>
                {showPrintOptions ? (
                  <ChevronUp className="w-3 h-3" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-3 h-3" aria-hidden="true" />
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsShareModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-indigo-500/20 hover:bg-slate-800 dark:hover:bg-indigo-500/30 text-white dark:text-indigo-200 border border-slate-900 dark:border-indigo-500/40 transition cursor-pointer whitespace-nowrap"
            >
              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              Compartilhar
            </button>

            <button
              type="button"
              onClick={onOpenAiCoach}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white border border-slate-200 dark:border-slate-700/60 transition cursor-pointer whitespace-nowrap"
            >
              <BrainCircuit className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              Plano de 90 Dias
            </button>
          </div>
        </div>

        {/* Dedicated Print / PDF Layout Configuration Drawer */}
        {showPrintOptions && (
          <div
            id="pdf-print-options-panel"
            className="pt-3.5 border-t border-[var(--line)] space-y-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[var(--a1)]" aria-hidden="true" />
                <span className="text-xs font-semibold text-[var(--fg)]">
                  Configuração de Exportação PDF e Impressão (A4)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowPrintOptions(false)}
                aria-label="Fechar opções de PDF"
                className="p-1 rounded-lg text-[var(--muted)] hover:text-[var(--fg)] transition cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch">
              {/* Preset Selector */}
              <div className="md:col-span-5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={printPreset === 'complete'}
                  onClick={() => applyPrintPreset('complete')}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    printPreset === 'complete'
                      ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40'
                      : 'border-[var(--line)] bg-white/60 dark:bg-slate-900/50 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-semibold text-[var(--fg)]">
                    Relatório Completo
                  </div>
                  <p className="text-[11px] text-[var(--muted)] mt-0.5 leading-snug">
                    Inclui Plano de 30 Dias, Trilha e Currículo/LinkedIn.
                  </p>
                </button>

                <button
                  type="button"
                  aria-pressed={printPreset === 'summary'}
                  onClick={() => applyPrintPreset('summary')}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    printPreset === 'summary'
                      ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40'
                      : 'border-[var(--line)] bg-white/60 dark:bg-slate-900/50 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-semibold text-[var(--fg)]">
                    Resumo Executivo
                  </div>
                  <p className="text-[11px] text-[var(--muted)] mt-0.5 leading-snug">
                    Versão enxuta com Perfil, Radar, Top 3 e Síntese Prática.
                  </p>
                </button>
              </div>

              {/* Section Toggles */}
              <div className="md:col-span-4 p-3 rounded-xl bg-slate-50/80 dark:bg-slate-950/60 border border-[var(--line)] space-y-2 text-xs">
                <label className="flex items-start gap-2 cursor-pointer text-[var(--fg)]">
                  <input
                    type="checkbox"
                    checked={printIncludePlans}
                    onChange={(e) => setPrintIncludePlans(e.target.checked)}
                    className="mt-0.5 accent-indigo-600 rounded cursor-pointer"
                  />
                  <span className="leading-snug">Expandir Planos de 30 Dias e 1º Projeto (Top 3)</span>
                </label>
                <label className="flex items-start gap-2 cursor-pointer text-[var(--fg)]">
                  <input
                    type="checkbox"
                    checked={printIncludeRoadmap}
                    onChange={(e) => setPrintIncludeRoadmap(e.target.checked)}
                    className="mt-0.5 accent-indigo-600 rounded cursor-pointer"
                  />
                  <span className="leading-snug">Incluir Trilha de Estudos (roadmap.sh)</span>
                </label>
                <label className="flex items-start gap-2 cursor-pointer text-[var(--fg)]">
                  <input
                    type="checkbox"
                    checked={printIncludeToolkit}
                    onChange={(e) => setPrintIncludeToolkit(e.target.checked)}
                    className="mt-0.5 accent-indigo-600 rounded cursor-pointer"
                  />
                  <span className="leading-snug">Incluir Guia de LinkedIn/CV e Checklist</span>
                </label>
              </div>

              {/* Action & Guidance */}
              <div className="md:col-span-3 flex flex-col justify-between gap-2.5 p-3 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/25 border border-indigo-200/70 dark:border-indigo-500/25">
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  Cores e contraste são ajustados automaticamente para papel branco A4, mesmo no modo escuro.
                </p>
                <button
                  type="button"
                  onClick={handleDownloadReport}
                  className="btn-accent w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  Gerar PDF / Imprimir
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Inline PDF Export Hint */}
      <div aria-live="polite" className="no-print">
        {printNotice && (
          <div className="bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-500/30 rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-indigo-900 dark:text-indigo-200">
            <div className="flex items-center gap-2">
              <Printer className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" aria-hidden="true" />
              <span>{printNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setPrintNotice(null)}
              className="text-indigo-700 dark:text-indigo-300 hover:underline font-medium shrink-0 cursor-pointer"
            >
              Fechar
            </button>
          </div>
        )}
      </div>

      {/* Printable Report Container */}
      <article aria-label="Relatório comportamental Mapa Tech" className={reportPrintClasses}>
        {/* Print-Only Clean Executive Header */}
        <div className="print-only mb-5 pb-4 border-b-2 border-slate-800">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-[10px] font-mono text-indigo-800 font-bold tracking-wider uppercase">
                Mapa Tech · {printPreset === 'summary' ? 'Resumo Executivo A4' : 'Relatório Completo A4'}
              </div>
              <h1 className="text-2xl font-bold text-slate-900 mt-1">
                Perfil {profile.title} · Apoio {secondaryProfile.title}
              </h1>
              <p className="text-xs text-slate-600 mt-0.5">
                Ponto de partida: <strong className="text-slate-900">{selectedBg.label}</strong>
              </p>
            </div>
            <div className="text-right text-xs text-slate-700 space-y-0.5 tabular-nums shrink-0">
              <div>
                Participante: <strong className="text-slate-900">{name.trim() || 'Não informado'}</strong>
              </div>
              <div>
                Emissão: <strong className="text-slate-900">{new Date().toLocaleDateString('pt-BR')}</strong>
              </div>
              <div className="font-mono text-[10px] text-slate-700 pt-0.5">
                Executor {pct.D}% · Conector {pct.I}% · Consistente {pct.S}% · Analítico {pct.C}%
              </div>
            </div>
          </div>
        </div>

        {/* 1. Resumo do Perfil */}
        <div className="print-card glass rv relative p-6 sm:p-8 overflow-hidden">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="mono font-semibold" style={{ color: `var(--${dominant})` }}>
                  Perfil Dominante · {profile.title}
                </span>

                {dual && (
                  <>
                    <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                    <span className="font-mono font-medium text-slate-600 dark:text-slate-300">
                      Combinação {dual.subtitle}
                    </span>
                  </>
                )}

                <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                <span className="text-slate-500 dark:text-slate-400">
                  Avaliação de:{' '}
                  <strong className="font-semibold text-slate-900 dark:text-white">
                    {name || 'Profissional Tech'}
                  </strong>
                </span>
              </div>

              <h1 className="text-2xl sm:text-4xl font-semibold text-slate-900 dark:text-white tracking-tight">
                {profile.title}
              </h1>

              <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 font-normal max-w-2xl leading-relaxed">
                "{profile.tagline}"
              </p>

              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
                {profile.summary}
              </p>
            </div>

            {/* Dominant Profile Badge */}
            {(() => {
              const DominantIcon = PROFILE_ICON_MAP[dominant];
              return (
                <button
                  type="button"
                  onClick={(e) => {
                    const resolved =
                      getComputedStyle(document.documentElement)
                        .getPropertyValue(`--${dominant}`)
                        .trim() || profile.color;
                    burst(resolved, { x: e.clientX, y: e.clientY });
                  }}
                  title="Clique para celebrar seu perfil dominante"
                  className="tilt shrink-0 flex flex-col items-center justify-center p-5 rounded-2xl bg-white/60 dark:bg-white/[0.04] border border-[var(--line)] cursor-pointer min-w-[148px]"
                >
                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center border"
                    style={{
                      backgroundColor: `color-mix(in srgb, var(--${dominant}) 14%, transparent)`,
                      color: `var(--${dominant})`,
                      borderColor: `color-mix(in srgb, var(--${dominant}) 38%, transparent)`,
                    }}
                  >
                    <DominantIcon className="w-8 h-8" />
                  </div>
                  <div
                    className="text-xs font-semibold mt-2.5"
                    style={{ color: `var(--${dominant})` }}
                  >
                    {profile.title}
                  </div>
                  <div className="text-xs mono text-[var(--muted)] mt-0.5 tabular-nums">
                    Score:{' '}
                    <strong className="font-semibold text-[var(--fg)]">{pct[dominant]}%</strong>
                  </div>
                </button>
              );
            })()}
          </div>

          {/* Dual Blend Sub-Card */}
          {dual && (
            <div className="mt-7 pt-5 border-t border-slate-200/80 dark:border-slate-800/80 bg-indigo-50/40 dark:bg-indigo-950/20 -mx-6 sm:-mx-8 -mb-6 sm:-mb-8 p-6 sm:px-8 sm:py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs font-mono text-indigo-700 dark:text-indigo-300 font-medium">
                  Combinação Secundária · Apoio {secondaryProfile.title}
                </div>
                <div className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white mt-0.5">
                  {dual.title}
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-2xl leading-relaxed">
                  {dual.description}
                </p>
              </div>
              <div className="text-xs text-indigo-950 dark:text-indigo-200 bg-white dark:bg-indigo-900/40 border border-indigo-200/80 dark:border-indigo-500/30 px-3.5 py-2.5 rounded-xl shrink-0 max-w-xs leading-relaxed">
                <strong className="font-semibold text-indigo-700 dark:text-white">Diferencial:</strong> {dual.naturalStrength}
              </div>
            </div>
          )}
        </div>

        {/* 2. Mapeamento Comportamental (Radar & Distribuição) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start rv print-two-col">
          {/* Radar Chart Column */}
          <div className="print-card glass lg:col-span-6 p-6 flex flex-col items-center justify-center">
            <div className="w-full flex items-center justify-between gap-2 mb-1.5">
              <h3 className="text-sm font-semibold text-[var(--fg)] flex items-center gap-2">
                <Activity className="w-4 h-4 text-[var(--a1)]" />
                Radar Comportamental
              </h3>
            </div>
            <p className="w-full text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
              Equilíbrio visual dos seus quatro perfis comportamentais no ambiente de trabalho.
            </p>

            <RadarChart pct={pct} size={340} />
          </div>

          {/* Breakdown Bars & Details */}
          <div className="lg:col-span-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                Distribuição dos Perfis
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                Exec:{pct.D}% · Cone:{pct.I}% · Cons:{pct.S}% · Anal:{pct.C}%
              </span>
            </div>

            {(['D', 'I', 'S', 'C'] as DiscLetter[]).map((letter) => {
              const p = PROFILES[letter];
              const score = pct[letter];
              const isDom = letter === dominant;
              const FactorIcon = PROFILE_ICON_MAP[letter];

              return (
                <div
                  key={letter}
                  className="print-card glass p-4 transition-all"
                  style={
                    isDom
                      ? {
                          borderColor: `color-mix(in srgb, var(--${letter}) 48%, transparent)`,
                        }
                      : undefined
                  }
                >
                  <div className="flex items-center justify-between text-xs mb-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className="w-6 h-6 rounded-md flex items-center justify-center"
                        style={{
                          backgroundColor: `color-mix(in srgb, var(--${letter}) 16%, transparent)`,
                          color: `var(--${letter})`,
                        }}
                      >
                        <FactorIcon className="w-3.5 h-3.5" />
                      </span>
                      <span className="font-semibold text-[var(--fg)]">{p.title}</span>
                      {isDom && (
                        <span className="text-[11px] font-medium" style={{ color: `var(--${letter})` }}>
                          · Dominante
                        </span>
                      )}
                    </div>

                    <div className="mono tabular-nums">
                      <span className="font-semibold text-base" style={{ color: `var(--${letter})` }}>
                        {score}%
                      </span>
                    </div>
                  </div>

                  {/* Factor Progress Bar */}
                  <div className="relative w-full h-2.5 bg-slate-900/5 dark:bg-white/10 rounded-full overflow-hidden border border-[var(--line)]">
                    <div
                      className="h-full rounded-full transition-all duration-500 ease-out"
                      style={{
                        width: `${score}%`,
                        backgroundColor: `var(--${letter})`,
                      }}
                    />
                  </div>

                  <div className="text-[11px] text-[var(--muted)] mt-2">
                    {p.tagline}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. Portas de Entrada Recomendadas para Você */}
        <div className="glass rv p-6 sm:p-8 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800 pb-5">
            <div>
              <h2 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                Portas de Entrada Recomendadas para Você
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed max-w-2xl">
                Cruzamos a distribuição do seu perfil (
                <span className="font-mono text-slate-900 dark:text-white font-semibold">
                  Executor:{pct.D}% · Conector:{pct.I}% · Consistente:{pct.S}% · Analítico:{pct.C}%
                </span>
                ) com sua experiência anterior para destacar as 3 áreas de entrada em TI com menor atrito e maior chance de sucesso.
              </p>
            </div>

            <span className="text-xs font-mono text-indigo-700 dark:text-indigo-300 shrink-0 font-semibold self-start lg:self-center">
              Top 3 para {profile.title} + {secondaryProfile.title}
            </span>
          </div>

          {/* Transition Context Bar */}
          <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-white">
                  Ponto de Partida na Transição: {selectedBg.label}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  {selectedBg.transitionTip}
                </p>
              </div>
              <select
                aria-label="Selecionar ponto de partida na transição"
                value={activeBgId}
                onChange={(e) => {
                  setActiveBgId(e.target.value);
                  setSelectedRoadmapAreaId(null);
                }}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none cursor-pointer shrink-0 no-print"
              >
                {PREVIOUS_BACKGROUNDS.map((bg) => (
                  <option key={bg.id} value={bg.id}>
                    {bg.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-200/80 dark:border-slate-800/70">
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                O que você já traz:
              </span>
              <span>{selectedBg.transferableSkills.join(' · ')}</span>
            </div>
          </div>

          {/* Comparador lado a lado das Top 3 áreas recomendadas */}
          <div className="print-card space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Comparador rápido das suas Top 3 áreas
              </h3>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Faixas referenciais CLT Brasil (Estágio / Júnior)
              </span>
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/90 dark:bg-slate-950/80 border-b border-slate-200/80 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                    <th className="py-2.5 px-3.5">Área recomendada</th>
                    <th className="py-2.5 px-3.5 whitespace-nowrap">Exige código?</th>
                    <th className="py-2.5 px-3.5 whitespace-nowrap">1º projeto em</th>
                    <th className="py-2.5 px-3.5 whitespace-nowrap">Faixa inicial</th>
                    <th className="py-2.5 px-3.5">Rotina principal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80 bg-white dark:bg-slate-900/60">
                  {top3EntryAreas.map((entry, idx) => (
                    <tr
                      key={entry.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-3.5 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                        <span className="font-mono text-indigo-600 dark:text-indigo-400 mr-1.5">
                          0{idx + 1}.
                        </span>
                        {entry.title}
                        <span className="ml-1.5 font-mono text-[11px] text-emerald-700 dark:text-emerald-400 tabular-nums">
                          ({entry.matchScore}%)
                        </span>
                      </td>
                      <td className="py-3 px-3.5 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {entry.codeLevelLabel}
                      </td>
                      <td className="py-3 px-3.5 text-slate-700 dark:text-slate-300 whitespace-nowrap font-mono tabular-nums">
                        {entry.timeToFirstProject}
                      </td>
                      <td className="py-3 px-3.5 text-emerald-700 dark:text-emerald-400 whitespace-nowrap font-mono tabular-nums font-medium">
                        {entry.salaryEntryRange}
                      </td>
                      <td className="py-3 px-3.5 text-slate-600 dark:text-slate-300 min-w-[200px]">
                        {entry.routineShort}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Top 3 Entry Area Cards */}
          <div className="space-y-4">
            {top3EntryAreas.map((entry, idx) => {
              const isExpanded = expandedCareerId === entry.id;
              return (
                <div
                  key={entry.id}
                  className={`print-card p-5 rounded-xl bg-slate-50/40 dark:bg-slate-950/70 border transition-colors ${
                    isExpanded ? 'border-indigo-500 bg-white dark:bg-slate-950' : 'border-slate-200/80 dark:border-slate-800'
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono font-semibold text-indigo-700 dark:text-indigo-300 tabular-nums">
                          0{idx + 1}. Recomendação
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{entry.codeLevelLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" aria-hidden="true" />
                          1º projeto em {entry.timeToFirstProject}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-emerald-700 dark:text-emerald-400 tabular-nums font-medium">
                          Início: {entry.salaryEntryRange}
                        </span>
                        {entry.matchesBg && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-indigo-700 dark:text-indigo-300 font-medium">
                              Aproveita sua experiência anterior
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
                        {entry.title}
                      </h3>

                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        <strong className="font-semibold text-slate-900 dark:text-white">O que faz na prática:</strong>{' '}
                        {entry.summary}
                      </p>

                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        <strong className="font-semibold text-indigo-700 dark:text-indigo-300">Como é o seu dia:</strong>{' '}
                        {entry.dayToDay}
                      </p>

                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed flex items-start gap-1.5 pt-0.5">
                        <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          <strong className="font-semibold text-slate-800 dark:text-slate-200">Evolução na carreira:</strong>{' '}
                          {entry.careerProgression}
                        </span>
                      </p>
                    </div>

                    <div className="flex md:flex-col items-center md:items-end justify-between gap-3 shrink-0">
                      <div className="text-right">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Aderência ao Perfil
                        </div>
                        <div className="text-xl font-semibold font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {entry.matchScore}%
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 no-print">
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() => setExpandedCareerId(isExpanded ? null : entry.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition cursor-pointer whitespace-nowrap"
                        >
                          {isExpanded ? (
                            <>
                              Ocultar plano inicial
                              <ChevronUp className="w-3.5 h-3.5" />
                            </>
                          ) : (
                            <>
                              Ver 1º passo e projeto
                              <ChevronDown className="w-3.5 h-3.5" />
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleJumpToRoadmap(entry.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-50 dark:bg-indigo-600/20 hover:bg-indigo-100 dark:hover:bg-indigo-600/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-500/40 transition cursor-pointer whitespace-nowrap"
                        >
                          <Route className="w-3.5 h-3.5" />
                          Ver roadmap
                        </button>
                      </div>
                    </div>
                  </div>

                  <div
                    className={`mt-4 pt-4 border-t border-slate-200/80 dark:border-slate-800 grid-cols-1 md:grid-cols-2 gap-4 text-xs ${
                      isExpanded ? 'grid' : 'hidden print-plan-details'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                        Por onde começar nos primeiros 30 dias:
                      </div>
                      <ul className="space-y-1.5 text-slate-600 dark:text-slate-300">
                        {entry.first30Days.map((step, sIdx) => (
                          <li key={sIdx} className="leading-relaxed">
                            <strong className="text-indigo-700 dark:text-indigo-300 font-mono">
                              {step.week}:
                            </strong>{' '}
                            {step.focus}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <div className="font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                          Você vai se identificar se:
                        </div>
                        <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                          {entry.likeIf.map((item, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          1º Projeto para seu Portfólio:
                        </div>
                        <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                          {entry.starterProject}
                        </p>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                          Ferramentas gratuitas: {entry.freeTools.join(' · ')}
                        </div>
                        {entry.roadmapUrl && (
                          <div className="pt-2">
                            <a
                              href={entry.roadmapUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="no-print inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-white underline underline-offset-2 transition"
                            >
                              <span>{entry.roadmapLabel || 'Abrir trilha no roadmap.sh'}</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                            <div className="print-only text-[10px] font-mono text-slate-600">
                              Trilha guiada: {entry.roadmapUrl}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Outras portas de entrada para explorar */}
          <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
            <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Outras portas de entrada em TI (ordenadas por aderência ao seu perfil):
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {entryMatches.slice(3).map((area) => (
                <div
                  key={area.id}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center justify-between gap-2"
                >
                  <span className="truncate">{area.title}</span>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                    {area.matchScore}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          {onOpenTransitionGuide && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
              <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <strong className="text-slate-900 dark:text-white block mb-0.5">
                  Quer explorar todas as 8 áreas de entrada com filtros por nível de código?
                </strong>
                Use o explorador de áreas de TI para comparar rotinas, ferramentas gratuitas e planos de 30 dias.
              </div>
              <button
                type="button"
                onClick={onOpenTransitionGuide}
                className="btn-accent inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <Map className="w-4 h-4" />
                Explorar Áreas de TI
              </button>
            </div>
          )}
        </div>

        {/* 4. Trilha de Estudos & Roadmap Recomendado */}
        <RoadmapSection
          dominant={dominant}
          pct={pct}
          resultAreas={activeResultAreas}
          selectedAreaId={selectedRoadmapAreaId}
          onSelectAreaId={(id) => setSelectedRoadmapAreaId(id)}
          className="print-section-roadmap print-page-break"
        />

        {/* 5. Diagnóstico Comportamental: Pontos Fortes, Atenção & Evolução */}
        <div className="glass rv p-6 sm:p-8 space-y-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 dark:border-slate-800 pb-4">
            <div>
              <h2 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                Seu Perfil na Prática: Pontos Fortes e Ajustes
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                O que já joga a seu favor desde o primeiro dia e cuidados simples para acelerar sua entrada em TI
              </p>
            </div>
            <span className="text-xs font-mono text-indigo-700 dark:text-indigo-300 font-medium">
              Perfil {profile.title} · Síntese Prática
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* Pontos Fortes */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Pontos Fortes na Prática</span>
              </div>
              <div className="space-y-2.5">
                {profile.superpowers.map((power, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800/80 flex items-start gap-2.5"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      {power}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Pontos de Atenção & Ajustes Práticos */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <SlidersHorizontal className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Pontos de Atenção & Ajustes Práticos</span>
              </div>
              <div className="space-y-3">
                {profile.debugs.map((debug, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800/80 space-y-2.5"
                  >
                    <div className="flex items-start gap-2 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                      <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <span>{debug.issue}</span>
                    </div>

                    <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200/70 dark:border-indigo-500/30 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      {debug.fix}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Plano de Evolução Contínua */}
          <div className="pt-5 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Próximos Passos de Desenvolvimento (01–04)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Habilidades-chave para ganhar maturidade profissional mantendo sua autenticidade
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {profile.growthAreas.map((area, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800/80 text-xs sm:text-sm text-slate-700 dark:text-slate-300 flex items-start gap-2.5 leading-relaxed"
                >
                  <span className="text-indigo-600 dark:text-indigo-400 font-semibold font-mono shrink-0 tabular-nums">
                    0{idx + 1}.
                  </span>
                  <span>{area}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 6. Ferramentas Práticas de Transição (Currículo/LinkedIn, Checklist 1ª Vaga e Glossário) */}
        <TransitionToolkit
          name={name}
          dominant={dominant}
          selectedBg={selectedBg}
          topAreas={top3EntryAreas}
          className="print-section-toolkit print-page-break"
        />

        {/* Nota Metodológica */}
        <aside
          aria-label="Nota metodológica do Mapa Tech"
          className="print-card glass rv p-5 flex items-start gap-3.5"
          style={{ borderColor: 'rgba(var(--pc), 0.3)' }}
        >
          <BrainCircuit className="w-5 h-5 text-[var(--a1)] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-xs text-[var(--muted)] leading-relaxed">
            <strong className="font-semibold text-[var(--fg)]">Nota Metodológica do Mapa Tech:</strong>{' '}
            O motor deste relatório utiliza a metodologia de análise de perfil comportamental — traduzida nos perfis <strong>Executor, Conector, Consistente e Analítico</strong> — como ferramenta prática de autoavaliação para orientar escolhas de estudo e carreira em tecnologia (sem caráter clínico ou psicométrico).
          </p>
        </aside>

        {/* 7. Share & Export Banner */}
        <div className="glass rv p-6 sm:p-7 flex flex-col sm:flex-row items-center justify-between gap-6 no-print" style={{ borderColor: 'rgba(var(--pc), 0.32)' }}>
          <div className="space-y-1.5 text-center sm:text-left">
            <div className="text-xs mono text-[var(--a1)] font-semibold">
              Salve ou Compartilhe seu Resultado
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-[var(--fg)]">
              Exporte em PDF (A4) ou Gere seu Card Social
            </h3>
            <p className="text-xs text-[var(--muted)] max-w-xl leading-relaxed">
              Guarde seu relatório completo de {profile.title} com o plano de 30 dias em PDF otimizado para impressão ou destaque sua área recomendada no LinkedIn, X e WhatsApp.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleDownloadReport}
              className="px-4 py-2.5 rounded-xl font-semibold text-xs sm:text-sm flex items-center gap-2 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 transition cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4 text-[var(--a1)]" aria-hidden="true" />
              Exportar PDF (A4)
            </button>
            <button
              type="button"
              onClick={() => setIsShareModalOpen(true)}
              className="btn-accent px-5 py-2.5 rounded-xl font-semibold text-xs sm:text-sm flex items-center gap-2 transition cursor-pointer whitespace-nowrap"
            >
              <Share2 className="w-4 h-4" aria-hidden="true" />
              Gerar Card & Compartilhar
            </button>
          </div>
        </div>

        {/* Footer Signature */}
        <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 no-print">
          <span>Mapa Tech · Análise de Perfil Comportamental para TI</span>
          <span className="text-slate-500 dark:text-slate-400 text-xs">
            Metodologia de análise comportamental aplicada a iniciantes e transição de carreira em tecnologia
          </span>
        </div>

        {/* Print-Only Executive Footer */}
        <div className="print-only pt-4 mt-6 border-t border-slate-300 text-[10px] text-slate-500 flex items-center justify-between">
          <div>Relatório pessoal para descoberta de área, estudos iniciais e transição de carreira para TI.</div>
          <div>Mapa Tech · Relatório de Perfil Comportamental</div>
        </div>
      </article>

      {/* Social Share & Link Modal */}
      {isShareModalOpen && (
        <Suspense fallback={null}>
          <SocialShareModal
            isOpen={isShareModalOpen}
            onClose={() => setIsShareModalOpen(false)}
            name={name}
            dominant={dominant}
            secondary={secondary}
            dualCode={dualCode}
            pct={pct}
            topArea={
              top3EntryAreas[0]
                ? { title: top3EntryAreas[0].title, matchScore: top3EntryAreas[0].matchScore }
                : undefined
            }
          />
        </Suspense>
      )}
    </div>
  );
};
