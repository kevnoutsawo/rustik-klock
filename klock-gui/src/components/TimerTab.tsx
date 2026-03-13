import { TimerData } from '../hooks/useKlock';

interface Props {
  data: TimerData;
  onToggle: () => Promise<void>;
  onReset: () => Promise<void>;
  onPreset: (mins: number) => Promise<void>;
  onAdjust: (field: string, delta: number) => Promise<void>;
}

/* ── SVG Dial geometry ── */
const SIZE = 260;
const C = SIZE / 2;            // center 130
const R = 105;                 // arc radius
const CIRC = 2 * Math.PI * R;  // circumference
const TICK_OUT = 123;
const TICK_IN_MAJ = 115;
const TICK_IN_MIN = 119;
const ARC_W = 7;               // arc stroke width

/** Replace digits with 8 for ghost-segment overlay */
function ghostOf(t: string) { return t.replace(/\d/g, '8'); }

/** Build 60 tick marks (every 6°, majors at multiples of 5) */
function ticks() {
  const out: { x1: number; y1: number; x2: number; y2: number; major: boolean }[] = [];
  for (let i = 0; i < 60; i++) {
    const a = (i * 6 - 90) * (Math.PI / 180);
    const major = i % 5 === 0;
    const ri = major ? TICK_IN_MAJ : TICK_IN_MIN;
    out.push({
      x1: C + ri * Math.cos(a),
      y1: C + ri * Math.sin(a),
      x2: C + TICK_OUT * Math.cos(a),
      y2: C + TICK_OUT * Math.sin(a),
      major,
    });
  }
  return out;
}
const TICKS = ticks();

export default function TimerTab({ data, onToggle, onReset, onPreset, onAdjust }: Props) {
  const isRunning = data.state === 'running';
  const isPaused  = data.state === 'paused';
  const isFinished = data.state === 'finished'
    || (data.progress <= 0 && (isRunning || isPaused));

  const dashOffset = CIRC * (1 - data.progress);

  return (
    <div className={`tm ${isFinished ? 'tm-alarm' : ''}`}>

      {/* ════════════════════════════════════════════
          DIAL — Rotary encoder / studio monitor knob
          ════════════════════════════════════════════ */}
      <div className="tm-dial-housing">
        <svg
          className="tm-dial-svg"
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          width="100%"
        >
          <defs>
            <filter id="arcGlow">
              <feDropShadow dx="0" dy="0" stdDeviation="3"
                floodColor="rgba(245,166,35,0.45)" floodOpacity="1" />
            </filter>
            <filter id="arcGlowRed">
              <feDropShadow dx="0" dy="0" stdDeviation="3"
                floodColor="rgba(231,76,60,0.45)" floodOpacity="1" />
            </filter>
          </defs>

          {/* Tick marks */}
          {TICKS.map((t, i) => (
            <line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2}
              stroke={t.major ? 'var(--text-dim)' : 'rgba(85,85,80,0.35)'}
              strokeWidth={t.major ? 1.5 : 0.7}
            />
          ))}

          {/* Background groove ring */}
          <circle cx={C} cy={C} r={R}
            fill="none"
            stroke="#0e0e10"
            strokeWidth={ARC_W + 2}
            style={{
              filter: 'drop-shadow(0 0 1px rgba(0,0,0,0.8))',
            }}
          />
          <circle cx={C} cy={C} r={R}
            fill="none"
            stroke="rgba(255,255,255,0.03)"
            strokeWidth={ARC_W}
          />

          {/* Filled progress arc */}
          <circle
            className={`tm-arc ${isFinished ? 'tm-arc-alarm' : ''}`}
            cx={C} cy={C} r={R}
            fill="none"
            stroke="var(--accent-amber)"
            strokeWidth={ARC_W}
            strokeLinecap="round"
            strokeDasharray={CIRC}
            strokeDashoffset={dashOffset}
            transform={`rotate(-90 ${C} ${C})`}
            filter="url(#arcGlow)"
            style={{ transition: isRunning ? 'stroke-dashoffset 0.3s linear' : 'stroke-dashoffset 0.15s ease' }}
          />
        </svg>

        {/* Center display — recessed circular bay */}
        <div className="tm-center">
          <div className="tm-center-bezel">
            <div className={`tm-center-screen ${isFinished ? 'tm-screen-alarm' : ''}`}>
              <span className="tm-ghost" aria-hidden="true">{ghostOf(data.time)}</span>
              <span className={`tm-digits ${isFinished ? 'tm-digits-alarm' : ''}`}>{data.time}</span>
            </div>
            <div className="tm-center-status">
              <span className={`tm-status-led ${isRunning ? 'led-run' : ''} ${isFinished ? 'led-alarm' : ''}`}></span>
              <span className="tm-status-txt">
                {isFinished ? 'DONE' : isRunning ? 'COUNTING' : isPaused ? 'PAUSED' : 'IDLE'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Adjust controls (compact recessed strip) ── */}
      <div className="tm-adj-strip">
        <div className="tm-adj-col">
          <button className="tm-adj-btn" onClick={() => onAdjust('hours', 1)}>&#9650;</button>
          <span className="tm-adj-lbl">HRS</span>
          <button className="tm-adj-btn" onClick={() => onAdjust('hours', -1)}>&#9660;</button>
        </div>
        <div className="tm-adj-col">
          <button className="tm-adj-btn" onClick={() => onAdjust('minutes', 1)}>&#9650;</button>
          <span className="tm-adj-lbl">MIN</span>
          <button className="tm-adj-btn" onClick={() => onAdjust('minutes', -1)}>&#9660;</button>
        </div>
        <div className="tm-adj-col">
          <button className="tm-adj-btn" onClick={() => onAdjust('seconds', 1)}>&#9650;</button>
          <span className="tm-adj-lbl">SEC</span>
          <button className="tm-adj-btn" onClick={() => onAdjust('seconds', -1)}>&#9660;</button>
        </div>
      </div>

      {/* ── Preset Pads ── */}
      <div className="tm-pads-section">
        <span className="tm-section-lbl">Presets</span>
        <div className="tm-pads">
          {[1, 5, 10, 15, 30, 60].map(m => (
            <button key={m} className="tm-pad" onClick={() => onPreset(m)}>
              <span className="tm-pad-val">{m}</span>
              <span className="tm-pad-unit">min</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Transport Controls ── */}
      <div className="tm-transport">
        <button
          className={`tm-tr-btn tm-tr-play ${isRunning ? 'tm-tr-active' : ''}`}
          onClick={onToggle}
        >
          {/* Pulsing LED above button when running */}
          <span className={`tm-tr-led ${isRunning ? 'led-pulse' : ''}`}></span>
          <span className="tm-tr-icon">
            {isRunning ? (
              /* Pause bars */
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                <rect x="5" y="4" width="5" height="16" rx="1" />
                <rect x="14" y="4" width="5" height="16" rx="1" />
              </svg>
            ) : (
              /* Play triangle */
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                <polygon points="6,3 6,21 20,12" />
              </svg>
            )}
          </span>
          <span className="tm-tr-label">{isRunning ? 'Pause' : 'Start'}</span>
        </button>

        <button className="tm-tr-btn tm-tr-reset" onClick={onReset}>
          <span className="tm-tr-led"></span>
          <span className="tm-tr-icon">
            {/* Reset — circular arrow */}
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3.5 2v6h6" />
              <path d="M3.5 8a9 9 0 1 1 1.3 4.5" />
            </svg>
          </span>
          <span className="tm-tr-label">Reset</span>
        </button>
      </div>

      <style>{`
        /* ============================================================
           TIMER — Rotary Dial Layout
           ============================================================ */
        .tm {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: clamp(14px, 1.5vw, 24px);
          flex: 1;
          min-height: 0;
        }

        /* ── Alarm (completion) state ── */
        @keyframes tm-flash-arc {
          0%, 100% { stroke: var(--accent-amber); filter: url(#arcGlow); }
          50%      { stroke: var(--accent-red);   filter: url(#arcGlowRed); }
        }
        @keyframes tm-flash-text {
          0%, 100% {
            color: var(--accent-amber);
            text-shadow:
              0 0 12px rgba(245,166,35,0.7),
              0 0 30px rgba(245,166,35,0.3);
          }
          50% {
            color: var(--accent-red);
            text-shadow:
              0 0 12px rgba(231,76,60,0.7),
              0 0 30px rgba(231,76,60,0.3);
          }
        }
        @keyframes tm-buzz {
          0%, 100% { transform: translateX(0); }
          20%      { transform: translateX(-1px); }
          40%      { transform: translateX(1px); }
          60%      { transform: translateX(-1px); }
          80%      { transform: translateX(1px); }
        }
        @keyframes tm-led-pulse {
          0%, 100% {
            box-shadow:
              0 0 3px var(--accent-amber),
              0 0 8px rgba(245,166,35,0.5),
              0 0 16px rgba(245,166,35,0.2);
            opacity: 1;
          }
          50% {
            box-shadow:
              0 0 2px var(--accent-amber),
              0 0 4px rgba(245,166,35,0.3);
            opacity: 0.5;
          }
        }

        .tm-alarm {
          animation: tm-buzz 0.25s linear infinite;
        }
        .tm-arc-alarm {
          animation: tm-flash-arc 0.6s ease-in-out infinite !important;
          transition: none !important;
        }
        .tm-digits-alarm {
          animation: tm-flash-text 0.6s ease-in-out infinite;
        }
        .tm-screen-alarm {
          box-shadow:
            inset 0 0 20px rgba(245,166,35,0.08) !important;
        }

        /* ── Dial Housing ── */
        .tm-dial-housing {
          position: relative;
          width: min(50vh, 50vw);
          max-width: min(50vh, 50vw);
          aspect-ratio: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .tm-dial-svg {
          display: block;
        }
        .tm-arc {
          /* transition set inline for running vs idle */
        }

        /* ── Center Display (absolute over SVG) ── */
        .tm-center {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 56%;
        }
        .tm-center-bezel {
          background: #0a0a0c;
          border-radius: 50%;
          padding: 3px;
          box-shadow:
            inset 0 2px 8px rgba(0,0,0,0.9),
            inset 0 0 4px rgba(0,0,0,0.6),
            0 1px 0 rgba(255,255,255,0.06);
          border: 1px solid #000;
          overflow: hidden;
        }
        .tm-center-screen {
          position: relative;
          background: linear-gradient(180deg, #080808 0%, #0b0b0d 100%);
          border-radius: 50%;
          aspect-ratio: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
        }
        .tm-ghost {
          position: absolute;
          font-family: var(--font-readout);
          font-size: clamp(1.4rem, 2.5vw, 2.5rem);
          font-weight: 600;
          letter-spacing: 2px;
          color: rgba(255,255,255,0.035);
          pointer-events: none;
          user-select: none;
          line-height: 1;
        }
        .tm-digits {
          font-family: var(--font-readout);
          font-size: clamp(1.4rem, 2.5vw, 2.5rem);
          font-weight: 600;
          letter-spacing: 2px;
          color: var(--accent-amber);
          text-shadow:
            0 0 10px rgba(245,166,35,0.5),
            0 0 30px rgba(245,166,35,0.18),
            0 0 60px rgba(245,166,35,0.06);
          position: relative;
          z-index: 1;
          line-height: 1;
        }
        .tm-center-status {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          padding: 2px 0 4px;
          position: absolute;
          bottom: 12%;
          left: 0;
          right: 0;
        }
        .tm-status-led {
          width: 4px;
          height: 4px;
          border-radius: 50%;
          background: #2a2a2a;
          transition: all 0.2s;
        }
        .tm-status-led.led-run {
          background: var(--accent-amber);
          box-shadow:
            0 0 3px var(--accent-amber),
            0 0 6px rgba(245,166,35,0.4);
        }
        .tm-status-led.led-alarm {
          background: var(--accent-red);
          box-shadow:
            0 0 3px var(--accent-red),
            0 0 6px rgba(231,76,60,0.5);
        }
        .tm-status-txt {
          font-family: var(--font-label);
          font-size: 0.4rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.12em;
          color: var(--text-dim);
          text-shadow: var(--text-stamp);
        }

        /* ── Adjust Strip ── */
        .tm-adj-strip {
          display: flex;
          justify-content: center;
          gap: 20px;
          width: 100%;
          background: linear-gradient(180deg, #141416 0%, #111113 100%);
          border-radius: 4px;
          padding: 10px 16px;
          border: 1px solid rgba(0,0,0,0.3);
          border-bottom-color: rgba(255,255,255,0.03);
          box-shadow: inset 0 1px 3px rgba(0,0,0,0.4);
        }
        .tm-adj-col {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 3px;
        }
        .tm-adj-lbl {
          font-family: var(--font-label);
          font-size: 0.5rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: var(--text-secondary);
          text-shadow: var(--text-stamp);
        }
        .tm-adj-btn {
          width: 34px;
          height: 24px;
          border-radius: 3px;
          border: none;
          background: linear-gradient(180deg, #2a2a2e 0%, #242428 100%);
          color: var(--text-secondary);
          font-size: 0.6rem;
          cursor: pointer;
          box-shadow:
            0 2px 3px rgba(0,0,0,0.4),
            0 1px 0 #000,
            inset 0 1px 0 rgba(255,255,255,0.05);
          transition: all 0.08s;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .tm-adj-btn:active {
          box-shadow: inset 0 2px 4px rgba(0,0,0,0.5);
          transform: translateY(1px);
        }

        /* ── Preset Pads (MPC / Maschine style) ── */
        .tm-pads-section {
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin-top: auto;
        }
        .tm-section-lbl {
          font-family: var(--font-label);
          font-size: 0.5rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: var(--text-dim);
          text-shadow: var(--text-stamp);
          padding-left: 2px;
        }
        .tm-pads {
          display: grid;
          grid-template-columns: repeat(6, 1fr);
          gap: 6px;
          background: linear-gradient(180deg, #141416 0%, #111113 100%);
          border-radius: 4px;
          padding: 8px;
          border: 1px solid rgba(0,0,0,0.3);
          border-bottom-color: rgba(255,255,255,0.03);
          box-shadow: inset 0 1px 3px rgba(0,0,0,0.4);
        }
        .tm-pad {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 1px;
          padding: 8px 0;
          border-radius: 3px;
          border: none;
          cursor: pointer;
          transition: all 0.1s;

          /* Convex pad surface */
          background: linear-gradient(180deg, #2c2c30 0%, #242428 50%, #222226 100%);
          box-shadow:
            0 2px 4px rgba(0,0,0,0.4),
            0 1px 0 #000,
            inset 0 1px 0 rgba(255,255,255,0.07),
            inset 0 -1px 0 rgba(0,0,0,0.2);
        }
        .tm-pad:hover {
          background: linear-gradient(180deg, #302e34 0%, #282630 50%, #26242a 100%);
        }
        .tm-pad:hover .tm-pad-val {
          color: var(--accent-amber);
          text-shadow: 0 0 6px rgba(245,166,35,0.3);
        }
        .tm-pad:active {
          background: linear-gradient(180deg, #222226 0%, #262628 100%);
          box-shadow:
            inset 0 2px 5px rgba(0,0,0,0.6),
            inset 0 1px 2px rgba(0,0,0,0.3);
          transform: translateY(1px);
        }
        .tm-pad-val {
          font-family: var(--font-readout);
          font-size: 0.85rem;
          font-weight: 600;
          color: var(--text-primary);
          text-shadow: var(--text-stamp);
          line-height: 1;
          transition: all 0.1s;
        }
        .tm-pad-unit {
          font-family: var(--font-label);
          font-size: 0.4rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: var(--text-dim);
          text-shadow: var(--text-stamp);
        }

        /* ── Transport Controls ── */
        .tm-transport {
          display: flex;
          gap: 8px;
          width: 100%;
        }
        .tm-tr-btn {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          padding: 10px 8px 8px;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          position: relative;
          transition: all 0.08s;
          font-family: var(--font-label);

          background: linear-gradient(180deg, #2c2c30 0%, #282828 100%);
          box-shadow:
            0 3px 6px rgba(0,0,0,0.4),
            0 1px 0 #000,
            inset 0 1px 0 rgba(255,255,255,0.07);
        }
        .tm-tr-btn:active {
          background: linear-gradient(180deg, #242426 0%, #282828 100%);
          box-shadow: var(--shadow-pressed);
          transform: translateY(1px);
        }

        .tm-tr-play {
          flex: 2;
          background: linear-gradient(180deg, #2a3a2e 0%, #243428 100%);
          color: var(--accent-green);
        }
        .tm-tr-play.tm-tr-active {
          background: linear-gradient(180deg, #3a3020 0%, #342a1a 100%);
          color: var(--accent-amber);
        }

        .tm-tr-reset {
          flex: 1;
          color: var(--text-secondary);
        }

        .tm-tr-led {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: #2a2a2a;
          transition: all 0.2s;
        }
        .tm-tr-led.led-pulse {
          background: var(--accent-amber);
          animation: tm-led-pulse 1.2s ease-in-out infinite;
        }
        .tm-tr-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          height: 20px;
        }
        .tm-tr-label {
          font-size: 0.55rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          text-shadow: var(--text-stamp);
        }
      `}</style>
    </div>
  );
}
