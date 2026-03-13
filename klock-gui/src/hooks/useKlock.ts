import { useState, useEffect, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';

export interface FullState {
  clock: ClockData;
  stopwatch: StopwatchData;
  timer: TimerData;
  alarms: AlarmData;
}

export interface ClockData {
  time: string;
  date: string;
  world_clocks: WorldClockEntry[];
}

export interface WorldClockEntry {
  name: string;
  time: string;
  offset: string;
}

export interface StopwatchData {
  time: string;
  is_running: boolean;
  laps: LapData[];
}

export interface LapData {
  id: string;
  delta: string;
  total: string;
}

export interface TimerData {
  time: string;
  progress: number;
  state: string;
}

export interface AlarmData {
  times: string[];
  labels: string[];
  enabled: boolean[];
  repeats: boolean[][];
}

export function useKlock() {
  const [state, setState] = useState<FullState | null>(null);

  const fetchState = useCallback(async () => {
    try {
      const newState = await invoke<FullState>('get_full_state');
      setState(newState);
    } catch (e) {
      console.error('Failed to fetch state:', e);
    }
  }, []);

  useEffect(() => {
    fetchState();

    let unlisten: (() => void) | null = null;
    
    listen('tick', () => {
      fetchState();
    }).then(u => {
      unlisten = u;
    });

    return () => {
      if (unlisten) unlisten();
    };
  }, [fetchState]);

  const swToggle = async () => { await invoke('stopwatch_toggle'); };
  const swLap = async () => { await invoke('stopwatch_lap'); };
  const swReset = async () => { await invoke('stopwatch_reset'); };

  const tmToggle = async () => { await invoke('timer_toggle'); };
  const tmReset = async () => { await invoke('timer_reset'); };
  const tmPreset = async (mins: number) => { await invoke('timer_preset', { minutes: mins }); };
  const tmAdjust = async (field: string, delta: number) => { await invoke('timer_adjust', { field, delta }); };

  const alToggle = async (index: number) => { await invoke('alarm_toggle', { index }); };
  const alDelete = async (index: number) => { await invoke('alarm_delete', { index }); };
  const alSave = async (time: string, label: string, isNew: boolean, index: number, days: boolean[]) =>
    { await invoke('alarm_save', { time, label, isNew, index, days }); };

  const wcSearch = (query: string) => invoke<string[]>('clock_search', { query });
  const wcAdd = async (index: number) => { await invoke('clock_add', { index }); };
  const wcDelete = async (index: number) => { await invoke('clock_delete', { index }); };

  return {
    state,
    swToggle, swLap, swReset,
    tmToggle, tmReset, tmPreset, tmAdjust,
    alToggle, alDelete, alSave,
    wcSearch, wcAdd, wcDelete
  };
}
