import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Bot,
  ExternalLink,
  Pause,
  Play,
  RefreshCw,
  Scale,
  Search,
} from 'lucide-react';
import { BRAZIL_STATES } from '../data/brazilStates';
import type { ConcursoItem } from '../types';

interface ConcursosMarqueeTabProps {
  selectedUf: string;
  onSelectUf: (uf: string) => void;
  concursos: ConcursoItem[];
  loading: boolean;
  onRefresh: () => void;
  activePciSearch: string | null;
  onSearchPci: (q: string) => void;
  onClearPciSearch: () => void;
  onOpenConcursosTab: () => void;
  onOpenBuyPdfsTab: () => void;
  onOpenAnnouncement?: (item: ConcursoItem) => void;
  onAskAldo: (item: ConcursoItem) => void;
}

export const ConcursosMarqueeTab: React.FC<ConcursosMarqueeTabProps> = ({
  selectedUf,
  onSelectUf,
  concursos,
  loading,
  onRefresh,
  activePciSearch,
  onSearchPci,
  onClearPciSearch,
  onOpenConcursosTab,
  onOpenBuyPdfsTab,
  onOpenAnnouncement,
  onAskAldo,
}) => {
  const [paused, setPaused] = useState(false);
  const [slowMode, setSlowMode] = useState(true);
  const [focused, setFocused] = useState<ConcursoItem | null>(null);
  const [searchInput, setSearchInput] = useState('');

  useEffect(() => {
    if (concursos.length > 0) {
      setFocused((prev) =>
        prev && concursos.some((c) => c.id === prev.id) ? prev : concursos[0]
      );
    } else {
      setFocused(null);
    }
  }, [concursos]);

  const quickRegions = BRAZIL_STATES.slice(0, 5);
  const activeItem = focused || concursos[0] || null;

  return (
    <section className="py-8 bg-slate-950 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wide text-amber-400">
              Painel Contínuo · Somente Concursos Novos e Abertos
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold text-white font-['Fraunces']">
              Concursos Abertos em Barra Rolante
            </h2>
            <p className="mt-2 text-sm text-slate-300 max-w-2xl">
              Acompanhe em movimento contínuo apenas os editais com inscrições abertas e vigentes no PCI Concursos, com acesso direto aos PDFs do Prof. Aldo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white rounded-lg transition-colors whitespace-nowrap"
            >
              {paused ? <Play className="w-3.5 h-3.5 text-amber-400" /> : <Pause className="w-3.5 h-3.5 text-amber-400" />}
              {paused ? 'Retomar Movimento' : 'Pausar Rolagem'}
            </button>

            <button
              type="button"
              onClick={() => setSlowMode((s) => !s)}
              className="px-3.5 py-2 text-xs font-medium bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              Velocidade: {slowMode ? 'Devagar' : 'Normal'}
            </button>

            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Atualizar Abertos
            </button>
          </div>
        </div>

        {/* Region Filter Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-xl p-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {quickRegions.map((st) => {
              const active = selectedUf === st.uf;
              return (
                <button
                  key={st.uf}
                  type="button"
                  onClick={() => onSelectUf(st.uf)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-amber-400 text-slate-950 font-semibold'
                      : 'text-slate-200 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {st.name}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (searchInput.trim().length >= 2) {
                  onSearchPci(searchInput.trim());
                }
              }}
              className="flex items-center gap-1.5"
            >
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-emerald-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Pesquisar no PCI..."
                  className="w-44 sm:w-52 pl-8 pr-2.5 py-1.5 text-xs bg-slate-950 border border-emerald-700/70 rounded-lg text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                />
              </div>
              <button
                type="submit"
                disabled={loading || searchInput.trim().length < 2}
                title="Pesquisar no PCI Concursos"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold bg-emerald-400 hover:bg-emerald-300 text-slate-950 rounded-lg disabled:opacity-40 whitespace-nowrap"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Buscar</span>
              </button>
              {activePciSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    onClearPciSearch();
                  }}
                  className="px-2 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg"
                >
                  Limpar
                </button>
              )}
            </form>

            <select
              aria-label="Selecionar estado para barra rolante"
              value={selectedUf}
              onChange={(e) => onSelectUf(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
            >
              {BRAZIL_STATES.map((st) => (
                <option key={st.uf} value={st.uf}>
                  {st.name} ({st.region})
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="h-52 bg-slate-900 border border-slate-800 rounded-2xl animate-pulse" />
        ) : concursos.length === 0 ? (
          <div className="p-8 bg-slate-900 border border-slate-800 rounded-2xl text-center space-y-3">
            <p className="text-base text-white font-medium">
              Nenhum concurso com inscrições abertas encontrado neste filtro no momento.
            </p>
            <button
              type="button"
              onClick={() => onSelectUf('TODOS')}
              className="px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg"
            >
              Mostrar Todos os Concursos Abertos do Brasil
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Moving Track 1: Right-to-Left Contest Cards */}
            <div className="overflow-hidden bg-slate-900 border border-emerald-700/60 rounded-2xl py-4">
              <div
                className={`animate-aldo-rtl items-stretch ${paused ? 'aldo-marquee-paused' : ''}`}
                style={{ animationDuration: slowMode ? '85s' : '42s' }}
              >
                {[0, 1].map((dup) => (
                  <div
                    key={dup}
                    aria-hidden={dup === 1}
                    className="flex items-stretch gap-5 pr-5"
                  >
                    {concursos.map((c) => {
                      const isSelected = activeItem?.id === c.id;
                      return (
                        <button
                          key={`${dup}-${c.id}`}
                          type="button"
                          onClick={() => {
                            setFocused(c);
                            onOpenAnnouncement?.(c);
                          }}
                          className={`w-[320px] sm:w-[360px] shrink-0 text-left rounded-xl p-4 border transition-colors flex flex-col justify-between ${
                            isSelected
                              ? 'bg-slate-800 border-emerald-400'
                              : 'bg-slate-950 border-emerald-800/60 hover:border-emerald-500'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                              <span className="text-emerald-400">
                                {c.state}
                                {c.city ? ` · ${c.city}` : ''}
                              </span>
                              <span className="text-emerald-300">{c.status}</span>
                            </div>
                            <h3 className="mt-2 text-base font-semibold text-white leading-snug line-clamp-2">
                              {c.title}
                            </h3>
                            <p className="mt-2 text-xs sm:text-sm text-white/90 tabular-nums">
                              {c.vacancies} · {c.salary}
                            </p>
                          </div>

                          <div className="mt-3 pt-2.5 border-t border-emerald-900/70 flex items-center justify-between gap-2 text-xs">
                            <span className="text-emerald-300 font-semibold">{c.deadline}</span>
                            <span className="text-white font-medium">PDF Prof. Aldo</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* Moving Track 2: Left-to-Right Laws & PDF Availability Ticker */}
            <div className="overflow-hidden bg-slate-900 border border-emerald-700/60 rounded-xl py-3">
              <div
                className={`animate-aldo-ltr items-center ${paused ? 'aldo-marquee-paused' : ''}`}
                style={{ animationDuration: slowMode ? '95s' : '48s' }}
              >
                {[0, 1].map((dup) => (
                  <div
                    key={dup}
                    aria-hidden={dup === 1}
                    className="flex items-center gap-10 pr-10 whitespace-nowrap"
                  >
                    {concursos.map((c) => (
                      <button
                        key={`law-${dup}-${c.id}`}
                        type="button"
                        onClick={() => {
                          setFocused(c);
                          onOpenAnnouncement?.(c);
                        }}
                        className="inline-flex items-center gap-2.5 text-sm sm:text-base text-white hover:text-emerald-200"
                      >
                        <Scale className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span className="font-semibold text-white">{c.organ}</span>
                        <span className="text-emerald-400 font-medium">
                          ({c.state} · {c.deadline})
                        </span>
                        <span className="text-emerald-200">
                          — Leis: {c.mainLaws.slice(0, 2).join(' · ')}
                        </span>
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Spotlight Panel for Selected Moving Contest */}
        {activeItem && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-3xl">
              <p className="text-xs font-semibold text-emerald-300">
                Concurso Aberto Selecionado · {activeItem.state} · {activeItem.deadline}
              </p>
              <h3 className="text-xl font-semibold text-white font-['Fraunces']">
                {activeItem.title}
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">{activeItem.previewSummary}</p>
              <p className="text-xs sm:text-sm text-slate-200">
                <strong className="text-amber-300">Principais Leis:</strong>{' '}
                {activeItem.mainLaws.join(' · ')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onOpenBuyPdfsTab}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-colors whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4" />
                Comprar PDF via Pix
              </button>
              <button
                type="button"
                onClick={() => onAskAldo(activeItem)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-slate-950 hover:bg-slate-800 border border-slate-700 rounded-xl transition-colors whitespace-nowrap"
              >
                <Bot className="w-4 h-4 text-amber-400" />
                Fala com Aldo
              </button>
              {onOpenAnnouncement && (
                <button
                  type="button"
                  onClick={() => onOpenAnnouncement(activeItem)}
                  className="px-3.5 py-2.5 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl whitespace-nowrap"
                >
                  Abrir Anúncio do Concurso
                </button>
              )}
              <button
                type="button"
                onClick={onOpenConcursosTab}
                className="px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:text-white bg-slate-800 rounded-xl whitespace-nowrap"
              >
                Ler Edital Completo
              </button>
              <a
                href={activeItem.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-2.5 text-xs font-medium text-amber-300 hover:text-amber-200"
              >
                PCI
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
