import { useState } from 'react';
import { ClockData } from '../hooks/useKlock';

interface Props {
  data: ClockData;
  onSearch: (q: string) => Promise<string[]>;
  onAdd: (idx: number) => Promise<void>;
  onDelete: (idx: number) => Promise<void>;
}

/** Replace every digit with 8 to form ghost segments (colons/spaces stay) */
function ghostOf(time: string): string {
  return time.replace(/\d/g, '8');
}

/** Guess AM/PM from a time string, or null if 24h */
function amPm(time: string): 'AM' | 'PM' | null {
  const upper = time.toUpperCase();
  if (upper.includes('AM')) return 'AM';
  if (upper.includes('PM')) return 'PM';
  // 24h format — parse leading hour
  const h = parseInt(time, 10);
  if (isNaN(h)) return null;
  return h < 12 ? 'AM' : 'PM';
}

export default function ClockTab({ data, onSearch, onAdd, onDelete }: Props) {
  const [showSearch, setShowSearch] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<string[]>([]);

  const handleSearch = async (q: string) => {
    setQuery(q);
    if (q.length > 1) {
      const res = await onSearch(q);
      setResults(res);
    } else {
      setResults([]);
    }
  };

  const closeModal = () => {
    setShowSearch(false);
    setQuery('');
    setResults([]);
  };

  const localPeriod = amPm(data.time);

  return (
    <div className="ck">
      {/* ── Local Clock — Hero Module ── */}
      <div className="ck-hero">
        <div className="ck-hero-bezel">
          <div className="ck-hero-screen">
            <span className="ck-ghost" aria-hidden="true">{ghostOf(data.time)}</span>
            <span className="ck-time">{data.time}</span>
          </div>
          <div className="ck-hero-meta">
            {localPeriod && (
              <span className={`ck-period-led ${localPeriod === 'AM' ? 'led-am' : 'led-pm'}`}>
                {localPeriod}
              </span>
            )}
            <span className="ck-date">{data.date}</span>
          </div>
        </div>
        <span className="ck-hero-label">Local Time</span>
      </div>

      {/* ── Section Divider ── */}
      <div className="ck-divider">
        <span className="ck-divider-label">World Clocks</span>
        <span className="ck-divider-line"></span>
      </div>

      {/* ── World Clock Module Grid ── */}
      <div className="ck-grid">
        {data.world_clocks.map((wc, idx) => {
          const period = amPm(wc.time);
          return (
            <div key={idx} className="ck-module">
              {/* Delete rivet */}
              <button className="ck-module-delete" onClick={() => onDelete(idx)} title="Remove">×</button>

              {/* City label — silkscreen */}
              <span className="ck-module-city">{wc.name}</span>

              {/* Segment display bezel */}
              <div className="ck-module-bezel">
                <div className="ck-module-screen">
                  <span className="ck-ghost" aria-hidden="true">{ghostOf(wc.time)}</span>
                  <span className="ck-module-time">{wc.time}</span>
                </div>
              </div>

              {/* Footer: offset + period LED */}
              <div className="ck-module-footer">
                <span className="ck-module-offset">{wc.offset}</span>
                {period && (
                  <span className={`ck-period-led ck-period-sm ${period === 'AM' ? 'led-am' : 'led-pm'}`}>
                    {period}
                  </span>
                )}
              </div>
            </div>
          );
        })}

        {/* ── Add Clock — Circular Etched Button ── */}
        <button className="ck-add-btn" onClick={() => setShowSearch(true)} title="Add world clock">
          <span className="ck-add-icon">+</span>
        </button>
      </div>

      {/* ── Timezone Selector — Patch Bay Modal ── */}
      {showSearch && (
        <div className="ck-overlay" onClick={closeModal}>
          <div className="ck-patchbay" onClick={(e) => e.stopPropagation()}>
            <div className="ck-pb-header">
              <span className="ck-pb-title">Timezone Patch Bay</span>
              <span className="ck-pb-led"></span>
            </div>

            <div className="ck-pb-search-bay">
              <input
                type="text"
                autoFocus
                placeholder="Search city or timezone..."
                value={query}
                onChange={(e) => handleSearch(e.target.value)}
                className="ck-pb-input"
              />
            </div>

            <div className="ck-pb-results">
              {results.length === 0 && query.length > 1 && (
                <div className="ck-pb-empty">No matches</div>
              )}
              {results.map((res, idx) => (
                <div
                  key={idx}
                  className="ck-pb-item"
                  onClick={async () => {
                    await onAdd(idx);
                    closeModal();
                  }}
                >
                  <span className="ck-pb-item-led"></span>
                  <span className="ck-pb-item-label">{res}</span>
                </div>
              ))}
            </div>

            <button className="btn-physical ck-pb-close" onClick={closeModal}>Close</button>
          </div>
        </div>
      )}

      <style>{`
        /* ============================================================
           CLOCK TAB — Rack-Mounted Module Grid
           ============================================================ */
        .ck {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        /* ── Hero Local Clock ── */
        .ck-hero {
          background: linear-gradient(180deg, #161618 0%, #131315 100%);
          border-radius: 4px;
          padding: 14px;
          border: 1px solid rgba(0,0,0,0.3);
          border-bottom-color: rgba(255,255,255,0.04);
          border-right-color: rgba(255,255,255,0.04);
          box-shadow: inset 0 1px 4px rgba(0,0,0,0.5), 0 1px 0 rgba(255,255,255,0.03);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
        }
        .ck-hero-label {
          font-family: var(--font-label);
          font-size: 0.55rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.14em;
          color: var(--text-dim);
          text-shadow: var(--text-stamp);
        }

        /* ── Display Bezel (shared hero + module) ── */
        .ck-hero-bezel {
          width: 100%;
          background: #0a0a0c;
          border-radius: 3px;
          padding: 2px;
          box-shadow:
            inset 0 2px 8px rgba(0,0,0,0.9),
            inset 0 0 2px rgba(0,0,0,0.6),
            0 1px 0 rgba(255,255,255,0.05);
          border: 1px solid #000;
          border-bottom-color: rgba(255,255,255,0.06);
        }
        .ck-hero-screen {
          position: relative;
          background: linear-gradient(180deg, #080808 0%, #0b0b0d 100%);
          padding: 1.25rem 1rem;
          text-align: center;
          border-radius: 2px;
        }
        .ck-hero-meta {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 6px 10px;
        }
        .ck-date {
          font-family: var(--font-label);
          font-size: 0.6rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: var(--text-dim);
          text-shadow: var(--text-stamp);
        }

        /* Time readout + ghost overlay */
        .ck-hero-screen {
          overflow: hidden;
        }
        .ck-time {
          font-family: var(--font-readout);
          font-size: clamp(2.5rem, 4vw, 4rem);
          font-weight: 600;
          letter-spacing: 4px;
          color: var(--accent-amber);
          text-shadow:
            0 0 10px rgba(245,166,35,0.5),
            0 0 30px rgba(245,166,35,0.18),
            0 0 60px rgba(245,166,35,0.06);
          position: relative;
          z-index: 1;
          line-height: 1;
        }
        .ck-ghost {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: var(--font-readout);
          font-size: clamp(2.5rem, 4vw, 4rem);
          font-weight: 600;
          letter-spacing: 4px;
          color: rgba(255,255,255,0.035);
          z-index: 0;
          line-height: 1;
          pointer-events: none;
          user-select: none;
          padding: 1.25rem 1rem;
        }

        /* ── AM / PM LED Indicator ── */
        .ck-period-led {
          font-family: var(--font-label);
          font-size: 0.5rem;
          font-weight: 700;
          letter-spacing: 0.06em;
          padding: 1px 5px;
          border-radius: 2px;
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }
        .ck-period-led::before {
          content: '';
          width: 5px;
          height: 5px;
          border-radius: 50%;
          display: inline-block;
        }
        .ck-period-led.led-am {
          color: var(--accent-teal);
        }
        .ck-period-led.led-am::before {
          background: var(--accent-teal);
          box-shadow:
            0 0 3px var(--accent-teal),
            0 0 8px rgba(62,205,198,0.5);
        }
        .ck-period-led.led-pm {
          color: var(--accent-amber);
        }
        .ck-period-led.led-pm::before {
          background: var(--accent-amber);
          box-shadow:
            0 0 3px var(--accent-amber),
            0 0 8px rgba(245,166,35,0.5);
        }
        .ck-period-sm {
          font-size: 0.45rem;
        }
        .ck-period-sm::before {
          width: 4px;
          height: 4px;
        }

        /* ── Section Divider ── */
        .ck-divider {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 0 2px;
        }
        .ck-divider-label {
          font-family: var(--font-label);
          font-size: 0.55rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.12em;
          color: var(--text-dim);
          text-shadow: var(--text-stamp);
          white-space: nowrap;
        }
        .ck-divider-line {
          flex: 1;
          height: 1px;
          background: linear-gradient(90deg, rgba(255,255,255,0.06) 0%, transparent 100%);
        }

        /* ── Module Grid ── */
        .ck-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: clamp(10px, 1vw, 16px);
        }

        /* ── Individual Clock Module — Channel Strip ── */
        .ck-module {
          background:
            repeating-linear-gradient(
              0.5deg,
              rgba(255,255,255,0.008) 0px,
              rgba(0,0,0,0.012) 1px,
              transparent 2px,
              transparent 4px
            ),
            linear-gradient(180deg, #17171a 0%, #131315 100%);
          border-radius: 4px;
          padding: 10px;
          display: flex;
          flex-direction: column;
          gap: 6px;
          position: relative;

          /* Milled edges */
          border: 1px solid rgba(0,0,0,0.4);
          border-bottom-color: rgba(255,255,255,0.04);
          border-right-color: rgba(255,255,255,0.04);
          box-shadow:
            inset 0 1px 4px rgba(0,0,0,0.45),
            0 1px 0 rgba(255,255,255,0.03);
        }

        /* Delete rivet */
        .ck-module-delete {
          position: absolute;
          top: 4px;
          right: 6px;
          background: none;
          border: none;
          color: var(--text-dim);
          font-size: 0.85rem;
          cursor: pointer;
          opacity: 0;
          transition: opacity 0.15s, color 0.15s;
          text-shadow: var(--text-stamp);
          padding: 0;
          line-height: 1;
          z-index: 2;
        }
        .ck-module:hover .ck-module-delete {
          opacity: 1;
        }
        .ck-module-delete:hover {
          color: var(--accent-red);
          text-shadow: 0 0 6px rgba(231,76,60,0.5);
        }

        /* City label */
        .ck-module-city {
          font-family: var(--font-label);
          font-size: 0.55rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: var(--text-secondary);
          text-shadow: var(--text-stamp);
          padding-right: 14px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        /* Module display bezel */
        .ck-module-bezel {
          background: #0a0a0c;
          border-radius: 3px;
          padding: 2px;
          box-shadow:
            inset 0 2px 6px rgba(0,0,0,0.85),
            inset 0 0 2px rgba(0,0,0,0.5),
            0 1px 0 rgba(255,255,255,0.05);
          border: 1px solid #000;
          border-bottom-color: rgba(255,255,255,0.06);
        }
        .ck-module-screen {
          position: relative;
          background: linear-gradient(180deg, #080808 0%, #0b0b0d 100%);
          padding: 8px 6px;
          text-align: center;
          border-radius: 2px;
          overflow: hidden;
        }
        .ck-module-screen .ck-ghost {
          font-size: 1.35rem;
          letter-spacing: 2px;
          padding: 8px 6px;
        }
        .ck-module-time {
          font-family: var(--font-readout);
          font-size: 1.35rem;
          font-weight: 600;
          letter-spacing: 2px;
          color: var(--accent-amber);
          text-shadow:
            0 0 8px rgba(245,166,35,0.45),
            0 0 20px rgba(245,166,35,0.15);
          position: relative;
          z-index: 1;
          line-height: 1;
        }

        /* Module footer */
        .ck-module-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .ck-module-offset {
          font-family: var(--font-readout);
          font-size: 0.5rem;
          font-weight: 500;
          color: var(--text-dim);
          background: rgba(0,0,0,0.3);
          padding: 1px 5px;
          border-radius: 2px;
          border: 1px solid rgba(255,255,255,0.03);
        }

        /* ── Add Clock Button — Circular Etched ── */
        .ck-add-btn {
          aspect-ratio: 1;
          max-height: 140px;
          border-radius: 4px;
          border: 1px solid rgba(0,0,0,0.4);
          border-bottom-color: rgba(255,255,255,0.04);
          border-right-color: rgba(255,255,255,0.04);
          background:
            linear-gradient(180deg, #151517 0%, #121214 100%);
          box-shadow:
            inset 0 1px 4px rgba(0,0,0,0.45),
            0 1px 0 rgba(255,255,255,0.03);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.15s;
        }
        .ck-add-icon {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.4rem;
          font-weight: 400;
          color: var(--text-dim);
          background: linear-gradient(180deg, #1a1a1e 0%, #161618 100%);
          box-shadow:
            inset 0 2px 6px rgba(0,0,0,0.6),
            0 1px 0 rgba(255,255,255,0.04);
          border: 1px solid rgba(0,0,0,0.4);
          transition: all 0.15s;
        }
        .ck-add-btn:hover .ck-add-icon {
          color: var(--accent-amber);
          text-shadow:
            0 0 8px rgba(245,166,35,0.3),
            0 0 20px rgba(245,166,35,0.1);
          box-shadow:
            inset 0 2px 6px rgba(0,0,0,0.6),
            0 1px 0 rgba(255,255,255,0.04),
            0 0 12px rgba(245,166,35,0.08);
        }
        .ck-add-btn:active .ck-add-icon {
          transform: scale(0.95);
          box-shadow: inset 0 3px 8px rgba(0,0,0,0.7);
        }

        /* ============================================================
           PATCH BAY — Timezone Selector Modal
           ============================================================ */
        .ck-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0,0,0,0.75);
          backdrop-filter: blur(4px);
          display: flex;
          align-items: flex-end;
          justify-content: center;
          z-index: 100;
        }
        .ck-patchbay {
          width: 100%;
          max-width: min(600px, 80vw);
          max-height: 80vh;
          display: flex;
          flex-direction: column;
          background:
            repeating-linear-gradient(
              0.5deg,
              rgba(255,255,255,0.008) 0px,
              rgba(0,0,0,0.012) 1px,
              transparent 2px,
              transparent 4px
            ),
            linear-gradient(180deg, #1a1a1e 0%, #141416 100%);
          border-radius: 6px 6px 0 0;
          border: 1px solid rgba(255,255,255,0.04);
          border-bottom: none;
          box-shadow:
            0 -4px 20px rgba(0,0,0,0.5),
            inset 0 1px 0 rgba(255,255,255,0.06);
          overflow: hidden;
        }

        /* Patch bay header */
        .ck-pb-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 16px 10px;
          border-bottom: 1px solid rgba(0,0,0,0.5);
          box-shadow: 0 1px 0 rgba(255,255,255,0.03);
        }
        .ck-pb-title {
          font-family: var(--font-label);
          font-size: 0.6rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.12em;
          color: var(--text-secondary);
          text-shadow: var(--text-stamp);
        }
        .ck-pb-led {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: var(--accent-amber);
          box-shadow:
            0 0 3px var(--accent-amber),
            0 0 8px rgba(245,166,35,0.5);
        }

        /* Search bay */
        .ck-pb-search-bay {
          padding: 10px 14px;
          background: linear-gradient(180deg, #111113 0%, #131315 100%);
          border-bottom: 1px solid rgba(0,0,0,0.4);
          box-shadow:
            inset 0 2px 6px rgba(0,0,0,0.4),
            0 1px 0 rgba(255,255,255,0.02);
        }
        .ck-pb-input {
          width: 100%;
          padding: 8px 10px;
          border-radius: 3px;
          border: 1px solid rgba(255,255,255,0.05);
          background: #0a0a0c;
          font-family: var(--font-label);
          font-size: 0.8rem;
          color: var(--text-primary);
          outline: none;
          box-shadow: inset 0 2px 6px rgba(0,0,0,0.6);
          box-sizing: border-box;
        }
        .ck-pb-input::placeholder {
          color: var(--text-dim);
          font-size: 0.75rem;
        }
        .ck-pb-input:focus {
          border-color: rgba(245,166,35,0.25);
          box-shadow:
            inset 0 2px 6px rgba(0,0,0,0.6),
            0 0 0 1px rgba(245,166,35,0.1);
        }

        /* Results list */
        .ck-pb-results {
          flex: 1;
          overflow-y: auto;
          max-height: 50vh;
          background: var(--recessed-deep);
          scrollbar-color: var(--accent-amber-dim) transparent;
        }
        .ck-pb-results::-webkit-scrollbar {
          width: 3px;
        }
        .ck-pb-results::-webkit-scrollbar-track {
          background: transparent;
        }
        .ck-pb-results::-webkit-scrollbar-thumb {
          background: var(--accent-amber-dim);
          border-radius: 2px;
        }

        .ck-pb-empty {
          padding: 20px;
          text-align: center;
          font-family: var(--font-label);
          font-size: 0.65rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: var(--text-dim);
          text-shadow: var(--text-stamp);
        }

        .ck-pb-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 14px;
          cursor: pointer;
          border-bottom: 1px solid rgba(255,255,255,0.02);
          transition: background 0.1s;
        }
        .ck-pb-item:hover {
          background: rgba(245,166,35,0.06);
        }
        .ck-pb-item:hover .ck-pb-item-led {
          background: var(--accent-amber);
          box-shadow:
            0 0 3px var(--accent-amber),
            0 0 6px rgba(245,166,35,0.4);
        }
        .ck-pb-item:hover .ck-pb-item-label {
          color: var(--accent-amber);
        }

        .ck-pb-item-led {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: #2a2a2a;
          flex-shrink: 0;
          transition: all 0.15s;
        }
        .ck-pb-item-label {
          font-family: var(--font-label);
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--text-primary);
          text-shadow: var(--text-stamp);
          transition: color 0.1s;
        }

        /* Close button */
        .ck-pb-close {
          margin: 10px 14px 14px;
          background: linear-gradient(180deg, #252528 0%, #222224 100%);
          color: var(--text-secondary);
          text-align: center;
        }
      `}</style>
    </div>
  );
}
