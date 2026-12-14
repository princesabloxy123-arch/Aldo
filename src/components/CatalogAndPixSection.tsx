import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  KeyRound,
  Lock,
  Phone,
  QrCode,
  Upload,
  X,
} from 'lucide-react';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, formatCurrencyBRL, handleFirestoreError, OperationType } from '../lib/firebase';
import { downloadAsPdf, downloadAsWord } from '../lib/exporters';
import { SEED_MATERIALS } from '../data/initialCatalog';
import type {
  MaterialPayload,
  PaymentOrder,
  PlatformConfig,
  StudyMaterial,
  StudyPackage,
  UserEntitlement,
  UserProfile,
} from '../types';

interface CatalogAndPixSectionProps {
  packages: StudyPackage[];
  materials: StudyMaterial[];
  platformConfig: PlatformConfig;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  entitlements: UserEntitlement[];
  orders: PaymentOrder[];
  onRequireAuth: () => void;
  quickCheckoutMaterial?: StudyMaterial | null;
  onClearQuickCheckout?: () => void;
  onOpenPackageAnnouncement?: (pkg: StudyPackage) => void;
  onOpenMaterialAnnouncement?: (mat: StudyMaterial) => void;
}

export const CatalogAndPixSection: React.FC<CatalogAndPixSectionProps> = ({
  packages,
  materials,
  platformConfig,
  userProfile,
  isAdmin,
  entitlements,
  orders,
  onRequireAuth,
  quickCheckoutMaterial,
  onClearQuickCheckout,
  onOpenPackageAnnouncement,
  onOpenMaterialAnnouncement,
}) => {
  const [stateFilter, setStateFilter] = useState<'Todos' | 'AP' | 'Nacional'>('Todos');
  const [checkoutItem, setCheckoutItem] = useState<{
    type: 'package' | 'material';
    id: string;
    title: string;
    priceCents: number;
  } | null>(null);
  const [receiptFile, setReceiptFile] = useState<{ dataUrl: string; name: string } | null>(null);
  const [receiptNote, setReceiptNote] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderSuccessMsg, setOrderSuccessMsg] = useState<string | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [copiedPix, setCopiedPix] = useState(false);

  const [downloadTarget, setDownloadTarget] = useState<{
    material: StudyMaterial;
    format: 'pdf' | 'word';
  } | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [unlockedExternalUrl, setUnlockedExternalUrl] = useState<string | null>(null);

  function hasAccessToMaterial(mat: StudyMaterial): boolean {
    if (mat.isFree || isAdmin) return true;
    if (!userProfile) return false;
    const direct = entitlements.some((e) => e.itemId === mat.id);
    if (direct) return true;
    if (mat.packageId && entitlements.some((e) => e.itemId === mat.packageId)) {
      return true;
    }
    const viaPkg = packages.some(
      (pkg) =>
        (pkg.includedMaterialIds || []).includes(mat.id) &&
        entitlements.some((e) => e.itemId === pkg.id)
    );
    return viaPkg;
  }

  function getPackageMaterials(pkg: StudyPackage): StudyMaterial[] {
    const idSet = new Set(pkg.includedMaterialIds || []);
    return materials.filter((m) => m.active && (idSet.has(m.id) || m.packageId === pkg.id));
  }

  function hasPendingOrder(itemId: string): boolean {
    return orders.some((o) => o.itemId === itemId && o.status === 'pending');
  }

  function handleOpenCheckout(item: {
    type: 'package' | 'material';
    id: string;
    title: string;
    priceCents: number;
  }) {
    if (!userProfile) {
      onRequireAuth();
      return;
    }
    setOrderError(null);
    setOrderSuccessMsg(null);
    setReceiptFile(null);
    setReceiptNote('');
    setCheckoutItem(item);
  }

  function handleDownloadClick(mat: StudyMaterial, format: 'pdf' | 'word') {
    if (!mat.isFree && !userProfile) {
      onRequireAuth();
      return;
    }
    if (!hasAccessToMaterial(mat)) {
      handleOpenCheckout({
        type: 'material',
        id: mat.id,
        title: mat.title,
        priceCents: mat.priceCents,
      });
      return;
    }
    setPinInput('');
    setPinError(null);
    setUnlockedExternalUrl(null);
    setDownloadTarget({ material: mat, format });
  }

  useEffect(() => {
    if (!quickCheckoutMaterial) return;
    const mat = quickCheckoutMaterial;
    onClearQuickCheckout?.();
    if (!mat.isFree && !userProfile) {
      onRequireAuth();
      return;
    }
    if (mat.isFree || hasAccessToMaterial(mat)) {
      setPinInput('');
      setPinError(null);
      setDownloadTarget({ material: mat, format: 'pdf' });
      return;
    }
    setOrderError(null);
    setOrderSuccessMsg(null);
    setReceiptFile(null);
    setReceiptNote('');
    setCheckoutItem({
      type: 'material',
      id: mat.id,
      title: mat.title,
      priceCents: mat.priceCents,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quickCheckoutMaterial]);

  async function handleConfirmDownload(e: React.FormEvent) {
    e.preventDefault();
    if (!downloadTarget) return;
    const mat = downloadTarget.material;

    if (!mat.isFree && !isAdmin) {
      if (!userProfile) {
        setPinError('Faça login para baixar.');
        return;
      }
      const expectedPin = (userProfile.downloadPassword || '').trim().toUpperCase();
      if (!expectedPin || pinInput.trim().toUpperCase() !== expectedPin) {
        setPinError('Senha de download incorreta. Confira sua senha na Área do Aluno.');
        return;
      }
    }

    setDownloading(true);
    setPinError(null);
    setUnlockedExternalUrl(null);
    try {
      let markdown = '';
      let externalUrl = '';
      const seedFallback = SEED_MATERIALS.find((s) => s.id === mat.id);
      const userAuthorized = hasAccessToMaterial(mat);

      try {
        const snap = await getDoc(doc(db, 'materials', mat.id, 'protected', 'payload'));
        if (snap.exists()) {
          const payload = snap.data() as MaterialPayload;
          markdown = payload.contentMarkdown || '';
          externalUrl = (payload.externalFileUrl || '').trim();
        } else if (seedFallback && userAuthorized) {
          markdown = seedFallback.contentMarkdown;
        }
      } catch (err) {
        if (seedFallback && userAuthorized) {
          markdown = seedFallback.contentMarkdown;
        } else {
          handleFirestoreError(err, OperationType.GET, `materials/${mat.id}/protected/payload`);
        }
      }

      if (!markdown) {
        markdown =
          seedFallback?.contentMarkdown ||
          `# ${mat.title}\n\n## Concurso Indicado\n${mat.targetConcurso} (${mat.targetState})\n\n## Leis Abordadas\n${mat.lawsIncluded}\n\n${mat.summary}${externalUrl ? `\n\n## Link do Arquivo Anexo\n${externalUrl}` : ''}`;
      }

      if (downloadTarget.format === 'pdf') {
        downloadAsPdf(mat.title, markdown, userProfile?.name);
      } else {
        downloadAsWord(mat.title, markdown, userProfile?.name);
      }

      if (externalUrl) {
        setUnlockedExternalUrl(externalUrl);
      } else {
        setDownloadTarget(null);
      }
    } catch (err) {
      const msg = (err as Error).message || '';
      if (msg.trim().startsWith('{')) {
        setPinError(
          'Permissão pendente no banco de dados para este material. Peça ao Prof. Aldo para confirmar sua liberação ou verifique seu login Google.'
        );
      } else {
        setPinError(msg || 'Não foi possível gerar o download. Tente novamente.');
      }
    } finally {
      setDownloading(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4.5 * 1024 * 1024) {
      setOrderError('O comprovante deve ter no máximo 4,5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setReceiptFile({ dataUrl: reader.result, name: file.name });
        setOrderError(null);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmitOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!checkoutItem || !userProfile) return;
    if (!receiptFile) {
      setOrderError('Anexe a imagem ou PDF do comprovante Pix para enviar ao Prof. Aldo.');
      return;
    }

    setSubmittingOrder(true);
    setOrderError(null);
    try {
      const uploadRes = await fetch('/api/receipts/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataUrl: receiptFile.dataUrl,
          fileName: receiptFile.name,
        }),
      });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) throw new Error(uploadData.error || 'Falha ao enviar comprovante.');

      const orderId = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      try {
        await setDoc(doc(db, 'orders', orderId), {
          id: orderId,
          userId: userProfile.uid,
          userName: userProfile.name,
          userEmail: userProfile.email,
          userPhone: userProfile.phone || '',
          itemType: checkoutItem.type,
          itemId: checkoutItem.id,
          itemTitle: checkoutItem.title,
          amountCents: checkoutItem.priceCents,
          receiptUrl: uploadData.receiptUrl,
          receiptNote: receiptNote.trim().slice(0, 480),
          status: 'pending',
          adminNote: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `orders/${orderId}`);
      }

      setOrderSuccessMsg(
        'Comprovante enviado para o Prof. Aldo Maurício! Assim que ele confirmar no painel, o download será liberado com sua senha pessoal.'
      );
      setReceiptFile(null);
      setReceiptNote('');
    } catch (err) {
      setOrderError((err as Error).message);
    } finally {
      setSubmittingOrder(false);
    }
  }

  const filteredMaterials = materials.filter((m) => {
    if (!m.active) return false;
    if (stateFilter === 'Todos') return true;
    return m.targetState.toUpperCase().includes(stateFilter.toUpperCase());
  });

  return (
    <section id="materiais" className="py-10 bg-slate-950 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Packages Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wide text-amber-400">
              Pacotes de Preparação · Liberação via Pix do Prof. Aldo
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold text-white font-['Fraunces']">
              Pacotes por concurso e estado
            </h2>
            <p className="mt-2 text-sm text-slate-300 max-w-2xl">
              Escolha o pacote ideal para o seu edital. Ao adquirir via Pix e enviar o comprovante, o acesso aos PDFs, arquivos Word e aulas de sábado é liberado para a sua senha pessoal.
            </p>
          </div>
          <a
            href={`https://wa.me/${(() => {
              const d = (platformConfig.pixWhatsApp || '96981419718').replace(/\D/g, '');
              return d.length <= 11 ? `55${d || '96981419718'}` : d;
            })()}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
          >
            <Phone className="w-4 h-4" />
            Zap Prof. Aldo: (96) 98141-9718
          </a>
        </div>
        <div>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
            {packages
              .filter((p) => p.active)
              .map((pkg) => {
                const unlocked =
                  isAdmin || entitlements.some((e) => e.itemId === pkg.id);
                const pending = hasPendingOrder(pkg.id);
                const pkgMaterials = getPackageMaterials(pkg);

                return (
                  <div
                    key={pkg.id}
                    className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                        <span>Foco: {pkg.stateFocus}</span>
                        {pkg.includesSaturdayLive && (
                          <span className="font-medium text-amber-400">
                            Inclui Sábado ao Vivo
                          </span>
                        )}
                      </div>

                      <h3 className="mt-2 text-lg font-semibold text-white">
                        {onOpenPackageAnnouncement ? (
                          <button
                            type="button"
                            onClick={() => onOpenPackageAnnouncement(pkg)}
                            className="text-left hover:text-amber-300 transition-colors cursor-pointer"
                          >
                            {pkg.title}
                          </button>
                        ) : (
                          pkg.title
                        )}
                      </h3>
                      <p className="mt-1 text-xs font-medium text-slate-300">
                        {pkg.subtitle}
                      </p>

                      <div className="mt-4 pt-4 border-t border-slate-800">
                        <span className="text-3xl font-semibold text-white tabular-nums font-['Fraunces']">
                          {formatCurrencyBRL(pkg.priceCents)}
                        </span>
                        <span className="ml-1.5 text-xs text-slate-400">via Pix</span>
                      </div>

                      <p className="mt-3 text-xs text-slate-300 leading-relaxed">
                        {pkg.description}
                      </p>

                      <p className="mt-3 text-xs text-slate-200">
                        <strong className="text-white">Concursos indicados:</strong> {pkg.targetConcursos}
                      </p>

                      <p className="mt-2 text-xs text-slate-400 tabular-nums">
                        {pkgMaterials.length} apostilas incluídas (PDF + Word)
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-slate-800 space-y-2.5">
                      {unlocked ? (
                        <div className="space-y-2">
                          <div className="w-full py-2 px-3 text-center text-xs font-semibold text-emerald-200 bg-emerald-950/70 border border-emerald-700 rounded-lg">
                            Pacote Liberado · Baixe suas apostilas aqui:
                          </div>
                          {pkgMaterials.length > 0 ? (
                            <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                              {pkgMaterials.map((mat) => (
                                <div
                                  key={mat.id}
                                  className="p-2 bg-slate-950 border border-slate-800 rounded-lg flex items-center justify-between gap-2"
                                >
                                  <span className="text-[11px] font-medium text-slate-200 truncate">
                                    {mat.title}
                                  </span>
                                  <div className="flex items-center gap-1 shrink-0">
                                    {(mat.fileType === 'pdf' || mat.fileType === 'both') && (
                                      <button
                                        type="button"
                                        onClick={() => handleDownloadClick(mat, 'pdf')}
                                        className="px-2 py-1 text-[10px] font-bold bg-white text-slate-950 hover:bg-slate-200 rounded"
                                      >
                                        PDF
                                      </button>
                                    )}
                                    {(mat.fileType === 'word' || mat.fileType === 'both') && (
                                      <button
                                        type="button"
                                        onClick={() => handleDownloadClick(mat, 'word')}
                                        className="px-2 py-1 text-[10px] font-semibold bg-slate-800 text-white border border-slate-700 hover:bg-slate-700 rounded"
                                      >
                                        Word
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-[11px] text-slate-400 text-center">
                              Baixe os materiais individuais liberados abaixo.
                            </p>
                          )}
                        </div>
                      ) : pending ? (
                        <div className="w-full py-2.5 px-4 text-center text-xs font-medium text-amber-200 bg-amber-950/60 border border-amber-700 rounded-lg">
                          Comprovante enviado · Aguardando liberação do Prof. Aldo
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            handleOpenCheckout({
                              type: 'package',
                              id: pkg.id,
                              title: pkg.title,
                              priceCents: pkg.priceCents,
                            })
                          }
                          className="w-full py-2.5 px-4 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors"
                        >
                          Adquirir Pacote via Pix
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>

        {/* Individual PDFs / Word Materials */}
        <div className="mt-14 pt-12 border-t border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h3 className="text-xl sm:text-2xl font-semibold text-white font-['Fraunces']">
                Apostilas e PDFs por Disciplina e Edital
              </h3>
              <p className="mt-1 text-sm text-slate-300">
                Materiais separados para download em PDF ou Word mediante senha individual após aprovação do Pix.
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg self-start">
              {(['Todos', 'AP', 'Nacional'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStateFilter(tab)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    stateFilter === tab
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-200 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {tab === 'AP' ? 'Amapá / Macapá' : tab}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredMaterials.map((mat) => {
              const unlocked = hasAccessToMaterial(mat);
              const pending = hasPendingOrder(mat.id);

              return (
                <article
                  key={mat.id}
                  className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                      <span>
                        {mat.subject} · {mat.targetState} · Banca {mat.banca}
                      </span>
                      <span className="font-semibold text-amber-300 tabular-nums">
                        {mat.isFree ? 'Gratuito' : formatCurrencyBRL(mat.priceCents)}
                      </span>
                    </div>

                    <h4 className="mt-2 text-base font-semibold text-white">
                      {onOpenMaterialAnnouncement ? (
                        <button
                          type="button"
                          onClick={() => onOpenMaterialAnnouncement(mat)}
                          className="text-left hover:text-amber-300 transition-colors cursor-pointer"
                        >
                          {mat.title}
                        </button>
                      ) : (
                        mat.title
                      )}
                    </h4>

                    <p className="mt-1.5 text-xs font-medium text-amber-300">
                      Indicado para: {mat.targetConcurso}
                    </p>

                    <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                      {mat.summary}
                    </p>

                    <p className="mt-2 text-xs text-slate-400">
                      <strong className="text-slate-200">Leis no material:</strong> {mat.lawsIncluded}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs text-slate-300">
                      {unlocked ? (
                        <span className="text-emerald-400 font-medium">
                          {mat.isFree ? 'Amostra aberta' : 'Liberado para download'}
                        </span>
                      ) : pending ? (
                        <span className="text-amber-300 font-medium">
                          Pix em análise pelo Prof. Aldo
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-400">
                          <Lock className="w-3.5 h-3.5" />
                          Requer Pix + Senha de Download
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {(mat.fileType === 'pdf' || mat.fileType === 'both') && (
                        <button
                          type="button"
                          onClick={() => handleDownloadClick(mat, 'pdf')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                            unlocked
                              ? 'bg-white text-slate-950 hover:bg-slate-200'
                              : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                          }`}
                        >
                          <Download className="w-3.5 h-3.5" />
                          {unlocked ? 'Baixar PDF' : 'Pagar & Baixar PDF'}
                        </button>
                      )}

                      {(mat.fileType === 'word' || mat.fileType === 'both') && (
                        <button
                          type="button"
                          onClick={() => handleDownloadClick(mat, 'word')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Word
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>

      {/* Pix Checkout & Receipt Modal */}
      {checkoutItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 text-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800">
              <div>
                <p className="text-xs font-semibold text-amber-400">
                  Pagamento via Pix · Prof. Aldo Maurício
                </p>
                <h3 className="mt-1 text-lg font-semibold text-white">
                  {checkoutItem.title}
                </h3>
                <p className="mt-0.5 text-sm font-semibold text-amber-300 tabular-nums">
                  Valor: {formatCurrencyBRL(checkoutItem.priceCents)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutItem(null)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {orderSuccessMsg ? (
              <div className="mt-5 space-y-4">
                <div className="p-4 bg-emerald-950/60 border border-emerald-700 rounded-xl text-sm text-emerald-100">
                  {orderSuccessMsg}
                </div>
                <button
                  type="button"
                  onClick={() => setCheckoutItem(null)}
                  className="w-full py-2.5 text-sm font-semibold bg-amber-400 text-slate-950 rounded-lg"
                >
                  Voltar para os materiais
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitOrder} className="mt-5 space-y-4">
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <QrCode className="w-4 h-4 text-amber-400" />
                    <span>Dados do Pix do Prof. Aldo</span>
                  </div>

                  {platformConfig.pixEnabled && platformConfig.pixKey ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2">
                        <div className="min-w-0">
                          <p className="text-[11px] text-slate-400">Chave Pix</p>
                          <p className="text-xs font-mono font-semibold text-white truncate">
                            {platformConfig.pixKey}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard.writeText(platformConfig.pixKey);
                            setCopiedPix(true);
                            setTimeout(() => setCopiedPix(false), 2000);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-amber-400 text-slate-950 rounded-md shrink-0"
                        >
                          {copiedPix ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          {copiedPix ? 'Copiada' : 'Copiar'}
                        </button>
                      </div>
                      <p className="text-xs text-slate-300">
                        Favorecido: <strong className="text-white">{platformConfig.pixReceiverName}</strong>
                        {platformConfig.pixBank ? ` · Banco: ${platformConfig.pixBank}` : ''}
                      </p>
                    </div>
                  ) : (
                    <div className="p-3 bg-amber-950/50 border border-amber-800 rounded-lg text-xs text-amber-200">
                      O Prof. Aldo Maurício ainda está ativando a chave Pix oficial no Painel do Administrador. Você já pode deixar o pedido registrado ou enviar seu comprovante combinando diretamente com o professor.
                    </div>
                  )}

                  <p className="text-xs text-slate-300 leading-relaxed">
                    {platformConfig.pixInstructions}
                  </p>

                  <a
                    href={`https://wa.me/${(() => {
                      const d = (platformConfig.pixWhatsApp || '96981419718').replace(/\D/g, '');
                      return d.length <= 11 ? `55${d || '96981419718'}` : d;
                    })()}?text=${encodeURIComponent(
                      `Olá Prof. Aldo! Quero falar sobre o material "${checkoutItem.title}".`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-300 bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-700 rounded-lg transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    Enviar comprovante ou falar no Zap: (96) 98141-9718
                  </a>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-200 mb-1.5">
                    Anexar comprovante do Pix (Imagem ou PDF)
                  </label>
                  <label className="flex items-center justify-center gap-2 px-4 py-4 border border-dashed border-slate-700 rounded-xl bg-slate-950 hover:bg-slate-800 cursor-pointer text-xs text-slate-200">
                    <Upload className="w-4 h-4 text-amber-400" />
                    <span>
                      {receiptFile ? `Selecionado: ${receiptFile.name}` : 'Clique para enviar o comprovante'}
                    </span>
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-200 mb-1">
                    Observação ou WhatsApp para contato
                  </label>
                  <input
                    type="text"
                    value={receiptNote}
                    onChange={(e) => setReceiptNote(e.target.value)}
                    placeholder="Ex.: Pagamento feito às 14h, WhatsApp (96) 9xxxx-xxxx"
                    className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                {orderError && <p className="text-xs text-red-400">{orderError}</p>}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setCheckoutItem(null)}
                    className="px-4 py-2 text-xs font-medium text-slate-200 bg-slate-800 rounded-lg"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={submittingOrder}
                    className="px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg disabled:opacity-50"
                  >
                    {submittingOrder ? 'Enviando...' : 'Enviar Comprovante ao Prof. Aldo'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Personal Password Download Verification Modal */}
      {downloadTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 text-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2 text-white">
                <KeyRound className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-semibold">
                  Confirmar Senha para Baixar ({downloadTarget.format.toUpperCase()})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDownloadTarget(null)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="mt-2 text-xs text-slate-300">
              Material: <strong className="text-white">{downloadTarget.material.title}</strong>
            </p>

            <form onSubmit={handleConfirmDownload} className="mt-4 space-y-4">
              {!downloadTarget.material.isFree && !isAdmin ? (
                <div>
                  <label className="block text-xs font-medium text-slate-200 mb-1">
                    Digite sua senha pessoal de download
                  </label>
                  <input
                    type="text"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder="Ex.: ALDO-1234"
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-950 border border-slate-700 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  {userProfile && (
                    <p className="mt-1.5 text-[11px] text-slate-400">
                      Sua senha gerada no cadastro está disponível na Área do Aluno.
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-emerald-200 bg-emerald-950/60 border border-emerald-700 rounded-lg p-3">
                  {isAdmin
                    ? 'Acesso de Professor Administrador confirmado. Download liberado.'
                    : 'Amostra gratuita do Prof. Aldo Maurício pronta para download.'}
                </p>
              )}

              {pinError && <p className="text-xs text-red-400">{pinError}</p>}

              {unlockedExternalUrl && (
                <div className="p-3 bg-emerald-950/60 border border-emerald-700 rounded-xl space-y-2">
                  <p className="text-xs font-semibold text-emerald-200">
                    Arquivo anexado pelo Prof. Aldo liberado para você:
                  </p>
                  <a
                    href={unlockedExternalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-emerald-400 hover:bg-emerald-300 text-slate-950 rounded-lg"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Abrir Link Externo do Material
                  </a>
                </div>
              )}

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDownloadTarget(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-200 bg-slate-800 rounded-lg"
                >
                  {unlockedExternalUrl ? 'Fechar' : 'Cancelar'}
                </button>
                <button
                  type="submit"
                  disabled={downloading}
                  className="px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg disabled:opacity-50"
                >
                  {downloading ? 'Gerando arquivo...' : `Baixar ${downloadTarget.format.toUpperCase()}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
