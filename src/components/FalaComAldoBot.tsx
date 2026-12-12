import React, { useEffect, useRef, useState } from 'react';
import { Bot, MessageSquare, Phone, Send, X } from 'lucide-react';
import type { ConcursoItem, StudyMaterial, StudyPackage } from '../types';

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

interface FalaComAldoBotProps {
  open: boolean;
  onToggle: (open: boolean) => void;
  initialPrompt: string | null;
  onClearInitialPrompt: () => void;
  activeConcursos: ConcursoItem[];
  materials: StudyMaterial[];
  packages: StudyPackage[];
  whatsappNumber?: string;
}

export const FalaComAldoBot: React.FC<FalaComAldoBotProps> = ({
  open,
  onToggle,
  initialPrompt,
  onClearInitialPrompt,
  activeConcursos,
  materials,
  packages,
  whatsappNumber = '96981419718',
}) => {
  const digits = whatsappNumber.replace(/\D/g, '');
  const waHref = `https://wa.me/${digits.length <= 11 ? `55${digits || '96981419718'}` : digits}`;
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'model',
      text: 'Olá! Sou o robô Fala com Aldo. Me diga qual concurso ou estado você vai prestar (ex.: Macapá, Amapá, Polícia ou Tribunal) que eu indico exatamente qual PDF estudar e o que cai no edital.',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  async function sendQuestion(questionText: string) {
    const clean = questionText.trim();
    if (!clean || sending) return;

    const nextMessages: ChatMessage[] = [...messages, { role: 'user', text: clean }];
    setMessages(nextMessages);
    setInput('');
    setSending(true);

    try {
      const res = await fetch('/api/chat-aldo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          history: nextMessages,
          activeConcursos: activeConcursos.slice(0, 10),
          materials,
          packages,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao conversar com o robô.');
      setMessages((prev) => [...prev, { role: 'model', text: data.reply }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          text: `Desculpe, tive uma instabilidade: ${(err as Error).message}`,
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  useEffect(() => {
    if (open && initialPrompt) {
      const p = initialPrompt;
      onClearInitialPrompt();
      void sendQuestion(p);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialPrompt]);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => onToggle(true)}
        className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm sm:text-base font-bold rounded-xl shadow-lg border border-amber-300 transition-transform hover:-translate-y-0.5"
      >
        <Bot className="w-4 h-4 shrink-0" />
        <span>Fala com Aldo</span>
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-[260px] max-w-[calc(100vw-2rem)] bg-slate-900 border border-slate-700 text-white rounded-2xl shadow-2xl flex flex-col overflow-hidden">
      <div className="bg-slate-950 text-white px-2.5 py-2 border-b border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src="/src/assets/images/aldo_professor_avatar_1797111090922.jpg"
            alt="Fala com Aldo"
            referrerPolicy="no-referrer"
            className="w-7 h-7 rounded-lg object-cover border border-amber-400 shrink-0"
          />
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold leading-tight text-white truncate">Fala com Aldo</h3>
            <p className="text-[11px] font-medium text-amber-300 truncate">Dicas de PDFs</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onToggle(false)}
          aria-label="Fechar Fala com Aldo"
          className="p-1 text-slate-300 hover:text-white rounded-md shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div
        ref={scrollRef}
        className="h-48 overflow-y-auto p-2.5 space-y-2 bg-slate-950"
      >
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[90%] px-3 py-2 rounded-xl text-sm sm:text-base leading-snug whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-amber-400 text-slate-950 font-semibold'
                  : 'bg-slate-900 border border-slate-800 text-white font-medium'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}
        {sending && (
          <div className="flex justify-start">
            <div className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-slate-200">
              Analisando editais e PDFs...
            </div>
          </div>
        )}
      </div>

      <div className="px-2.5 pt-2 pb-1 bg-slate-900 border-t border-slate-800 flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => void sendQuestion('Qual PDF devo estudar para concursos de Macapá e Amapá?')}
          className="px-2.5 py-1 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white rounded-md"
        >
          PDF Macapá/AP
        </button>
        <button
          type="button"
          onClick={() => void sendQuestion('Quais leis caem mais na área policial e como funciona o Pix?')}
          className="px-2.5 py-1 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white rounded-md"
        >
          Policial &amp; Pix
        </button>
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-emerald-400 hover:bg-emerald-300 text-slate-950 rounded-md"
        >
          <Phone className="w-3 h-3" />
          Zap (96) 98141-9718
        </a>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendQuestion(input);
        }}
        className="p-2.5 bg-slate-900 border-t border-slate-800 flex items-center gap-2"
      >
        <MessageSquare className="w-4 h-4 text-slate-400 shrink-0" />
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Pergunte qual PDF estudar..."
          className="flex-1 min-w-0 text-sm bg-transparent focus:outline-none text-white placeholder:text-slate-400"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          aria-label="Enviar mensagem"
          className="p-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg disabled:opacity-40 transition-colors shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
