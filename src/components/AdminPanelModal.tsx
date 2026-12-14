import React, { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Copy,
  Download,
  FilePlus2,
  FileText,
  KeyRound,
  PackageCheck,
  PackagePlus,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import {
  arrayUnion,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  db,
  formatCurrencyBRL,
  generateStudentDownloadPin,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { downloadAsPdf, downloadAsWord, downloadCertificatePdf } from '../lib/exporters';
import { SEED_MATERIALS } from '../data/initialCatalog';
import type {
  ConcursoItem,
  HonorCertificate,
  PaymentOrder,
  PlatformConfig,
  StudyMaterial,
  StudyPackage,
  UserEntitlement,
  UserProfile,
} from '../types';

interface AdminPanelModalProps {
  open: boolean;
  onClose: () => void;
  adminUid: string;
  adminToken: string | null;
  isFirebaseAdmin: boolean;
  platformConfig: PlatformConfig;
  packages: StudyPackage[];
  materials: StudyMaterial[];
  orders: PaymentOrder[];
  students: UserProfile[];
  entitlements: UserEntitlement[];
  certificates: HonorCertificate[];
  concursos?: ConcursoItem[];
  initialTab?: AdminTab;
  onEnterClassroom?: () => void;
  onConnectGoogleAdmin?: () => Promise<void>;
  onRequireAdminReauth?: () => void;
}

export type AdminTab =
  | 'ai'
  | 'add-pdf'
  | 'catalog'
  | 'pix'
  | 'students'
  | 'certificates'
  | 'saturday';

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  open,
  onClose,
  adminUid,
  adminToken,
  isFirebaseAdmin,
  platformConfig,
  packages,
  materials,
  orders,
  students,
  entitlements,
  certificates,
  concursos = [],
  initialTab,
  onEnterClassroom,
  onConnectGoogleAdmin,
  onRequireAdminReauth,
}) => {
  const [tab, setTab] = useState<AdminTab>(initialTab || 'ai');

  const [aiConcurso, setAiConcurso] = useState('Prefeitura de Macapá / Estado do Amapá');
  const [aiState, setAiState] = useState('AP');
  const [aiBanca, setAiBanca] = useState('FGV / IDIB');
  const [aiSubject, setAiSubject] = useState('Direito Administrativo e Legislação do Amapá');
  const [aiTopics, setAiTopics] = useState('Lei 14.133/2021, Atos Administrativos, Lei 0066/93-AP e Lei Orgânica de Macapá');
  const [aiGeneratedTitle, setAiGeneratedTitle] = useState('Apostila Direcionada Macapá/AP — Prof. Aldo Maurício');
  const [aiContent, setAiContent] = useState('');
  const [aiPriceReais, setAiPriceReais] = useState('29.90');
  const [aiPackageId, setAiPackageId] = useState(packages[0]?.id || 'pkg_amapa_essencial');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiPublishing, setAiPublishing] = useState(false);
  const [aiStatusMsg, setAiStatusMsg] = useState<string | null>(null);
  const [aiIsError, setAiIsError] = useState(false);

  // Manual / Edital Add PDF & Word State
  const [pdfTitle, setPdfTitle] = useState('');
  const [pdfSubject, setPdfSubject] = useState('Legislação e Conhecimentos Específicos');
  const [pdfConcurso, setPdfConcurso] = useState('');
  const [pdfState, setPdfState] = useState('AP');
  const [pdfBanca, setPdfBanca] = useState('FGV / Cebraspe / IDIB');
  const [pdfLaws, setPdfLaws] = useState('');
  const [pdfSummary, setPdfSummary] = useState('');
  const [pdfPriceReais, setPdfPriceReais] = useState('29.90');
  const [pdfFileType, setPdfFileType] = useState<'both' | 'pdf' | 'word'>('both');
  const [pdfPackageId, setPdfPackageId] = useState(packages[0]?.id || '');
  const [pdfExternalUrl, setPdfExternalUrl] = useState('');
  const [pdfContent, setPdfContent] = useState('');
  const [pdfSaving, setPdfSaving] = useState(false);
  const [pdfPullingEdital, setPdfPullingEdital] = useState(false);
  const [pdfMsg, setPdfMsg] = useState<string | null>(null);
  const [pdfIsError, setPdfIsError] = useState(false);

  const [pkgTitle, setPkgTitle] = useState('');
  const [pkgSubtitle, setPkgSubtitle] = useState('');
  const [pkgPriceReais, setPkgPriceReais] = useState('79.90');
  const [pkgStateFocus, setPkgStateFocus] = useState('AP');
  const [pkgConcursos, setPkgConcursos] = useState('');
  const [pkgDesc, setPkgDesc] = useState('');
  const [pkgSelectedMatIds, setPkgSelectedMatIds] = useState<string[]>([]);
  const [pkgSaving, setPkgSaving] = useState(false);
  const [pkgStatusMsg, setPkgStatusMsg] = useState<string | null>(null);
  const [pkgIsError, setPkgIsError] = useState(false);
  const [editingPkgId, setEditingPkgId] = useState<string | null>(null);
  const [editingPkgMatIds, setEditingPkgMatIds] = useState<string[]>([]);

  const [pixKey, setPixKey] = useState(platformConfig.pixKey);
  const [pixReceiverName, setPixReceiverName] = useState(platformConfig.pixReceiverName);
  const [pixBank, setPixBank] = useState(platformConfig.pixBank);
  const [pixWhatsApp, setPixWhatsApp] = useState(platformConfig.pixWhatsApp);
  const [pixEnabled, setPixEnabled] = useState(platformConfig.pixEnabled);
  const [pixInstructions, setPixInstructions] = useState(platformConfig.pixInstructions);
  const [pixSavedMsg, setPixSavedMsg] = useState<string | null>(null);

  const [satSchedule, setSatSchedule] = useState(platformConfig.saturdaySchedule);
  const [satTopic, setSatTopic] = useState(platformConfig.saturdayTopic);
  const [satActive, setSatActive] = useState(platformConfig.saturdayLiveActive);
  const [satSavedMsg, setSatSavedMsg] = useState<string | null>(null);

  const [certStudentUid, setCertStudentUid] = useState('');
  const [certConcurso, setCertConcurso] = useState('Preparatório Jurídico e Institucional — Macapá / AP');
  const [certExamDate, setCertExamDate] = useState('Pós-Prova 2026');
  const [certHours, setCertHours] = useState('60');
  const [certHonorNote, setCertHonorNote] = useState(
    'Honra ao mérito pela dedicação aos estudos das leis institucionais e governamentais com o Prof. Dr. Aldo Maurício.'
  );
  const [certMsg, setCertMsg] = useState<string | null>(null);
  const [certIssuing, setCertIssuing] = useState(false);

  const [studentSearch, setStudentSearch] = useState('');
  const [passwordDrafts, setPasswordDrafts] = useState<Record<string, string>>({});
  const [studentActionMsg, setStudentActionMsg] = useState<string | null>(null);
  const [studentActionIsError, setStudentActionIsError] = useState(false);
  const [pixActionMsg, setPixActionMsg] = useState<string | null>(null);
  const [pixActionIsError, setPixActionIsError] = useState(false);
  const [copiedStudentMsg, setCopiedStudentMsg] = useState(false);

  useEffect(() => {
    if (open && initialTab) {
      setTab(initialTab);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!certStudentUid && students.length > 0) {
      setCertStudentUid(students[0].uid);
    }
  }, [students, certStudentUid]);

  useEffect(() => {
    setPixKey(platformConfig.pixKey);
    setPixReceiverName(platformConfig.pixReceiverName);
    setPixBank(platformConfig.pixBank);
    setPixWhatsApp(platformConfig.pixWhatsApp);
    setPixEnabled(platformConfig.pixEnabled);
    setPixInstructions(platformConfig.pixInstructions);
    setSatSchedule(platformConfig.saturdaySchedule);
    setSatTopic(platformConfig.saturdayTopic);
    setSatActive(platformConfig.saturdayLiveActive);
  }, [platformConfig]);

  if (!open) return null;

  async function parseApiJson(res: Response): Promise<any> {
    const text = await res.text();
    try {
      return text ? JSON.parse(text) : {};
    } catch {
      return { error: text.slice(0, 180) || `Resposta inválida do servidor (HTTP ${res.status})` };
    }
  }

  async function syncMaterialIntoPackage(pkgId: string, matId: string) {
    if (!pkgId || !matId) return;
    const pkgRef = doc(db, 'packages', pkgId);
    const pkgSnap = await getDoc(pkgRef);
    if (!pkgSnap.exists()) {
      const seedPkg = packages.find((p) => p.id === pkgId);
      if (seedPkg) {
        const nextIds = Array.from(new Set([...(seedPkg.includedMaterialIds || []), matId])).slice(0, 50);
        await setDoc(pkgRef, {
          ...seedPkg,
          includedMaterialIds: nextIds,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      return;
    }
    const current = (pkgSnap.data()?.includedMaterialIds as string[] | undefined) || [];
    if (!current.includes(matId) && current.length < 50) {
      await updateDoc(pkgRef, {
        includedMaterialIds: arrayUnion(matId),
        updatedAt: serverTimestamp(),
      });
    }
  }

  async function ensureSeedMaterialInFirestore(matId: string) {
    const seedMat = SEED_MATERIALS.find((s) => s.id === matId);
    if (!seedMat) return;
    const matRef = doc(db, 'materials', seedMat.id);
    const matSnap = await getDoc(matRef);
    if (!matSnap.exists()) {
      const { contentMarkdown, ...meta } = seedMat;
      await setDoc(matRef, {
        ...meta,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'materials', seedMat.id, 'protected', 'payload'), {
        materialId: seedMat.id,
        contentMarkdown,
        externalFileUrl: '',
        updatedAt: serverTimestamp(),
      });
      return;
    }
    const payloadRef = doc(db, 'materials', seedMat.id, 'protected', 'payload');
    const payloadSnap = await getDoc(payloadRef);
    if (!payloadSnap.exists()) {
      await setDoc(payloadRef, {
        materialId: seedMat.id,
        contentMarkdown: seedMat.contentMarkdown,
        externalFileUrl: '',
        updatedAt: serverTimestamp(),
      });
    }
  }

  async function handleGenerateAiMaterial(e: React.FormEvent) {
    e.preventDefault();
    if (!aiConcurso.trim() || !aiSubject.trim()) {
      setAiIsError(true);
      setAiStatusMsg('Informe o Concurso / Edital Alvo e a Disciplina antes de gerar.');
      return;
    }
    setAiLoading(true);
    setAiIsError(false);
    setAiStatusMsg(null);
    try {
      const res = await fetch('/api/admin/generate-material', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {}),
        },
        body: JSON.stringify({
          concursoTitle: aiConcurso.trim(),
          state: aiState.trim() || 'AP',
          banca: aiBanca.trim() || 'FGV / Cebraspe / FCC',
          subject: aiSubject.trim(),
          topics: aiTopics.trim(),
          includeQuestions: true,
        }),
      });
      const data = await parseApiJson(res);
      if (res.status === 401) {
        setAiIsError(true);
        setAiStatusMsg(
          'Sua sessão de administrador expirou após atualização do servidor. Clique em "Reconectar Painel" ou faça login novamente.'
        );
        return;
      }
      if (!res.ok) throw new Error(data?.error || 'Erro ao gerar apostila pela IA.');
      if (!data?.contentMarkdown || !String(data.contentMarkdown).trim()) {
        throw new Error('A IA não retornou texto para a apostila. Tente detalhar mais os tópicos.');
      }
      setAiContent(String(data.contentMarkdown));
      setAiGeneratedTitle(
        String(data.title || `${aiSubject.trim()} — ${aiConcurso.trim()}`).slice(0, 180)
      );
      setAiIsError(false);
      setAiStatusMsg(
        'Apostila gerada com sucesso pela IA! Agora você pode baixar em PDF / Word ou publicar para os alunos.'
      );
    } catch (err) {
      setAiIsError(true);
      setAiStatusMsg(`Erro na geração IA: ${(err as Error).message}`);
    } finally {
      setAiLoading(false);
    }
  }

  async function handlePublishGeneratedMaterial() {
    if (!aiContent.trim()) return;
    if (!isFirebaseAdmin) {
      setAiIsError(true);
      setAiStatusMsg(
        'Conecte sua conta Google Admin no banner amarelo acima para salvar na loja (você já pode baixar o PDF e o Word aqui ao lado).'
      );
      return;
    }
    setAiPublishing(true);
    setAiIsError(false);
    const matId = `mat_${Date.now()}`;
    const priceCents = Math.max(
      0,
      Math.round(parseFloat((aiPriceReais || '0').replace(',', '.')) * 100) || 0
    );
    const safeTitle = (aiGeneratedTitle.trim() || `${aiSubject.trim()} — ${aiConcurso.trim()}`).slice(0, 180);
    const safeSubject = (aiSubject.trim() || 'Conhecimentos de Edital').slice(0, 100);
    const safeConcurso = (aiConcurso.trim() || 'Concursos Abertos AP & Nacional').slice(0, 180);
    const safeState = (aiState.trim() || 'AP').slice(0, 20);

    try {
      await setDoc(doc(db, 'materials', matId), {
        id: matId,
        title: safeTitle.length >= 2 ? safeTitle : 'Apostila Prof. Aldo Maurício',
        subject: safeSubject.length >= 2 ? safeSubject : 'Legislação',
        targetConcurso: safeConcurso.length >= 2 ? safeConcurso : 'Concursos AP',
        targetState: safeState.length >= 2 ? safeState : 'AP',
        banca: (aiBanca.trim() || 'Diversas Bancas').slice(0, 80),
        summary: `Material elaborado pelo Prof. Aldo Maurício para ${safeConcurso}. Conteúdo: ${aiTopics}`.slice(0, 950),
        lawsIncluded: (aiTopics.trim() || 'Conteúdo completo do edital').slice(0, 480),
        packageId: aiPackageId || '',
        priceCents,
        isFree: priceCents === 0,
        fileType: 'both',
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'materials', matId, 'protected', 'payload'), {
        materialId: matId,
        contentMarkdown: aiContent.slice(0, 118000),
        externalFileUrl: '',
        updatedAt: serverTimestamp(),
      });

      if (aiPackageId) {
        await syncMaterialIntoPackage(aiPackageId, matId);
      }

      setAiIsError(false);
      setAiStatusMsg(
        aiPackageId
          ? 'Apostila publicada na loja, vinculada ao pacote e pronta para download em PDF/Word!'
          : 'Material publicado na loja e pronto para liberação via Pix e download em PDF/Word!'
      );
    } catch (err) {
      setAiIsError(true);
      setAiStatusMsg(
        'Não foi possível salvar no catálogo. Verifique se a conta Google Admin está conectada.'
      );
      handleFirestoreError(err, OperationType.WRITE, `materials/${matId}`);
    } finally {
      setAiPublishing(false);
    }
  }

  async function handleCreatePackage(e: React.FormEvent) {
    e.preventDefault();
    if (!pkgTitle.trim()) return;
    if (!isFirebaseAdmin) {
      setPkgIsError(true);
      setPkgStatusMsg('Conecte a conta Google Admin no banner amarelo acima para criar pacotes.');
      return;
    }
    setPkgSaving(true);
    setPkgStatusMsg(null);
    setPkgIsError(false);
    const pkgId = `pkg_${Date.now()}`;
    const priceCents = Math.max(
      0,
      Math.round(parseFloat((pkgPriceReais || '0').replace(',', '.')) * 100) || 0
    );
    try {
      await setDoc(doc(db, 'packages', pkgId), {
        id: pkgId,
        title: pkgTitle.trim().slice(0, 160),
        subtitle: pkgSubtitle.trim().slice(0, 240),
        description: (pkgDesc.trim() || `Pacote direcionado para ${pkgConcursos}`).slice(0, 1450),
        priceCents,
        stateFocus: (pkgStateFocus.trim() || 'AP').slice(0, 20),
        targetConcursos: (pkgConcursos.trim() || 'Concursos Estaduais e Municipais').slice(0, 290),
        includedMaterialIds: pkgSelectedMatIds.slice(0, 50),
        includesSaturdayLive: true,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setPkgTitle('');
      setPkgSubtitle('');
      setPkgConcursos('');
      setPkgDesc('');
      setPkgSelectedMatIds([]);
      setPkgIsError(false);
      setPkgStatusMsg('Pacote criado e publicado na loja com sucesso!');
    } catch (err) {
      setPkgIsError(true);
      setPkgStatusMsg('Erro ao criar pacote no catálogo.');
      handleFirestoreError(err, OperationType.CREATE, `packages/${pkgId}`);
    } finally {
      setPkgSaving(false);
    }
  }

  async function handleSavePackageMaterials(pkg: StudyPackage) {
    if (!isFirebaseAdmin) {
      setPkgIsError(true);
      setPkgStatusMsg('Conecte o Google Admin acima para alterar os PDFs do pacote.');
      return;
    }
    setPkgSaving(true);
    setPkgStatusMsg(null);
    try {
      await updateDoc(doc(db, 'packages', pkg.id), {
        includedMaterialIds: editingPkgMatIds.slice(0, 50),
        updatedAt: serverTimestamp(),
      });
      setEditingPkgId(null);
      setPkgIsError(false);
      setPkgStatusMsg(`PDFs incluídos em "${pkg.title}" atualizados (${editingPkgMatIds.length} apostilas)!`);
    } catch (err) {
      setPkgIsError(true);
      setPkgStatusMsg('Erro ao atualizar as apostilas do pacote.');
      handleFirestoreError(err, OperationType.UPDATE, `packages/${pkg.id}`);
    } finally {
      setPkgSaving(false);
    }
  }

  async function handleSavePixConfig(e: React.FormEvent) {
    e.preventDefault();
    setPixSavedMsg(null);
    if (!isFirebaseAdmin) {
      setPixActionIsError(true);
      setPixActionMsg('Conecte a conta Google Admin acima para salvar a chave Pix.');
      return;
    }
    try {
      await setDoc(doc(db, 'platformConfig', 'settings'), {
        pixKey: pixKey.trim(),
        pixReceiverName: pixReceiverName.trim() || 'Prof. Aldo Maurício',
        pixBank: pixBank.trim(),
        pixWhatsApp: pixWhatsApp.trim(),
        pixEnabled,
        pixInstructions: pixInstructions.trim(),
        saturdayMeetUrl: '',
        saturdaySchedule: satSchedule.trim(),
        saturdayTopic: satTopic.trim(),
        saturdayLiveActive: satActive,
        updatedAt: serverTimestamp(),
      });
      setPixSavedMsg('Configuração do Pix do Prof. Aldo salva e ativa na plataforma!');
    } catch (err) {
      setPixActionIsError(true);
      setPixActionMsg('Erro ao salvar configuração do Pix.');
      handleFirestoreError(err, OperationType.WRITE, 'platformConfig/settings');
    }
  }

  async function handlePullEditalKnowledgeForPdf(selected?: ConcursoItem) {
    const concursoName = (selected?.title || pdfConcurso).trim();
    if (!concursoName) {
      setPdfIsError(true);
      setPdfMsg('Selecione um concurso ou informe o nome do edital primeiro.');
      return;
    }
    setPdfPullingEdital(true);
    setPdfIsError(false);
    setPdfMsg(null);
    if (selected) {
      setPdfConcurso(selected.title);
      setPdfState(selected.state || 'AP');
      setPdfLaws((selected.mainLaws || []).join(', '));
      setPdfTitle(`Apostila Completa: ${selected.title}`.slice(0, 140));
      setPdfSummary(selected.previewSummary || '');
    }
    try {
      const res = await fetch('/api/admin/generate-material', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {}),
        },
        body: JSON.stringify({
          concurso: concursoName,
          state: selected?.state || pdfState || 'AP',
          banca: pdfBanca || 'FGV / Cebraspe / FCC',
          subject: pdfSubject || 'Conhecimentos do Edital',
          topics: selected
            ? `${(selected.subjectsPreview || []).join(', ')}; Leis: ${(selected.mainLaws || []).join(', ')}`
            : pdfLaws || 'Conhecimentos gerais e específicos previstos no edital',
        }),
      });
      const data = await parseApiJson(res);
      if (res.status === 401) {
        setPdfIsError(true);
        setPdfMsg('Sessão de administrador expirada. Entre novamente no painel para usar a IA.');
        return;
      }
      if (!res.ok) throw new Error(data?.error || 'Erro ao puxar conhecimentos do edital.');
      if (!data?.contentMarkdown || !String(data.contentMarkdown).trim()) {
        throw new Error('A IA não retornou conteúdo para este edital. Tente novamente.');
      }
      if (data.title && !selected && !pdfTitle.trim()) {
        setPdfTitle(String(data.title).slice(0, 140));
      }
      setPdfContent(String(data.contentMarkdown));
      setPdfIsError(false);
      setPdfMsg('Conhecimentos do edital gerados pela IA! Baixe em PDF/Word ou clique em Publicar.');
    } catch (err) {
      setPdfIsError(true);
      setPdfMsg((err as Error).message);
    } finally {
      setPdfPullingEdital(false);
    }
  }

  async function handleAddManualPdfWord(e: React.FormEvent) {
    e.preventDefault();
    if (!pdfTitle.trim() || (!pdfContent.trim() && !pdfExternalUrl.trim())) {
      setPdfIsError(true);
      setPdfMsg('Informe o título e o texto preparado da apostila (ou link do arquivo).');
      return;
    }
    if (!isFirebaseAdmin) {
      setPdfIsError(true);
      setPdfMsg('Conecte a conta Google Admin no banner amarelo acima para publicar na plataforma.');
      return;
    }
    setPdfSaving(true);
    setPdfIsError(false);
    setPdfMsg(null);
    const matId = `mat_${Date.now()}`;
    const priceCents = Math.max(
      0,
      Math.round(parseFloat((pdfPriceReais || '0').replace(',', '.')) * 100) || 0
    );
    const safeTitle = pdfTitle.trim().slice(0, 180);
    const safeSubject = (pdfSubject.trim() || 'Conhecimentos de Edital').slice(0, 100);
    const safeConcurso = (pdfConcurso.trim() || 'Concursos Abertos (AP & Brasil)').slice(0, 180);
    const safeState = (pdfState.trim() || 'AP').slice(0, 20);
    try {
      await setDoc(doc(db, 'materials', matId), {
        id: matId,
        title: safeTitle.length >= 2 ? safeTitle : 'Apostila Prof. Aldo',
        subject: safeSubject.length >= 2 ? safeSubject : 'Edital',
        targetConcurso: safeConcurso.length >= 2 ? safeConcurso : 'Concursos AP',
        targetState: safeState.length >= 2 ? safeState : 'AP',
        banca: (pdfBanca.trim() || 'Diversas Bancas').slice(0, 80),
        summary: (pdfSummary.trim() || `Apostila preparada pelo Prof. Dr. Aldo Maurício para ${pdfConcurso || pdfTitle}.`).slice(0, 950),
        lawsIncluded: (pdfLaws.trim() || 'Conteúdo conforme edital').slice(0, 480),
        packageId: pdfPackageId || '',
        priceCents,
        isFree: priceCents === 0,
        fileType: pdfFileType,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'materials', matId, 'protected', 'payload'), {
        materialId: matId,
        contentMarkdown: (pdfContent.trim() || `# ${pdfTitle.trim()}\n\nMaterial disponível no link anexo: ${pdfExternalUrl.trim()}`).slice(0, 118000),
        externalFileUrl: pdfExternalUrl.trim().slice(0, 500),
        updatedAt: serverTimestamp(),
      });

      if (pdfPackageId) {
        await syncMaterialIntoPackage(pdfPackageId, matId);
      }

      setPdfTitle('');
      setPdfConcurso('');
      setPdfLaws('');
      setPdfSummary('');
      setPdfExternalUrl('');
      setPdfContent('');
      setPdfIsError(false);
      setPdfMsg('PDF / Word adicionado e vinculado! Já está visível para compra e download.');
    } catch (err) {
      setPdfIsError(true);
      setPdfMsg('Erro ao publicar apostila no catálogo.');
      handleFirestoreError(err, OperationType.WRITE, `materials/${matId}`);
    } finally {
      setPdfSaving(false);
    }
  }

  async function handleSyncReadySeedMaterials() {
    if (!isFirebaseAdmin) {
      setPdfIsError(true);
      setPdfMsg('Conecte a conta Google Admin no banner amarelo acima para publicar os 10 PDFs.');
      return;
    }
    setPdfSaving(true);
    setPdfIsError(false);
    setPdfMsg(null);
    let added = 0;
    try {
      for (const mat of SEED_MATERIALS) {
        const ref = doc(db, 'materials', mat.id);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          const { contentMarkdown, ...meta } = mat;
          await setDoc(ref, {
            ...meta,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await setDoc(doc(db, 'materials', mat.id, 'protected', 'payload'), {
            materialId: mat.id,
            contentMarkdown,
            externalFileUrl: '',
            updatedAt: serverTimestamp(),
          });
          added++;
        }
      }
      setPdfMsg(
        added > 0
          ? `${added} novos PDFs/Words preparados de editais foram publicados na página e no flutuante!`
          : 'Todos os 10 PDFs/Words prontos de editais já estão publicados no catálogo!'
      );
    } catch (err) {
      setPdfIsError(true);
      setPdfMsg('Erro ao sincronizar PDFs prontos.');
      handleFirestoreError(err, OperationType.WRITE, 'materials');
    } finally {
      setPdfSaving(false);
    }
  }

  async function handleOrderDecision(order: PaymentOrder, decision: 'approved' | 'rejected') {
    if (!isFirebaseAdmin) {
      setPixActionIsError(true);
      setPixActionMsg('Conecte a conta Google Admin no banner amarelo acima para aprovar ou recusar comprovantes.');
      return;
    }
    setPixActionMsg(null);
    setPixActionIsError(false);
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        status: decision,
        adminNote:
          decision === 'approved'
            ? 'Pagamento confirmado pelo Prof. Aldo Maurício.'
            : 'Comprovante não confirmado. Reenvie ou chame o Prof. Aldo.',
        updatedAt: serverTimestamp(),
      });

      if (decision === 'approved') {
        const entId = `${order.userId}_${order.itemId}`;
        await setDoc(doc(db, 'entitlements', entId), {
          id: entId,
          userId: order.userId,
          itemType: order.itemType,
          itemId: order.itemId,
          orderId: order.id,
          grantedBy: adminUid,
          createdAt: serverTimestamp(),
        });

        if (order.itemType === 'material') {
          await ensureSeedMaterialInFirestore(order.itemId);
        }

        if (order.itemType === 'package') {
          const pkg = packages.find((p) => p.id === order.itemId);
          const linkedMatIds = Array.from(
            new Set([
              ...(pkg?.includedMaterialIds || []),
              ...materials.filter((m) => m.packageId === order.itemId).map((m) => m.id),
            ])
          );
          for (const matId of linkedMatIds) {
            const mEntId = `${order.userId}_${matId}`;
            await setDoc(doc(db, 'entitlements', mEntId), {
              id: mEntId,
              userId: order.userId,
              itemType: 'material',
              itemId: matId,
              orderId: order.id,
              grantedBy: adminUid,
              createdAt: serverTimestamp(),
            });
            await ensureSeedMaterialInFirestore(matId);
          }
          if (pkg?.includesSaturdayLive) {
            await updateDoc(doc(db, 'users', order.userId), {
              saturdayAccess: true,
              updatedAt: serverTimestamp(),
            });
          }
          setPixActionMsg(
            `Pacote "${order.itemTitle}" aprovado e ${linkedMatIds.length} apostila(s) liberada(s) para ${order.userName}!`
          );
        } else {
          setPixActionMsg(`Material "${order.itemTitle}" liberado para ${order.userName}!`);
        }
      }
    } catch (err) {
      setPixActionIsError(true);
      setPixActionMsg('Erro ao processar pedido Pix no banco de dados.');
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
    }
  }

  async function handleGrantMaterialToStudent(student: UserProfile, materialId: string) {
    if (!isFirebaseAdmin) {
      setStudentActionIsError(true);
      setStudentActionMsg('Conecte a conta Google Admin acima para liberar apostilas para alunos.');
      return;
    }
    const entId = `${student.uid}_${materialId}`;
    const mat = materials.find((m) => m.id === materialId);
    setStudentActionIsError(false);
    try {
      await ensureSeedMaterialInFirestore(materialId);
      await setDoc(doc(db, 'entitlements', entId), {
        id: entId,
        userId: student.uid,
        itemType: 'material',
        itemId: materialId,
        orderId: 'manual_admin_release',
        grantedBy: adminUid,
        createdAt: serverTimestamp(),
      });
      setStudentActionMsg(
        `Material "${mat?.title || materialId}" liberado para ${student.name} (Senha: ${student.downloadPassword}).`
      );
    } catch (err) {
      setStudentActionIsError(true);
      setStudentActionMsg('Erro ao liberar material para o aluno.');
      handleFirestoreError(err, OperationType.CREATE, `entitlements/${entId}`);
    }
  }

  async function handleGrantPackageToStudent(student: UserProfile, packageId: string) {
    if (!isFirebaseAdmin) {
      setStudentActionIsError(true);
      setStudentActionMsg('Conecte a conta Google Admin acima para liberar pacotes para alunos.');
      return;
    }
    const pkg = packages.find((p) => p.id === packageId);
    if (!pkg) return;
    const pkgEntId = `${student.uid}_${pkg.id}`;
    setStudentActionIsError(false);
    try {
      // Ensure package document exists in Firestore with all linked materials
      const allMatIds = Array.from(
        new Set([
          ...(pkg.includedMaterialIds || []),
          ...materials.filter((m) => m.packageId === pkg.id).map((m) => m.id),
        ])
      );
      const pkgRef = doc(db, 'packages', pkg.id);
      const pkgSnap = await getDoc(pkgRef);
      if (!pkgSnap.exists()) {
        await setDoc(pkgRef, {
          ...pkg,
          includedMaterialIds: allMatIds.slice(0, 50),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await setDoc(doc(db, 'entitlements', pkgEntId), {
        id: pkgEntId,
        userId: student.uid,
        itemType: 'package',
        itemId: pkg.id,
        orderId: 'manual_admin_package_release',
        grantedBy: adminUid,
        createdAt: serverTimestamp(),
      });

      for (const matId of allMatIds) {
        await ensureSeedMaterialInFirestore(matId);
        const matEntId = `${student.uid}_${matId}`;
        await setDoc(doc(db, 'entitlements', matEntId), {
          id: matEntId,
          userId: student.uid,
          itemType: 'material',
          itemId: matId,
          orderId: 'manual_admin_package_release',
          grantedBy: adminUid,
          createdAt: serverTimestamp(),
        });
      }

      if (pkg.includesSaturdayLive && !student.saturdayAccess) {
        await updateDoc(doc(db, 'users', student.uid), {
          saturdayAccess: true,
          updatedAt: serverTimestamp(),
        });
      }

      setStudentActionMsg(
        `Pacote "${pkg.title}" (+${allMatIds.length} apostilas PDF/Word${pkg.includesSaturdayLive ? ' e Sala ao Vivo' : ''}) liberado para ${student.name}! Senha de download do aluno: ${student.downloadPassword}`
      );
    } catch (err) {
      setStudentActionIsError(true);
      setStudentActionMsg('Erro ao liberar pacote para o aluno. Tente novamente.');
      handleFirestoreError(err, OperationType.CREATE, `entitlements/${pkgEntId}`);
    }
  }

  async function handleRevokeEntitlement(entId: string, label: string) {
    if (!isFirebaseAdmin) {
      setStudentActionIsError(true);
      setStudentActionMsg('Conecte a conta Google Admin acima para gerenciar liberações.');
      return;
    }
    setStudentActionIsError(false);
    try {
      await deleteDoc(doc(db, 'entitlements', entId));
      setStudentActionMsg(`Liberação de "${label}" removida.`);
    } catch (err) {
      setStudentActionIsError(true);
      setStudentActionMsg('Erro ao remover liberação.');
      handleFirestoreError(err, OperationType.DELETE, `entitlements/${entId}`);
    }
  }

  async function handleUpdateStudentPassword(student: UserProfile, customPassword?: string) {
    if (!isFirebaseAdmin) {
      setStudentActionIsError(true);
      setStudentActionMsg('Conecte a conta Google Admin acima para salvar a senha do aluno.');
      return;
    }
    const nextPassword = (
      customPassword ??
      passwordDrafts[student.uid] ??
      generateStudentDownloadPin()
    )
      .trim()
      .slice(0, 32);

    if (nextPassword.length < 4) {
      setStudentActionIsError(true);
      setStudentActionMsg('A senha do usuário deve ter no mínimo 4 caracteres.');
      return;
    }

    setStudentActionIsError(false);
    try {
      await updateDoc(doc(db, 'users', student.uid), {
        downloadPassword: nextPassword,
        updatedAt: serverTimestamp(),
      });
      setPasswordDrafts((prev) => ({ ...prev, [student.uid]: nextPassword }));
      setStudentActionMsg(
        `Nova senha "${nextPassword}" gerada e salva para ${student.name} (${student.email}).`
      );
    } catch (err) {
      setStudentActionIsError(true);
      setStudentActionMsg('Erro ao atualizar senha do aluno.');
      handleFirestoreError(err, OperationType.UPDATE, `users/${student.uid}`);
    }
  }

  async function handleToggleSaturdayAccess(student: UserProfile) {
    try {
      await updateDoc(doc(db, 'users', student.uid), {
        saturdayAccess: !student.saturdayAccess,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${student.uid}`);
    }
  }

  async function handleSaveSaturdayConfig(e: React.FormEvent) {
    e.preventDefault();
    setSatSavedMsg(null);
    try {
      await setDoc(doc(db, 'platformConfig', 'settings'), {
        pixKey: pixKey.trim(),
        pixReceiverName: pixReceiverName.trim() || 'Prof. Aldo Maurício',
        pixBank: pixBank.trim(),
        pixWhatsApp: pixWhatsApp.trim(),
        pixEnabled,
        pixInstructions: pixInstructions.trim(),
        saturdayMeetUrl: '',
        saturdaySchedule: satSchedule.trim(),
        saturdayTopic: satTopic.trim(),
        saturdayLiveActive: satActive,
        updatedAt: serverTimestamp(),
      });
      setSatSavedMsg('Configurações da Sala dos Alunos salvas!');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'platformConfig/settings');
    }
  }

  async function issueCertificateForStudent(student: UserProfile) {
    const certId = `cert_${student.uid.slice(0, 12)}_${Date.now()}`;
    const code = `HONRA-${Math.floor(100000 + Math.random() * 899999)}`;
    const hoursInt = Math.max(1, Math.min(2000, parseInt(certHours, 10) || 60));
    await setDoc(doc(db, 'certificates', certId), {
      id: certId,
      userId: student.uid,
      studentName: student.name,
      studentEmail: student.email,
      concursoTitle: certConcurso.trim() || student.targetConcurso || 'Concurso Público AP / Nacional',
      examDate: certExamDate.trim() || 'Pós-Prova 2026',
      studyHours: hoursInt,
      honorNote:
        certHonorNote.trim() ||
        'Certificado de Honraria pela conclusão da preparação com o Prof. Dr. Aldo Maurício.',
      verificationCode: code,
      issuedBy: adminUid,
      createdAt: serverTimestamp(),
    });
  }

  async function handleIssueSingleCertificate(e: React.FormEvent) {
    e.preventDefault();
    const target = students.find((s) => s.uid === certStudentUid);
    if (!target) return;
    setCertIssuing(true);
    setCertMsg(null);
    try {
      await issueCertificateForStudent(target);
      setCertMsg(`Certificado de Honraria emitido para ${target.name}!`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'certificates');
    } finally {
      setCertIssuing(false);
    }
  }

  async function handleIssueAllCertificates() {
    if (students.length === 0) return;
    setCertIssuing(true);
    setCertMsg(null);
    try {
      let count = 0;
      for (const st of students) {
        await issueCertificateForStudent(st);
        count++;
      }
      setCertMsg(`${count} Certificados de Honraria emitidos para os alunos cadastrados!`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'certificates');
    } finally {
      setCertIssuing(false);
    }
  }

  const inputClass =
    'w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="bg-slate-900 border border-slate-700 text-white rounded-2xl max-w-6xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Top Bar */}
        <div className="px-6 py-4 bg-slate-950 border-b border-slate-800 text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/src/assets/images/aldo_professor_avatar_1797111090922.jpg"
              alt="Prof. Aldo Maurício"
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-lg object-cover border border-amber-400"
            />
            <div>
              <h2 className="text-base font-semibold text-white">
                Painel do Administrador · Professor e Mestre Aldo Maurício
              </h2>
              <p className="text-xs text-slate-300">
                Gerador IA Word/PDF, Pacotes de Preço, Acionamento Pix e Liberação de Alunos
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-300 hover:text-white rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-6 py-3 bg-slate-950/60 border-b border-slate-800 flex flex-wrap gap-1.5">
          {[
            { id: 'add-pdf', label: 'Adicionar PDF & Word', icon: FilePlus2 },
            { id: 'ai', label: 'Gerador IA (Word & PDF)', icon: Sparkles },
            { id: 'catalog', label: 'Pacotes & PDFs', icon: PackagePlus },
            { id: 'pix', label: `Pix & Comprovantes (${orders.filter((o) => o.status === 'pending').length})`, icon: QrCode },
            { id: 'students', label: `Alunos & Liberação (${students.length})`, icon: Users },
            { id: 'certificates', label: `Certificados de Honraria (${certificates.length})`, icon: Award },
            { id: 'saturday', label: 'Sala dos Alunos (Ao Vivo)', icon: Video },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as AdminTab)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-amber-400 text-slate-950 font-semibold'
                    : 'bg-slate-900 text-slate-200 border border-slate-700 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {!isFirebaseAdmin && (
            <div className="p-4 bg-amber-950/60 border border-amber-500/60 rounded-xl flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <p className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  Conecte a conta Google do Administrador para sincronizar alunos e pacotes na nuvem
                </p>
                <p className="text-xs text-slate-200">
                  Acesso por usuário e senha verificado. Para listar alunos cadastrados, gerar senhas e liberar pacotes no banco da nuvem, conecte a conta Google autorizada.
                </p>
              </div>
              {onConnectGoogleAdmin && (
                <button
                  type="button"
                  onClick={() => void onConnectGoogleAdmin()}
                  className="px-4 py-2 text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg whitespace-nowrap shrink-0"
                >
                  Conectar Google Admin
                </button>
              )}
            </div>
          )}
          {tab === 'add-pdf' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form onSubmit={handleAddManualPdfWord} className="space-y-3.5 bg-slate-950 p-5 rounded-xl border border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FilePlus2 className="w-5 h-5 text-emerald-400" />
                    <h3 className="text-base font-semibold text-white">
                      Adicionar PDF ou Word para Venda
                    </h3>
                  </div>
                  <button
                    type="button"
                    disabled={pdfSaving}
                    onClick={() => void handleSyncReadySeedMaterials()}
                    className="px-3 py-1.5 text-[11px] font-bold bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border border-emerald-700 rounded-lg"
                  >
                    Publicar 10 PDFs Prontos de Editais
                  </button>
                </div>

                {concursos.length > 0 && (
                  <div className="p-3 bg-slate-900 border border-emerald-800/60 rounded-xl space-y-2">
                    <label className="block text-[11px] font-semibold text-emerald-300">
                      Puxar automaticamente do Edital PCI Aberto:
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          const found = concursos.find((c) => c.id === e.target.value);
                          if (found) {
                            setPdfConcurso(found.title);
                            setPdfState(found.state || 'AP');
                            setPdfLaws(found.mainLaws.join(', '));
                            setPdfTitle(`Apostila Direcionada: ${found.title}`.slice(0, 140));
                            setPdfSummary(found.previewSummary);
                          }
                        }}
                        className="flex-1 min-w-[180px] px-2.5 py-1.5 text-xs bg-slate-950 border border-slate-700 rounded-lg text-white"
                      >
                        <option value="">Selecionar concurso aberto do PCI...</option>
                        {concursos.map((c) => (
                          <option key={c.id} value={c.id}>
                            [{c.state}] {c.title}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={pdfPullingEdital || !pdfConcurso.trim()}
                        onClick={() =>
                          void handlePullEditalKnowledgeForPdf(
                            concursos.find((c) => c.title === pdfConcurso)
                          )
                        }
                        className="px-3 py-1.5 text-xs font-bold bg-emerald-400 hover:bg-emerald-300 text-slate-950 rounded-lg disabled:opacity-40 whitespace-nowrap"
                      >
                        {pdfPullingEdital ? 'Puxando edital...' : 'Puxar Conhecimentos (IA)'}
                      </button>
                    </div>
                  </div>
                )}

                <input
                  type="text"
                  required
                  value={pdfTitle}
                  onChange={(e) => setPdfTitle(e.target.value)}
                  placeholder="Título do PDF / Word (ex.: UNIFAP Legislação & Conhecimentos)"
                  className={inputClass}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={pdfConcurso}
                    onChange={(e) => setPdfConcurso(e.target.value)}
                    placeholder="Concurso Alvo (ex.: Prefeitura de Macapá)"
                    className={inputClass}
                  />
                  <input
                    type="text"
                    value={pdfSubject}
                    onChange={(e) => setPdfSubject(e.target.value)}
                    placeholder="Disciplina / Matéria"
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    value={pdfState}
                    onChange={(e) => setPdfState(e.target.value)}
                    placeholder="UF (AP)"
                    className={inputClass}
                  />
                  <input
                    type="text"
                    value={pdfBanca}
                    onChange={(e) => setPdfBanca(e.target.value)}
                    placeholder="Banca"
                    className={inputClass}
                  />
                  <input
                    type="text"
                    value={pdfPriceReais}
                    onChange={(e) => setPdfPriceReais(e.target.value)}
                    placeholder="Preço R$ (ex: 29.90)"
                    className={`${inputClass} tabular-nums`}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={pdfFileType}
                    onChange={(e) => setPdfFileType(e.target.value as 'both' | 'pdf' | 'word')}
                    className={inputClass}
                  >
                    <option value="both">Disponibilizar em PDF e Word (.doc)</option>
                    <option value="pdf">Somente PDF</option>
                    <option value="word">Somente Word (.doc)</option>
                  </select>
                  <select
                    value={pdfPackageId}
                    onChange={(e) => setPdfPackageId(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Venda avulsa (ou vincular a pacote)</option>
                    {packages.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>

                <input
                  type="text"
                  value={pdfLaws}
                  onChange={(e) => setPdfLaws(e.target.value)}
                  placeholder="Principais Leis / Tópicos do Edital"
                  className={inputClass}
                />

                <input
                  type="url"
                  value={pdfExternalUrl}
                  onChange={(e) => setPdfExternalUrl(e.target.value)}
                  placeholder="Link opcional de arquivo PDF/Word externo (Google Drive, etc.)"
                  className={inputClass}
                />

                <div className="space-y-2">
                  {pdfContent.trim() && (
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-slate-800 rounded-lg px-3 py-2">
                      <span className="text-[11px] font-semibold text-emerald-300">
                        Conteúdo pronto para baixar:
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            downloadAsPdf(
                              pdfTitle.trim() || pdfConcurso.trim() || 'Apostila Prof. Aldo',
                              pdfContent,
                              'Prof. Aldo Maurício'
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-white text-slate-950 rounded-md hover:bg-slate-200"
                        >
                          <Download className="w-3 h-3" />
                          Baixar PDF
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            downloadAsWord(
                              pdfTitle.trim() || pdfConcurso.trim() || 'Apostila Prof. Aldo',
                              pdfContent,
                              'Prof. Aldo Maurício'
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-slate-800 text-white border border-slate-700 rounded-md hover:bg-slate-700"
                        >
                          <FileText className="w-3 h-3" />
                          Baixar Word
                        </button>
                      </div>
                    </div>
                  )}
                  <textarea
                    rows={6}
                    value={pdfContent}
                    onChange={(e) => setPdfContent(e.target.value)}
                    placeholder="Texto preparado que vai cair na prova (pode digitar, colar ou clicar em 'Puxar Conhecimentos')..."
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-700 rounded-lg bg-slate-900 text-slate-100 placeholder:text-slate-500"
                  />
                </div>

                {pdfMsg && (
                  <div
                    className={`text-xs font-semibold rounded-lg p-2.5 border flex flex-wrap items-center justify-between gap-2 ${
                      pdfIsError
                        ? 'text-red-200 bg-red-950/60 border-red-700'
                        : 'text-emerald-300 bg-emerald-950/60 border-emerald-700'
                    }`}
                  >
                    <span>{pdfMsg}</span>
                    {pdfIsError && onRequireAdminReauth && pdfMsg.includes('Sessão') && (
                      <button
                        type="button"
                        onClick={onRequireAdminReauth}
                        className="px-2.5 py-1 text-[11px] font-bold bg-amber-400 text-slate-950 rounded-md"
                      >
                        Reconectar Painel
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={pdfSaving}
                  className="w-full py-2.5 px-4 text-xs font-bold bg-emerald-400 hover:bg-emerald-300 text-slate-950 rounded-lg disabled:opacity-40"
                >
                  {pdfSaving
                    ? 'Publicando...'
                    : 'Publicar PDF / Word para Venda (Página + Flutuante)'}
                </button>
              </form>

              <div className="space-y-3">
                <h3 className="text-base font-semibold text-white">
                  PDFs e Words Publicados na Página e no Flutuante ({materials.length})
                </h3>
                <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1">
                  {materials.map((m) => (
                    <div
                      key={m.id}
                      className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">{m.title}</p>
                        <p className="text-[11px] text-emerald-300 truncate">
                          {m.targetState} · {m.fileType === 'both' ? 'PDF & Word' : m.fileType.toUpperCase()} ·{' '}
                          {m.isFree ? 'Gratuito' : formatCurrencyBRL(m.priceCents)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void updateDoc(doc(db, 'materials', m.id), {
                            active: !m.active,
                            updatedAt: serverTimestamp(),
                          })
                        }
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-md shrink-0 ${
                          m.active
                            ? 'bg-emerald-900/70 text-emerald-200'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {m.active ? 'Ativo' : 'Oculto'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          {tab === 'ai' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form onSubmit={handleGenerateAiMaterial} className="space-y-4">
                <h3 className="text-base font-semibold text-white">
                  Gerar Apostila Completa por Concurso/Edital
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Concurso / Edital Alvo
                    </label>
                    <input
                      type="text"
                      value={aiConcurso}
                      onChange={(e) => setAiConcurso(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Estado / UF
                    </label>
                    <input
                      type="text"
                      value={aiState}
                      onChange={(e) => setAiState(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Disciplina
                    </label>
                    <input
                      type="text"
                      value={aiSubject}
                      onChange={(e) => setAiSubject(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Banca Examinadora
                    </label>
                    <input
                      type="text"
                      value={aiBanca}
                      onChange={(e) => setAiBanca(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Leis e Tópicos do Edital
                  </label>
                  <textarea
                    rows={3}
                    value={aiTopics}
                    onChange={(e) => setAiTopics(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <button
                  type="submit"
                  disabled={aiLoading}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  {aiLoading ? 'Gerando apostila com IA...' : 'Gerar Conteúdo Pronto (Word / PDF)'}
                </button>
              </form>

              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-white">
                    Prévia Editável & Publicação
                  </h3>
                  {aiContent && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          downloadAsPdf(
                            aiGeneratedTitle.trim() || `${aiSubject} — ${aiConcurso}`,
                            aiContent,
                            'Prof. Aldo Maurício'
                          )
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-white text-slate-950 rounded-lg hover:bg-slate-200"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Baixar PDF
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadAsWord(
                            aiGeneratedTitle.trim() || `${aiSubject} — ${aiConcurso}`,
                            aiContent,
                            'Prof. Aldo Maurício'
                          )
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-slate-800 text-white border border-slate-700 rounded-lg hover:bg-slate-700"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Baixar Word (.doc)
                      </button>
                    </div>
                  )}
                </div>

                <input
                  type="text"
                  value={aiGeneratedTitle}
                  onChange={(e) => setAiGeneratedTitle(e.target.value)}
                  placeholder="Título da Apostila"
                  className={inputClass}
                />

                <textarea
                  rows={10}
                  value={aiContent}
                  onChange={(e) => setAiContent(e.target.value)}
                  placeholder="O conteúdo gerado pela IA aparecerá aqui para revisão e publicação..."
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-700 rounded-lg bg-slate-950 text-slate-100 placeholder:text-slate-500"
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Preço avulso (R$)
                    </label>
                    <input
                      type="text"
                      value={aiPriceReais}
                      onChange={(e) => setAiPriceReais(e.target.value)}
                      className={`${inputClass} tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Vincular ao Pacote
                    </label>
                    <select
                      value={aiPackageId}
                      onChange={(e) => setAiPackageId(e.target.value)}
                      className={inputClass}
                    >
                      <option value="">Sem vínculo</option>
                      {packages.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    disabled={!aiContent.trim() || aiPublishing}
                    onClick={() => void handlePublishGeneratedMaterial()}
                    className="py-2.5 px-4 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg disabled:opacity-40"
                  >
                    {aiPublishing ? 'Publicando...' : 'Publicar na Plataforma'}
                  </button>
                </div>

                {aiStatusMsg && (
                  <div
                    className={`text-xs font-medium p-3 rounded-lg border flex flex-wrap items-center justify-between gap-2 ${
                      aiIsError
                        ? 'text-red-200 bg-red-950/60 border-red-700'
                        : 'text-emerald-200 bg-emerald-950/50 border-emerald-700/70'
                    }`}
                  >
                    <span>{aiStatusMsg}</span>
                    {aiIsError && onRequireAdminReauth && aiStatusMsg.includes('sessão') && (
                      <button
                        type="button"
                        onClick={onRequireAdminReauth}
                        className="px-2.5 py-1 text-[11px] font-bold bg-amber-400 text-slate-950 rounded-md shrink-0"
                      >
                        Reconectar Painel
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'catalog' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form onSubmit={handleCreatePackage} className="space-y-3 bg-slate-950 p-5 rounded-xl border border-slate-800">
                <h3 className="text-base font-semibold text-white">
                  Criar Novo Pacote de Preço
                </h3>
                <input
                  type="text"
                  required
                  value={pkgTitle}
                  onChange={(e) => setPkgTitle(e.target.value)}
                  placeholder="Nome do Pacote (ex.: Combo Prefeitura de Macapá 2026)"
                  className={inputClass}
                />
                <input
                  type="text"
                  value={pkgSubtitle}
                  onChange={(e) => setPkgSubtitle(e.target.value)}
                  placeholder="Subtítulo curto"
                  className={inputClass}
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={pkgPriceReais}
                    onChange={(e) => setPkgPriceReais(e.target.value)}
                    placeholder="Preço (ex.: 89.90)"
                    className={`${inputClass} tabular-nums`}
                  />
                  <input
                    type="text"
                    value={pkgStateFocus}
                    onChange={(e) => setPkgStateFocus(e.target.value)}
                    placeholder="UF (ex.: AP)"
                    className={inputClass}
                  />
                </div>
                <input
                  type="text"
                  value={pkgConcursos}
                  onChange={(e) => setPkgConcursos(e.target.value)}
                  placeholder="Concursos atendidos"
                  className={inputClass}
                />
                <textarea
                  rows={2}
                  value={pkgDesc}
                  onChange={(e) => setPkgDesc(e.target.value)}
                  placeholder="Descrição do pacote..."
                  className={inputClass}
                />
                <div>
                  <p className="text-xs font-medium text-slate-300 mb-1.5">
                    Selecionar PDFs incluídos neste pacote:
                  </p>
                  <div className="max-h-36 overflow-y-auto space-y-1.5 bg-slate-900 p-3 border border-slate-800 rounded-lg">
                    {materials.map((m) => (
                      <label key={m.id} className="flex items-center gap-2 text-xs text-slate-200">
                        <input
                          type="checkbox"
                          checked={pkgSelectedMatIds.includes(m.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setPkgSelectedMatIds((prev) => [...prev, m.id]);
                            } else {
                              setPkgSelectedMatIds((prev) => prev.filter((id) => id !== m.id));
                            }
                          }}
                        />
                        <span className="truncate">{m.title}</span>
                      </label>
                    ))}
                  </div>
                </div>
                {pkgStatusMsg && (
                  <p
                    className={`text-xs font-semibold rounded-lg p-2.5 border ${
                      pkgIsError
                        ? 'text-red-200 bg-red-950/60 border-red-700'
                        : 'text-emerald-200 bg-emerald-950/60 border-emerald-700'
                    }`}
                  >
                    {pkgStatusMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={pkgSaving}
                  className="w-full py-2.5 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg disabled:opacity-50"
                >
                  {pkgSaving ? 'Salvando pacote...' : 'Adicionar Pacote na Loja'}
                </button>
              </form>

              <div className="space-y-3">
                <h3 className="text-base font-semibold text-white">
                  Pacotes e PDFs Ativos ({packages.length} pacotes · {materials.length} apostilas)
                </h3>
                <div className="space-y-2.5 max-h-[430px] overflow-y-auto pr-1">
                  {packages.map((p) => {
                    const isEditing = editingPkgId === p.id;
                    return (
                      <div key={p.id} className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2.5">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-white">{p.title}</p>
                            <p className="text-xs text-slate-400">
                              {p.stateFocus} · {(p.includedMaterialIds || []).length} PDFs · {formatCurrencyBRL(p.priceCents)}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                if (isEditing) {
                                  setEditingPkgId(null);
                                } else {
                                  setEditingPkgId(p.id);
                                  setEditingPkgMatIds([
                                    ...(p.includedMaterialIds || []),
                                    ...materials.filter((m) => m.packageId === p.id).map((m) => m.id),
                                  ].filter((v, idx, arr) => arr.indexOf(v) === idx));
                                }
                              }}
                              className="px-2.5 py-1 text-xs font-medium rounded-lg bg-slate-800 text-amber-300 border border-slate-700 hover:bg-slate-700"
                            >
                              {isEditing ? 'Fechar' : 'Editar PDFs'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void updateDoc(doc(db, 'packages', p.id), {
                                  active: !p.active,
                                  updatedAt: serverTimestamp(),
                                })
                              }
                              className={`px-3 py-1 text-xs font-medium rounded-lg ${
                                p.active ? 'bg-emerald-900/70 text-emerald-200' : 'bg-slate-800 text-slate-300'
                              }`}
                            >
                              {p.active ? 'Ativo' : 'Oculto'}
                            </button>
                          </div>
                        </div>

                        {isEditing && (
                          <div className="pt-2 border-t border-slate-800 space-y-2">
                            <div className="max-h-36 overflow-y-auto space-y-1 bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                              {materials.map((m) => (
                                <label key={m.id} className="flex items-center gap-2 text-xs text-slate-200">
                                  <input
                                    type="checkbox"
                                    checked={editingPkgMatIds.includes(m.id)}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        setEditingPkgMatIds((prev) => [...prev, m.id]);
                                      } else {
                                        setEditingPkgMatIds((prev) => prev.filter((id) => id !== m.id));
                                      }
                                    }}
                                  />
                                  <span className="truncate">{m.title}</span>
                                </label>
                              ))}
                            </div>
                            <button
                              type="button"
                              disabled={pkgSaving}
                              onClick={() => void handleSavePackageMaterials(p)}
                              className="px-3 py-1.5 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg disabled:opacity-50"
                            >
                              Salvar PDFs do Pacote ({editingPkgMatIds.length})
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {materials.map((m) => (
                    <div key={m.id} className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">{m.title}</p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {m.targetConcurso} · {m.isFree ? 'Gratuito' : formatCurrencyBRL(m.priceCents)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void updateDoc(doc(db, 'materials', m.id), {
                            active: !m.active,
                            updatedAt: serverTimestamp(),
                          })
                        }
                        className={`px-3 py-1 text-xs font-medium rounded-lg shrink-0 ${
                          m.active ? 'bg-emerald-900/70 text-emerald-200' : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {m.active ? 'Ativo' : 'Pausado'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'pix' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form onSubmit={handleSavePixConfig} className="space-y-3 bg-slate-950 p-5 rounded-xl border border-slate-800">
                <h3 className="text-base font-semibold text-white">
                  Acionar / Configurar Pix do Prof. Aldo
                </h3>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Chave Pix Oficial (CPF, CNPJ, E-mail, Telefone ou Aleatória)
                  </label>
                  <input
                    type="text"
                    value={pixKey}
                    onChange={(e) => setPixKey(e.target.value)}
                    placeholder="Cole sua chave Pix aqui quando desejar ativar"
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Nome do Favorecido
                    </label>
                    <input
                      type="text"
                      value={pixReceiverName}
                      onChange={(e) => setPixReceiverName(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Banco
                    </label>
                    <input
                      type="text"
                      value={pixBank}
                      onChange={(e) => setPixBank(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    WhatsApp para suporte de comprovantes
                  </label>
                  <input
                    type="text"
                    value={pixWhatsApp}
                    onChange={(e) => setPixWhatsApp(e.target.value)}
                    placeholder="(96) 9xxxx-xxxx"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Explicação exibida ao aluno no checkout
                  </label>
                  <textarea
                    rows={3}
                    value={pixInstructions}
                    onChange={(e) => setPixInstructions(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold text-white">
                  <input
                    type="checkbox"
                    checked={pixEnabled}
                    onChange={(e) => setPixEnabled(e.target.checked)}
                  />
                  Acionar e exibir chave Pix para os alunos agora
                </label>

                {pixSavedMsg && (
                  <p className="text-xs font-medium text-emerald-400">{pixSavedMsg}</p>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg"
                >
                  Salvar Dados do Pix
                </button>
              </form>

              <div className="space-y-3">
                <h3 className="text-base font-semibold text-white">
                  Comprovantes Enviados pelos Alunos ({orders.length})
                </h3>
                {pixActionMsg && (
                  <p
                    className={`text-xs font-semibold rounded-lg p-2.5 border ${
                      pixActionIsError
                        ? 'text-red-200 bg-red-950/60 border-red-700'
                        : 'text-emerald-200 bg-emerald-950/60 border-emerald-700'
                    }`}
                  >
                    {pixActionMsg}
                  </p>
                )}
                <div className="space-y-3 max-h-[450px] overflow-y-auto pr-1">
                  {orders.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      Nenhum comprovante enviado até o momento.
                    </p>
                  ) : (
                    orders.map((ord) => (
                      <div
                        key={ord.id}
                        className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-white">{ord.userName}</p>
                            <p className="text-xs text-slate-400">
                              {ord.userEmail} {ord.userPhone ? `· ${ord.userPhone}` : ''}
                            </p>
                          </div>
                          <span className="text-sm font-semibold text-amber-300 tabular-nums">
                            {formatCurrencyBRL(ord.amountCents)}
                          </span>
                        </div>

                        <p className="text-xs text-slate-200">
                          <strong className="text-white">Item:</strong> {ord.itemTitle}
                        </p>
                        {ord.receiptNote && (
                          <p className="text-xs text-slate-300">
                            <strong className="text-white">Obs.:</strong> {ord.receiptNote}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
                          <a
                            href={ord.receiptUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-medium text-amber-400 underline"
                          >
                            Ver Comprovante Anexado
                          </a>

                          {ord.status === 'pending' ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => void handleOrderDecision(ord, 'approved')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Aprovar & Liberar
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleOrderDecision(ord, 'rejected')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-red-950 text-red-200 border border-red-700 rounded-lg"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                Recusar
                              </button>
                            </div>
                          ) : (
                            <span
                              className={`text-xs font-semibold ${
                                ord.status === 'approved' ? 'text-emerald-400' : 'text-red-400'
                              }`}
                            >
                              {ord.status === 'approved' ? 'Liberado' : 'Recusado'}
                            </span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'students' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-white">
                    Gerar Senhas dos Usuários &amp; Liberar Pacotes e PDFs
                  </h3>
                  <p className="text-xs text-slate-300">
                    Gere ou personalize a senha individual de download do aluno, libere pacotes inteiros (com todos os PDFs incluídos) ou dê acesso à Sala dos Alunos.
                  </p>
                </div>
                <div className="relative w-full sm:w-64 shrink-0">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Buscar aluno..."
                    className="w-full pl-8 pr-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {studentActionMsg && (
                <div
                  className={`p-3 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs border ${
                    studentActionIsError
                      ? 'bg-red-950/60 border-red-700 text-red-100'
                      : 'bg-emerald-950/60 border-emerald-600/70 text-emerald-100'
                  }`}
                >
                  <span>{studentActionMsg}</span>
                  {!studentActionIsError && (
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(studentActionMsg);
                        setCopiedStudentMsg(true);
                        setTimeout(() => setCopiedStudentMsg(false), 2000);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-emerald-400 text-slate-950 rounded-md shrink-0"
                    >
                      <Copy className="w-3 h-3" />
                      {copiedStudentMsg ? 'Copiado!' : 'Copiar'}
                    </button>
                  )}
                </div>
              )}

              {students.length === 0 ? (
                <div className="p-6 bg-slate-950 border border-slate-800 rounded-xl text-center text-xs text-slate-300">
                  {isFirebaseAdmin
                    ? 'Nenhum aluno cadastrado ainda. Assim que os usuários entrarem na Área do Aluno, aparecerão aqui para geração de senha e liberação de pacotes.'
                    : 'Conecte o Google Admin acima para visualizar e gerenciar os alunos cadastrados.'}
                </div>
              ) : (
                <div className="space-y-3">
                  {students
                    .filter((st) => {
                      if (!studentSearch.trim()) return true;
                      const q = studentSearch.toLowerCase();
                      return `${st.name} ${st.email} ${st.phone} ${st.targetState} ${st.targetConcurso}`
                        .toLowerCase()
                        .includes(q);
                    })
                    .map((st) => {
                      const studentEnts = entitlements.filter((e) => e.userId === st.uid);
                      const unlockedPackages = studentEnts.filter((e) => e.itemType === 'package');
                      const unlockedMaterials = studentEnts.filter((e) => e.itemType === 'material');
                      const currentDraft = passwordDrafts[st.uid] ?? st.downloadPassword;

                      return (
                        <div
                          key={st.uid}
                          className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-white">{st.name}</p>
                              <p className="text-xs text-slate-400">
                                {st.email} · {st.phone || 'Sem WhatsApp'} · Foco: {st.targetState} ({st.targetConcurso})
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleToggleSaturdayAccess(st)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 ${
                                st.saturdayAccess
                                  ? 'bg-emerald-900/70 text-emerald-200 border border-emerald-700'
                                  : 'bg-slate-800 text-slate-300 border border-slate-700'
                              }`}
                            >
                              Sala ao Vivo: {st.saturdayAccess ? 'Liberado' : 'Bloqueado (Liberar)'}
                            </button>
                          </div>

                          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 pt-2 border-t border-slate-800/80">
                            {/* Generate / Edit Student Password */}
                            <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-2">
                              <label className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
                                <KeyRound className="w-3.5 h-3.5" />
                                Senha do Usuário (Download)
                              </label>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={currentDraft}
                                  onChange={(e) =>
                                    setPasswordDrafts((prev) => ({
                                      ...prev,
                                      [st.uid]: e.target.value,
                                    }))
                                  }
                                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-mono font-bold bg-slate-950 border border-slate-700 rounded-md text-amber-300 focus:outline-none focus:ring-1 focus:ring-amber-500"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleUpdateStudentPassword(st, generateStudentDownloadPin())
                                  }
                                  title="Gerar nova senha automática e salvar"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-md whitespace-nowrap"
                                >
                                  <RefreshCw className="w-3 h-3" />
                                  Gerar
                                </button>
                                {currentDraft !== st.downloadPassword && (
                                  <button
                                    type="button"
                                    onClick={() => void handleUpdateStudentPassword(st, currentDraft)}
                                    className="px-2.5 py-1.5 text-[11px] font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-md"
                                  >
                                    Salvar
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Release Packages */}
                            <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-2">
                              <label className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
                                <PackageCheck className="w-3.5 h-3.5" />
                                Liberar Pacote Completo
                              </label>
                              <select
                                defaultValue=""
                                onChange={(e) => {
                                  if (e.target.value) {
                                    void handleGrantPackageToStudent(st, e.target.value);
                                    e.target.value = '';
                                  }
                                }}
                                className="w-full px-2.5 py-1.5 border border-slate-700 rounded-md bg-slate-950 text-white text-xs"
                              >
                                <option value="">Selecionar pacote p/ liberar...</option>
                                {packages.map((p) => (
                                  <option key={p.id} value={p.id}>
                                    {p.title} ({formatCurrencyBRL(p.priceCents)})
                                  </option>
                                ))}
                              </select>
                              {unlockedPackages.length > 0 && (
                                <div className="flex flex-wrap gap-1 pt-0.5">
                                  {unlockedPackages.map((ent) => {
                                    const pkgObj = packages.find((p) => p.id === ent.itemId);
                                    const label = pkgObj?.title || ent.itemId;
                                    return (
                                      <span
                                        key={ent.id}
                                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold bg-emerald-950/80 border border-emerald-700 text-emerald-200 rounded"
                                      >
                                        <span className="truncate max-w-[140px]">{label}</span>
                                        <button
                                          type="button"
                                          onClick={() => void handleRevokeEntitlement(ent.id, label)}
                                          aria-label={`Remover pacote ${label}`}
                                          className="text-emerald-300 hover:text-white"
                                        >
                                          <X className="w-2.5 h-2.5" />
                                        </button>
                                      </span>
                                    );
                                  })}
                                </div>
                              )}
                            </div>

                            {/* Release Individual PDF/Word */}
                            <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-2">
                              <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-200">
                                <FileText className="w-3.5 h-3.5 text-amber-400" />
                                Liberar PDF / Word Avulso
                              </label>
                              <select
                                defaultValue=""
                                onChange={(e) => {
                                  if (e.target.value) {
                                    void handleGrantMaterialToStudent(st, e.target.value);
                                    e.target.value = '';
                                  }
                                }}
                                className="w-full px-2.5 py-1.5 border border-slate-700 rounded-md bg-slate-950 text-white text-xs"
                              >
                                <option value="">Selecionar PDF p/ liberar...</option>
                                {materials.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {m.title}
                                  </option>
                                ))}
                              </select>
                              {unlockedMaterials.length > 0 && (
                                <p className="text-[10px] text-emerald-300">
                                  {unlockedMaterials.length} PDF(s)/Word(s) liberado(s) para este aluno
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          )}

          {tab === 'saturday' && (
            <form onSubmit={handleSaveSaturdayConfig} className="max-w-xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-base font-semibold text-white">
                  Configurar Sala dos Alunos do Prof. Aldo (Estilo Meet Próprio)
                </h3>
                {onEnterClassroom && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onEnterClassroom();
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-emerald-400 hover:bg-emerald-300 text-slate-950 rounded-lg"
                  >
                    <Video className="w-3.5 h-3.5" />
                    Iniciar Aula Agora (Entrar como Prof. Aldo)
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-300">
                Quando você entrar na sala ao vivo, os alunos cadastrados que você liberou na aba Alunos &amp; Liberação entram para assistir e conversar direto aqui na plataforma.
              </p>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Horário da Reunião / Aula ao Vivo
                </label>
                <input
                  type="text"
                  value={satSchedule}
                  onChange={(e) => setSatSchedule(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Tema da Aula
                </label>
                <input
                  type="text"
                  value={satTopic}
                  onChange={(e) => setSatTopic(e.target.value)}
                  className={inputClass}
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-white">
                <input
                  type="checkbox"
                  checked={satActive}
                  onChange={(e) => setSatActive(e.target.checked)}
                />
                Exibir indicador de Aula ao Vivo ativa na tela principal
              </label>

              {satSavedMsg && <p className="text-xs font-medium text-emerald-400">{satSavedMsg}</p>}

              <button
                type="submit"
                className="px-5 py-2.5 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg"
              >
                Salvar Configurações da Sala
              </button>
            </form>
          )}

          {tab === 'certificates' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form onSubmit={handleIssueSingleCertificate} className="space-y-4 bg-slate-950 p-5 rounded-xl border border-slate-800">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-emerald-400" />
                  <h3 className="text-base font-semibold text-white">
                    Emitir Certificado de Honraria Pós-Prova
                  </h3>
                </div>
                <p className="text-xs text-slate-300">
                  Crie certificados oficiais em PDF para cada aluno que estudou com o Prof. Dr. Aldo Maurício após a prova.
                </p>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Selecionar Aluno Cadastrado
                  </label>
                  <select
                    value={certStudentUid}
                    onChange={(e) => setCertStudentUid(e.target.value)}
                    className={inputClass}
                  >
                    {students.length === 0 ? (
                      <option value="">Nenhum aluno cadastrado ainda</option>
                    ) : (
                      students.map((st) => (
                        <option key={st.uid} value={st.uid}>
                          {st.name} ({st.email})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Concurso / Certame Realizado
                  </label>
                  <input
                    type="text"
                    value={certConcurso}
                    onChange={(e) => setCertConcurso(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Data / Edição da Prova
                    </label>
                    <input
                      type="text"
                      value={certExamDate}
                      onChange={(e) => setCertExamDate(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Carga Horária (horas)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={2000}
                      value={certHours}
                      onChange={(e) => setCertHours(e.target.value)}
                      className={`${inputClass} tabular-nums`}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Mensagem de Honraria ao Concurseiro
                  </label>
                  <textarea
                    rows={3}
                    value={certHonorNote}
                    onChange={(e) => setCertHonorNote(e.target.value)}
                    className={inputClass}
                  />
                </div>

                {certMsg && (
                  <p className="text-xs font-semibold text-emerald-300 bg-emerald-950/60 border border-emerald-700 rounded-lg p-3">
                    {certMsg}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="submit"
                    disabled={certIssuing || students.length === 0}
                    className="px-4 py-2.5 text-xs font-bold bg-emerald-400 hover:bg-emerald-300 text-slate-950 rounded-lg disabled:opacity-40"
                  >
                    {certIssuing ? 'Emitindo...' : 'Emitir para Este Aluno'}
                  </button>
                  <button
                    type="button"
                    disabled={certIssuing || students.length === 0}
                    onClick={() => void handleIssueAllCertificates()}
                    className="px-4 py-2.5 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg disabled:opacity-40"
                  >
                    Emitir para Todos ({students.length})
                  </button>
                </div>
              </form>

              <div className="space-y-3">
                <h3 className="text-base font-semibold text-white">
                  Certificados de Honraria Emitidos ({certificates.length})
                </h3>
                <div className="space-y-2.5 max-h-[450px] overflow-y-auto pr-1">
                  {certificates.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      Nenhum certificado emitido ainda. Selecione um aluno ao lado para gerar.
                    </p>
                  ) : (
                    certificates.map((cert) => (
                      <div
                        key={cert.id}
                        className="p-3.5 bg-slate-950 border border-emerald-800/60 rounded-xl flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">
                            {cert.studentName}
                          </p>
                          <p className="text-xs text-emerald-300 truncate">
                            {cert.concursoTitle}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {cert.examDate} · {cert.studyHours}h · {cert.verificationCode}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => downloadCertificatePdf(cert)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-white text-slate-950 hover:bg-slate-200 rounded-lg shrink-0"
                        >
                          <Download className="w-3.5 h-3.5" />
                          PDF
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
