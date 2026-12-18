import { useState, useRef, useEffect, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import AppShell from '../../components/AppShell';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api';

let msgId = 0;
const uid = () => `${Date.now()}-${++msgId}`;
const newConvId = () => `conv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

function fmtDate(s) {
  if (!s) return '';
  const d = new Date(s);
  return isNaN(d) ? '' : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function Chat() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [convId, setConvId] = useState(() => newConvId());
  const [mesbrands, setMesbrands] = useState([
    { id: uid(), role: 'tutor', text: 'Hello! What would you like to learn today?' }
  ]);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState('question');
  const [loading, setLoading] = useState(false);
  const [lastTurnId, setLastTurnId] = useState(null);
  const [lastHint, setLastHint] = useState(null);
  const [checkQ, setCheckQ] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [mesbrands]);

  const loadConversations = useCallback(() => {
    if (!user?.student_id) return;
    api.get(`/api/students/${user.student_id}/conversations`)
      .then(d => setConversations(Array.isArray(d) ? d : []))
      .catch(() => setConversations([]));
  }, [user]);

  useEffect(() => { loadConversations(); }, [loadConversations]);

  // A turn carries both sides of an exchange, so each one expands into
  // a student bubble followed by a tutor bubble.
  const turnsToMesbrands = (turns) => {
    const out = [];
    for (const t of turns) {
      if (t.type === 'answer') {
        if (t.student_answer) out.push({ id: uid(), role: 'student', text: t.student_answer });
        const reply = t.feedback || t.answer;
        if (reply) out.push({ id: uid(), role: 'tutor', text: reply });
        if (t.remediation) out.push({ id: uid(), role: 'tutor', text: t.remediation });
      } else {
        if (t.question) out.push({ id: uid(), role: 'student', text: t.question });
        if (t.answer) out.push({ id: uid(), role: 'tutor', text: t.answer, sources: t.sources });
        if (t.check_question) out.push({ id: uid(), role: 'tutor', text: t.check_question });
      }
    }
    return out;
  };

  const loadConversation = async (id) => {
    try {
      const data = await api.get(`/api/conversations/${user.student_id}/${id}`);
      const msgs = turnsToMesbrands(data?.turns || []);
      if (msgs.length === 0) return;
      setMesbrands(msgs);
      setConvId(id);
      setMode('question');
      setCheckQ(null);
    } catch (err) {
      addMsg('tutor', `Could not load that conversation. ${err.mesbrand}`);
    }
  };

  const startNewConv = () => {
    setConvId(newConvId());
    setMesbrands([{ id: uid(), role: 'tutor', text: 'Hello! What would you like to learn today?' }]);
    setMode('question');
    setCheckQ(null);
    setInput('');
  };

  const deleteConv = async (id, e) => {
    e.stopPropagation();
    try {
      await api.delete(`/api/conversations/${id}`);
      setConversations(cs => cs.filter(c => (c.id || c.conversation_id) !== id));
      if (convId === id) startNewConv();
    } catch (err) {
      addMsg('tutor', `Could not delete that conversation. ${err.mesbrand}`);
    }
  };

  const addMsg = (role, text, sources) =>
    setMesbrands(prev => [...prev, { id: uid(), role, text, sources }]);

  const sendQuestion = async () => {
    if (!input.trim() || loading) return;
    const q = input.trim(); setInput('');
    addMsg('student', q);
    setLoading(true); setCheckQ(null);
    try {
      const res = await api.post('/api/tutor/question', {
        student_id: user.student_id,
        conversation_id: convId,
        question: q,
        context: {},
      });
      if (res?.answer) {
        addMsg('tutor', res.answer, res.sources);
        if (res.check_question) {
          setCheckQ(res.check_question);
          setLastTurnId(res.turn_id);
          setLastHint(res.check_answer_hint);
          setMode('answer');
        }
      } else {
        addMsg('tutor', 'Sorry, I had trouble answering that.');
      }
    } catch (err) {
      addMsg('tutor', `Sorry, I had trouble answering that. ${err.mesbrand}`);
    } finally {
      setLoading(false);
      loadConversations();
    }
  };

  const sendAnswer = async () => {
    if (!input.trim() || loading) return;
    const ans = input.trim(); setInput('');
    addMsg('student', ans);
    setLoading(true); setCheckQ(null);
    try {
      const res = await api.post('/api/tutor/answer', {
        student_id: user.student_id,
        conversation_id: convId,
        turn_id: lastTurnId,
        student_answer: ans,
        check_answer_hint: lastHint,
      });
      if (res?.feedback) addMsg('tutor', res.feedback);
      if (res?.remediation) addMsg('tutor', res.remediation);
    } catch (err) {
      addMsg('tutor', `Sorry, I could not check that answer. ${err.mesbrand}`);
    } finally {
      setMode('question');
      setLoading(false);
    }
  };

  const handleSend = () => mode === 'question' ? sendQuestion() : sendAnswer();

  return (
    <AppShell title="Chat with Tutor">
      <div className="flex flex-col gap-5 md:h-[calc(100vh-200px)] md:min-h-[460px] md:flex-row">

        {/* Conversation sidebar */}
        <aside className="flex shrink-0 flex-col gap-3 md:w-52">
          <button onClick={startNewConv} className="btn btn-secondary w-full">
            New conversation
          </button>
          <div className="flex max-h-32 flex-col gap-1 overflow-y-auto md:max-h-none md:flex-1">
            {conversations.length === 0 ? (
              <p className="text-xs text-muted px-1 mt-2">No past conversations yet.</p>
            ) : conversations.map(c => {
              const id = c.id || c.conversation_id;
              const active = convId === id;
              return (
                <div key={id} onClick={() => loadConversation(id)}
                  className={`group flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer text-[13px] transition-colors ${active ? 'bg-brand-soft text-ink' : 'hover:bg-wash text-muted hover:text-ink'}`}>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium truncate text-[12px]">Conversation</p>
                    <p className="text-[11px] text-muted/70">{fmtDate(c.created_at)}{c.mesbrand_count ? ` · ${c.mesbrand_count} msgs` : ''}</p>
                  </div>
                  <button onClick={e => deleteConv(id, e)}
                    className="ml-1 opacity-0 focus:opacity-100 group-hover:opacity-100 text-[11px] text-bad hover:text-bad px-1 py-0.5 transition-opacity shrink-0">
                    Del
                  </button>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Chat area */}
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="card flex max-h-[60vh] min-h-[320px] flex-1 flex-col gap-4 overflow-y-auto md:max-h-none md:min-h-0">
            {mesbrands.map(m => (
              <div key={m.id} className={`flex ${m.role === 'student' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-[15px] leading-7 md:max-w-[75%] ${
                  m.role === 'student'
                    ? 'rounded-br-md bg-brand text-white'
                    : 'rounded-bl-md bg-wash text-ink'
                }`}>
                  {m.role === 'tutor' ? (
                    <ReactMarkdown
                      components={{
                        p: ({ children }) => <p className="mb-1.5 last:mb-0">{children}</p>,
                        strong: ({ children }) => <strong className="font-medium">{children}</strong>,
                        em: ({ children }) => <em className="italic">{children}</em>,
                        ul: ({ children }) => <ul className="list-disc list-inside mb-1.5 space-y-0.5">{children}</ul>,
                        ol: ({ children }) => <ol className="list-decimal list-inside mb-1.5 space-y-0.5">{children}</ol>,
                        li: ({ children }) => <li>{children}</li>,
                        h1: ({ children }) => <p className="font-medium text-base mb-1">{children}</p>,
                        h2: ({ children }) => <p className="font-medium mb-1">{children}</p>,
                        h3: ({ children }) => <p className="font-medium mb-1">{children}</p>,
                        code: ({ children }) => <code className="bg-black/10 rounded px-1 font-mono text-xs">{children}</code>,
                        blockquote: ({ children }) => <blockquote className="border-l-2 border-brand/40 pl-2 italic opacity-80">{children}</blockquote>,
                      }}
                    >
                      {m.text}
                    </ReactMarkdown>
                  ) : m.text}

                  {/* Retrieval citations: which curriculum page the answer came from. */}
                  {m.role === 'tutor' && m.sources?.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-ink/10 flex flex-wrap gap-1.5">
                      {m.sources.map((s, i) => (
                        <span
                          key={`${m.id}-src-${i}`}
                          title={s.excerpt || ''}
                          className="text-[10px] leading-none px-2 py-1 rounded-full bg-brand-soft text-brand-dark font-medium"
                        >
                          {s.source}{s.page != null ? ` · p.${s.page}` : ''}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="animate-pulse rounded-2xl rounded-bl-md bg-wash px-4 py-3 text-sm text-muted">Thinking…</div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {checkQ && (
            <div className="rounded-xl bg-brand-soft px-4 py-3">
              <p className="text-xs font-medium text-brand-dark mb-1">Check question</p>
              <p className="text-sm text-ink">{checkQ}</p>
            </div>
          )}

          <div className="flex gap-2">
            <input
              value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())}
              placeholder={mode === 'answer' ? 'Type your answer…' : 'Ask a question…'}
              disabled={loading}
              className="input min-w-0 flex-1 py-3"
            />
            <button onClick={handleSend} disabled={loading || !input.trim()}
              className="btn btn-primary">
              {mode === 'answer' ? 'Answer' : 'Send'}
            </button>
            {mode === 'answer' && (
              <button onClick={() => { setMode('question'); setCheckQ(null); }}
                className="btn btn-secondary">
                Skip
              </button>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
