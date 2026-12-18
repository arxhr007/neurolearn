// The model side of the tutor as one animated drawing: the textbook pipeline on
// top, the question path in the middle, the answer and memory loop below.
// Routes follow backend/langgraph_app/graph/builder.py and graph/mastery.py.
import { useEffect, useRef, useState } from 'react';

const K = 0.62, T = 11;                            // plate slope and thickness

// An upright plate seen at an angle. `children` are drawn skewed onto its face.
function Plate({ id, x, y, w = 54, h = 110, fill = 'face', children }) {
  const dy = w * K;
  return (
    <g className="part" data-node={id}>
      <path className="side" d={`M${x + w} ${y + dy}l${T} -${T * 0.45}v${h}l-${T} ${T * 0.45}z`} />
      <path className="side" d={`M${x} ${y}l${T} -${T * 0.45}l${w} ${dy}l-${T} ${T * 0.45}z`} />
      <path className={fill} d={`M${x} ${y}l${w} ${dy}v${h}l-${w} -${dy}z`} />
      <g transform={`matrix(1 ${K} 0 1 ${x} ${y})`}>{children}</g>
    </g>
  );
}

function Cube({ x, y, s = 20, tone = '', delay }) {
  const b = s * 0.55;
  return (
    <g className={`cube ${tone}`} style={{ animationDelay: `${delay}s` }}>
      <path className="face" d={`M${x} ${y}l${s} -${b}l${s} ${b}l-${s} ${b}z`} />
      <path className="side" d={`M${x} ${y}l${s} ${b}v${s}l-${s} -${b}z`} />
      <path className="shade" d={`M${x + 2 * s} ${y}l-${s} ${b}v${s}l${s} -${b}z`} />
    </g>
  );
}

// A flat slab seen from above, used for books and for stored memories.
function Slab({ x, y, w = 66, d = 26, h = 9 }) {
  return (
    <g className="slab">
      <path className="face" d={`M${x} ${y}l${w} -${d / 2}l${d} ${d / 2}l-${w} ${d / 2}z`} />
      <path className="side" d={`M${x} ${y}l${d} ${d / 2}v${h}l-${d} -${d / 2}z`} />
      <path className="shade" d={`M${x + d} ${y + d / 2}l${w} -${d / 2}v${h}l-${w} ${d / 2}z`} />
    </g>
  );
}

const Label = ({ x, y, children }) => (
  <text className="mark" x={x} y={y}>
    {[].concat(children).map((line, i) => <tspan key={line} x={x} dy={i ? 17 : 0}>{line}</tspan>)}
  </text>
);

// The technology behind a part, set under its name.
const Tech = ({ x, y, children }) => (
  <text className="tech" x={x} y={y}>
    {[].concat(children).map((line, i) => <tspan key={line} x={x} dy={i ? 14 : 0}>{line}</tspan>)}
  </text>
);

// Every wire the signal can travel.
const WIRES = {
  qm: 'M70 300C120 332 158 268 203 300',
  mg: 'M203 300C228 282 258 318 289 300',
  gb: 'M289 300C335 332 378 268 424 300',
  ba: 'M424 300C475 332 525 268 582 300',
  ah: 'M582 300C635 332 682 268 733 300',
  again: 'M733 300C724 178 604 172 582 300',
  hk: 'M733 300C772 268 822 332 863 300',
  ko: 'M863 300C915 268 965 332 1048 300',
  ka: 'M863 300C975 336 985 446 905 490',
  aj: 'M905 490C860 524 815 456 768 490',
  jm: 'M768 490C725 456 685 524 635 490',
  ms: 'M635 490C585 524 520 456 468 490',
  mb: 'M635 490C668 405 592 388 582 300',
  gd: 'M289 300C300 385 240 410 262 490',
  mh: 'M203 300C178 395 92 385 112 490',
};

const PIPE = 'M178 100C230 68 270 128 322 100C360 80 395 122 440 100C500 106 478 215 424 290';

// Each scenario is a list of [wire, part reached, what is happening].
const ASK = [
  ['qm', 'meaning', 'Intent classification: rule fast-path, then an LLM'],
  ['mg', 'goal', 'Goal-drift detection against the teacher-assigned objective'],
];
const EXPLAIN = [
  ...ASK,
  ['gb', 'books', 'Hybrid retrieval: dense search followed by lexical reranking'],
  ['ba', 'rewrite', 'Profile-conditioned generation: reading age, learning style, interests, support needs'],
  ['ah', 'hard', 'Complexity gate: lexical heuristics, escalating to an LLM judge'],
];
const REPLY = [
  ['ka', 'answer', 'Capturing the learner response'],
  ['aj', 'judge', 'LLM evaluation of the response against the retrieved context'],
  ['jm', 'memory', 'Writing a mastery event to the learner model'],
];

const SCENARIOS = [
  ['Concept query', 'ask', [...EXPLAIN, ['hk', 'check', 'Generating a comprehension probe with an expected answer'], ['ko', null, 'Awaiting the learner response']]],
  ['Complexity revision', 'ask', [...EXPLAIN, ['again', 'rewrite', 'Bounded revision: one simplification pass'], ['ah', 'hard', 'Re-scoring against the complexity gate'], ['hk', 'check', 'Generating a comprehension probe']]],
  ['Correct response', 'check', [...REPLY, ['mb', 'rewrite', 'Adapting reading age from the recent mastery window']]],
  ['Remediation', 'check', [...REPLY, ['ms', 'simpler', 'Remediation: regenerating a simpler explanation']]],
  ['Goal drift', 'ask', [...ASK, ['gd', 'steer', 'Drift detected: redirecting to the active learning goal']]],
  ['Small-talk bypass', 'ask', [['qm', 'meaning', 'Intent classification: small talk'], ['mh', 'hi', 'Direct reply, retrieval skipped']]],
];

const SPEED = 190;                                 // viewBox units per second
const DWELL = 0.55;                                // pause on each part, seconds
const HOLD = 1.6;                                  // pause at the end of a scenario

export function Figure({ paused }) {
  const svgRef = useRef(null);
  const [scenario, setScenario] = useState(0);
  const [caption, setCaption] = useState(SCENARIOS[0][2][0][2]);
  const pausedRef = useRef(paused);
  useEffect(() => { pausedRef.current = paused; }, [paused]);

  useEffect(() => {
    const svg = svgRef.current;
    const [, start, steps] = SCENARIOS[scenario];
    const token = svg.querySelector('.token');
    const trail = svg.querySelector('.trail');
    const dots = svg.querySelectorAll('.drop');
    const pipe = svg.querySelector('.pipe');
    const wires = steps.map(([key]) => svg.querySelector(`[data-wire="${key}"]`));
    const lengths = wires.map(w => w.getTotalLength());
    const pipeLength = pipe.getTotalLength();
    const light = (id) => id && svg.querySelectorAll(`[data-node="${id}"]`).forEach(n => n.classList.add('on'));

    svg.querySelectorAll('.part.on').forEach(n => n.classList.remove('on'));
    light(start);

    let frame, last = performance.now(), visible = false;
    let step = 0, t = 0, waiting = 0, drift = 0;
    let done = '';                                 // trail already travelled
    setCaption(steps[0][2]);

    const loop = (now) => {
      frame = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible || pausedRef.current) return;

      // passages keep arriving from the textbooks
      drift += dt * 0.16;
      dots.forEach((dot, i) => {
        const p = pipe.getPointAtLength(((drift + i / dots.length) % 1) * pipeLength);
        dot.setAttribute('cx', p.x);
        dot.setAttribute('cy', p.y);
      });

      if (waiting > 0) {
        waiting -= dt;
        if (waiting <= 0) {
          if (step === steps.length - 1) { setScenario(s => (s + 1) % SCENARIOS.length); return; }
          done += WIRES[steps[step][0]];
          step += 1;
          t = 0;
          setCaption(steps[step][2]);
        }
        return;
      }

      t = Math.min(1, t + (dt * SPEED) / lengths[step]);
      const at = t * lengths[step];
      const p = wires[step].getPointAtLength(at);
      token.setAttribute('transform', `translate(${p.x} ${p.y})`);

      // on narrow screens the drawing is wider than the view: follow the signal
      const box = svg.parentElement;
      if (box.scrollWidth > box.clientWidth) {
        const target = (p.x / 1080) * svg.clientWidth - box.clientWidth / 2;
        box.scrollLeft += (Math.max(0, target) - box.scrollLeft) * 0.12;
      }

      // the trail: finished wires, plus the part of this one already covered
      let partial = `M${wires[step].getPointAtLength(0).x} ${wires[step].getPointAtLength(0).y}`;
      for (let i = 1; i <= 24; i++) {
        const q = wires[step].getPointAtLength((at * i) / 24);
        partial += `L${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
      }
      trail.setAttribute('d', done + partial);

      if (t === 1) {
        light(steps[step][1]);
        waiting = step === steps.length - 1 ? HOLD : DWELL;
      }
    };

    // with motion off, show the whole route at once
    if (pausedRef.current) {
      trail.setAttribute('d', steps.map(([key]) => WIRES[key]).join(''));
      steps.forEach(([, id]) => light(id));
      const end = wires.at(-1).getPointAtLength(lengths.at(-1));
      token.setAttribute('transform', `translate(${end.x} ${end.y})`);
      setCaption(steps.at(-1)[2]);
    } else {
      const origin = wires[0].getPointAtLength(0);
      token.setAttribute('transform', `translate(${origin.x} ${origin.y})`);
      trail.setAttribute('d', '');
    }

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.15 });
    io.observe(svg);
    frame = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(frame); io.disconnect(); };
  }, [scenario]);

  return (
    <>
      <div className="tabs" role="group" aria-label="Choose what happens">
        {SCENARIOS.map(([name], i) => (
          <button key={name} type="button" aria-pressed={i === scenario} onClick={() => setScenario(i)}>{name}</button>
        ))}
      </div>

      <p className="caption" aria-live="polite"><b>{SCENARIOS[scenario][0]}.</b> {caption}</p>

      <div className="scroll">
        <svg ref={svgRef} className={`figure ${paused ? 'still' : ''}`} viewBox="0 0 1080 630" role="img" aria-label="Textbooks are scanned into passages. A question is understood, checked against the learning goal, matched to passages, rewritten for the child and followed by one question. The answer is judged and remembered, which shapes later explanations. Off-goal questions are steered back, and greetings are answered directly.">
          <defs>
            <pattern id="hatching" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-32)">
              <rect width="7" height="7" fill="var(--paper)" />
              <line x1="0" y1="0" x2="0" y2="7" stroke="var(--ink)" strokeWidth="1.2" />
            </pattern>
          </defs>

          {Object.entries(WIRES).map(([key, d]) => <path key={key} data-wire={key} className="wire" d={d} />)}
          <path className="wire pipe" d={PIPE} />
          <path className="trail" d="" />
          {[0, 1, 2, 3, 4].map(i => <circle key={i} className="drop" r="3.2" cx="178" cy="100" />)}

          {/* textbook pipeline */}
          <g className="part">
            <Slab x={96} y={112} /><Slab x={90} y={98} /><Slab x={100} y={84} />
          </g>
          <Label x={140} y={164}>curriculum corpus</Label>
          <Tech x={140} y={180}>Malayalam PDFs</Tech>
          <Plate x={298} y={52} w={44} h={70}>
            <path className="line" d="M9 18h26M9 30h26M9 42h16" />
            <path className="scan" d="M4 14h36" />
          </Plate>
          <Label x={326} y={164}>OCR ingestion</Label>
          <Tech x={326} y={180}>Tesseract</Tech>
          {[[414, 82], [440, 70], [440, 98]].map(([x, y], i) => <Cube key={i} x={x} y={y} s={13} delay={i * 0.3} />)}
          <Label x={552} y={82}>chunk embeddings</Label>
          <Tech x={552} y={99}>{['multilingual vectors', 'Chroma, cosine HNSW']}</Tech>

          {/* what runs the whole thing */}
          <Label x={910} y={92}>orchestration</Label>
          <Tech x={910} y={109}>LangGraph state machine</Tech>

          {/* the question path */}
          <Plate id="ask" x={38} y={228}>
            <path className="line" d="M9 30h36v32H24l-9 10v-10h-6z" />
            <text className="glyph" x="27" y="53">?</text>
          </Plate>
          <Label x={70} y={398}>learner utterance</Label>
          <Tech x={70} y={415}>Malayalam text</Tech>

          <Plate id="meaning" x={171} y={228}>
            <path className="line" d="M12 34h30M12 46h30M12 58h18" />
          </Plate>
          <Label x={188} y={203}>intent classification</Label>
          <Tech x={188} y={219}>rules, then LLM</Tech>
          <Plate id="goal" x={257} y={228}>
            <circle className="line" cx="27" cy="55" r="19" />
            <circle className="line" cx="27" cy="55" r="9" />
            <circle className="dot" cx="27" cy="55" r="3.5" />
          </Plate>
          <Label x={292} y={392}>{['goal-drift', 'detection']}</Label>
          <Tech x={292} y={427}>LLM check</Tech>

          <g className="part" data-node="books">
            <Cube x={384} y={272} delay={0} /><Cube x={428} y={272} delay={0.5} />
            <Cube x={406} y={296} delay={0.2} /><Cube x={384} y={320} delay={0.7} />
            <Cube x={428} y={320} tone="picked" delay={0.4} />
          </g>
          <Label x={424} y={386}>hybrid retrieval</Label>
          <Tech x={424} y={403}>{['similarity floor,', 'dedup, lexical rerank']}</Tech>

          <Plate id="rewrite" x={522} y={228} fill="hatched" />
          <Plate id="rewrite" x={576} y={228} fill="hatched" />
          <Label x={580} y={398}>{['profile-conditioned', 'generation']}</Label>
          <Tech x={580} y={433}>large language model</Tech>

          <Plate id="hard" x={701} y={228}>
            <path className="line" d="M12 70h30M16 70V54M27 70V44M38 70V32" />
          </Plate>
          <Label x={728} y={398}>complexity gate</Label>
          <Tech x={728} y={415}>heuristics, then LLM</Tech>
          <Label x={660} y={174}>bounded revision</Label>
          <Tech x={660} y={190}>a single retry</Tech>

          <Plate id="check" x={831} y={228}>
            <text className="glyph big" x="27" y="66">?</text>
          </Plate>
          <Label x={866} y={203}>comprehension probe</Label>
          <Tech x={866} y={219}>with expected answer</Tech>
          <path className="head" d="M1036 292l20 8l-20 10l6 -9z" />

          {/* the answer and memory loop */}
          <Plate id="answer" x={874} y={430} w={54} h={86}>
            <path className="line" d="M9 22h36v30H30l-9 10v-10H9z" />
          </Plate>
          <Label x={906} y={574}>{['learner', 'response']}</Label>
          <Tech x={906} y={610}>Malayalam text</Tech>
          <Plate id="judge" x={736} y={430} h={86}>
            <circle className="line" cx="27" cy="42" r="18" />
            <path className="line" d="M19 42l6 8l12 -16" />
          </Plate>
          <Label x={768} y={574}>{['response', 'evaluation']}</Label>
          <Tech x={768} y={610}>LLM judge</Tech>
          <g className="part" data-node="memory">
            <Slab x={594} y={508} /><Slab x={594} y={492} /><Slab x={594} y={476} />
          </g>
          <Label x={640} y={574}>learner model</Label>
          <Tech x={640} y={592}>{['mastery events,', 'reading age']}</Tech>
          <Plate id="simpler" x={436} y={430} h={86} fill="hatched" />
          <Label x={468} y={574}>remediation</Label>
          <Tech x={468} y={592}>LLM rewrite</Tech>

          {/* side branches */}
          <Plate id="steer" x={236} y={440} w={44} h={70}>
            <path className="line" d="M32 24C30 46 16 48 12 44M18 34l-7 10l12 4" />
          </Plate>
          <Label x={262} y={574}>{['goal', 'redirection']}</Label>
          <Tech x={262} y={610}>Malayalam nudge</Tech>
          <Plate id="hi" x={88} y={440} w={44} h={70}>
            <text className="glyph" x="22" y="42">hi</text>
          </Plate>
          <Label x={114} y={574}>{['small-talk', 'bypass']}</Label>
          <Tech x={114} y={610}>no retrieval</Tech>

          <g className="token" transform="translate(70 300)">
            <circle className="halo" r="13" />
            <circle r="6" />
          </g>
        </svg>
      </div>
    </>
  );
}
