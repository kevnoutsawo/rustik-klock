import { useState, useEffect, useCallback, useRef } from 'react';
import type { FullState } from './useKlock';

// Re-export the types so consumers don't need to change imports
export type { FullState, ClockData, WorldClockEntry, StopwatchData, LapData, TimerData, AlarmData } from './useKlock';

let wasmModule: typeof import('../../pkg/klock_web') | null = null;
let wasmReady = false;

async function loadWasm() {
  if (wasmReady) return wasmModule!;
  const mod = await import('../../pkg/klock_web');
  await mod.default();
  mod.klock_init();
  wasmModule = mod;
  wasmReady = true;
  return mod;
}

export function useKlock() {
  const [state, setState] = useState<FullState | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchState = useCallback(() => {
    if (!wasmReady || !wasmModule) return;
    try {
      wasmModule.timer_tick();
      const newState = wasmModule.get_full_state() as FullState;
      setState(newState);
    } catch (e) {
      console.error('Failed to fetch state:', e);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    loadWasm().then(() => {
      if (cancelled) return;
      fetchState();
      intervalRef.current = setInterval(fetchState, 100);
    });

    return () => {
      cancelled = true;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [fetchState]);

  const swToggle = async () => { wasmModule?.stopwatch_toggle(); };
  const swLap = async () => { wasmModule?.stopwatch_lap(); };
  const swReset = async () => { wasmModule?.stopwatch_reset(); };

  const tmToggle = async () => { wasmModule?.timer_toggle(); };
  const tmReset = async () => { wasmModule?.timer_reset(); };
  const tmPreset = async (mins: number) => { wasmModule?.timer_preset(BigInt(mins)); };
  const tmAdjust = async (field: string, delta: number) => { wasmModule?.timer_adjust(field, delta); };

  const alToggle = async (index: number) => { wasmModule?.alarm_toggle(index); };
  const alDelete = async (index: number) => { wasmModule?.alarm_delete(index); };
  const alSave = async (time: string, label: string, isNew: boolean, index: number, days: boolean[]) => {
    wasmModule?.alarm_save(time, label, isNew, index, days);
  };

  const wcSearch = async (query: string): Promise<string[]> => {
    if (!wasmModule) return [];
    return wasmModule.clock_search(query) as string[];
  };
  const wcAdd = async (index: number) => { wasmModule?.clock_add(index); };
  const wcDelete = async (index: number) => { wasmModule?.clock_delete(index); };

  return {
    state,
    swToggle, swLap, swReset,
    tmToggle, tmReset, tmPreset, tmAdjust,
    alToggle, alDelete, alSave,
    wcSearch, wcAdd, wcDelete
  };
}
