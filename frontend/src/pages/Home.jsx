import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { startBrain } from './home/brain';
import { Figure } from './home/Figure';
import './home/home.css';

const HOME = { student: '/student/chapter', teacher: '/teacher/dashboard', parent: '/parent/profile', admin: '/admin/dashboard' };

// Draft abstract from docs/PAPER.md, without the result sentences that are still pending.
const ABSTRACT = 'Neurodivergent learners are poorly served by uniform instructional delivery, and the problem compounds in low-resource languages. NeuroLearn is an adaptive tutoring system that teaches a Malayalam special-education curriculum to learners with ADHD, dyslexia, autism and dyscalculia. It combines retrieval hardened for OCR noise with a tutoring graph that tracks intent and learning goals, adapts each explanation to the learner, and feeds comprehension results back into their reading level.';

export default function Home() {
  const { user } = useAuth();
  const canvasRef = useRef(null);
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const state = useRef({ scroll: 0, mouse: null, paused });
  const enter = user ? HOME[user.role] || '/login' : '/login';

  useEffect(() => { state.current.paused = paused; }, [paused]);

  useEffect(() => {
    const s = state.current;
    const canvas = canvasRef.current;
    const stop = startBrain(canvas, s);
    const previous = document.body.style.background;
    document.body.style.background = '#f7f6f2';

    const onScroll = () => { s.scroll = window.scrollY / window.innerHeight; };
    const onMove = (e) => {
      const r = canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 2 - 1, y = 1 - ((e.clientY - r.top) / r.height) * 2;
      s.mouse = Math.abs(x) <= 1 && Math.abs(y) <= 1 ? [x, y] : null;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      stop?.();
      document.body.style.background = previous;
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <div className="home">
      <header className="nav wrap">
        <Link to="/" aria-label="NeuroLearn home"><img src="/logo.png" alt="NeuroLearn" /></Link>
        <nav>
          <a href="#method">How it works</a>
          <a href="#about">About</a>
          <Link to={enter} className="button small">{user ? 'Open prototype' : 'Sign in'}</Link>
        </nav>
      </header>

      <main>
        <section className="hero wrap">
          <canvas ref={canvasRef} className="brain" aria-hidden="true" />
          <div className="copy">
            <h1>A tutor that adapts to each child<span>.</span></h1>
            <p><span className="funded">Funded research</span> on adaptive tutoring for neurodivergent learners.</p>
            <Link to={enter} className="button">{user ? 'Open prototype' : 'Try the prototype'}</Link>
          </div>
          <button type="button" className="motion" onClick={() => setPaused(p => !p)} aria-pressed={paused}>
            {paused ? 'Play motion' : 'Pause motion'}
          </button>
        </section>

        <section id="method" className="method wrap">
          <h2>How it works</h2>
          <Figure paused={paused} />
        </section>

        <section id="about" className="about wrap">
          <p>
            <b>NeuroLearn</b> is a <b>funded research project</b> that asks: <b>what can AI do for neurodivergent
            people?</b> Can it adapt to the way each of them learns? Where does it help, and where does it fall short?
          </p>
          <p>
            We explore these questions with children with ADHD, dyslexia, autism and dyscalculia, in their own
            language, Malayalam.
          </p>
          <p>
            We visited <b>Kerala’s BUDS special schools</b> to learn from the children, and sought the insight of
            <b> expert teachers</b> and of <b>people who already build technology</b> for neurodivergent people.
          </p>
          <p>
            Research and development is complete, and <b>clinical trials with learners begin in January 2027</b>.
          </p>
          <details>
            <summary>Read the abstract</summary>
            <p>{ABSTRACT}</p>
          </details>
        </section>
      </main>

      <footer className="wrap">
        <span>NeuroLearn, a research prototype</span>
        <Link to={enter}>{user ? 'Open prototype' : 'Sign in'}</Link>
      </footer>
    </div>
  );
}
