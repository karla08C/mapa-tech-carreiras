import React, { useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { Route, Sun, Moon, LogIn, LogOut, History, ChevronDown } from 'lucide-react';

export type ActiveTab = 'test' | 'transition' | 'result' | 'history';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onStartQuiz: () => void;
  hasResult: boolean;
  historyCount: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  user: User | null;
  authReady: boolean;
  onOpenLogin: () => void;
  onSignOut: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  onStartQuiz,
  hasResult,
  historyCount,
  theme,
  onToggleTheme,
  user,
  authReady,
  onOpenLogin,
  onSignOut,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    mobileLabel: string;
    count?: number;
    title?: string;
  }> = [
    ...(activeTab !== 'test'
      ? [{ id: 'test' as ActiveTab, label: 'Início', mobileLabel: 'Início' }]
      : []),
    { id: 'transition', label: 'Simulador & Carreiras', mobileLabel: 'Simulador' },
    ...(hasResult
      ? [{ id: 'result' as ActiveTab, label: 'Meu Relatório', mobileLabel: 'Relatório' }]
      : []),
    ...(historyCount > 0 || user
      ? [
          {
            id: 'history' as ActiveTab,
            label: 'Histórico',
            mobileLabel: 'Histórico',
            count: historyCount,
            title: user
              ? 'Resultados sincronizados na sua conta Google'
              : 'Resultados salvos localmente neste navegador',
          },
        ]
      : []),
  ];

  const firstName =
    user?.displayName?.trim().split(/\s+/)[0] ||
    user?.email?.split('@')[0] ||
    'Conta';

  const initials = (user?.displayName || user?.email || 'MT')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[var(--line)] bg-[var(--bg)]/85 backdrop-blur-xl no-print transition-colors">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-[68px] flex items-center justify-between gap-4 sm:gap-6">
        {/* Zone 1: Brand Wordmark (returns to Home) */}
        <button
          type="button"
          onClick={() => onSelectTab('test')}
          aria-current={activeTab === 'test' ? 'page' : undefined}
          className="flex items-center gap-2.5 cursor-pointer group select-none whitespace-nowrap shrink-0 text-left"
        >
          <span
            className="w-8 h-8 rounded-lg flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform"
            style={{
              background: 'linear-gradient(135deg, var(--a1), var(--a1-deep))',
            }}
          >
            <Route className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="font-display font-bold text-base sm:text-[17px] text-[var(--fg)] tracking-tight whitespace-nowrap shrink-0">
            Mapa Tech
          </span>
        </button>

        {/* Zone 2: Streamlined Non-Redundant Navigation (Desktop) */}
        <nav
          aria-label="Navegação principal"
          className="hidden lg:flex items-center gap-2"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={item.title}
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`px-3.5 py-2 rounded-lg text-[13px] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'text-[var(--a1)] font-semibold bg-[var(--a1)]/[0.08] dark:bg-[var(--a1)]/[0.16]'
                    : 'text-[var(--muted)] font-medium hover:text-[var(--fg)] hover:bg-slate-900/[0.04] dark:hover:bg-white/[0.05]'
                }`}
              >
                <span>{item.label}</span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="mono text-[11px] text-[var(--muted)] ml-1 tabular-nums">
                    ({item.count})
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme Toggle + Account Auth + Primary Action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}
            aria-pressed={theme === 'dark'}
            title={theme === 'light' ? 'Mudar para tema escuro' : 'Mudar para tema claro'}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center bg-white/75 dark:bg-white/[0.05] hover:bg-white dark:hover:bg-white/[0.1] text-[var(--fg)] border border-[var(--line)] transition cursor-pointer shrink-0"
          >
            {theme === 'light' ? (
              <Moon className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Sun className="w-4 h-4 text-[var(--I)]" aria-hidden="true" />
            )}
          </button>

          {/* Auth Control */}
          {authReady && user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label="Menu da conta"
                className="h-9 sm:h-10 pl-1.5 pr-2.5 rounded-xl flex items-center gap-2 bg-white/80 dark:bg-white/[0.06] hover:bg-white dark:hover:bg-white/[0.12] text-[var(--fg)] border border-[var(--line)] transition cursor-pointer shrink-0"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={firstName}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-lg object-cover border border-[var(--line)]"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-lg bg-[var(--a1)] text-white text-[11px] font-bold flex items-center justify-center">
                    {initials}
                  </span>
                )}
                <span className="hidden sm:inline text-xs font-semibold max-w-[96px] truncate">
                  {firstName}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[var(--muted)]" aria-hidden="true" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 rounded-2xl bg-white dark:bg-[#0f172a] border border-[var(--line)] shadow-xl p-2 z-50"
                >
                  <div className="px-3 py-2.5 border-b border-[var(--line)]">
                    <div className="text-xs font-semibold text-[var(--fg)] truncate">
                      {user.displayName || firstName}
                    </div>
                    <div className="text-[11px] text-[var(--muted)] truncate mt-0.5">
                      {user.email}
                    </div>
                  </div>

                  <div className="pt-1.5 space-y-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onSelectTab('history');
                      }}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[var(--fg)] hover:bg-slate-100 dark:hover:bg-white/[0.06] transition cursor-pointer text-left"
                    >
                      <span className="flex items-center gap-2">
                        <History className="w-3.5 h-3.5 text-[var(--a1)]" aria-hidden="true" />
                        Histórico na Nuvem
                      </span>
                      <span className="mono text-[11px] text-[var(--muted)] tabular-nums">
                        {historyCount}
                      </span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onSignOut();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer text-left"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      Sair da conta
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              disabled={!authReady}
              className="h-9 sm:h-10 px-3 sm:px-3.5 rounded-xl flex items-center gap-1.5 bg-white/80 dark:bg-white/[0.05] hover:bg-white dark:hover:bg-white/[0.1] text-[var(--fg)] border border-[var(--line)] text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <LogIn className="w-3.5 h-3.5 text-[var(--a1)]" aria-hidden="true" />
              <span>Entrar</span>
            </button>
          )}

          <button
            type="button"
            onClick={onStartQuiz}
            className="inline-flex items-center justify-center px-3.5 sm:px-4 h-9 sm:h-10 rounded-xl text-xs font-semibold btn-accent cursor-pointer whitespace-nowrap shrink-0"
          >
            <span className="hidden sm:inline">
              {hasResult ? 'Refazer Teste' : 'Fazer Teste (3 min)'}
            </span>
            <span className="sm:hidden">Teste</span>
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Compact Nav Bar */}
      <nav
        aria-label="Navegação rápida"
        className="lg:hidden border-t border-[var(--line)] px-4"
      >
        <div className="flex items-center justify-around gap-1.5 overflow-x-auto">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={item.title}
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`py-2 px-3 my-1 rounded-lg text-xs whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  isActive
                    ? 'text-[var(--a1)] font-semibold bg-[var(--a1)]/[0.08] dark:bg-[var(--a1)]/[0.16]'
                    : 'text-[var(--muted)] font-medium'
                }`}
              >
                <span>{item.mobileLabel}</span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="mono text-[10px] text-[var(--muted)] ml-1 tabular-nums">
                    ({item.count})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
};
