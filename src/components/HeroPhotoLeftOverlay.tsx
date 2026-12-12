import React, { useState } from 'react';
import { Calendar, ChevronRight, Eye, EyeOff } from 'lucide-react';
import { StateFlagBadge, extractStateUf } from './StateFlagBadge';
import type { ConcursoItem } from '../types';

interface HeroPhotoLeftOverlayProps {
  amapaConcursos: ConcursoItem[];
  openConcursos: ConcursoItem[];
  onSelectConcurso: (item: ConcursoItem) => void;
  onOpenAllAmapa: () => void;
}

export const HeroPhotoLeftOverlay: React.FC<HeroPhotoLeftOverlayProps> = ({
  amapaConcursos,
  openConcursos,
  onSelectConcurso,
  onOpenAllAmapa,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  const apList = (() => {
    const merged = [
      ...amapaConcursos,
      ...openConcursos.filter((c) => extractStateUf(c.state, c.title) === 'AP'),
    ];
    const seen = new Set<string>();
    return merged.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  })();

  const otherOpenList = (() => {
    const apIds = new Set(apList.map((c) => c.id));
    return openConcursos.filter((c) => !apIds.has(c.id)).slice(0, 10);
  })();

  if (apList.length === 0 && otherOpenList.length === 0) {
    return null;
  }

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        className="absolute left-0 top-2 z-10 inline-flex items-center gap-1.5 px-2 py-1 bg-slate-950/35 hover:bg-slate-950/55 backdrop-blur-xs border border-l-0 border-emerald-400/40 rounded-r-xl text-[10px] font-bold text-white shadow-md transition-colors"
      >
        <StateFlagBadge state="AP" compact />
        <span>AP &amp; Abertos ({apList.length + otherOpenList.length})</span>
        <Eye className="w-3 h-3 text-emerald-300" />
      </button>
    );
  }

  return (
    <aside
      aria-label="Concursos do Amapá e concursos atualmente abertos"
      className="absolute left-0 top-2 bottom-12 sm:bottom-14 z-10 w-[175px] sm:w-[210px] md:w-[230px] bg-slate-950/30 hover:bg-slate-950/45 backdrop-blur-xs border border-l-0 border-emerald-400/35 rounded-r-xl shadow-lg flex flex-col overflow-hidden transition-colors"
    >
      {/* Header with Amapá Flag */}
      <div className="px-2 py-1 bg-emerald-950/35 border-b border-emerald-400/25 flex items-center justify-between gap-1 shrink-0">
        <div className="flex items-center gap-1 min-w-0">
          <StateFlagBadge state="AP" compact />
          <span className="text-[9px] sm:text-[10px] font-bold text-emerald-200 truncate">
            Amapá · Abertos
          </span>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          aria-label="Ocultar aba transparente da foto"
          className="p-0.5 text-white/75 hover:text-white shrink-0"
        >
          <EyeOff className="w-3 h-3" />
        </button>
      </div>

      {/* Scrollable Transparent Content */}
      <div className="flex-1 overflow-y-auto px-1.5 py-1 space-y-1.5">
        {/* Amapá Open Contests */}
        {apList.length > 0 && (
          <div className="space-y-1">
            <p className="text-[8px] sm:text-[9px] uppercase tracking-wider font-bold text-emerald-300 px-0.5 drop-shadow-xs">
              Amapá ({apList.length})
            </p>
            {apList.map((item) => (
              <button
                key={`ap_${item.id}`}
                type="button"
                onClick={() => onSelectConcurso(item)}
                className="w-full text-left bg-emerald-950/35 hover:bg-emerald-900/55 border border-emerald-400/25 rounded-lg px-1.5 py-1 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-1">
                  <StateFlagBadge state="AP" title={item.title} compact />
                  <span className="inline-flex items-center gap-0.5 text-[8px] sm:text-[9px] font-semibold text-emerald-200 tabular-nums truncate">
                    <Calendar className="w-2 h-2 shrink-0" />
                    <span className="truncate">{item.deadline}</span>
                  </span>
                </div>
                <p className="mt-0.5 text-[9px] sm:text-[10px] font-bold text-white leading-tight line-clamp-2 drop-shadow-xs">
                  {item.title}
                </p>
              </button>
            ))}
          </div>
        )}

        {/* Currently Open Contests (All States) */}
        {otherOpenList.length > 0 && (
          <div className="space-y-1 pt-1 border-t border-white/15">
            <p className="text-[8px] sm:text-[9px] uppercase tracking-wider font-bold text-amber-300 px-0.5 drop-shadow-xs">
              Abertos Agora ({otherOpenList.length})
            </p>
            {otherOpenList.map((item) => (
              <button
                key={`open_${item.id}`}
                type="button"
                onClick={() => onSelectConcurso(item)}
                className="w-full text-left bg-slate-900/30 hover:bg-slate-800/50 border border-white/15 rounded-lg px-1.5 py-1 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-1">
                  <StateFlagBadge state={item.state} title={item.title} compact />
                  <span className="inline-flex items-center gap-0.5 text-[8px] sm:text-[9px] font-semibold text-amber-200 tabular-nums truncate">
                    <Calendar className="w-2 h-2 shrink-0" />
                    <span className="truncate">{item.deadline}</span>
                  </span>
                </div>
                <p className="mt-0.5 text-[9px] sm:text-[10px] font-semibold text-white leading-tight line-clamp-2 drop-shadow-xs">
                  {item.title}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Footer Link */}
      <button
        type="button"
        onClick={onOpenAllAmapa}
        className="px-2 py-1 bg-emerald-950/35 hover:bg-emerald-900/55 border-t border-emerald-400/25 flex items-center justify-between text-[9px] sm:text-[10px] font-bold text-emerald-200 transition-colors shrink-0"
      >
        <span>Ver editais abertos</span>
        <ChevronRight className="w-3 h-3" />
      </button>
    </aside>
  );
};
