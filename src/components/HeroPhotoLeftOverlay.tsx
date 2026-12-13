import React, { useState } from 'react';
import { Calendar, ChevronRight, Eye, EyeOff, Pause, Play } from 'lucide-react';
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
  const [paused, setPaused] = useState(false);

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

  const combinedList = [
    ...apList.map((item) => ({ item, isAmapa: true })),
    ...otherOpenList.map((item) => ({ item, isAmapa: false })),
  ];

  if (combinedList.length === 0) {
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
        <span>AP &amp; Abertos ({combinedList.length})</span>
        <Eye className="w-3 h-3 text-emerald-300" />
      </button>
    );
  }

  const verticalDurationSec = Math.max(42, combinedList.length * 8);

  return (
    <aside
      aria-label="Concursos do Amapá e concursos atualmente abertos em barra rolante"
      className="absolute left-0 top-2 bottom-12 sm:bottom-14 z-10 w-[175px] sm:w-[210px] md:w-[230px] bg-slate-950/30 hover:bg-slate-950/45 backdrop-blur-xs border border-l-0 border-emerald-400/35 rounded-r-xl shadow-lg flex flex-col overflow-hidden transition-colors"
    >
      {/* Header with Amapá Flag + Pause/Hide Controls */}
      <div className="px-2 py-1 bg-emerald-950/35 border-b border-emerald-400/25 flex items-center justify-between gap-1 shrink-0">
        <div className="flex items-center gap-1 min-w-0">
          <StateFlagBadge state="AP" compact />
          <span className="text-[9px] sm:text-[10px] font-bold text-emerald-200 truncate">
            Amapá · Abertos
          </span>
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Retomar barra rolante do Amapá' : 'Pausar barra rolante do Amapá'}
            className="p-0.5 text-emerald-300 hover:text-white"
          >
            {paused ? <Play className="w-2.5 h-2.5" /> : <Pause className="w-2.5 h-2.5" />}
          </button>
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-label="Ocultar aba transparente da foto"
            className="p-0.5 text-white/75 hover:text-white"
          >
            <EyeOff className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Horizontal Slow Rolling Strip for Amapá & Open Contests */}
      <div className="bg-emerald-950/40 border-b border-emerald-400/20 py-0.5 overflow-hidden shrink-0">
        <div
          className={`animate-aldo-rtl items-center ${paused ? 'aldo-marquee-paused' : ''}`}
          style={{ animationDuration: '90s' }}
        >
          {[0, 1].map((dup) => (
            <div
              key={dup}
              aria-hidden={dup === 1}
              className="flex items-center gap-4 pr-4 whitespace-nowrap text-[9px] font-semibold"
            >
              {(apList.length > 0 ? apList : otherOpenList).map((c) => (
                <button
                  key={`strip_${dup}_${c.id}`}
                  type="button"
                  onClick={() => onSelectConcurso(c)}
                  className="inline-flex items-center gap-1 text-emerald-200 hover:text-white cursor-pointer"
                >
                  <StateFlagBadge state={c.state} title={c.title} compact />
                  <span>{c.title}</span>
                  <span className="text-amber-200">({c.deadline})</span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Continuous Very Slow Vertical Rolling Bar */}
      <div className="flex-1 overflow-hidden px-1.5 py-1 relative">
        <div
          className={`animate-aldo-vertical-slow ${paused ? 'aldo-marquee-paused' : ''}`}
          style={{ animationDuration: `${verticalDurationSec}s` }}
        >
          {[0, 1].map((dup) => (
            <div
              key={dup}
              aria-hidden={dup === 1}
              className="space-y-1.5 pb-1.5"
            >
              {combinedList.map(({ item, isAmapa }) => (
                <button
                  key={`v_${dup}_${item.id}`}
                  type="button"
                  onClick={() => onSelectConcurso(item)}
                  className={`w-full text-left border rounded-lg px-1.5 py-1 transition-colors cursor-pointer ${
                    isAmapa
                      ? 'bg-emerald-950/35 hover:bg-emerald-900/55 border-emerald-400/25'
                      : 'bg-slate-900/30 hover:bg-slate-800/50 border-white/15'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <StateFlagBadge
                      state={isAmapa ? 'AP' : item.state}
                      title={item.title}
                      compact
                    />
                    <span
                      className={`inline-flex items-center gap-0.5 text-[8px] sm:text-[9px] font-semibold tabular-nums truncate ${
                        isAmapa ? 'text-emerald-200' : 'text-amber-200'
                      }`}
                    >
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
          ))}
        </div>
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
