import React, { useEffect, useState } from 'react';
import { ACADEMY_MODULES } from '../lib/academyData';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function AcademyPage() {
  const { user } = useAuth();
  const [active, setActive] = useState(ACADEMY_MODULES[0]);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [progress, setProgress] = useState({});

  useEffect(() => {
    if (user?.role !== 'student') return;
    apiRequest('/academy/progress')
      .then((d) => {
        const map = {};
        (d.progress || []).forEach((p) => {
          map[p.moduleId] = p;
        });
        setProgress(map);
      })
      .catch(() => {});
  }, [user]);

  const gradeQuiz = async () => {
    setSubmitted(true);
    const total = active.quiz.length;
    let right = 0;
    active.quiz.forEach((q, i) => {
      if (answers[i] === q.answerIndex) right += 1;
    });
    const score = Math.round((right / total) * 100);
    if (user?.role === 'student') {
      try {
        const d = await apiRequest('/academy/progress', {
          method: 'POST',
          body: { moduleId: active.id, score, totalQuestions: total, completed: score >= 70 },
        });
        setProgress((p) => ({ ...p, [active.id]: d.entry }));
      } catch {}
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold text-white">CyberShield Awareness Academy</h1>
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-4">
          {ACADEMY_MODULES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setActive(m);
                setAnswers({});
                setSubmitted(false);
              }}
              className={`w-full rounded-xl border p-3.5 text-left text-sm ${
                active.id === m.id
                  ? 'border-cyan-400 bg-cyan-500/15 text-white'
                  : 'border-slate-800 bg-slate-900/50 text-slate-300'
              }`}
            >
              <div className="flex justify-between font-semibold">
                <span>{m.title}</span>
                {progress[m.id]?.completed && <span className="text-xs text-emerald-300">Done</span>}
              </div>
              <p className="mt-1 text-xs text-slate-400">
                {m.level} | {m.duration}
              </p>
            </button>
          ))}
        </div>

        <div className="glass-card p-6 lg:col-span-8">
          <h2 className="font-display text-2xl font-bold text-white">{active.title}</h2>
          <p className="mt-2 text-sm text-slate-300">{active.summary}</p>
          {active.content.map((p) => (
            <p key={p} className="mt-3 text-sm text-slate-300">
              {p}
            </p>
          ))}
          <div className="mt-4 rounded-xl border border-cyan-400/20 bg-cyan-500/10 p-3.5 text-xs text-cyan-100">
            {active.example}
          </div>

          <div className="mt-6 border-t border-slate-800 pt-5">
            <h3 className="font-display text-lg font-semibold text-white">Quick Check</h3>
            {active.quiz.map((q, qi) => (
              <div key={q.question} className="mt-3">
                <p className="text-sm font-medium text-white">{q.question}</p>
                <div className="mt-2 space-y-1.5">
                  {q.options.map((op, oi) => (
                    <label
                      key={op}
                      className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs text-slate-200"
                    >
                      <input
                        type="radio"
                        name={`q-${qi}`}
                        checked={answers[qi] === oi}
                        onChange={() => setAnswers((a) => ({ ...a, [qi]: oi }))}
                      />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
                {submitted && (
                  <p className="mt-2 text-xs text-emerald-300">{q.explanation}</p>
                )}
              </div>
            ))}
            <button type="button" onClick={gradeQuiz} className="btn-primary mt-4">
              Submit Quiz
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}