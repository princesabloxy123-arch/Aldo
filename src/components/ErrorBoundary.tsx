import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Erro inesperado na interface.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-white">
              Algo precisou de atenção
            </h2>
            <p className="mt-2 text-sm text-slate-300 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => {
                if ('serviceWorker' in navigator) {
                  void navigator.serviceWorker
                    .getRegistrations()
                    .then((regs) => Promise.all(regs.map((r) => r.unregister())))
                    .finally(() => window.location.reload());
                } else {
                  window.location.reload();
                }
              }}
              className="mt-4 px-4 py-2 text-sm font-semibold bg-amber-400 text-slate-950 rounded-lg hover:bg-amber-300 transition-colors"
            >
              Recarregar plataforma
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
