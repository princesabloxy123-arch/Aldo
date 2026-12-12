import React, { useEffect, useState } from 'react';
import { KeyRound, Lock, ShieldCheck, X } from 'lucide-react';

interface AdminAuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (token: string, username: string) => void;
}

export const AdminAuthModal: React.FC<AdminAuthModalProps> = ({
  open,
  onClose,
  onAuthenticated,
}) => {
  const [statusLoading, setStatusLoading] = useState(true);
  const [authSource, setAuthSource] = useState<'env' | 'claimed' | 'unclaimed'>('env');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setStatusLoading(true);
    setError(null);
    fetch('/api/admin/auth/status')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (data?.source === 'unclaimed' || data?.source === 'claimed' || data?.source === 'env') {
          setAuthSource(data.source);
        }
      })
      .catch(() => {
        if (active) setError('Não foi possível verificar o status do acesso administrativo.');
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const trimmedUser = username.trim();
    if (trimmedUser.length < 2) {
      setError('Informe o usuário do administrador.');
      return;
    }
    if (password.length < 4) {
      setError('A senha deve ter pelo menos 4 caracteres.');
      return;
    }
    if (authSource === 'unclaimed' && password !== confirmPassword) {
      setError('As senhas digitadas não conferem.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint =
        authSource === 'unclaimed' ? '/api/admin/auth/claim' : '/api/admin/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: trimmedUser, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data?.needsClaim) {
          setAuthSource('unclaimed');
        }
        throw new Error(data?.error || 'Falha na autenticação do administrador.');
      }
      setPassword('');
      setConfirmPassword('');
      onAuthenticated(data.token, data.username);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 text-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/50 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-amber-400" />
            </span>
            <div>
              <p className="text-xs font-semibold text-amber-400">
                Acesso Exclusivo · Painel Administrativo
              </p>
              <h3 className="text-base font-semibold text-white">
                {authSource === 'unclaimed'
                  ? 'Configurar Acesso do Prof. Aldo'
                  : 'Entrar como Administrador'}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {statusLoading ? (
          <p className="mt-6 text-xs text-slate-300 text-center py-6">
            Verificando acesso do painel...
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {authSource === 'unclaimed' ? (
              <p className="text-xs text-emerald-200 bg-emerald-950/50 border border-emerald-700/70 rounded-xl p-3 leading-relaxed">
                Primeiro acesso do servidor: defina o usuário e a senha do administrador para proteger o painel. Lá dentro você poderá gerar senhas para os alunos e liberar pacotes.
              </p>
            ) : (
              <p className="text-xs text-slate-300 leading-relaxed">
                Digite seu usuário e senha de administrador para abrir o painel, gerar senhas para os alunos e liberar pacotes.
              </p>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-200 mb-1">
                Usuário
              </label>
              <input
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Digite o usuário do administrador"
                className="w-full px-3 py-2.5 text-sm bg-slate-950 border border-slate-700 rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-200 mb-1">
                Senha do Administrador
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="password"
                  autoComplete={authSource === 'unclaimed' ? 'new-password' : 'current-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Digite sua senha"
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-950 border border-slate-700 rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            {authSource === 'unclaimed' && (
              <div>
                <label className="block text-xs font-medium text-slate-200 mb-1">
                  Confirmar Senha
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repita a senha"
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-950 border border-slate-700 rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>
            )}

            {error && (
              <p className="text-xs font-medium text-red-400 bg-red-950/40 border border-red-800/70 rounded-lg p-2.5">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 text-xs sm:text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-colors disabled:opacity-50"
            >
              {submitting
                ? 'Validando acesso...'
                : authSource === 'unclaimed'
                ? 'Definir Acesso e Entrar no Painel'
                : 'Entrar no Painel do Administrador'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
