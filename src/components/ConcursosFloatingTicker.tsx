import React, { useEffect, useState } from 'react';
import { Bell, Calendar, ChevronRight, QrCode, X } from 'lucide-react';
import { formatCurrencyBRL } from '../lib/firebase';
import { StateFlagBadge } from './StateFlagBadge';
import type { ConcursoItem, StudyMaterial } from '../types';

interface ConcursosFloatingTickerProps {
  concursos: ConcursoItem[];
  materials: StudyMaterial[];
  onOpenConcursosTab: () => void;
  onOpenBuyPdfsTab: (material?: StudyMaterial) => void;
  onSelectConcurso?: (item: ConcursoItem) => void;
  onSelectMaterial?: (material: StudyMaterial) => void;
  onAskAldo: (item: ConcursoItem) => void;
}

export const ConcursosFloatingTicker: React.FC<ConcursosFloatingTickerProps> = ({
  concursos,
  materials,
  onOpenConcursosTab,
  onOpenBuyPdfsTab,
  onSelectConcurso,
  onSelectMaterial,
  onAskAldo,
}) => {
  const [index, setIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (concursos.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % concursos.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [concursos.length]);

  useEffect(() => {
    if (index >= concursos.length) {
      setIndex(0);
    }
  }, [concursos.length, index]);

  if (concursos.length === 0) return null;

  if (dismissed) {
    return (
      <button
        type="button"
        onClick={() => setDismissed(false)}
        className="fixed bottom-2 left-3 z-40 inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold rounded-xl border border-emerald-600/70 shadow-lg"
      >
        <Bell className="w-3.5 h-3.5 text-emerald-400" />
        <span>Concursos &amp; PDFs ({concursos.length})</span>
      </button>
    );
  }

  const current = concursos[index] || concursos[0];

  const activeMaterials = materials.filter((m) => m.active);
  const matchedPdfs = activeMaterials
    .filter((m) => {
      const uf = (current?.state || 'AP').toUpperCase();
      const target = `${m.targetState || ''} ${m.targetConcurso || ''} ${m.title || ''}`.toUpperCase();
      return (
        target.includes(uf) ||
        target.includes('NACIONAL') ||
        (uf === 'AP' && (target.includes('MACAP') || target.includes('AMAP')))
      );
    })
    .slice(0, 2);
  const pdfsToShow = matchedPdfs.length > 0 ? matchedPdfs : activeMaterials.slice(0, 2);

  return (
    <aside
      aria-label="Notificações de concursos e PDFs com preços"
      className="fixed bottom-2 left-3 z-40 w-[250px] sm:w-[265px] max-w-[calc(100vw-1.5rem)] bg-slate-900/95 backdrop-blur-xs border border-emerald-600/70 text-white rounded-xl p-2 shadow-2xl"
    >
      <div className="flex items-center justify-between gap-1.5 pb-1 border-b border-emerald-900/60">
        <div className="flex items-center gap-1 text-[10px] font-semibold text-emerald-400">
          <Bell className="w-3 h-3 shrink-0" />
          <span>Concursos Abertos &amp; PDFs</span>
          <span className="text-white/80 tabular-nums">
            ({index + 1}/{concursos.length})
          </span>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Minimizar notificações"
          className="p-0.5 text-white/70 hover:text-white"
        >
          <X className="w-3 h-3" />
        </button>
      </div>

      {/* Barra Rolante girando as notícias dos concursos */}
      <div className="mt-1 bg-emerald-950/90 border border-emerald-500/40 rounded-md py-0.5 overflow-hidden">
        <div className="animate-aldo-rtl items-center">
          {[0, 1].map((dup) => (
            <div
              key={dup}
              aria-hidden={dup === 1}
              className="flex items-center gap-4 pr-4 whitespace-nowrap text-[10px] font-semibold"
            >
              {concursos.slice(0, 12).map((item, idx) => (
                <button
                  key={`${dup}_${item.id}`}
                  type="button"
                  onClick={() => {
                    setIndex(idx);
                    onSelectConcurso?.(item);
                  }}
                  className="inline-flex items-center gap-1 text-white hover:text-emerald-300 cursor-pointer"
                >
                  <StateFlagBadge state={item.state} title={item.title} compact />
                  <span>{item.title}</span>
                  <span className="text-emerald-300">· {item.deadline}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div key={current.id} className="mt-1.5 space-y-1 transition-opacity duration-300">
        <button
          type="button"
          onClick={() => (onSelectConcurso ? onSelectConcurso(current) : onOpenConcursosTab())}
          className="w-full text-left space-y-1 rounded-md hover:bg-slate-800/70 p-0.5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-1 text-[10px] font-semibold">
            <StateFlagBadge state={current.state} title={current.title} showFullName />
            <span className="inline-flex items-center gap-1 text-emerald-300 tabular-nums shrink-0">
              <Calendar className="w-2.5 h-2.5" />
              {current.deadline}
            </span>
          </div>
          <p className="text-[11px] font-bold text-white leading-tight line-clamp-1">
            {current.title}
          </p>
        </button>

        {/* PDFs for this contest & price of each */}
        {pdfsToShow.length > 0 && (
          <div className="bg-slate-950/90 border border-emerald-900/70 rounded-lg p-1 space-y-0.5">
            {pdfsToShow.map((pdf) => (
              <button
                key={pdf.id}
                type="button"
                onClick={() => (onSelectMaterial ? onSelectMaterial(pdf) : onOpenBuyPdfsTab(pdf))}
                className="w-full flex items-center justify-between gap-1 text-left px-1.5 py-0.5 rounded bg-slate-900 hover:bg-emerald-950/70 border border-slate-800 hover:border-emerald-700 transition-colors"
              >
                <span className="text-[10px] font-medium text-white truncate">
                  {pdf.title}
                </span>
                <span className="text-[10px] font-bold text-emerald-400 tabular-nums shrink-0">
                  {pdf.isFree ? 'Grátis' : formatCurrencyBRL(pdf.priceCents)}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-1.5 pt-1 border-t border-emerald-900/60 flex items-center justify-between gap-1">
        <button
          type="button"
          onClick={() => onOpenBuyPdfsTab(pdfsToShow[0])}
          className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-bold bg-emerald-400 hover:bg-emerald-300 text-slate-950 rounded-md transition-colors whitespace-nowrap"
        >
          <QrCode className="w-3 h-3" />
          Pix &amp; Comprovante
        </button>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onAskAldo(current)}
            className="px-1.5 py-1 text-[10px] font-medium text-white hover:text-emerald-200 bg-slate-800 border border-emerald-800/60 rounded-md whitespace-nowrap"
          >
            Aldo
          </button>
          <button
            type="button"
            onClick={() => (onSelectConcurso ? onSelectConcurso(current) : onOpenConcursosTab())}
            aria-label="Ver anúncio do concurso"
            className="p-0.5 text-emerald-300 hover:text-emerald-200"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
};
