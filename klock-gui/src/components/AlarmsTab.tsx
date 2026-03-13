import { useState, useRef, useEffect } from 'react';
import { AlarmData } from '../hooks/useKlock';

interface Props {
  data: AlarmData;
  onToggle: (idx: number) => Promise<void>;
  onDelete: (idx: number) => Promise<void>;
  onSave: (time: string, label: string, isNew: boolean, index: number, days: boolean[]) => Promise<void>;
}

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function ghostOf(t: string) { return t.replace(/\d/g, '8'); }

export default function AlarmsTab({ data, onToggle, onDelete, onSave }: Props) {
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
  const [editHour, setEditHour] = useState('08');
  const [editMin, setEditMin] = useState('00');
  const [editLabel, setEditLabel] = useState('');
  const [editDays, setEditDays] = useState<boolean[]>([true, true, true, true, true, false, false]);
  const [confirmDel, setConfirmDel] = useState(false);
  const confirmTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* Clean up confirm timer */
  useEffect(() => {
    return () => { if (confirmTimer.current) clearTimeout(confirmTimer.current); };
  }, []);

  const openEdit = (idx: number) => {
    if (expandedIdx === idx) {
      setExpandedIdx(null);
      setConfirmDel(false);
      return;
    }
    setConfirmDel(false);
    if (idx >= 0) {
      const parts = data.times[idx].split(':');
      setEditHour(parts[0] || '08');
      setEditMin(parts[1] || '00');
      setEditLabel(data.labels[idx]);
      setEditDays(data.repeats[idx] || [true, true, true, true, true, false, false]);
    } else {
      setEditHour('08');
      setEditMin('00');
      setEditLabel('New Alarm');
      setEditDays([true, true, true, true, true, false, false]);
    }
    setExpandedIdx(idx);
  };

  const handleSave = async () => {
    if (expandedIdx === null) return;
    const time = `${editHour.padStart(2, '0')}:${editMin.padStart(2, '0')}`;
    await onSave(time, editLabel, expandedIdx === -1, expandedIdx, editDays);
    setExpandedIdx(null);
  };

  const handleDelete = async (idx: number) => {
    if (!confirmDel) {
      setConfirmDel(true);
      confirmTimer.current = setTimeout(() => setConfirmDel(false), 3000);
      return;
    }
    if (confirmTimer.current) clearTimeout(confirmTimer.current);
    await onDelete(idx);
    setExpandedIdx(null);
    setConfirmDel(false);
  };

  const toggleDay = (i: number) => {
    setEditDays(d => { const n = [...d]; n[i] = !n[i]; return n; });
  };

  const clampHour = (v: string) => {
    const n = parseInt(v, 10);
    if (isNaN(n)) return setEditHour('');
    setEditHour(String(Math.max(0, Math.min(23, n))).padStart(2, '0'));
  };
  const clampMin = (v: string) => {
    const n = parseInt(v, 10);
    if (isNaN(n)) return setEditMin('');
    setEditMin(String(Math.max(0, Math.min(59, n))).padStart(2, '0'));
  };

  /* ── Render the edit drawer ── */
  const renderDrawer = (idx: number) => (
    <div className="al-drawer">
      {/* Time picker — dual drum rollers */}
      <div className="al-drum-section">
        <span className="al-field-lbl">Time</span>
        <div className="al-drum-frame">
          <div className="al-drum-glass"></div>
          <div className="al-drum-pair">
            <div className="al-drum-col">
              <span className="al-drum-lbl">HR</span>
              <div className="al-drum-window">
                <span className="al-drum-ghost" aria-hidden="true">88</span>
                <input
                  className="al-drum-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  value={editHour}
                  onChange={e => setEditHour(e.target.value.replace(/\D/g, '').slice(0, 2))}
                  onBlur={e => clampHour(e.target.value)}
                />
              </div>
            </div>
            <span className="al-drum-sep">:</span>
            <div className="al-drum-col">
              <span className="al-drum-lbl">MN</span>
              <div className="al-drum-window">
                <span className="al-drum-ghost" aria-hidden="true">88</span>
                <input
                  className="al-drum-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  value={editMin}
                  onChange={e => setEditMin(e.target.value.replace(/\D/g, '').slice(0, 2))}
                  onBlur={e => clampMin(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Day selector pads */}
      <div className="al-days-section">
        <span className="al-field-lbl">Repeat</span>
        <div className="al-days-row">
          {DAYS.map((d, i) => (
            <button
              key={i}
              className={`al-day-pad ${editDays[i] ? 'al-day-on' : ''}`}
              onClick={() => toggleDay(i)}
            >{d}</button>
          ))}
        </div>
      </div>

      {/* Label input */}
      <div className="al-label-section">
        <span className="al-field-lbl">Label</span>
        <input
          className="al-label-input"
          type="text"
          value={editLabel}
          onChange={e => setEditLabel(e.target.value)}
          placeholder="Alarm name..."
        />
      </div>

      {/* Actions row */}
      <div className="al-drawer-actions">
        <button className="btn-physical al-act-save" onClick={handleSave}>Save</button>
        <button className="btn-physical al-act-cancel" onClick={() => { setExpandedIdx(null); setConfirmDel(false); }}>Cancel</button>
        {idx >= 0 && (
          <button
            className={`al-act-delete ${confirmDel ? 'al-del-confirm' : ''}`}
            onClick={() => handleDelete(idx)}
          >
            {confirmDel ? 'Confirm' : 'Delete'}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="al">
      {/* ── Alarm Module List ── */}
      <div className="al-rack">
        {/* New alarm form (when expandedIdx === -1) */}
        {expandedIdx === -1 && (
          <div className="al-module al-module-new">
            <div className="al-module-header">
              <div className="al-module-time-bay">
                <div className="al-mini-screen">
                  <span className="al-time-ghost" aria-hidden="true">{ghostOf(`${editHour}:${editMin}`)}</span>
                  <span className="al-time-digits">{editHour}:{editMin}</span>
                </div>
              </div>
              <div className="al-module-center">
                <span className="al-module-label">{editLabel}</span>
                <div className="al-module-days">
                  {DAYS.map((_, i) => <span key={i} className={`al-dot ${editDays[i] ? 'al-dot-on' : ''}`}></span>)}
                </div>
              </div>
              <div className="al-module-right">
                <span className="al-new-badge">NEW</span>
              </div>
            </div>
            {renderDrawer(-1)}
          </div>
        )}

        {data.times.length === 0 && expandedIdx !== -1 && (
          <div className="al-empty">
            <span className="al-empty-led"></span>
            <span className="al-empty-txt">No Alarms Set</span>
          </div>
        )}

        {data.times.map((time, idx) => {
          const enabled = data.enabled[idx];
          const isOpen = expandedIdx === idx;
          return (
            <div key={idx} className={`al-module ${isOpen ? 'al-module-open' : ''} ${!enabled ? 'al-module-off' : ''}`}>
              {/* Module face — clickable to expand */}
              <div className="al-module-header" onClick={() => openEdit(idx)}>
                {/* Left: LED time display */}
                <div className="al-module-time-bay">
                  <div className="al-mini-screen">
                    <span className="al-time-ghost" aria-hidden="true">{ghostOf(time)}</span>
                    <span className={`al-time-digits ${!enabled ? 'al-digits-off' : ''}`}>{time}</span>
                  </div>
                </div>

                {/* Center: label + day dots */}
                <div className="al-module-center">
                  <span className={`al-module-label ${!enabled ? 'al-label-off' : ''}`}>
                    {data.labels[idx]}
                  </span>
                  <div className="al-module-days">
                    {DAYS.map((_, i) => (
                      <span key={i} className={`al-dot ${data.repeats[idx]?.[i] ? 'al-dot-on' : ''}`}></span>
                    ))}
                  </div>
                </div>

                {/* Right: toggle switch + status LED */}
                <div className="al-module-right" onClick={e => e.stopPropagation()}>
                  <span className={`al-status-led ${enabled ? 'al-led-on' : ''}`}></span>
                  <div
                    className={`al-rocker ${enabled ? 'al-rocker-on' : ''}`}
                    onClick={() => onToggle(idx)}
                  >
                    <div className="al-rocker-nub"></div>
                    <span className="al-rocker-i">I</span>
                    <span className="al-rocker-o">O</span>
                  </div>
                </div>
              </div>

              {/* Edit drawer — expands in-place */}
              {isOpen && renderDrawer(idx)}
            </div>
          );
        })}
      </div>

      {/* ── Add Alarm — Fixed Bottom Bar ── */}
      <button className="al-add-bar" onClick={() => openEdit(-1)}>
        <span className="al-add-plus">+</span>
        <span className="al-add-text">New Alarm</span>
      </button>

      <style>{`
        /* ============================================================
           ALARMS — Rack-Mounted Module Stack
           ============================================================ */
        .al {
          display: flex;
          flex-direction: column;
          gap: 10px;
          flex: 1;
          min-height: 0;
        }

        /* ── Drawer expand animation ── */
        @keyframes al-drawer-in {
          from { opacity: 0; max-height: 0; }
          to   { opacity: 1; max-height: 500px; }
        }
        @keyframes al-delete-flash {
          0%, 100% {
            background: linear-gradient(180deg, #4a2020 0%, #3e1a1a 100%);
            box-shadow: 0 0 8px rgba(231,76,60,0.3);
          }
          50% {
            background: linear-gradient(180deg, #5a2828 0%, #4e2020 100%);
            box-shadow: 0 0 14px rgba(231,76,60,0.5);
          }
        }

        /* ── Module Rack ── */
        .al-rack {
          display: flex;
          flex-direction: column;
          gap: 6px;
          flex: 1;
          min-height: 0;
          overflow-y: auto;
        }

        /* ── Empty State ── */
        .al-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          padding: 2.5rem 1rem;
          background: linear-gradient(180deg, #141416 0%, #111113 100%);
          border-radius: 4px;
          border: 1px solid rgba(0,0,0,0.3);
          border-bottom-color: rgba(255,255,255,0.03);
          box-shadow: inset 0 1px 4px rgba(0,0,0,0.4);
        }
        .al-empty-led {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #2a2a2a;
        }
        .al-empty-txt {
          font-family: var(--font-label);
          font-size: 0.6rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.12em;
          color: var(--text-dim);
          text-shadow: var(--text-stamp);
        }

        /* ════════ ALARM MODULE ════════ */
        .al-module {
          background:
            repeating-linear-gradient(
              0.5deg,
              rgba(255,255,255,0.006) 0px,
              rgba(0,0,0,0.01) 1px,
              transparent 2px,
              transparent 4px
            ),
            linear-gradient(180deg, #171719 0%, #131315 100%);
          border-radius: 4px;
          border: 1px solid rgba(0,0,0,0.4);
          border-bottom-color: rgba(255,255,255,0.04);
          border-right-color: rgba(255,255,255,0.04);
          box-shadow:
            inset 0 1px 4px rgba(0,0,0,0.4),
            0 1px 0 rgba(255,255,255,0.03);
          overflow: hidden;
          transition: border-color 0.15s;
        }
        .al-module-open {
          border-color: rgba(245,166,35,0.12);
          border-bottom-color: rgba(245,166,35,0.08);
          border-right-color: rgba(245,166,35,0.08);
        }
        .al-module-off {
          opacity: 0.7;
        }

        /* Module header — the visible face */
        .al-module-header {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 12px;
          cursor: pointer;
          transition: background 0.1s;
        }
        .al-module-header:hover {
          background: rgba(255,255,255,0.01);
        }

        /* ── Time display bay ── */
        .al-module-time-bay {
          flex-shrink: 0;
        }
        .al-mini-screen {
          position: relative;
          background: linear-gradient(180deg, #080808 0%, #0b0b0d 100%);
          border-radius: 3px;
          padding: 6px 8px;
          box-shadow:
            inset 0 2px 6px rgba(0,0,0,0.85),
            0 1px 0 rgba(255,255,255,0.05);
          border: 1px solid #000;
          border-bottom-color: rgba(255,255,255,0.06);
          min-width: 72px;
          text-align: center;
          overflow: hidden;
        }
        .al-time-ghost {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: var(--font-readout);
          font-size: 1.3rem;
          font-weight: 600;
          letter-spacing: 2px;
          color: rgba(255,255,255,0.035);
          pointer-events: none;
          user-select: none;
          line-height: 1;
        }
        .al-time-digits {
          font-family: var(--font-readout);
          font-size: 1.3rem;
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
        .al-digits-off {
          color: var(--text-dim);
          text-shadow: none;
        }

        /* ── Center: label + day dots ── */
        .al-module-center {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 5px;
          min-width: 0;
        }
        .al-module-label {
          font-family: var(--font-label);
          font-size: 0.6rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: var(--text-primary);
          text-shadow: var(--text-stamp);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .al-label-off {
          color: var(--text-dim);
        }
        .al-module-days {
          display: flex;
          gap: 4px;
        }
        .al-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #1a1a1a;
          box-shadow: inset 0 1px 2px rgba(0,0,0,0.5);
        }
        .al-dot-on {
          background: var(--accent-amber);
          box-shadow:
            0 0 2px var(--accent-amber),
            0 0 6px rgba(245,166,35,0.4);
        }
        .al-dot-dim {
          background: #222;
          box-shadow: inset 0 1px 2px rgba(0,0,0,0.4);
        }

        /* ── Right: toggle + LED ── */
        .al-module-right {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
          margin: auto 0;
        }
        .al-status-led {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: #2a2a2a;
          transition: all 0.2s;
        }
        .al-status-led.al-led-on {
          background: var(--accent-amber);
          box-shadow:
            0 0 3px var(--accent-amber),
            0 0 8px rgba(245,166,35,0.5);
        }

        /* Rocker switch — horizontal toggle */
        .al-rocker {
          width: 38px;
          height: 18px;
          background: linear-gradient(180deg, #1a1a1c 0%, #222224 100%);
          border-radius: 3px;
          position: relative;
          cursor: pointer;
          box-shadow:
            inset 0 2px 4px rgba(0,0,0,0.6),
            0 1px 0 rgba(255,255,255,0.04);
          border: 1px solid rgba(0,0,0,0.4);
          transition: all 0.15s;
          overflow: hidden;
        }
        .al-rocker-nub {
          width: 16px;
          height: 12px;
          background: linear-gradient(180deg, #444 0%, #3a3a3a 100%);
          border-radius: 2px;
          position: absolute;
          top: 2px;
          left: 2px;
          transition: transform 0.15s ease;
          box-shadow:
            0 1px 3px rgba(0,0,0,0.5),
            inset 0 1px 0 rgba(255,255,255,0.1);
        }
        .al-rocker-i, .al-rocker-o {
          position: absolute;
          top: 50%;
          transform: translateY(-50%);
          font-family: var(--font-label);
          font-size: 0.4rem;
          font-weight: 700;
          color: var(--text-dim);
        }
        .al-rocker-i { right: 4px; }
        .al-rocker-o { left: 4px; }
        .al-rocker-on {
          background: linear-gradient(180deg, #1a2a1e 0%, #1e2e22 100%);
          border-color: rgba(245,166,35,0.1);
        }
        .al-rocker-on .al-rocker-nub {
          transform: translateX(18px);
          background: linear-gradient(180deg, var(--accent-amber) 0%, #d48e1c 100%);
          box-shadow:
            0 1px 3px rgba(0,0,0,0.5),
            0 0 6px rgba(245,166,35,0.3),
            inset 0 1px 0 rgba(255,255,255,0.15);
        }

        /* NEW badge */
        .al-new-badge {
          font-family: var(--font-label);
          font-size: 0.4rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: var(--accent-amber);
          text-shadow: 0 0 6px rgba(245,166,35,0.3);
          background: rgba(245,166,35,0.08);
          padding: 2px 6px;
          border-radius: 2px;
          border: 1px solid rgba(245,166,35,0.15);
        }

        /* ════════ EDIT DRAWER ════════ */
        .al-drawer {
          animation: al-drawer-in 0.3s ease both;
          border-top: 1px solid rgba(255,255,255,0.03);
          background: linear-gradient(180deg, #101012 0%, #0e0e10 100%);
          padding: 12px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        /* Field labels */
        .al-field-lbl {
          font-family: var(--font-label);
          font-size: 0.45rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.12em;
          color: var(--text-dim);
          text-shadow: var(--text-stamp);
          display: block;
          margin-bottom: 4px;
        }

        /* ── Drum-Roller Time Picker ── */
        .al-drum-section {
          /* wrapper */
        }
        .al-drum-frame {
          background: linear-gradient(180deg, #161618 0%, #131315 100%);
          border-radius: 4px;
          padding: 10px 14px;
          border: 1px solid rgba(0,0,0,0.4);
          border-bottom-color: rgba(255,255,255,0.04);
          box-shadow:
            inset 0 1px 4px rgba(0,0,0,0.5),
            0 1px 0 rgba(255,255,255,0.03);
          position: relative;
          overflow: hidden;
        }
        .al-drum-glass {
          position: absolute;
          inset: 0;
          background: linear-gradient(
            160deg,
            rgba(255,255,255,0.02) 0%,
            transparent 35%,
            transparent 65%,
            rgba(0,0,0,0.06) 100%
          );
          pointer-events: none;
          z-index: 2;
          border-radius: 4px;
        }
        .al-drum-pair {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
        }
        .al-drum-col {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
        }
        .al-drum-lbl {
          font-family: var(--font-label);
          font-size: 0.4rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: var(--text-dim);
          text-shadow: var(--text-stamp);
        }
        .al-drum-window {
          position: relative;
          background: linear-gradient(180deg, #060608 0%, #0a0a0c 100%);
          border-radius: 3px;
          padding: 6px 10px;
          box-shadow:
            inset 0 2px 8px rgba(0,0,0,0.9),
            0 1px 0 rgba(255,255,255,0.05);
          border: 1px solid #000;
          border-bottom-color: rgba(255,255,255,0.06);
          min-width: 52px;
          text-align: center;
        }
        .al-drum-ghost {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: var(--font-readout);
          font-size: 1.6rem;
          font-weight: 600;
          letter-spacing: 3px;
          color: rgba(255,255,255,0.035);
          pointer-events: none;
          user-select: none;
        }
        .al-drum-input {
          font-family: var(--font-readout);
          font-size: 1.6rem;
          font-weight: 600;
          letter-spacing: 3px;
          color: var(--accent-amber);
          text-shadow:
            0 0 10px rgba(245,166,35,0.5),
            0 0 25px rgba(245,166,35,0.15);
          background: transparent;
          border: none;
          outline: none;
          width: 52px;
          text-align: center;
          position: relative;
          z-index: 1;
          caret-color: var(--accent-amber);
        }
        .al-drum-sep {
          font-family: var(--font-readout);
          font-size: 1.6rem;
          font-weight: 600;
          color: var(--accent-amber);
          text-shadow: 0 0 8px rgba(245,166,35,0.3);
          opacity: 0.6;
          padding-top: 16px;
        }

        /* ── Day Selector Pads ── */
        .al-days-section {}
        .al-days-row {
          display: flex;
          gap: 4px;
        }
        .al-day-pad {
          flex: 1;
          padding: 6px 0;
          border-radius: 3px;
          border: none;
          cursor: pointer;
          font-family: var(--font-label);
          font-size: 0.5rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          transition: all 0.1s;

          background: linear-gradient(180deg, #1e1e22 0%, #1a1a1e 100%);
          color: var(--text-dim);
          text-shadow: var(--text-stamp);
          box-shadow:
            0 2px 3px rgba(0,0,0,0.3),
            0 1px 0 #000,
            inset 0 1px 0 rgba(255,255,255,0.04);
        }
        .al-day-pad.al-day-on {
          background: linear-gradient(180deg, #302818 0%, #2a2214 100%);
          color: var(--accent-amber);
          text-shadow: 0 0 6px rgba(245,166,35,0.3);
          box-shadow:
            0 2px 3px rgba(0,0,0,0.3),
            0 1px 0 #000,
            inset 0 1px 0 rgba(255,255,255,0.06),
            0 0 8px rgba(245,166,35,0.08);
        }
        .al-day-pad:active {
          box-shadow: inset 0 2px 4px rgba(0,0,0,0.5);
          transform: translateY(1px);
        }

        /* ── Label Input ── */
        .al-label-section {}
        .al-label-input {
          width: 100%;
          padding: 7px 10px;
          border-radius: 3px;
          border: 1px solid rgba(255,255,255,0.05);
          background: #0a0a0c;
          font-family: var(--font-readout);
          font-size: 0.8rem;
          font-weight: 500;
          color: var(--text-primary);
          outline: none;
          box-shadow: inset 0 2px 6px rgba(0,0,0,0.6);
          box-sizing: border-box;
          caret-color: var(--accent-amber);
          text-shadow: var(--text-stamp);
        }
        .al-label-input::placeholder {
          color: var(--text-dim);
          font-family: var(--font-label);
          font-size: 0.7rem;
        }
        .al-label-input:focus {
          border-color: rgba(245,166,35,0.25);
          box-shadow:
            inset 0 2px 6px rgba(0,0,0,0.6),
            0 0 0 1px rgba(245,166,35,0.1);
        }

        /* ── Drawer Actions ── */
        .al-drawer-actions {
          display: flex;
          gap: 6px;
          align-items: center;
        }
        .al-act-save {
          flex: 1;
          background: linear-gradient(180deg, #2a3a2e 0%, #243428 100%);
          color: var(--accent-green);
          font-size: 0.6rem;
          padding: 8px;
        }
        .al-act-cancel {
          flex: 1;
          background: linear-gradient(180deg, #222224 0%, #1e1e20 100%);
          color: var(--text-secondary);
          font-size: 0.6rem;
          padding: 8px;
        }
        .al-act-delete {
          margin-left: auto;
          padding: 6px 10px;
          border: none;
          border-radius: 3px;
          font-family: var(--font-label);
          font-size: 0.5rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          cursor: pointer;
          text-shadow: var(--text-stamp);
          transition: all 0.1s;

          background: linear-gradient(180deg, #2e1e1e 0%, #281a1a 100%);
          color: var(--accent-red);
          box-shadow:
            0 2px 3px rgba(0,0,0,0.4),
            0 1px 0 #000,
            inset 0 1px 0 rgba(255,255,255,0.04);
        }
        .al-act-delete:active {
          box-shadow: var(--shadow-pressed);
          transform: translateY(1px);
        }
        .al-act-delete.al-del-confirm {
          animation: al-delete-flash 0.5s ease-in-out infinite;
          color: #fff;
        }

        /* ════════ ADD ALARM — Bottom Bar Button ════════ */
        .al-add-bar {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 12px;
          border-radius: 4px;
          border: 1px dashed rgba(245,166,35,0.1);
          cursor: pointer;
          transition: all 0.15s;
          flex-shrink: 0;

          background: linear-gradient(180deg, #161618 0%, #131315 100%);
          box-shadow: inset 0 1px 3px rgba(0,0,0,0.3);
        }
        .al-add-bar:hover {
          border-color: rgba(245,166,35,0.25);
          background: linear-gradient(180deg, #1a1816 0%, #161412 100%);
          box-shadow:
            inset 0 1px 3px rgba(0,0,0,0.3),
            0 0 12px rgba(245,166,35,0.05);
        }
        .al-add-bar:active {
          box-shadow: inset 0 2px 6px rgba(0,0,0,0.5);
          transform: translateY(1px);
        }
        .al-add-plus {
          font-size: 1rem;
          font-weight: 400;
          color: var(--text-dim);
          transition: all 0.15s;
          width: 24px;
          height: 24px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          background: rgba(0,0,0,0.3);
          border: 1px solid rgba(255,255,255,0.03);
        }
        .al-add-bar:hover .al-add-plus {
          color: var(--accent-amber);
          text-shadow: 0 0 8px rgba(245,166,35,0.4);
          border-color: rgba(245,166,35,0.15);
        }
        .al-add-text {
          font-family: var(--font-label);
          font-size: 0.55rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.12em;
          color: var(--text-dim);
          text-shadow: var(--text-stamp);
          transition: color 0.15s;
        }
        .al-add-bar:hover .al-add-text {
          color: var(--accent-amber);
        }
      `}</style>
    </div>
  );
}
