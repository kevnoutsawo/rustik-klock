import { useCallback, useRef } from 'react';

/** Lazily create a shared AudioContext (resumed on first user gesture). */
let ctx: AudioContext | null = null;
function getCtx(): AudioContext {
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/** Play a sine tone at `freq` Hz for `ms` milliseconds at `gain` volume. */
function tone(ac: AudioContext, freq: number, ms: number, gain: number, startAt: number) {
  const osc = ac.createOscillator();
  const vol = ac.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  vol.gain.setValueAtTime(0, startAt);
  vol.gain.linearRampToValueAtTime(gain, startAt + 0.005); // 5ms fade-in
  vol.gain.setValueAtTime(gain, startAt + ms / 1000 - 0.005);
  vol.gain.linearRampToValueAtTime(0, startAt + ms / 1000);
  osc.connect(vol);
  vol.connect(ac.destination);
  osc.start(startAt);
  osc.stop(startAt + ms / 1000 + 0.01);
}

/** 4-note arpeggio (C5→E5→G5→C6), looped 3×. Matches klock-core PlayAlarm. */
function playAlarm() {
  const ac = getCtx();
  const freqs = [523.25, 659.25, 783.99, 1046.50];
  let t = ac.currentTime;
  for (let loop = 0; loop < 3; loop++) {
    for (const f of freqs) {
      tone(ac, f, 150, 0.20, t);
      t += 0.17; // 150ms note + 20ms gap
    }
  }
}

/** 3-note chime (G5→C6→E6). Matches klock-core PlayTimer. */
function playTimer() {
  const ac = getCtx();
  const freqs = [783.99, 1046.50, 1318.51];
  let t = ac.currentTime;
  for (let i = 0; i < freqs.length; i++) {
    const dur = i === 2 ? 600 : 200;
    tone(ac, freqs[i], dur, 0.25, t);
    t += dur / 1000;
  }
}

/** Single short tick at 1kHz. Matches klock-core PlayLapTick. */
function playLapTick() {
  const ac = getCtx();
  tone(ac, 1000, 30, 0.10, ac.currentTime);
}

/** Two descending tones (E5→C5). Matches klock-core PlaySnooze. */
function playSnooze() {
  const ac = getCtx();
  let t = ac.currentTime;
  for (const f of [659.25, 523.25]) {
    tone(ac, f, 80, 0.15, t);
    t += 0.1;
  }
}

export function useAudio() {
  const timerFinishedRef = useRef(false);

  /** Call every tick with timer state — plays chime once on transition to "finished". */
  const onTimerTick = useCallback((timerState: string) => {
    if (timerState === 'finished' && !timerFinishedRef.current) {
      timerFinishedRef.current = true;
      playTimer();
    } else if (timerState !== 'finished') {
      timerFinishedRef.current = false;
    }
  }, []);

  return {
    playAlarm,
    playTimer,
    playLapTick,
    playSnooze,
    onTimerTick,
  };
}
