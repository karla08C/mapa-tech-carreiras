import React, { useState } from 'react';
import { ArrowRight, ChevronDown, HelpCircle } from 'lucide-react';

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'disc-em-ti',
    question:
      'O que é o teste DISC aplicado à TI e o que significam Executor, Conector, Consistente e Analítico?',
    answer:
      'O modelo DISC mapeia como você tende a agir, se comunicar e resolver problemas no trabalho. No Mapa Tech, traduzimos os quatro fatores para o dia a dia de times de tecnologia: Executor (D) foca em decisão e entrega rápida; Conector (I) em comunicação, produto e empatia com usuários; Consistente (S) em ritmo, organização e estabilidade operacional; e Analítico (C) em lógica, dados, testes e qualidade técnica.',
  },
  {
    id: 'sem-codigo',
    question:
      'Preciso saber programar ou já trabalhar com tecnologia para fazer a avaliação?',
    answer:
      'Não. As 20 perguntas descrevem situações comuns do cotidiano profissional e pessoal, sem siglas técnicas ou jargões. Além de áreas de programação (Frontend e Backend), o relatório avalia portas de entrada sem código obrigatório ou com baixa barreira inicial, como UX/UI Design, Produto & Agilidade, Análise de Dados/BI, QA/Testes e Suporte & Cloud.',
  },
  {
    id: 'melhor-perfil',
    question:
      'Existe um perfil comportamental "melhor" para trabalhar em tecnologia?',
    answer:
      'Não existe perfil certo ou errado. Squads ágeis de alta performance precisam justamente da complementaridade entre os quatro estilos: Executores destravam gargalos, Conectores aproximam negócio e cliente, Consistentes sustentam processos previsíveis e Analíticos reduzem falhas e garantem precisão técnica. O objetivo do teste é encontrar a área onde o seu estilo natural vira vantagem competitiva.',
  },
  {
    id: 'experiencia-anterior',
    question:
      'Como minha área anterior (Finanças, Vendas, RH, Direito, Operações, etc.) influencia o resultado?',
    answer:
      'Ao informar de qual área você vem antes de iniciar o teste, o Mapa Tech cruza suas habilidades transferíveis com a sua distribuição comportamental. Assim, o relatório prioriza as 3 portas de entrada em TI com menor atrito para a sua trajetória e já gera um modelo editável de posicionamento para currículo e LinkedIn conectando seu passado à nova carreira.',
  },
  {
    id: 'o-que-recebo',
    question:
      'Quanto tempo leva e o que está incluído no relatório final?',
    answer:
      'A avaliação leva cerca de 3 minutos (20 cenários rápidos). Ao concluir, você desbloqueia seu radar comportamental, a combinação do seu perfil dominante com o secundário, o comparativo das suas Top 3 áreas recomendadas, um plano prático de 30 dias com o 1º projeto de portfólio, trilha gratuita e guiada (via roadmap.sh), checklist para a primeira vaga e exportação otimizada em PDF (A4).',
  },
  {
    id: 'carater-metodologico',
    question:
      'Este teste tem caráter clínico ou substitui uma avaliação psicológica?',
    answer:
      'Não. O Mapa Tech é uma ferramenta prática de autoavaliação voltada para orientação de estudos, autoconhecimento profissional e planejamento de entrada ou transição para tecnologia. Ele não possui caráter clínico, diagnóstico médico ou laudo psicométrico.',
  },
  {
    id: 'conta-e-privacidade',
    question:
      'Como funciona o login e onde meus resultados ficam salvos?',
    answer:
      'O acesso à plataforma é gratuito mediante login com sua conta Google. Assim, seu relatório personalizado, suas preferências e todo o histórico de avaliações ficam salvos de forma privada na nuvem para acessar de qualquer dispositivo.',
  },
];

interface FaqSectionProps {
  onStartQuiz: () => void;
  hasResult?: boolean;
}

export const FaqSection: React.FC<FaqSectionProps> = ({
  onStartQuiz,
  hasResult = false,
}) => {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id);

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="py-14 sm:py-20 border-t border-[var(--line)] scroll-mt-20"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Column: Editorial Intro + Quiet CTA */}
          <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-6 rv">
            <div>
              <p className="mono text-xs font-medium text-[var(--a1)] mb-2 inline-flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Perguntas Frequentes</span>
              </p>
              <h2
                id="faq-heading"
                className="text-2xl sm:text-3xl font-bold text-[var(--fg)] text-balance mb-3"
              >
                Dúvidas comuns sobre o teste DISC em TI
              </h2>
              <p className="text-sm text-[var(--muted)] leading-relaxed font-normal">
                Entenda como a análise comportamental funciona na prática para escolher sua porta de entrada em tecnologia sem começar do zero.
              </p>
            </div>

            <div className="glass p-5 space-y-3">
              <div className="text-xs font-semibold text-[var(--fg)]">
                Pronto(a) para ver seu mapa na prática?
              </div>
              <p className="text-xs text-[var(--muted)] leading-relaxed">
                São 20 situações rápidas do dia a dia com relatório completo e plano de 30 dias liberado na hora.
              </p>
              <button
                type="button"
                onClick={onStartQuiz}
                className="btn-accent w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
              >
                <span>
                  {hasResult ? 'Refazer Avaliação (3 min)' : 'Iniciar Avaliação Gratuita'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Right Column: Accessible Hairline Accordion */}
          <div className="lg:col-span-8 rv" data-rv-delay="80">
            <div className="glass overflow-hidden divide-y divide-[var(--line)]">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openId === item.id;
                const num = String(idx + 1).padStart(2, '0');
                const panelId = `faq-panel-${item.id}`;
                const buttonId = `faq-trigger-${item.id}`;

                return (
                  <div key={item.id} className="transition-colors">
                    <h3>
                      <button
                        id={buttonId}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => toggleItem(item.id)}
                        className="w-full px-5 sm:px-6 py-4 sm:py-5 text-left flex items-start justify-between gap-4 hover:bg-slate-900/[0.02] dark:hover:bg-white/[0.025] transition-colors cursor-pointer"
                      >
                        <span className="flex items-start gap-3 sm:gap-4">
                          <span
                            className={`mono text-xs font-semibold tabular-nums pt-0.5 shrink-0 transition-colors ${
                              isOpen ? 'text-[var(--a1)]' : 'text-[var(--muted)]'
                            }`}
                          >
                            {num}.
                          </span>
                          <span className="text-sm sm:text-[15px] font-semibold text-[var(--fg)] leading-snug">
                            {item.question}
                          </span>
                        </span>
                        <ChevronDown
                          aria-hidden="true"
                          className={`w-4 h-4 shrink-0 mt-1 transition-transform duration-300 ${
                            isOpen
                              ? 'rotate-180 text-[var(--a1)]'
                              : 'text-[var(--muted)]'
                          }`}
                        />
                      </button>
                    </h3>

                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                        isOpen
                          ? 'grid-rows-[1fr] opacity-100'
                          : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="px-5 sm:px-6 pb-5 pt-0 pl-12 sm:pl-14 text-xs sm:text-sm text-[var(--muted)] leading-relaxed font-normal">
                          {item.answer}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
