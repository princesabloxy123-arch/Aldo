import React, { useEffect, useState } from 'react';
import { Bell, Calendar, ChevronRight, ExternalLink, QrCode, Search } from 'lucide-react';
import { formatCurrencyBRL } from '../lib/firebase';
import type { ConcursoItem, StudyMaterial } from '../types';

interface HeroPhotoTickerTabProps {
  concursos: ConcursoItem[];
  materials: StudyMaterial[];
  onOpenConcursosTab: () => void;
  onOpenBuyPdfsTab: (material?: StudyMaterial) => void;
  onSearchPci: (query: string) => void;
  searchLoading?: boolean;
}

export const HeroPhotoTickerTab: React.FC<HeroPhotoTickerTabProps> = ({
  concursos,
  materials,
  onOpenConcursosTab,
  onOpenBuyPdfsTab,
  onSearchPci,
  searchLoading = false,
}) => {
  const [index, setIndex] = useState(0);
  const [queryInput, setQueryInput] = useState('');

  useEffect(() => {
    if (concursos.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % concursos.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [concursos.length]);

  useEffect(() => {
    if (index >= concursos.length) {
      setIndex(0);
    }
  }, [concursos.length, index]);

  const current = concursos[index] || concursos[0];
  const isMacapaOrAp =
    current &&
    (current.state === 'AP' || /macap[áa]|amap[áa]|unifap|ifap/i.test(current.title));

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
      aria-label="Pesquisa e Notificação PCI Concursos entre o topo e a foto"
      className="w-full bg-white text-slate-950 border-2 border-emerald-600 rounded-xl shadow-md overflow-hidden"
    >
      {/* Top Green Header with Prominent PCI Search Bar & Action Controls */}
      <div className="bg-emerald-700 text-white px-3.5 py-2 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <Bell className="w-4 h-4 text-emerald-200 shrink-0" />
          <span className="text-xs font-bold tracking-wide truncate">
            PCI Concursos · Macapá &amp; Todos os Estados
          </span>
          {concursos.length > 0 && (
            <span className="text-[11px] font-semibold bg-emerald-800 px-2 py-0.5 rounded tabular-nums shrink-0">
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
              className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white text-slate-950 placeholder:text-slate-500 rounded-lg border border-emerald-300 focus:outline-none focus:ring-2 focus:ring-amber-300"
            />
          </div>
          <button
            type="submit"
            disabled={searchLoading || queryInput.trim().length < 2}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Search className="w-3.5 h-3.5" />
            <span>{searchLoading ? 'Buscando...' : 'Pesquisar PCI'}</span>
          </button>
        </form>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenConcursosTab}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-white text-emerald-900 hover:bg-emerald-50 rounded-md transition-colors whitespace-nowrap"
          >
            <ExternalLink className="w-3 h-3" />
            Editais PCI
          </button>
          {matchedPdf && (
            <button
              type="button"
              onClick={() => onOpenBuyPdfsTab(matchedPdf)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-emerald-950 hover:bg-emerald-900 text-white rounded-md transition-colors whitespace-nowrap"
            >
              <QrCode className="w-3 h-3 text-emerald-300" />
              {matchedPdf.isFree ? 'PDF Grátis' : `PDF ${formatCurrencyBRL(matchedPdf.priceCents)}`}
            </button>
          )}
          {concursos.length > 1 && (
            <button
              type="button"
              onClick={() => setIndex((prev) => (prev + 1) % concursos.length)}
              aria-label="Próximo concurso do PCI"
              className="p-1 rounded bg-emerald-800 hover:bg-emerald-600 transition-colors"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Highlighted Open Contest */}
      {current && (
        <div className="px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100 bg-white">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span
              className={`px-2 py-0.5 text-[10px] font-bold rounded shrink-0 ${
                isMacapaOrAp
                  ? 'bg-emerald-700 text-white'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {current.city ? `${current.city}/${current.state}` : current.state}
            </span>
            <p className="text-xs sm:text-sm font-bold text-slate-950 truncate">
              {current.title}
            </p>
          </div>

          <div className="flex items-center gap-3 text-[11px] font-semibold text-emerald-800 shrink-0 tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3 h-3 shrink-0" />
              {current.deadline}
            </span>
            <span className="hidden sm:inline text-slate-600">
              {current.vacancies} · {current.salary}
            </span>
          </div>
        </div>
      )}

      {/* Continuous Scrolling News Bar (Barra Rolante) */}
      {concursos.length > 0 && (
        <div className="bg-emerald-50/90 py-1.5 overflow-hidden">
          <div className="animate-aldo-rtl items-center">
            {[0, 1].map((dup) => (
              <div
                key={dup}
                aria-hidden={dup === 1}
                className="flex items-center gap-8 pr-8 whitespace-nowrap text-xs font-semibold"
              >
                {concursos.slice(0, 12).map((item) => (
                  <button
                    key={`${dup}_${item.id}`}
                    type="button"
                    onClick={onOpenConcursosTab}
                    className="inline-flex items-center gap-2 text-emerald-900 hover:text-emerald-700 cursor-pointer"
                  >
                    <span className="px-1.5 py-0.5 bg-emerald-700 text-white text-[10px] font-bold rounded">
                      {item.state}
                    </span>
                    <span>{item.title}</span>
                    <span className="text-emerald-700">({item.deadline})</span>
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
