import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  ExternalLink,
  FileSearch,
  MapPin,
  RefreshCw,
  Scale,
  Search,
} from 'lucide-react';
import { BRAZIL_STATES } from '../data/brazilStates';
import type { ConcursoItem, EditalAnalysis } from '../types';

interface ConcursosSectionProps {
  selectedUf: string;
  onSelectUf: (uf: string) => void;
  concursos: ConcursoItem[];
  source: 'pci-live' | 'gemini-grounding' | null;
  pciUrl: string;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  activePciSearch: string | null;
  onSearchPci: (q: string) => void;
  onClearPciSearch: () => void;
  compareList: ConcursoItem[];
  onToggleCompare: (item: ConcursoItem) => void;
  onAskAldoAboutConcurso: (item: ConcursoItem) => void;
  onOpenBuyPdfs: () => void;
  onOpenAnnouncement?: (item: ConcursoItem) => void;
}

export const ConcursosSection: React.FC<ConcursosSectionProps> = ({
  selectedUf,
  onSelectUf,
  concursos,
  source,
  pciUrl,
  loading,
  error,
  onRefresh,
  activePciSearch,
  onSearchPci,
  onClearPciSearch,
  compareList,
  onToggleCompare,
  onAskAldoAboutConcurso,
  onOpenBuyPdfs,
  onOpenAnnouncement,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<EditalAnalysis | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [customEditalTitle, setCustomEditalTitle] = useState('');
  const [customEditalText, setCustomEditalText] = useState('');
  const [showCustomAnalyzer, setShowCustomAnalyzer] = useState(false);

  const filtered = concursos.filter((c) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      c.title.toLowerCase().includes(q) ||
      c.organ.toLowerCase().includes(q) ||
      c.mainLaws.some((l) => l.toLowerCase().includes(q)) ||
      c.subjectsPreview.some((s) => s.toLowerCase().includes(q))
    );
  });

  async function handleAnalyze(item: ConcursoItem) {
    setAnalyzingId(item.id);
    setAnalysisError(null);
    setAnalysisResult(null);
    try {
      const res = await fetch('/api/editais/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: item.title,
          organ: item.organ,
          state: item.state,
          link: item.link,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Falha ao ler edital.');
      setAnalysisResult(data);
    } catch (err) {
      setAnalysisError((err as Error).message);
    } finally {
      setAnalyzingId(null);
    }
  }

  async function handleAnalyzeCustom(e: React.FormEvent) {
    e.preventDefault();
    if (!customEditalTitle.trim() && !customEditalText.trim()) return;
    setAnalyzingId('custom');
    setAnalysisError(null);
    setAnalysisResult(null);
    try {
      const res = await fetch('/api/editais/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: customEditalTitle.trim() || 'Edital Enviado para Leitura',
          state: selectedUf,
          customEditalText: customEditalText.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Falha ao analisar texto do edital.');
      setAnalysisResult(data);
    } catch (err) {
      setAnalysisError((err as Error).message);
    } finally {
      setAnalyzingId(null);
    }
  }

  const featuredStates = BRAZIL_STATES.slice(0, 9);

  return (
    <section id="concursos" className="py-8 bg-slate-950 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Scrolling Marquee Bar of Listed Concursos & Prof. Aldo PDF Alerts */}
        {concursos.length > 0 && (
          <div className="mb-7 overflow-hidden bg-slate-900 border border-emerald-700/60 rounded-xl py-3">
            <div className="animate-aldo-rtl items-center">
              {[0, 1].map((dup) => (
                <div
                  key={dup}
                  aria-hidden={dup === 1}
                  className="flex items-center gap-8 pr-8 whitespace-nowrap"
                >
                  {concursos.map((c) => (
                    <button
                      key={`${dup}-${c.id}`}
                      type="button"
                      onClick={() => (onOpenAnnouncement ? onOpenAnnouncement(c) : void handleAnalyze(c))}
                      className="inline-flex items-center gap-2.5 text-sm sm:text-base text-white hover:text-emerald-200 transition-colors"
                    >
                      <span className="font-semibold text-emerald-400">{c.state}</span>
                      <span className="font-medium text-white">{c.title}</span>
                      <span className="text-emerald-300">· {c.vacancies}</span>
                      <span className="text-emerald-400 font-medium">
                        · Acesso com Prof. Aldo (PDF disponível)
                      </span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={onOpenBuyPdfs}
                    className="text-sm sm:text-base font-semibold text-emerald-300 underline"
                  >
                    Ver todos os PDFs &amp; Pacotes via Pix
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="text-xs font-semibold tracking-wide text-amber-400">
              Integração PCI Concursos · Amapá, Macapá e Estados do Brasil
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold text-white font-['Fraunces']">
              Concursos abertos, editais e principais leis
            </h2>
            <p className="mt-2 text-sm text-slate-300 max-w-2xl">
              Consulte seleções em destaque no Amapá e em todos os estados brasileiros, leia a prévia dos conteúdos programáticos e selecione editais para comparação.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowCustomAnalyzer((prev) => !prev)}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {showCustomAnalyzer ? 'Ocultar leitor de edital' : 'Colar texto de edital'}
            </button>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Atualizar PCI
            </button>
          </div>
        </div>

        {/* State Selector Bar */}
        <div className="mt-8 flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-900 border border-slate-800 p-1 rounded-lg">
            {featuredStates.map((st) => {
              const active = selectedUf === st.uf;
              return (
                <button
                  key={st.uf}
                  type="button"
                  onClick={() => onSelectUf(st.uf)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-200 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {st.name}
                </button>
              );
            })}
            <select
              aria-label="Selecionar outro estado do Brasil"
              value={selectedUf}
              onChange={(e) => onSelectUf(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium bg-slate-950 border border-slate-700 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              {BRAZIL_STATES.map((st) => (
                <option key={st.uf} value={st.uf}>
                  {st.name} ({st.region})
                </option>
              ))}
            </select>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (searchTerm.trim().length >= 2) {
                onSearchPci(searchTerm.trim());
              }
            }}
            className="flex items-center gap-2 w-full md:w-[340px]"
          >
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Pesquisar concurso no PCI (ex.: UNIFAP, Polícia)..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-900 border border-emerald-700/70 rounded-lg text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400"
              />
            </div>
            <button
              type="submit"
              disabled={loading || searchTerm.trim().length < 2}
              title="Pesquisar e puxar do PCI Concursos"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-emerald-400 hover:bg-emerald-300 text-slate-950 rounded-lg transition-colors disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Buscar PCI</span>
            </button>
            {activePciSearch && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  onClearPciSearch();
                }}
                className="px-2.5 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg whitespace-nowrap shrink-0"
              >
                Limpar
              </button>
            )}
          </form>
        </div>

        {/* Custom Edital Text Analyzer */}
        {showCustomAnalyzer && (
          <form
            onSubmit={handleAnalyzeCustom}
            className="mt-6 p-5 bg-slate-900 border border-slate-800 rounded-xl space-y-3"
          >
            <h3 className="text-sm font-semibold text-white">
              Leitor Rápido de Edital (cole o conteúdo programático ou nome do concurso)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                type="text"
                value={customEditalTitle}
                onChange={(e) => setCustomEditalTitle(e.target.value)}
                placeholder="Ex.: Prefeitura de Macapá - Agente Administrativo"
                className="px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-lg text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <textarea
                rows={2}
                value={customEditalText}
                onChange={(e) => setCustomEditalText(e.target.value)}
                placeholder="Cole aqui trechos do edital (disciplinas, leis ou cargos)..."
                className="md:col-span-2 px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-lg text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={analyzingId === 'custom'}
                className="px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                {analyzingId === 'custom' ? 'Lendo edital...' : 'Gerar Prévia do Edital'}
              </button>
            </div>
          </form>
        )}

        {/* Source metadata bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-amber-400" />
            <span>
              {activePciSearch ? (
                <>
                  Pesquisa PCI:{' '}
                  <strong className="text-emerald-300">"{activePciSearch}"</strong>
                </>
              ) : (
                <>
                  Estado/Região:{' '}
                  <strong className="text-white">
                    {BRAZIL_STATES.find((s) => s.uf === selectedUf)?.name || selectedUf}
                  </strong>
                </>
              )}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{filtered.length} concursos listados</span>
            {source && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  Fonte: {source === 'pci-live' ? 'PCI Concursos (Tempo Real)' : 'PCI Concursos via Busca'}
                </span>
              </>
            )}
          </div>
          {pciUrl && (
            <a
              href={pciUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-amber-400 hover:text-amber-300 font-medium"
            >
              Abrir página no PCI Concursos
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        {/* Error / Loading / Grid */}
        {error && (
          <div className="mt-6 p-4 bg-red-950/60 border border-red-800 rounded-xl text-sm text-red-200">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-64 bg-slate-900 border border-slate-800 rounded-xl animate-pulse"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-6 p-8 bg-slate-900 border border-slate-800 rounded-xl text-center">
            <p className="text-sm text-slate-300">
              Nenhum concurso encontrado para este filtro no momento. Tente outro estado ou limpe a busca.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((item) => {
              const isSelectedForCompare = compareList.some((c) => c.id === item.id);
              return (
                <article
                  key={item.id}
                  className="flex flex-col justify-between bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                      <span>{item.state}{item.city ? ` · ${item.city}` : ''}</span>
                      <span className="text-amber-300">{item.status}</span>
                    </div>

                    <h3 className="mt-2 text-base font-semibold text-white leading-snug">
                      {onOpenAnnouncement ? (
                        <button
                          type="button"
                          onClick={() => onOpenAnnouncement(item)}
                          className="text-left hover:text-emerald-300 transition-colors cursor-pointer"
                        >
                          {item.title}
                        </button>
                      ) : (
                        item.title
                      )}
                    </h3>

                    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-300 tabular-nums">
                      <span>{item.vacancies}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.salary}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.deadline}</span>
                    </div>

                    <p className="mt-3 text-xs text-slate-300 leading-relaxed line-clamp-3">
                      {item.previewSummary}
                    </p>

                    <div className="mt-4 pt-3 border-t border-slate-800 space-y-2">
                      <div className="flex items-start gap-2 text-xs text-slate-200">
                        <Scale className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-white">Principais Leis:</strong>{' '}
                          {(item.mainLaws || []).join(' · ')}
                        </span>
                      </div>
                      <div className="flex items-start gap-2 text-xs text-slate-200">
                        <BookOpen className="w-3.5 h-3.5 text-slate-300 shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-white">Conteúdos Previstos:</strong>{' '}
                          {(item.subjectsPreview || []).join(', ')}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleAnalyze(item)}
                      disabled={analyzingId === item.id}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap"
                    >
                      <FileSearch className="w-3.5 h-3.5" />
                      {analyzingId === item.id ? 'Lendo edital...' : 'Ler Prévia do Edital'}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onToggleCompare(item)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                          isSelectedForCompare
                            ? 'bg-emerald-600 text-white border-emerald-500'
                            : 'bg-slate-950 text-slate-200 border-slate-700 hover:bg-slate-800'
                        }`}
                      >
                        {isSelectedForCompare && <Check className="w-3 h-3" />}
                        {isSelectedForCompare ? 'Comparando' : 'Comparar'}
                      </button>

                      {onOpenAnnouncement && (
                        <button
                          type="button"
                          onClick={() => onOpenAnnouncement(item)}
                          className="px-2.5 py-1.5 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors whitespace-nowrap"
                        >
                          Ver Anúncio
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onAskAldoAboutConcurso(item)}
                        className="px-2.5 py-1.5 text-xs font-medium text-amber-300 bg-amber-950/60 border border-amber-800 hover:bg-amber-900/60 rounded-lg transition-colors whitespace-nowrap"
                      >
                        Dica PDF
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Edital Analysis Panel */}
        {(analysisResult || analysisError) && (
          <div className="mt-8 bg-slate-900 text-white rounded-2xl p-6 sm:p-8 border border-slate-700">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-800">
              <div>
                <p className="text-xs font-medium text-amber-400">
                  Prévia Completa do Edital · Leitura Estratégica Prof. Aldo Maurício
                </p>
                <h3 className="mt-1 text-xl font-semibold text-white font-['Fraunces']">
                  {analysisResult ? analysisResult.title : 'Erro ao ler edital'}
                </h3>
                {analysisResult && (
                  <p className="mt-1 text-xs text-slate-300">
                    {analysisResult.organ} · {analysisResult.state} · Banca: {analysisResult.banca}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setAnalysisResult(null);
                  setAnalysisError(null);
                }}
                className="px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-white rounded-lg whitespace-nowrap shrink-0"
              >
                Fechar prévia
              </button>
            </div>

            {analysisError ? (
              <p className="mt-4 text-sm text-red-300">{analysisError}</p>
            ) : analysisResult ? (
              <div className="mt-6 space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2 space-y-2">
                    <h4 className="text-sm font-semibold text-white">Resumo & Raio-X do Concurso</h4>
                    <p className="text-sm text-slate-200 leading-relaxed">{analysisResult.summary}</p>
                  </div>
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                    <h4 className="text-xs font-semibold text-amber-400">
                      Principais Leis Cobradas
                    </h4>
                    <ul className="mt-2 space-y-1.5 text-xs text-slate-200">
                      {analysisResult.mainLaws.map((law, i) => (
                        <li key={i}>• {law}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-white mb-3">
                    Conteúdos Programáticos Separados por Disciplina
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {analysisResult.subjects.map((sub, idx) => (
                      <div
                        key={idx}
                        className="bg-slate-950 border border-slate-800 rounded-xl p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h5 className="text-sm font-semibold text-white">{sub.name}</h5>
                          <span className="text-xs text-amber-400">{sub.priority}</span>
                        </div>
                        <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                          <strong className="text-white">Tópicos:</strong> {sub.topics.join(' · ')}
                        </p>
                        {sub.keyLaws.length > 0 && (
                          <p className="mt-1.5 text-xs text-slate-400">
                            <strong className="text-slate-200">Leis:</strong> {sub.keyLaws.join(', ')}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-amber-950/40 border border-amber-800/60 rounded-xl p-4">
                  <p className="text-xs font-semibold text-amber-300">
                    Orientação do Prof. Aldo Maurício
                  </p>
                  <p className="mt-1 text-sm text-white">{analysisResult.aldoStudyTip}</p>
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
};
