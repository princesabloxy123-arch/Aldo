import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  async function handleInstallClick() {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuideModal(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void handleInstallClick()}
        aria-label="Baixar e instalar aplicativo no dispositivo"
        className="inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold text-emerald-950 bg-emerald-300 hover:bg-emerald-200 rounded-xl transition-colors whitespace-nowrap"
      >
        <Smartphone className="w-4 h-4" />
        <Download className="w-4 h-4" />
        <span>Instalar App</span>
      </button>

      {showGuideModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-emerald-700/70 text-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-emerald-400">
                  Aplicativo Oficial · Prof. Dr. Aldo Maurício
                </p>
                <h3 className="mt-1 text-lg font-semibold text-white">
                  Como instalar no seu dispositivo
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="p-1 text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <div className="space-y-2 text-sm text-slate-200 bg-slate-950 border border-slate-800 rounded-xl p-4">
                <p className="font-semibold text-emerald-300">No iPhone / iPad (Safari):</p>
                <p>1. Toque no botão <strong>Compartilhar</strong> (ícone da seta para cima) na barra do Safari.</p>
                <p>2. Role para baixo e toque em <strong>Adicionar à Tela de Início</strong>.</p>
                <p>3. Confirme em <strong>Adicionar</strong> para usar como aplicativo.</p>
              </div>
            ) : (
              <div className="space-y-2 text-sm text-slate-200 bg-slate-950 border border-slate-800 rounded-xl p-4">
                <p className="font-semibold text-emerald-300">No Android, Windows ou Mac (Chrome / Edge):</p>
                <p>1. Abra o menu do navegador (três pontinhos no canto superior) ou clique no ícone de instalação na barra de endereços.</p>
                <p>2. Selecione <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong>.</p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full py-2.5 text-sm font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed top-16 right-4 z-50 flex items-center gap-2 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 shadow-lg">
      <WifiOff className="w-3.5 h-3.5" />
      <span>Modo Offline — Dados em cache em uso</span>
    </div>
  );
};
