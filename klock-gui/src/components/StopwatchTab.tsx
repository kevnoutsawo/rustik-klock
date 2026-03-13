import { useMemo } from 'react';
import { StopwatchData } from '../hooks/useKlock';

interface Props {
  data: StopwatchData;
  onToggle: () => Promise<void>;
  onLap: () => Promise<void>;
  onReset: () => Promise<void>;
}

/** Replace digits → 8 for ghost-segment overlay */
function ghostOf(t: string) { return t.replace(/\d/g, '8'); }

export default function StopwatchTab({ data, onToggle, onLap, onReset }: Props) {
  const { is_running, laps } = data;

  /* Split time into main + fractional (ms/centiseconds) */
  const dotIdx = data.time.lastIndexOf('.');
  const mainTime = dotIdx >= 0 ? data.time.slice(0, dotIdx) : data.time;
  const fracTime = dotIdx >= 0 ? data.time.slice(dotIdx) : '';

  /* Detect fastest / slowest lap deltas (need ≥2 laps) */
  const { fastId, slowId } = useMemo(() => {
    if (laps.length < 2) return { fastId: '', slowId: '' };
    let fIdx = 0, sIdx = 0;
    for (let i = 1; i < laps.length; i++) {
      if (laps[i].delta < laps[fIdx].delta) fIdx = i;
      if (laps[i].delta > laps[sIdx].delta) sIdx = i;
    }
    if (laps[fIdx].delta === laps[sIdx].delta) return { fastId: '', slowId: '' };
    return { fastId: laps[fIdx].id, slowId: laps[sIdx].id };
  }, [laps]);

  const hasTime = data.time !== '00:00:00.00' && data.time !== '00:00:00' && data.time !== '00:00.00';

  return (
    <div className="sw">

      {/* ════════════════════════════════════════════
          RACKMOUNT DIGITAL COUNTER DISPLAY
          ════════════════════════════════════════════ */}
      <div className="sw-counter">
        {/* Bezel frame */}
        <div className="sw-bezel">
          {/* Tinted glass overlay */}
          <div className="sw-glass"></div>

          {/* Status row */}
          <div className="sw-status-row">
            <span className={`sw-led ${is_running ? 'sw-led-run' : ''}`}></span>
            <span className="sw-status-txt">{is_running ? 'RUN' : 'STOP'}</span>
          </div>

          {/* Time readout with ghost segments */}
          <div className="sw-readout">
            <div className="sw-readout-main">
              <span className="sw-ghost" aria-hidden="true">{ghostOf(mainTime)}</span>
              <span className={`sw-digits ${is_running ? 'sw-digits-pulse' : ''}`}>{mainTime}</span>
            </div>
            {fracTime && (
              <div className="sw-readout-frac">
                <span className="sw-ghost sw-ghost-frac" aria-hidden="true">{ghostOf(fracTime)}</span>
                <span className={`sw-frac ${is_running ? 'sw-digits-pulse' : ''}`}>{fracTime}</span>
              </div>
            )}
          </div>

          {/* Lap count badge */}
          {laps.length > 0 && (
            <div className="sw-lap-badge">
              <span className="sw-lap-badge-txt">LAP {laps.length}</span>
            </div>
          )}
        </div>
      </div>

      {/* ── Transport Controls ── */}
      <div className="sw-transport">
        {/* Start / Stop — wider */}
        <button
          className={`sw-tr-btn sw-tr-main ${is_running ? 'sw-tr-stop' : 'sw-tr-start'}`}
          onClick={onToggle}
        >
          <span className="sw-tr-icon">
            {is_running ? (
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                <rect x="4" y="4" width="16" height="16" rx="2" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                <polygon points="6,3 6,21 20,12" />
              </svg>
            )}
          </span>
          <span className="sw-tr-label">{is_running ? 'Stop' : 'Start'}</span>
        </button>

        {/* Lap — disabled when not running (locked look) */}
        <button
          className={`sw-tr-btn sw-tr-lap ${!is_running ? 'sw-tr-locked' : ''}`}
          onClick={onLap}
          disabled={!is_running}
        >
          <span className="sw-tr-icon">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <polyline points="12,6 12,12 16,14" />
            </svg>
          </span>
          <span className="sw-tr-label">Lap</span>
        </button>
      </div>

      {/* Reset — compact, only shown when there's accumulated time */}
      {hasTime && !is_running && (
        <button className="sw-reset-btn" onClick={onReset}>
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3.5 2v6h6" />
            <path d="M3.5 8a9 9 0 1 1 1.3 4.5" />
          </svg>
          <span>Reset</span>
        </button>
      )}

      {/* ════════════════════════════════════════════
          LAP LIST — Paper-Tape Printout / LED Ticker
          ════════════════════════════════════════════ */}
      {laps.length > 0 && (
        <div className="sw-tape">
          {/* Header — printer slot edge */}
          <div className="sw-tape-slot">
            <div className="sw-tape-hdr">
              <span>#</span>
              <span>Split</span>
              <span>Total</span>
            </div>
          </div>

          {/* Lap rows */}
          <div className="sw-tape-feed">
            {[...laps].reverse().map((lap, i) => {
              const isFast = lap.id === fastId;
              const isSlow = lap.id === slowId;
              return (
                <div
                  key={lap.id}
                  className="sw-tape-row"
                  style={{ animationDelay: `${i * 0.03}s` }}
                >
                  {/* LED indicator */}
                  <span className={`sw-row-led ${isFast ? 'sw-led-fast' : ''} ${isSlow ? 'sw-led-slow' : ''}`}></span>
                  <span className="sw-row-id">{lap.id}</span>
                  <span className={`sw-row-delta ${isFast ? 'sw-val-fast' : ''} ${isSlow ? 'sw-val-slow' : ''}`}>
                    {lap.delta}
                  </span>
                  <span className="sw-row-total">{lap.total}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <style>{`
        /* ============================================================
           STOPWATCH — Rackmount Digital Counter
           ============================================================ */
        .sw {
          display: flex;
          flex-direction: column;
          align-items: stretch;
          gap: clamp(12px, 1.5vw, 20px);
          flex: 1;
          min-height: 0;
        }

        /* ── Running glow pulse ── */
        @keyframes sw-glow-breathe {
          0%, 100% {
            text-shadow:
              0 0 8px rgba(245,166,35,0.3),
              0 0 20px rgba(245,166,35,0.1);
          }
          50% {
            text-shadow:
              0 0 14px rgba(245,166,35,0.5),
              0 0 35px rgba(245,166,35,0.2),
              0 0 60px rgba(245,166,35,0.07);
          }
        }

        /* ── Lap entry slide-in ── */
        @keyframes sw-tape-enter {
          from {
            opacity: 0;
            transform: translateY(-12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* ════════ COUNTER DISPLAY ════════ */
        .sw-counter {
          order: 0;
          background: linear-gradient(180deg, #161618 0%, #131315 100%);
          border-radius: 4px;
          padding: 4px;
          border: 1px solid rgba(0,0,0,0.4);
          border-bottom-color: rgba(255,255,255,0.04);
          border-right-color: rgba(255,255,255,0.04);
          box-shadow:
            inset 0 1px 4px rgba(0,0,0,0.5),
            0 1px 0 rgba(255,255,255,0.03);
        }
        .sw-bezel {
          position: relative;
          background: linear-gradient(180deg, #080808 0%, #0b0b0d 100%);
          border-radius: 3px;
          padding: 1.5rem 1.25rem;
          box-shadow:
            inset 0 2px 10px rgba(0,0,0,0.9),
            inset 0 0 3px rgba(0,0,0,0.5),
            0 1px 0 rgba(255,255,255,0.06);
          border: 1px solid #000;
          border-bottom-color: rgba(255,255,255,0.05);
          overflow: hidden;
        }

        /* Tinted glass overlay */
        .sw-glass {
          position: absolute;
          inset: 0;
          background: linear-gradient(
            155deg,
            rgba(255,255,255,0.025) 0%,
            transparent 40%,
            transparent 60%,
            rgba(0,0,0,0.08) 100%
          );
          pointer-events: none;
          z-index: 3;
          border-radius: 3px;
        }

        /* Status row */
        .sw-status-row {
          display: flex;
          align-items: center;
          gap: 5px;
          margin-bottom: 0.65rem;
        }
        .sw-led {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #2a2a2a;
          transition: all 0.2s;
          flex-shrink: 0;
        }
        .sw-led.sw-led-run {
          background: var(--accent-green);
          box-shadow:
            0 0 3px var(--accent-green),
            0 0 8px rgba(76,175,80,0.5),
            0 0 14px rgba(76,175,80,0.15);
        }
        .sw-status-txt {
          font-family: var(--font-label);
          font-size: 0.45rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.15em;
          color: var(--text-dim);
          text-shadow: var(--text-stamp);
        }

        /* Time readout */
        .sw-readout {
          display: flex;
          align-items: baseline;
          justify-content: center;
          position: relative;
          z-index: 1;
        }
        .sw-readout-main {
          position: relative;
        }
        .sw-readout-frac {
          position: relative;
          margin-left: 1px;
        }
        .sw-ghost {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: var(--font-readout);
          font-size: clamp(2.5rem, 5vw, 4.5rem);
          font-weight: 600;
          letter-spacing: 4px;
          color: rgba(255,255,255,0.035);
          pointer-events: none;
          user-select: none;
          line-height: 1;
        }
        .sw-ghost-frac {
          font-size: clamp(1.4rem, 3vw, 2.5rem);
          letter-spacing: 2px;
        }
        .sw-digits {
          font-family: var(--font-readout);
          font-size: clamp(2.5rem, 5vw, 4.5rem);
          font-weight: 600;
          letter-spacing: 4px;
          color: var(--accent-amber);
          text-shadow:
            0 0 10px rgba(245,166,35,0.4),
            0 0 25px rgba(245,166,35,0.15);
          font-variant-numeric: tabular-nums;
          line-height: 1;
          position: relative;
          z-index: 1;
        }
        .sw-frac {
          font-family: var(--font-readout);
          font-size: clamp(1.4rem, 3vw, 2.5rem);
          font-weight: 600;
          letter-spacing: 2px;
          color: var(--accent-amber);
          text-shadow:
            0 0 8px rgba(245,166,35,0.35),
            0 0 20px rgba(245,166,35,0.12);
          font-variant-numeric: tabular-nums;
          line-height: 1;
          position: relative;
          z-index: 1;
          opacity: 0.85;
        }
        .sw-digits-pulse {
          animation: sw-glow-breathe 3s ease-in-out infinite;
        }

        /* Lap count badge */
        .sw-lap-badge {
          position: absolute;
          bottom: 10px;
          right: 12px;
          z-index: 2;
        }
        .sw-lap-badge-txt {
          font-family: var(--font-label);
          font-size: 0.4rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: var(--text-dim);
          text-shadow: var(--text-stamp);
          background: rgba(0,0,0,0.3);
          padding: 2px 6px;
          border-radius: 2px;
          border: 1px solid rgba(255,255,255,0.03);
        }

        /* ════════ TRANSPORT CONTROLS ════════ */
        .sw-transport {
          display: flex;
          gap: 8px;
          order: 2;
        }
        .sw-tr-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 12px 8px;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          transition: all 0.08s;
          font-family: var(--font-label);

          background: linear-gradient(180deg, #2c2c30 0%, #282828 100%);
          box-shadow:
            0 3px 6px rgba(0,0,0,0.4),
            0 1px 0 #000,
            inset 0 1px 0 rgba(255,255,255,0.07);
        }
        .sw-tr-btn:active:not(:disabled) {
          background: linear-gradient(180deg, #242426 0%, #282828 100%);
          box-shadow: var(--shadow-pressed);
          transform: translateY(1px);
        }

        /* Start — green tint, wider */
        .sw-tr-main {
          flex: 2;
        }
        .sw-tr-start {
          background: linear-gradient(180deg, #2a3a2e 0%, #243428 100%);
          color: var(--accent-green);
        }
        /* Stop — reddish tint */
        .sw-tr-stop {
          background: linear-gradient(180deg, #3a2828 0%, #342222 100%);
          color: var(--accent-red);
        }

        /* Lap — normal when active */
        .sw-tr-lap {
          flex: 1;
          color: var(--text-primary);
        }
        /* Lap locked / disabled */
        .sw-tr-locked {
          background: linear-gradient(180deg, #1e1e20 0%, #1c1c1e 100%) !important;
          color: var(--text-dim) !important;
          box-shadow: inset 0 1px 3px rgba(0,0,0,0.3) !important;
          cursor: not-allowed;
        }
        .sw-tr-locked .sw-tr-icon,
        .sw-tr-locked .sw-tr-label {
          opacity: 0.35;
        }

        .sw-tr-icon {
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .sw-tr-label {
          font-size: 0.6rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          text-shadow: var(--text-stamp);
        }

        /* Reset — compact secondary */
        .sw-reset-btn {
          order: 3;
          align-self: center;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 6px 16px;
          border: none;
          border-radius: 3px;
          cursor: pointer;
          font-family: var(--font-label);
          font-size: 0.55rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: var(--text-secondary);
          text-shadow: var(--text-stamp);
          background: linear-gradient(180deg, #222224 0%, #1e1e20 100%);
          box-shadow:
            0 2px 4px rgba(0,0,0,0.35),
            0 1px 0 #000,
            inset 0 1px 0 rgba(255,255,255,0.05);
          transition: all 0.08s;
        }
        .sw-reset-btn:active {
          box-shadow: var(--shadow-pressed);
          transform: translateY(1px);
        }
        .sw-reset-btn:hover {
          color: var(--text-primary);
        }

        /* ════════ LAP TAPE — Paper-Tape Printout ════════ */
        .sw-tape {
          order: 1;
          flex: 1;
          min-height: 0;
          display: flex;
          flex-direction: column;
          border-radius: 4px;
          overflow: hidden;
          border: 1px solid rgba(0,0,0,0.35);
          border-bottom-color: rgba(255,255,255,0.03);
          border-right-color: rgba(255,255,255,0.03);
          box-shadow: inset 0 1px 4px rgba(0,0,0,0.4);
        }

        /* Printer slot edge */
        .sw-tape-slot {
          background: linear-gradient(180deg, #1a1a1c 0%, #161618 100%);
          border-bottom: 1px solid rgba(0,0,0,0.5);
          box-shadow: 0 1px 0 rgba(255,255,255,0.02);
        }
        .sw-tape-hdr {
          display: grid;
          grid-template-columns: 46px 1fr 1fr;
          padding: 5px 12px 5px 34px;
          font-family: var(--font-label);
          font-size: 0.45rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: var(--text-dim);
          text-shadow: var(--text-stamp);
        }

        /* Scrollable feed */
        .sw-tape-feed {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          background: linear-gradient(180deg, #0e0e10 0%, #0c0c0e 100%);
        }
        .sw-tape-feed::-webkit-scrollbar {
          width: 3px;
        }
        .sw-tape-feed::-webkit-scrollbar-track {
          background: transparent;
        }
        .sw-tape-feed::-webkit-scrollbar-thumb {
          background: var(--accent-amber-dim);
          border-radius: 2px;
        }

        /* Individual lap row — narrow recessed strip */
        .sw-tape-row {
          display: grid;
          grid-template-columns: 10px 36px 1fr 1fr;
          align-items: center;
          gap: 4px;
          padding: 7px 12px;
          border-bottom: 1px solid rgba(255,255,255,0.02);
          animation: sw-tape-enter 0.25s ease-out both;
          position: relative;

          /* Each row is its own recessed strip */
          background: linear-gradient(180deg, #0f0f11 0%, #0d0d0f 100%);
          box-shadow:
            inset 0 1px 2px rgba(0,0,0,0.25),
            0 1px 0 rgba(255,255,255,0.015);
        }
        .sw-tape-row:nth-child(odd) {
          background: linear-gradient(180deg, #101012 0%, #0e0e10 100%);
        }

        /* Row LED indicator */
        .sw-row-led {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: #1a1a1a;
        }
        .sw-row-led.sw-led-fast {
          background: var(--accent-teal);
          box-shadow:
            0 0 2px var(--accent-teal),
            0 0 6px rgba(62,205,198,0.5);
        }
        .sw-row-led.sw-led-slow {
          background: var(--accent-red);
          box-shadow:
            0 0 2px var(--accent-red),
            0 0 6px rgba(231,76,60,0.4);
        }

        /* Row data */
        .sw-row-id {
          font-family: var(--font-readout);
          font-size: 0.6rem;
          font-weight: 500;
          color: var(--text-dim);
        }
        .sw-row-delta {
          font-family: var(--font-readout);
          font-size: 0.75rem;
          font-weight: 500;
          color: var(--accent-teal);
          text-shadow: 0 0 6px rgba(62,205,198,0.2);
        }
        .sw-row-total {
          font-family: var(--font-readout);
          font-size: 0.75rem;
          font-weight: 500;
          color: var(--accent-amber);
          text-shadow: 0 0 6px rgba(245,166,35,0.2);
          text-align: right;
        }

        /* Fastest / slowest value highlights */
        .sw-val-fast {
          color: var(--accent-teal);
          text-shadow: var(--text-glow-teal);
        }
        .sw-val-slow {
          color: var(--accent-red);
          text-shadow: 0 0 6px rgba(231,76,60,0.3);
        }
      `}</style>
    </div>
  );
}
