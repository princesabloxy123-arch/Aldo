import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowRightLeft,
  Award,
  BookOpen,
  Bot,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  GraduationCap,
  Layers,
  MapPin,
  Phone,
  QrCode,
  Scale,
  Users,
  Video,
} from 'lucide-react';
import { formatCurrencyBRL } from '../lib/firebase';
import { StateFlagBadge, extractStateUf } from './StateFlagBadge';
import type { ConcursoItem, StudyMaterial, StudyPackage } from '../types';

export type AnnouncementTarget =
  | { kind: 'concurso'; item: ConcursoItem }
  | { kind: 'material'; item: StudyMaterial }
  | { kind: 'package'; item: StudyPackage };

interface ClickedAnnouncementTabProps {
  target: AnnouncementTarget;
  materials: StudyMaterial[];
  packages: StudyPackage[];
  concursos: ConcursoItem[];
  whatsappNumber: string;
  compareList: ConcursoItem[];
  onSelectTarget: (next: AnnouncementTarget) => void;
  onBuyMaterial: (material: StudyMaterial) => void;
  onOpenPackagesTab: () => void;
  onOpenConcursosTab: () => void;
  onToggleCompare: (item: ConcursoItem) => void;
  onAskAldo: (prompt: string) => void;
}

export const ClickedAnnouncementTab: React.FC<ClickedAnnouncementTabProps> = ({
  target,
  materials,
  packages,
  concursos,
  whatsappNumber,
  compareList,
  onSelectTarget,
  onBuyMaterial,
  onOpenPackagesTab,
  onOpenConcursosTab,
  onToggleCompare,
  onAskAldo,
}) => {
  const digits = (whatsappNumber || '96981419718').replace(/\D/g, '');
  const waHref = `https://wa.me/${digits.length <= 11 ? `55${digits || '96981419718'}` : digits}`;

  const activeMaterials = materials.filter((m) => m.active);
  const activePackages = packages.filter((p) => p.active);

  if (target.kind === 'concurso') {
    const c = target.item;
    const uf = extractStateUf(c.state, c.title);
    const isComparing = compareList.some((item) => item.id === c.id);

    const matchedMaterials = activeMaterials.filter((m) => {
      const hay = `${m.targetState} ${m.targetConcurso} ${m.title} ${m.lawsIncluded}`.toUpperCase();
      return (
        hay.includes(uf) ||
        hay.includes('NACIONAL') ||
        (uf === 'AP' && (hay.includes('MACAP') || hay.includes('AMAP'))) ||
        c.title
          .toUpperCase()
          .split(/\s+/)
          .some((word) => word.length > 4 && hay.includes(word))
      );
    });
    const recommendedMaterials = (
      matchedMaterials.length > 0 ? matchedMaterials : activeMaterials
    ).slice(0, 4);

    const matchedPackages = activePackages.filter((p) => {
      const hay = `${p.stateFocus} ${p.targetConcursos} ${p.title}`.toUpperCase();
      return (
        hay.includes(uf) ||
        hay.includes('NACIONAL') ||
        (uf === 'AP' && (hay.includes('AP') || hay.includes('AMAP') || hay.includes('MACAP')))
      );
    });
    const recommendedPackages = (
      matchedPackages.length > 0 ? matchedPackages : activePackages
    ).slice(0, 2);

    const relatedConcursos = concursos
      .filter((other) => other.id !== c.id)
      .slice(0, 3);

    return (
      <section className="py-8 bg-slate-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Top Navigation Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
            <div className="flex items-center gap-2 text-xs text-emerald-300 font-semibold">
              <button
                type="button"
                onClick={onOpenConcursosTab}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Todos os Concursos PCI
              </button>
              <span aria-hidden="true" className="text-slate-600">
                /
              </span>
              <span>Anúncio em Destaque do Concurso</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={c.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors whitespace-nowrap"
              >
                Abrir Edital no PCI Concursos
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={onOpenPackagesTab}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap"
              >
                <QrCode className="w-3.5 h-3.5" />
                Comprar PDFs &amp; Pix
              </button>
            </div>
          </div>

          {/* Main Announcement Hero Card */}
          <div className="bg-slate-900 border border-emerald-700/60 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
              <div className="space-y-3 max-w-3xl">
                <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-300">
                  <StateFlagBadge state={c.state} title={c.title} showFullName />
                  {c.city && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-slate-200">
                        <MapPin className="w-3.5 h-3.5 text-amber-400" />
                        {c.city}
                      </span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-emerald-300">{c.status}</span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-semibold text-white leading-tight font-['Fraunces']">
                  {c.title}
                </h2>

                <p className="text-sm text-slate-300">
                  Órgão / Banca: <strong className="text-white">{c.organ}</strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleCompare(c)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap ${
                    isComparing
                      ? 'bg-emerald-600 text-white border-emerald-500'
                      : 'bg-slate-950 text-slate-200 border-slate-700 hover:bg-slate-800'
                  }`}
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  {isComparing ? 'Na Lista de Comparação' : 'Comparar Edital'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onAskAldo(
                      `Quero prestar o concurso "${c.title}" (${c.state}). Quais leis caem mais e qual apostila ou pacote do Prof. Aldo devo escolher primeiro?`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-slate-950 hover:bg-slate-800 border border-slate-700 rounded-xl transition-colors whitespace-nowrap"
                >
                  <Bot className="w-4 h-4 text-amber-400" />
                  Fala com Aldo
                </button>
              </div>
            </div>

            {/* 4-Column KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <Users className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Vagas</span>
                </div>
                <p className="mt-1 text-base sm:text-lg font-bold text-white tabular-nums">
                  {c.vacancies}
                </p>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <Award className="w-3.5 h-3.5 text-amber-400" />
                  <span>Salário / Remuneração</span>
                </div>
                <p className="mt-1 text-base sm:text-lg font-bold text-amber-300 tabular-nums">
                  {c.salary}
                </p>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Prazo de Inscrição</span>
                </div>
                <p className="mt-1 text-base sm:text-lg font-bold text-emerald-300 tabular-nums">
                  {c.deadline}
                </p>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <GraduationCap className="w-3.5 h-3.5 text-amber-400" />
                  <span>Escolaridade</span>
                </div>
                <p className="mt-1 text-sm sm:text-base font-semibold text-white">
                  {c.education}
                </p>
              </div>
            </div>

            {/* 2-Column Details + Prof. Aldo Announcement Offer */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
              <div className="lg:col-span-6 space-y-4">
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-white">
                    Resumo do Edital Selecionado
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {c.previewSummary}
                  </p>
                </div>

                <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
                    <Scale className="w-4 h-4" />
                    <span>Principais Leis Cobradas</span>
                  </div>
                  <ul className="space-y-1.5 text-xs sm:text-sm text-slate-200">
                    {(c.mainLaws || []).map((law, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{law}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <BookOpen className="w-4 h-4 text-emerald-400" />
                    <span>Conteúdos Programáticos Previstos</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {(c.subjectsPreview || []).join(' · ')}
                  </p>
                </div>
              </div>

              {/* Right Column: Prof. Aldo Announcement & Checkout Offer */}
              <div className="lg:col-span-6 space-y-4">
                <div className="bg-emerald-950/35 border border-emerald-700/60 rounded-xl p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-emerald-300">
                        Anúncio Oficial · Preparatório Prof. Dr. Aldo Maurício
                      </p>
                      <h3 className="mt-1 text-lg font-semibold text-white font-['Fraunces']">
                        Apostilas PDF/Word e Pacotes para {c.title}
                      </h3>
                    </div>
                    <a
                      href={`${waHref}?text=${encodeURIComponent(
                        `Olá Prof. Aldo! Cliquei no anúncio do concurso "${c.title}" (${c.state}) e quero saber sobre a apostila.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      Zap do Prof. Aldo
                    </a>
                  </div>

                  {/* Recommended PDFs */}
                  <div className="space-y-2.5">
                    {recommendedMaterials.map((mat) => (
                      <div
                        key={mat.id}
                        className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 text-[11px] text-slate-400">
                            <span>{mat.subject}</span>
                            <span aria-hidden="true">·</span>
                            <span>{mat.targetState}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {mat.fileType === 'both'
                                ? 'PDF + Word'
                                : mat.fileType.toUpperCase()}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onSelectTarget({ kind: 'material', item: mat })}
                            className="text-left text-sm font-semibold text-white hover:text-amber-300 transition-colors"
                          >
                            {mat.title}
                          </button>
                          <p className="text-xs text-slate-400 line-clamp-2">
                            {mat.lawsIncluded}
                          </p>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                          <span className="text-base font-bold text-amber-300 tabular-nums">
                            {mat.isFree ? 'Grátis' : formatCurrencyBRL(mat.priceCents)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onBuyMaterial(mat)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            {mat.isFree ? 'Baixar Grátis' : 'Comprar PDF via Pix'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Recommended Packages */}
                  {recommendedPackages.length > 0 && (
                    <div className="pt-2 border-t border-emerald-800/60 space-y-2.5">
                      <p className="text-xs font-semibold text-amber-300">
                        Pacotes Completos com Aulas de Sábado &amp; Certificado de Honraria
                      </p>
                      {recommendedPackages.map((pkg) => (
                        <div
                          key={pkg.id}
                          className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-1">
                            <button
                              type="button"
                              onClick={() => onSelectTarget({ kind: 'package', item: pkg })}
                              className="text-left text-sm font-semibold text-white hover:text-amber-300 transition-colors"
                            >
                              {pkg.title}
                            </button>
                            <p className="text-xs text-slate-300">{pkg.subtitle}</p>
                            <p className="text-[11px] text-emerald-300 tabular-nums">
                              {(pkg.includedMaterialIds || []).length} apostilas ·{' '}
                              {pkg.includesSaturdayLive
                                ? 'Inclui Sala dos Alunos aos Sábados'
                                : 'Acesso imediato após Pix'}
                            </p>
                          </div>

                          <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                            <span className="text-base font-bold text-white tabular-nums font-['Fraunces']">
                              {formatCurrencyBRL(pkg.priceCents)}
                            </span>
                            <button
                              type="button"
                              onClick={onOpenPackagesTab}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors whitespace-nowrap"
                            >
                              Ver Pacote
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Related Contests Quick Switch */}
          {relatedConcursos.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-200">
                Outros Concursos Abertos em Destaque
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {relatedConcursos.map((other) => (
                  <button
                    key={other.id}
                    type="button"
                    onClick={() => onSelectTarget({ kind: 'concurso', item: other })}
                    className="text-left bg-slate-900 border border-slate-800 hover:border-emerald-500 rounded-xl p-4 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <StateFlagBadge state={other.state} title={other.title} compact />
                      <span className="text-emerald-300 font-semibold tabular-nums">
                        {other.deadline}
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-semibold text-white line-clamp-2">
                      {other.title}
                    </p>
                    <p className="mt-1 text-xs text-amber-300 tabular-nums">
                      {other.vacancies} · {other.salary}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  if (target.kind === 'material') {
    const mat = target.item;
    const matUf = extractStateUf(mat.targetState, mat.targetConcurso);
    const matchingConcursos = concursos
      .filter((c) => extractStateUf(c.state, c.title) === matUf || matUf === 'BR')
      .slice(0, 3);

    return (
      <section className="py-8 bg-slate-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
            <div className="flex items-center gap-2 text-xs text-amber-300 font-semibold">
              <button
                type="button"
                onClick={onOpenPackagesTab}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Voltar para PDFs &amp; Pacotes
              </button>
              <span aria-hidden="true" className="text-slate-600">
                /
              </span>
              <span>Anúncio Oficial da Apostila</span>
            </div>

            <button
              type="button"
              onClick={onOpenConcursosTab}
              className="px-3.5 py-2 text-xs font-medium text-slate-200 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors whitespace-nowrap"
            >
              Ver Editais PCI
            </button>
          </div>

          <div className="bg-slate-900 border border-amber-500/50 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
              <div className="space-y-3 max-w-3xl">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                  <StateFlagBadge state={mat.targetState} title={mat.title} showFullName />
                  <span aria-hidden="true">·</span>
                  <span>{mat.subject}</span>
                  <span aria-hidden="true">·</span>
                  <span>Banca {mat.banca}</span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-semibold text-white leading-tight font-['Fraunces']">
                  {mat.title}
                </h2>

                <p className="text-sm text-amber-300 font-medium">
                  Material direcionado para: {mat.targetConcurso}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onBuyMaterial(mat)}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-colors whitespace-nowrap"
                >
                  <QrCode className="w-4 h-4" />
                  {mat.isFree ? 'Baixar Amostra Gratuita' : 'Pagar via Pix & Baixar Agora'}
                </button>
                <a
                  href={`${waHref}?text=${encodeURIComponent(
                    `Olá Prof. Aldo! Vi o anúncio da apostila "${mat.title}" e quero adquirir via Pix.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-3 text-xs sm:text-sm font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-colors whitespace-nowrap"
                >
                  <Phone className="w-4 h-4" />
                  Zap: (96) 98141-9718
                </a>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                <p className="text-[11px] font-medium text-slate-400">Investimento</p>
                <p className="mt-1 text-xl font-bold text-amber-300 tabular-nums font-['Fraunces']">
                  {mat.isFree ? 'Gratuito' : formatCurrencyBRL(mat.priceCents)}
                </p>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                <p className="text-[11px] font-medium text-slate-400">Formatos Liberados</p>
                <p className="mt-1 text-base font-bold text-white inline-flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-emerald-400" />
                  {mat.fileType === 'both' ? 'PDF + Word Editável' : mat.fileType.toUpperCase()}
                </p>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                <p className="text-[11px] font-medium text-slate-400">Foco / Banca</p>
                <p className="mt-1 text-base font-semibold text-white">
                  {mat.targetState} · {mat.banca}
                </p>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                <p className="text-[11px] font-medium text-slate-400">Liberação</p>
                <p className="mt-1 text-base font-semibold text-emerald-300">
                  {mat.isFree ? 'Imediata' : 'Pix + Senha Pessoal'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-2">
                <h3 className="text-sm font-semibold text-white">
                  O que você recebe nesta apostila
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">{mat.summary}</p>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-2">
                <h3 className="text-sm font-semibold text-amber-300">
                  Leis &amp; Normas Trabalhadas pelo Prof. Aldo
                </h3>
                <p className="text-sm text-slate-200 leading-relaxed">{mat.lawsIncluded}</p>
                <button
                  type="button"
                  onClick={() =>
                    onAskAldo(
                      `Professor Aldo, explique o que cai na apostila "${mat.title}" para o concurso ${mat.targetConcurso}.`
                    )
                  }
                  className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors"
                >
                  <Bot className="w-3.5 h-3.5 text-amber-400" />
                  Tirar dúvida com o Prof. Aldo
                </button>
              </div>
            </div>
          </div>

          {matchingConcursos.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-200">
                Concursos Abertos Compatíveis com Esta Apostila
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {matchingConcursos.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onSelectTarget({ kind: 'concurso', item: c })}
                    className="text-left bg-slate-900 border border-slate-800 hover:border-emerald-500 rounded-xl p-4 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <StateFlagBadge state={c.state} title={c.title} compact />
                      <span className="text-emerald-300 font-semibold tabular-nums">
                        {c.deadline}
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-semibold text-white line-clamp-2">{c.title}</p>
                    <p className="mt-1 text-xs text-amber-300 tabular-nums">
                      {c.vacancies} · {c.salary}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  // Package announcement view
  const pkg = target.item;
  const includedMaterials = activeMaterials.filter((m) =>
    pkg.includedMaterialIds.includes(m.id)
  );

  return (
    <section className="py-8 bg-slate-950 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2 text-xs text-emerald-300 font-semibold">
            <button
              type="button"
              onClick={onOpenPackagesTab}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Voltar para Todos os Pacotes
            </button>
            <span aria-hidden="true" className="text-slate-600">
              /
            </span>
            <span>Anúncio Oficial do Pacote</span>
          </div>
        </div>

        <div className="bg-slate-900 border border-emerald-600/60 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
            <div className="space-y-3 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                <StateFlagBadge state={pkg.stateFocus} title={pkg.title} showFullName />
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                  <Layers className="w-3.5 h-3.5" />
                  Pacote Completo Prof. Dr. Aldo Maurício
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-semibold text-white leading-tight font-['Fraunces']">
                {pkg.title}
              </h2>

              <p className="text-sm text-emerald-300 font-medium">{pkg.subtitle}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onOpenPackagesTab}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-colors whitespace-nowrap"
              >
                <QrCode className="w-4 h-4" />
                Adquirir Pacote via Pix
              </button>
              <button
                type="button"
                onClick={() =>
                  onAskAldo(
                    `Professor Aldo, quero detalhes do pacote "${pkg.title}" para ${pkg.targetConcursos}.`
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-3 text-xs sm:text-sm font-semibold text-white bg-slate-950 hover:bg-slate-800 border border-slate-700 rounded-xl transition-colors whitespace-nowrap"
              >
                <Bot className="w-4 h-4 text-amber-400" />
                Fala com Aldo
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
              <p className="text-[11px] font-medium text-slate-400">Valor via Pix</p>
              <p className="mt-1 text-xl font-bold text-amber-300 tabular-nums font-['Fraunces']">
                {formatCurrencyBRL(pkg.priceCents)}
              </p>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
              <p className="text-[11px] font-medium text-slate-400">Apostilas Incluídas</p>
              <p className="mt-1 text-base font-bold text-white tabular-nums">
                {(pkg.includedMaterialIds || []).length} materiais (PDF + Word)
              </p>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
              <p className="text-[11px] font-medium text-slate-400">Concursos Alvo</p>
              <p className="mt-1 text-sm font-semibold text-white">{pkg.targetConcursos}</p>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
              <p className="text-[11px] font-medium text-slate-400">Mentoria de Sábado</p>
              <p className="mt-1 text-sm font-semibold text-emerald-300 inline-flex items-center gap-1.5">
                <Video className="w-4 h-4" />
                {pkg.includesSaturdayLive ? 'Sala dos Alunos Incluída' : 'Material Escrito'}
              </p>
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-2">
            <h3 className="text-sm font-semibold text-white">Descrição Completa do Pacote</h3>
            <p className="text-sm text-slate-300 leading-relaxed">{pkg.description}</p>
          </div>

          {includedMaterials.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-white">
                Apostilas Incluídas Neste Pacote (clique para ver o anúncio de cada uma)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {includedMaterials.map((mat) => (
                  <button
                    key={mat.id}
                    type="button"
                    onClick={() => onSelectTarget({ kind: 'material', item: mat })}
                    className="text-left bg-slate-950 border border-slate-800 hover:border-amber-400 rounded-xl p-4 transition-colors"
                  >
                    <p className="text-xs text-amber-300 font-semibold">
                      {mat.subject} · {mat.targetState}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-white">{mat.title}</p>
                    <p className="mt-1 text-xs text-slate-400 line-clamp-2">{mat.lawsIncluded}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
