import React, { useEffect, useState } from 'react';
import { Award, Download, KeyRound, Lock, LogOut, Radio, ShieldCheck, UserCheck, Video, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  db,
  formatCurrencyBRL,
  generateStudentDownloadPin,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { downloadCertificatePdf } from '../lib/exporters';
import { BRAZIL_STATES } from '../data/brazilStates';
import type {
  HonorCertificate,
  PaymentOrder,
  StudyMaterial,
  StudyPackage,
  UserEntitlement,
  UserProfile,
} from '../types';

interface AuthStudentModalProps {
  open: boolean;
  onClose: () => void;
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  aldoOnline: boolean;
  orders: PaymentOrder[];
  entitlements?: UserEntitlement[];
  packages?: StudyPackage[];
  materials?: StudyMaterial[];
  certificates: HonorCertificate[];
  onGoogleLogin: () => Promise<void>;
  onLogout: () => Promise<void>;
  onOpenAdminPanel: () => void;
  onOpenAdminLogin: () => void;
  onOpenDownloads?: () => void;
  onEnterClassroom: () => void;
}

export const AuthStudentModal: React.FC<AuthStudentModalProps> = ({
  open,
  onClose,
  firebaseUser,
  userProfile,
  isAdmin,
  aldoOnline,
  orders,
  entitlements = [],
  packages = [],
  materials = [],
  certificates,
  onGoogleLogin,
  onLogout,
  onOpenAdminPanel,
  onOpenAdminLogin,
  onOpenDownloads,
  onEnterClassroom,
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [targetState, setTargetState] = useState('AP');
  const [targetConcurso, setTargetConcurso] = useState('Prefeitura de Macapá / Estado do AP');
  const [downloadPassword, setDownloadPassword] = useState(generateStudentDownloadPin());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (userProfile) {
      setName(userProfile.name);
      setPhone(userProfile.phone);
      setTargetState(userProfile.targetState);
      setTargetConcurso(userProfile.targetConcurso);
      setDownloadPassword(userProfile.downloadPassword);
    } else if (firebaseUser) {
      setName(firebaseUser.displayName || 'Aluno Concurseiro');
    }
  }, [userProfile, firebaseUser]);

  if (!open) return null;

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!firebaseUser) return;
    if (name.trim().length < 2) {
      setError('Informe seu nome completo.');
      return;
    }
    if (downloadPassword.trim().length < 4) {
      setError('A senha pessoal de download deve ter pelo menos 4 caracteres.');
      return;
    }

    setSaving(true);
    setError(null);
    setSavedNotice(null);
    const ref = doc(db, 'users', firebaseUser.uid);

    try {
      if (userProfile) {
        try {
          await updateDoc(ref, {
            name: name.trim(),
            phone: phone.trim(),
            targetState,
            targetConcurso: targetConcurso.trim(),
            downloadPassword: downloadPassword.trim(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
        }
      } else {
        const isBootstrappedAdmin = firebaseUser.email === ADMIN_EMAIL;
        try {
          await setDoc(ref, {
            uid: firebaseUser.uid,
            name: name.trim(),
            email: firebaseUser.email || '',
            phone: phone.trim(),
            targetState,
            targetConcurso: targetConcurso.trim(),
            downloadPassword: downloadPassword.trim(),
            role: isBootstrappedAdmin ? 'admin' : 'student',
            saturdayAccess: isBootstrappedAdmin,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${firebaseUser.uid}`);
        }
      }
      setSavedNotice('Cadastro salvo com sucesso! Use sua senha pessoal para baixar materiais liberados.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 text-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <p className="text-xs font-semibold text-amber-400">
              Área do Aluno & Acesso do Professor
            </p>
            <h3 className="mt-1 text-lg font-semibold text-white">
              {firebaseUser ? 'Cadastro e Senha de Download' : 'Entrar ou Cadastrar-se'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!firebaseUser ? (
          <div className="mt-6 space-y-4">
            <p className="text-sm text-slate-300 leading-relaxed">
              Faça login com sua conta Google para criar seu cadastro de aluno, gerar sua senha exclusiva para baixar PDFs/Word após o Pix e acessar as mentorias de sábado com o Prof. Aldo Maurício.
            </p>
            <button
              type="button"
              onClick={() => void onGoogleLogin()}
              className="w-full py-3 px-4 bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-semibold rounded-xl transition-colors"
            >
              Entrar com Google (Aluno)
            </button>
            <div className="pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAdminLogin();
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-slate-950 hover:bg-slate-800 text-emerald-300 border border-emerald-700/70 text-xs font-semibold rounded-xl transition-colors"
              >
                <ShieldCheck className="w-4 h-4" />
                Acesso Administrador (Prof. Aldo · Usuário e Senha)
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-slate-950 border border-slate-800 rounded-xl">
              <div className="flex items-center gap-2.5 min-w-0">
                <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">
                    {firebaseUser.email}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {isAdmin ? 'Administrador · Prof. Aldo Maurício' : 'Aluno Cadastrado'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAdminPanel();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-amber-400 text-slate-950 rounded-lg hover:bg-amber-300"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Abrir Painel do Prof. Aldo
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void onLogout()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 border border-slate-700 rounded-lg hover:bg-slate-700"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sair
                </button>
              </div>
            </div>

            {/* Sala dos Alunos do Prof. Aldo (Meet-style Integrated Room inside Student Area) */}
            <div className="p-4 bg-emerald-950/50 border border-emerald-700/70 rounded-xl flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                  <Radio className={`w-3.5 h-3.5 ${aldoOnline ? 'animate-pulse text-emerald-400' : ''}`} />
                  <span>
                    {aldoOnline
                      ? 'Prof. Aldo entrou na reunião agora!'
                      : 'Sala dos Alunos com o Prof. Aldo (Estilo Meet)'}
                  </span>
                </div>
                <p className="text-xs text-slate-200">
                  {isAdmin || userProfile?.saturdayAccess
                    ? 'Seu acesso está liberado no painel para assistir à aula ao vivo dentro da plataforma.'
                    : 'Você já está cadastrado. Aguarde o Prof. Aldo liberar seu acesso na Sala dos Alunos pelo painel.'}
                </p>
              </div>
              {isAdmin || userProfile?.saturdayAccess ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEnterClassroom();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-emerald-400 hover:bg-emerald-300 text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Video className="w-3.5 h-3.5" />
                  Entrar na Sala dos Alunos
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-900 border border-amber-700 text-amber-200 rounded-lg shrink-0">
                  <Lock className="w-3.5 h-3.5" />
                  Aguardando liberação
                </span>
              )}
            </div>

            {entitlements.length > 0 && (
              <div className="p-4 bg-slate-950 border border-amber-700/60 rounded-xl space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-amber-300">
                      Seus Pacotes e Apostilas Liberados ({entitlements.length})
                    </p>
                    {userProfile?.downloadPassword && (
                      <p className="text-[11px] text-slate-300 mt-0.5">
                        Sua senha de download:{' '}
                        <strong className="font-mono text-white">
                          {userProfile.downloadPassword}
                        </strong>
                      </p>
                    )}
                  </div>
                  {onOpenDownloads && (
                    <button
                      type="button"
                      onClick={onOpenDownloads}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Baixar PDFs / Word
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {entitlements.map((ent) => {
                    const label =
                      ent.itemType === 'package'
                        ? packages.find((p) => p.id === ent.itemId)?.title || ent.itemId
                        : materials.find((m) => m.id === ent.itemId)?.title || ent.itemId;
                    return (
                      <span
                        key={ent.id}
                        className="px-2 py-1 text-[11px] bg-slate-900 border border-slate-800 rounded text-emerald-200 truncate max-w-[260px]"
                      >
                        {ent.itemType === 'package' ? 'Pacote: ' : ''}
                        {label}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-200 mb-1">
                    Nome completo
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-200 mb-1">
                    WhatsApp / Telefone
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(96) 9xxxx-xxxx"
                    className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-200 mb-1">
                    Estado foco
                  </label>
                  <select
                    value={targetState}
                    onChange={(e) => setTargetState(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    {BRAZIL_STATES.map((st) => (
                      <option key={st.uf} value={st.uf}>
                        {st.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-200 mb-1">
                    Concurso desejado
                  </label>
                  <input
                    type="text"
                    value={targetConcurso}
                    onChange={(e) => setTargetConcurso(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div className="p-4 bg-amber-950/40 border border-amber-800/70 rounded-xl">
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                    <KeyRound className="w-4 h-4" />
                    Sua Senha Pessoal para Baixar PDF / Word
                  </label>
                  <button
                    type="button"
                    onClick={() => setDownloadPassword(generateStudentDownloadPin())}
                    className="text-xs font-medium text-amber-300 underline"
                  >
                    Gerar nova senha
                  </button>
                </div>
                <input
                  type="text"
                  value={downloadPassword}
                  onChange={(e) => setDownloadPassword(e.target.value)}
                  className="mt-2 w-full px-3 py-2 text-sm font-mono font-semibold bg-slate-950 border border-amber-700 rounded-lg text-white"
                />
                <p className="mt-1.5 text-[11px] text-amber-200">
                  Guarde esta senha: ela será solicitada sempre que você baixar seus materiais pagos liberados pelo Prof. Aldo.
                </p>
              </div>

              {error && <p className="text-xs text-red-400">{error}</p>}
              {savedNotice && <p className="text-xs text-emerald-400">{savedNotice}</p>}

              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 px-4 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg disabled:opacity-50"
              >
                {saving ? 'Salvando cadastro...' : userProfile ? 'Atualizar Cadastro' : 'Concluir Cadastro de Aluno'}
              </button>
            </form>

            {orders.length > 0 && (
              <div className="pt-4 border-t border-slate-800">
                <h4 className="text-xs font-semibold text-white mb-2">
                  Meus Pedidos & Comprovantes Pix
                </h4>
                <div className="space-y-2">
                  {orders.map((ord) => (
                    <div
                      key={ord.id}
                      className="p-3 bg-slate-950 border border-slate-800 rounded-lg flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-white truncate">{ord.itemTitle}</p>
                        <p className="text-slate-400 tabular-nums">
                          {formatCurrencyBRL(ord.amountCents)}
                        </p>
                      </div>
                      <span
                        className={`font-semibold shrink-0 ${
                          ord.status === 'approved'
                            ? 'text-emerald-400'
                            : ord.status === 'rejected'
                            ? 'text-red-400'
                            : 'text-amber-300'
                        }`}
                      >
                        {ord.status === 'approved'
                          ? 'Liberado'
                          : ord.status === 'rejected'
                          ? 'Recusado'
                          : 'Em análise'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Certificates of Honor Section */}
            <div className="pt-4 border-t border-slate-800 space-y-2.5">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-emerald-400" />
                <h4 className="text-xs font-semibold text-white">
                  Certificados de Honraria aos Concurseiros (Pós-Prova)
                </h4>
              </div>
              {certificates.length === 0 ? (
                <p className="text-xs text-slate-300 bg-slate-950 border border-slate-800 rounded-lg p-3">
                  Após concluir sua preparação e realizar a prova com o Prof. Dr. Aldo Maurício, seu Certificado de Honraria aparecerá aqui para download oficial em PDF.
                </p>
              ) : (
                <div className="space-y-2">
                  {certificates.map((cert) => (
                    <div
                      key={cert.id}
                      className="p-3 bg-slate-950 border border-emerald-700/60 rounded-xl flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-emerald-300 truncate">
                          {cert.concursoTitle}
                        </p>
                        <p className="text-[11px] text-slate-300">
                          Prova/Ref.: {cert.examDate} · {cert.studyHours}h · Cód: {cert.verificationCode}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => downloadCertificatePdf(cert)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-emerald-400 hover:bg-emerald-300 text-slate-950 rounded-lg transition-colors shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Baixar Certificado (PDF)
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
