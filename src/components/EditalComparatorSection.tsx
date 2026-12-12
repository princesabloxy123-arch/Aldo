import React, { useState } from 'react';
import { ArrowRightLeft, Layers, Scale, Trash2 } from 'lucide-react';
import type { ConcursoItem, EditalComparison } from '../types';

interface EditalComparatorSectionProps {
  compareList: ConcursoItem[];
  onRemoveFromCompare: (id: string) => void;
  onClearCompare: () => void;
  availableConcursos: ConcursoItem[];
  onAddToCompare: (item: ConcursoItem) => void;
}

export const EditalComparatorSection: React.FC<EditalComparatorSectionProps> = ({
  compareList,
  onRemoveFromCompare,
  onClearCompare,
  availableConcursos,
  onAddToCompare,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [comparison, setComparison] = useState<EditalComparison | null>(null);

  async function handleRunComparison() {
    if (compareList.length < 2) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/editais/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ editais: compareList }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao comparar editais.');
      setComparison(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section id="comparador" className="py-10 bg-slate-950 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wide text-amber-400">
              Comparador Inteligente de Editais e Estados
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold text-white font-['Fraunces']">
              Compare conteúdos de cada concurso separadamente
            </h2>
            <p className="mt-2 text-sm text-slate-300 max-w-2xl">
              Selecione de 2 a 3 concursos (do Amapá ou de outros estados) para descobrir o que é comum e exatamente o que cai separado em cada edital.
            </p>
          </div>

          {compareList.length > 0 && (
            <button
              type="button"
              onClick={onClearCompare}
              className="text-xs font-medium text-slate-300 hover:text-white underline self-start lg:self-auto"
            >
              Limpar seleção
            </button>
          )}
        </div>

        {/* Selected Editais Tray */}
        <div className="mt-6 bg-slate-900 border border-slate-800 rounded-xl p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex-1">
              <p className="text-xs font-medium text-slate-400">
                Editais selecionados ({compareList.length}/3)
              </p>
              {compareList.length === 0 ? (
                <p className="mt-1 text-sm text-slate-200">
                  Selecione concursos na aba Concursos PCI ou adicione rapidamente abaixo:
                </p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-2">
                  {compareList.map((c) => (
                    <div
                      key={c.id}
                      className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white"
                    >
                      <span className="font-semibold text-amber-400">{c.state}</span>
                      <span aria-hidden="true">·</span>
                      <span className="max-w-[220px] truncate">{c.title}</span>
                      <button
                        type="button"
                        onClick={() => onRemoveFromCompare(c.id)}
                        aria-label={`Remover ${c.title}`}
                        className="text-slate-400 hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {compareList.length < 3 && availableConcursos.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="text-xs text-slate-400">Adicionar rápido:</span>
                  {availableConcursos
                    .filter((c) => !compareList.some((x) => x.id === c.id))
                    .slice(0, 3)
                    .map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onAddToCompare(c)}
                        className="px-2.5 py-1 text-xs text-slate-200 bg-slate-950 border border-slate-700 hover:bg-slate-800 rounded-md truncate max-w-[240px]"
                      >
                        + {c.title} ({c.state})
                      </button>
                    ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleRunComparison}
              disabled={compareList.length < 2 || loading}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <ArrowRightLeft className="w-4 h-4" />
              {loading ? 'Comparando editais...' : 'Comparar Editais Agora'}
            </button>
          </div>

          {error && <p className="mt-3 text-xs text-red-300">{error}</p>}
        </div>

        {/* Comparison Results */}
        {comparison && (
          <div className="mt-8 space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
              <div className="flex items-center gap-2 text-white">
                <Layers className="w-4 h-4 text-amber-400" />
                <h3 className="text-lg font-semibold">
                  1. Conhecimentos em Comum (aproveitamento entre editais)
                </h3>
              </div>
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                {comparison.commonSubjects.map((sub, i) => (
                  <div key={i} className="p-4 bg-slate-950 border border-slate-800 rounded-lg">
                    <h4 className="text-sm font-semibold text-white">{sub.subject}</h4>
                    <p className="mt-1 text-xs text-slate-300 leading-relaxed">{sub.description}</p>
                    <p className="mt-2 text-xs text-slate-200">
                      <strong className="text-white">Leis compartilhadas:</strong> {sub.sharedLaws.join(', ')}
                    </p>
                    <p className="mt-1 text-xs text-amber-400">
                      <strong>Serve para:</strong> {sub.appliesTo.join(' · ')}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
              <div className="flex items-center gap-2 text-white">
                <Scale className="w-4 h-4 text-amber-400" />
                <h3 className="text-lg font-semibold">
                  2. Conhecimentos Separados por Concurso e Estado
                </h3>
              </div>
              <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
                {comparison.exclusiveByConcurso.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-4 bg-slate-950 border border-slate-800 rounded-lg flex flex-col justify-between"
                  >
                    <div>
                      <p className="text-xs font-semibold text-amber-400">Estado: {item.state}</p>
                      <h4 className="mt-1 text-sm font-semibold text-white">
                        {item.concursoTitle}
                      </h4>
                      <ul className="mt-3 space-y-1 text-xs text-slate-300">
                        {item.exclusiveTopics.map((t, j) => (
                          <li key={j}>• {t}</li>
                        ))}
                      </ul>
                      <p className="mt-3 text-xs text-slate-300">
                        <strong className="text-white">Leis específicas:</strong> {item.specificLaws.join(', ')}
                      </p>
                    </div>
                    <p className="mt-3 pt-2 border-t border-slate-800 text-xs text-slate-200">
                      <strong className="text-white">Foco indicado:</strong> {item.recommendedFocus}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-amber-950/30 border border-amber-800/60 text-white rounded-xl p-6">
              <h4 className="text-sm font-semibold text-amber-300">
                Estratégia Consolidada — Prof. Aldo Maurício
              </h4>
              <p className="mt-2 text-sm text-slate-100 leading-relaxed">
                {comparison.studyPlanRecommendation}
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
