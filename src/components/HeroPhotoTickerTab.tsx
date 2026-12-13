import React, { useEffect, useState } from 'react';
import {
  Bell,
  ChevronRight,
  ExternalLink,
  Pause,
  Play,
  QrCode,
  Search,
} from 'lucide-react';
import { formatCurrencyBRL } from '../lib/firebase';
import { StateFlagBadge } from './StateFlagBadge';
import type { ConcursoItem, StudyMaterial } from '../types';

interface HeroPhotoTickerTabProps {
  concursos: ConcursoItem[];
  materials: StudyMaterial[];
  onOpenConcursosTab: () => void;
  onOpenBuyPdfsTab: (material?: StudyMaterial) => void;
  onSelectConcurso?: (item: ConcursoItem) => void;
  onSelectMaterial?: (material: StudyMaterial) => void;
  onSearchPci: (query: string) => void;
  onAskAldo?: (item: ConcursoItem) => void;
  searchLoading?: boolean;
}

export const HeroPhotoTickerTab: React.FC<HeroPhotoTickerTabProps> = ({
  concursos,
  materials,
  onOpenConcursosTab,
  onOpenBuyPdfsTab,
  onSelectConcurso,
  onSelectMaterial,
  onSearchPci,
  searchLoading = false,
}) => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [queryInput, setQueryInput] = useState('');

  useEffect(() => {
    if (paused || concursos.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % concursos.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [concursos.length, paused]);

  useEffect(() => {
    if (index >= concursos.length) {
      setIndex(0);
    }
  }, [concursos.length, index]);

  const current = concursos[index] || concursos[0];

  const activeMaterials = materials.filter((m) => m.active);
  const uf = (current?.state || 'AP').toUpperCase();
  const matchedPdf =
    activeMaterials.find((m) => {
      const target = `${m.targetState} ${m.targetConcurso} ${m.title}`.toUpperCase();
      return target.includes(uf) || (uf === 'AP' && target.includes('MACAP'));
    }) || activeMaterials[0];

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (queryInput.trim().length < 2) return;
    onSearchPci(queryInput.trim());
  }

  return (
    <div
      role="region"
      aria-label="Aba de Notificação PCI Concursos com Valores e Vagas Rolando"
      className="w-full bg-slate-900 text-white border border-emerald-600/80 rounded-xl shadow-md overflow-hidden"
    >
      {/* Top Green Header with Prominent PCI Search Bar & Controls */}
      <div className="bg-emerald-800 text-white px-3 py-1.5 flex flex-col md:flex-row md:items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Bell className="w-3.5 h-3.5 text-emerald-200 shrink-0" />
          <span className="text-[11px] sm:text-xs font-bold tracking-wide truncate">
            Concursos Rolantes PCI · Vagas &amp; Salários
          </span>
          {concursos.length > 0 && (
            <span className="text-[10px] font-semibold bg-emerald-950/70 px-1.5 py-0.5 rounded tabular-nums shrink-0">
              {index + 1}/{concursos.length}
            </span>
          )}
        </div>

        {/* Prominent Live PCI Search Bar */}
        <form
          onSubmit={handleSearchSubmit}
          className="flex items-center gap-1.5 flex-1 md:max-w-md"
        >
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-emerald-700 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Pesquisar concurso no PCI (ex.: UNIFAP, Macapá, Polícia)..."
              className="w-full pl-8 pr-2.5 py-1 text-xs bg-white text-slate-950 placeholder:text-slate-500 rounded-lg border border-emerald-300 focus:outline-none focus:ring-2 focus:ring-amber-300"
            />
          </div>
          <button
            type="submit"
            disabled={searchLoading || queryInput.trim().length < 2}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Search className="w-3 h-3" />
            <span>{searchLoading ? 'Buscando...' : 'Pesquisar PCI'}</span>
          </button>
        </form>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Retomar rolagem' : 'Pausar rolagem'}
            className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold bg-emerald-950/70 hover:bg-emerald-900 text-emerald-100 rounded-md transition-colors whitespace-nowrap"
          >
            {paused ? <Play className="w-3 h-3 text-amber-300" /> : <Pause className="w-3 h-3 text-amber-300" />}
            <span>{paused ? 'Girar' : 'Pausar'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenConcursosTab}
            className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold bg-white text-emerald-950 hover:bg-emerald-50 rounded-md transition-colors whitespace-nowrap"
          >
            <ExternalLink className="w-3 h-3" />
            Editais PCI
          </button>
          {matchedPdf && (
            <button
              type="button"
              onClick={() =>
                onSelectMaterial ? onSelectMaterial(matchedPdf) : onOpenBuyPdfsTab(matchedPdf)
              }
              className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-md transition-colors whitespace-nowrap"
            >
              <QrCode className="w-3 h-3" />
              {matchedPdf.isFree ? 'PDF Grátis' : `PDF ${formatCurrencyBRL(matchedPdf.priceCents)}`}
            </button>
          )}
          {concursos.length > 1 && (
            <button
              type="button"
              onClick={() => setIndex((prev) => (prev + 1) % concursos.length)}
              aria-label="Próximo concurso do PCI"
              className="p-1 rounded bg-emerald-950/70 hover:bg-emerald-900 transition-colors"
            >
              <ChevronRight className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Rolling Contest Cards Passing Smoothly Showing Values (Salários) and Vagas */}
      {concursos.length > 0 && (
        <div className="bg-slate-950/90 py-1.5 overflow-hidden">
          <div
            className={`animate-aldo-rtl items-stretch ${paused ? 'aldo-marquee-paused' : ''}`}
            style={{ animationDuration: '95s' }}
          >
            {[0, 1].map((dup) => (
              <div
                key={dup}
                aria-hidden={dup === 1}
                className="flex items-stretch gap-2.5 pr-2.5"
              >
                {concursos.slice(0, 14).map((c, idx) => (
                  <button
                    key={`copy_card_${dup}_${c.id}`}
                    type="button"
                    onClick={() => {
                      setIndex(idx);
                      if (onSelectConcurso) {
                        onSelectConcurso(c);
                      } else {
                        onOpenConcursosTab();
                      }
                    }}
                    className="w-[245px] sm:w-[270px] shrink-0 text-left rounded-lg px-2.5 py-1.5 border bg-slate-900/90 border-slate-800 hover:border-emerald-500 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1.5 text-[10px]">
                      <StateFlagBadge state={c.state} title={c.title} compact />
                      <span className="text-emerald-300 font-semibold truncate tabular-nums">
                        {c.deadline}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] font-bold text-white leading-tight truncate">
                      {c.title}
                    </p>
                    <p className="mt-0.5 text-[10px] font-semibold text-amber-300 truncate tabular-nums">
                      {c.vacancies} · {c.salary}
                    </p>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
