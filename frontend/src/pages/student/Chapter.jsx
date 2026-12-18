import { useState, useEffect, useRef } from 'react';
import AppShell from '../../components/AppShell';
import Card from '../../components/Card';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api';
import { streamTTS, speakText, PROFILE_MAP, ALLOWED_PLACEHOLDERS } from '../../utils/tts';


export default function Chapter() {
  const { user } = useAuth();

  // Curriculum cascade
  const [curricula, setCurricula] = useState([]);
  const [curriculumData, setCurriculumData] = useState(null);
  const [selectedC, setSelectedC] = useState('');
  const [selectedM, setSelectedM] = useState('');
  const [selectedA, setSelectedA] = useState('');

  // Student profile for placeholder pre-fill
  const [profile, setProfile] = useState({});

  // Placeholders
  const [placeholders, setPlaceholders] = useState([]); // [{key, label, value}]

  // Drill state
  const [step, setStep] = useState('select'); // select | placeholders | drill | done
  const [story, setStory] = useState('');
  const [questions, setQuestions] = useState([]);
  const [qIndex, setQIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Audio
  const [audioReady, setAudioReady] = useState(false);
  const [audioUrl, setAudioUrl] = useState('');
  const [audioStatus, setAudioStatus] = useState('');
  const audioRef = useRef(null);
  const latestUrlRef = useRef('');
  const pendingAudioTimeRef = useRef(0);
  const resumeAudioRef = useRef(true);

  useEffect(() => {
    api.get('/api/story/curricula')
      .then(d => setCurricula(d?.curricula || []))
      .catch(() => setCurricula([]));
  }, []);

  useEffect(() => {
    if (!user?.student_id) return;
    api.get(`/api/students/${user.student_id}`)
      .then(d => setProfile(d || {}))
      .catch(() => setProfile({}));
  }, [user]);

  const handleCurriculumChange = async (name) => {
    setSelectedC(name); setSelectedM(''); setSelectedA(''); setCurriculumData(null);
    if (!name) return;
    try {
      setCurriculumData(await api.get(`/api/story/curricula/${name}`));
    } catch (err) {
      setError(err.mesbrand || 'Failed to load curriculum.');
    }
  };

  const modules = curriculumData?.modules || [];
  const selectedModule = modules.find(m => String(m.module_number) === selectedM);
  const activities = selectedModule?.activities || [];
  const selectedActivity = activities.find(a => a.activity_id === selectedA);

  const goToPlaceholders = () => {
    if (!selectedA) return;
    const map = PROFILE_MAP(profile);
    setPlaceholders(ALLOWED_PLACEHOLDERS.map(({ key, label }) => ({
      key,
      label,
      value: map[key] || '',
    })));
    setError('');
    setStep('placeholders');
  };

  const setPhValue = (key, val) => {
    setPlaceholders(ps => ps.map(p => p.key === key ? { ...p, value: val } : p));
  };

  const startDrill = async () => {
    setLoading(true); setError('');
    setStory(''); setQuestions([]); setAudioReady(false); setAudioUrl(''); setAudioStatus('');
    latestUrlRef.current = '';
    if (audioRef.current) { audioRef.current.pause(); audioRef.current.removeAttribute('src'); }
    const placeholder_values = {};
    placeholders.forEach(p => { if (p.value) placeholder_values[p.key] = p.value; });
    let res;
    try {
      res = await api.post('/api/chapters/learn', {
        curriculum: selectedC,
        module_number: parseInt(selectedM),
        activity_id: selectedA,
        placeholder_values,
      });
    } catch (err) {
      setLoading(false);
      setStep('placeholders');
      setError(err.mesbrand || 'Failed to generate story.');
      return;
    }
    setLoading(false);
    if (res?.story) {
      setStory(res.story);
      setQuestions(res.questions || []);
      setQIndex(0); setFeedback(''); setAnswer('');
      setAudioReady(false); setAudioStatus('');
      setAudioUrl('');
      latestUrlRef.current = '';
      pendingAudioTimeRef.current = 0;
      resumeAudioRef.current = true;
      if (audioRef.current) { audioRef.current.pause(); audioRef.current.removeAttribute('src'); }
      setStep('drill');
      streamTTS(res.story, (url, status) => {
        setAudioStatus(status);
        if (url) {
          latestUrlRef.current = url;
          const currentAudio = audioRef.current;
          pendingAudioTimeRef.current = currentAudio?.currentTime || 0;
          resumeAudioRef.current = currentAudio ? !currentAudio.paused : true;
          setAudioUrl(url);
          setAudioReady(true);
        }
      });
    } else {
      setStory(''); setQuestions([]); setAudioReady(false); setAudioUrl(''); setAudioStatus('');
      setError('Failed to generate story. Check API/Groq key.');
    }
  };

  const submitAnswer = async () => {
    if (!answer.trim() || loading) return;
    const q = questions[qIndex];
    const expected = (q.expected_answer || '').toLowerCase().trim();
    const userAns = answer.trim().toLowerCase();
    const isCorrect = expected ? (userAns.includes(expected) || expected.includes(userAns)) : false;
    setLoading(true);
    try {
      // Recording the attempt is best-effort; the learner still gets feedback
      // below even if the mastery write fails.
      await api.post('/api/chapters/answer', {
        curriculum: selectedC,
        module_number: parseInt(selectedM),
        activity_id: selectedA,
        question: q.question,
        answer: answer.trim(),
        expected_answer: q.expected_answer || '',
        is_correct: isCorrect,
        misconception: isCorrect ? '' : `Student said: ${answer.trim()}`,
      });
    } catch {
      // Ignored on purpose; feedback is computed locally.
    } finally {
      setFeedback(isCorrect
        ? `Correct! Expected: ${q.expected_answer}`
        : `Not quite. Expected: ${q.expected_answer || '(see story)'}`);
      setAnswer('');
      setLoading(false);
    }
  };

  const nextQuestion = () => {
    if (qIndex + 1 >= questions.length) { setStep('done'); return; }
    setQIndex(i => i + 1);
    setFeedback('');
  };

  const reset = () => {
    setStep('select'); setStory(''); setQuestions([]); setQIndex(0);
    setFeedback(''); setAnswer(''); setError('');
    setAudioReady(false); setAudioUrl(''); setAudioStatus('');
    latestUrlRef.current = '';
    pendingAudioTimeRef.current = 0;
    resumeAudioRef.current = true;
    if (audioRef.current) { audioRef.current.pause(); audioRef.current.removeAttribute('src'); }
    setSelectedC(''); setSelectedM(''); setSelectedA(''); setCurriculumData(null);
  };

  return (
    <AppShell title="Chapter Mode">

      {/* STEP: select */}
      {step === 'select' && (
        <Card className="flex w-full max-w-xl flex-col gap-4">
          <p className="text-sm text-muted">Select a curriculum, module, and activity to begin.</p>
          <div>
            <label htmlFor="curriculum" className="label">Curriculum</label>
            <select id="curriculum" value={selectedC} onChange={e => handleCurriculumChange(e.target.value)} className="input">
              <option value="">Select curriculum…</option>
              {curricula.map(c => <option key={c.name} value={c.name}>{c.title || c.name}</option>)}
            </select>
          </div>
          {selectedC && (
            <div>
              <label htmlFor="module" className="label">Module</label>
              <select id="module" value={selectedM} onChange={e => { setSelectedM(e.target.value); setSelectedA(''); }} className="input">
                <option value="">Select module…</option>
                {modules.map(m => <option key={m.module_number} value={m.module_number}>{m.module_title || `Module ${m.module_number}`}</option>)}
              </select>
            </div>
          )}
          {selectedM && (
            <div>
              <label htmlFor="activity" className="label">Activity</label>
              <select id="activity" value={selectedA} onChange={e => setSelectedA(e.target.value)} className="input">
                <option value="">Select activity…</option>
                {activities.map(a => <option key={a.activity_id} value={a.activity_id}>{a.activity_name || a.activity_id}</option>)}
              </select>
            </div>
          )}
          {error && <p className="alert alert-error">{error}</p>}
          <button onClick={goToPlaceholders} disabled={!selectedA} className="btn btn-primary self-start">
            Continue
          </button>
        </Card>
      )}

      {/* STEP: placeholders */}
      {step === 'placeholders' && (
        <div className="flex flex-col gap-4 w-full">
          <Card title={`Fill in details — ${selectedActivity?.activity_name || selectedA}`}>
            {placeholders.length === 0 ? (
              <p className="text-sm text-muted mb-4">No personalisation fields for this activity.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
                {placeholders.map(p => (
                  <div key={p.key}>
                    <label className="label">
                      {p.label}
                      {p.optional && <span className="text-[10px] font-normal normal-case tracking-normal text-muted/60">(optional)</span>}
                    </label>
                    <input value={p.value} onChange={e => setPhValue(p.key, e.target.value)} className="input" placeholder={`Enter ${p.label.toLowerCase()}`} />
                  </div>
                ))}
              </div>
            )}
            {error && <p className="alert alert-error mb-3">{error}</p>}
            <div className="flex gap-3">
              <button onClick={startDrill} disabled={loading}
                className="btn btn-primary">
                {loading ? 'Generating story…' : 'Generate Story'}
              </button>
              <button onClick={() => setStep('select')}
                className="btn btn-secondary">
                Back
              </button>
            </div>
          </Card>
        </div>
      )}

      {/* STEP: drill */}
      {step === 'drill' && (
        <div className="flex flex-col gap-4 w-full">
          {story && (
            <Card title="Story">
              <p className="reading">{story}</p>
              {/* Audio player */}
              <div className="mt-4">
                {audioStatus && (
                  <p className="text-xs text-muted mb-2">{audioStatus}</p>
                )}
                {audioReady && audioUrl && (
                  <div className="flex items-center gap-3 rounded-xl bg-wash px-3 py-2">
                    <button
                      type="button"
                      onClick={() => audioRef.current?.paused ? audioRef.current.play() : audioRef.current?.pause()}
                      className="btn btn-primary shrink-0 px-3 py-2 text-xs"
                    >
                      Play audio
                    </button>
                    <audio
                      ref={audioRef}
                      src={audioUrl}
                      controls
                      className="min-w-0 flex-1 h-10"
                      onLoadedMetadata={() => {
                        const audio = audioRef.current;
                        if (!audio) return;
                        const targetTime = pendingAudioTimeRef.current;
                        if (targetTime > 0 && Number.isFinite(targetTime)) {
                          audio.currentTime = Math.min(targetTime, Math.max(0, audio.duration - 0.05));
                        }
                        if (resumeAudioRef.current) {
                          audio.play().catch(() => {
                            setAudioStatus('Audio is ready. Allow autoplay for localhost in Brave, or press Play audio.');
                          });
                        }
                      }}
                    />
                  </div>
                )}
              </div>
            </Card>
          )}

          {questions.length > 0 && (
            <Card title={`Question ${qIndex + 1} of ${questions.length}`}>
              <div className="flex items-start gap-3 mb-4">
                <p className="flex-1 text-base leading-8 text-ink">{questions[qIndex]?.question}</p>
                <button
                  onClick={() => speakText(questions[qIndex]?.question)}
                  className="btn btn-secondary shrink-0"
                  title="Read question aloud"
                >
                  Read aloud
                </button>
              </div>

              {feedback && (
                <div className={`alert mb-4 ${
                  feedback.startsWith('Correct')
                    ? 'alert-info !bg-ok-soft !text-ok'
                    : 'alert-error'
                }`}>
                  {feedback}
                </div>
              )}

              {!feedback ? (
                <div className="flex gap-3">
                  <input value={answer} onChange={e => setAnswer(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && submitAnswer()}
                    placeholder="Type your answer…"
                    className="input flex-1" />
                  <button onClick={submitAnswer} disabled={loading || !answer.trim()}
                    className="btn btn-primary">
                    {loading ? '…' : 'Submit'}
                  </button>
                </div>
              ) : (
                <div className="flex gap-3">
                  <button onClick={nextQuestion}
                    className="btn btn-primary">
                    {qIndex + 1 >= questions.length ? 'Finish' : 'Next Question'}
                  </button>
                  <button onClick={reset} className="btn btn-secondary">
                    Restart
                  </button>
                </div>
              )}
            </Card>
          )}
        </div>
      )}

      {/* STEP: done */}
      {step === 'done' && (
        <Card title="Chapter Complete">
          <p className="text-sm text-ink mb-4">All {questions.length} questions answered.</p>
          <button onClick={reset} className="btn btn-primary">
            Try Another
          </button>
        </Card>
      )}
    </AppShell>
  );
}
