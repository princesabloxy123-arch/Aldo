import React, { useState } from 'react';
import { CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import type { QuestionItem } from '../types';

interface QuestionsGranSectionProps {
  questions: QuestionItem[];
}

export const QuestionsGranSection: React.FC<QuestionsGranSectionProps> = ({
  questions,
}) => {
  const [selectedSubject, setSelectedSubject] = useState<string>('Todas');
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  const subjects = ['Todas', ...Array.from(new Set(questions.map((q) => q.subject)))];
  const filtered =
    selectedSubject === 'Todas'
      ? questions
      : questions.filter((q) => q.subject === selectedSubject);

  return (
    <section id="questoes" className="py-10 bg-slate-950 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wide text-amber-400">
              Banco de Conhecimentos Específicos · Referência Estilo Gran Questões
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold text-white font-['Fraunces']">
              Questões comentadas com indicação por edital
            </h2>
            <p className="mt-2 text-sm text-slate-300 max-w-2xl">
              Cada tópico e questão indica exatamente para quais concursos e editais o conhecimento é recomendado, com comentários didáticos do Prof. Aldo Maurício.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg">
            {subjects.map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => setSelectedSubject(subj)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedSubject === subj
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-200 hover:text-white hover:bg-slate-800'
                }`}
              >
                {subj}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 space-y-5">
          {filtered.map((q, index) => {
            const chosen = answers[q.id];
            const isRevealed = Boolean(revealed[q.id]);
            const isCorrect = chosen === q.correctIndex;

            return (
              <article
                key={q.id}
                className="bg-slate-900 border border-slate-800 rounded-xl p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-semibold text-amber-400 tabular-nums">
                      Q{String(index + 1).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-white">{q.subject}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-300">{q.topic}</span>
                  </div>
                  <div className="tabular-nums text-slate-300">
                    Banca {q.banca} · {q.year}
                  </div>
                </div>

                <p className="mt-2 text-xs font-medium text-amber-300">
                  {q.recommendedFor}
                </p>

                <p className="mt-3 text-sm text-white leading-relaxed">
                  {q.statement}
                </p>

                <div className="mt-4 space-y-2">
                  {q.options.map((opt, optIdx) => {
                    const selected = chosen === optIdx;
                    const showRight = isRevealed && optIdx === q.correctIndex;
                    const showWrong = isRevealed && selected && !isCorrect;

                    let styleClass =
                      'bg-slate-950 border-slate-800 text-slate-100 hover:border-slate-600';
                    if (showRight) {
                      styleClass = 'bg-emerald-950/60 border-emerald-500 text-emerald-100';
                    } else if (showWrong) {
                      styleClass = 'bg-red-950/60 border-red-500 text-red-100';
                    } else if (selected) {
                      styleClass = 'bg-amber-950/60 border-amber-400 text-white';
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                        }
                        className={`w-full text-left px-4 py-2.5 text-sm border rounded-lg transition-colors flex items-start gap-3 ${styleClass}`}
                      >
                        <span className="font-mono text-xs font-semibold mt-0.5 text-amber-300">
                          {String.fromCharCode(65 + optIdx)})
                        </span>
                        <span className="flex-1">{opt}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={chosen === undefined}
                    onClick={() =>
                      setRevealed((prev) => ({ ...prev, [q.id]: true }))
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors disabled:opacity-40 whitespace-nowrap"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    Responder & Ver Comentário
                  </button>

                  {isRevealed && (
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold">
                      {isCorrect ? (
                        <span className="text-emerald-400 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" />
                          Resposta correta
                        </span>
                      ) : (
                        <span className="text-red-400 inline-flex items-center gap-1">
                          <XCircle className="w-4 h-4" />
                          Gabarito: Letra {String.fromCharCode(65 + q.correctIndex)}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {isRevealed && (
                  <div className="mt-4 p-4 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 leading-relaxed">
                    <strong className="text-amber-300">Comentário do Prof. Aldo Maurício:</strong>{' '}
                    {q.commentary}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
