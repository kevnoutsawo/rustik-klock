use wasm_bindgen::prelude::*;
use serde::Serialize;
use std::sync::Mutex;
use klock_core::models::stopwatch::Stopwatch;
use klock_core::models::timer::{Timer, TimerState};
use klock_core::models::alarm::{AlarmState, RepeatPattern};
use klock_core::models::world_clock::WorldClockState;
use klock_core::config::Config;
use chrono::Local;

#[derive(Clone, Serialize)]
struct FullState {
    clock: ClockState,
    stopwatch: StopwatchData,
    timer: TimerData,
    alarms: AlarmData,
}

#[derive(Clone, Serialize)]
struct ClockState {
    time: String,
    date: String,
    world_clocks: Vec<WorldClockData>,
}

#[derive(Clone, Serialize)]
struct WorldClockData {
    name: String,
    time: String,
    offset: String,
}

#[derive(Clone, Serialize)]
struct StopwatchData {
    time: String,
    is_running: bool,
    laps: Vec<LapData>,
}

#[derive(Clone, Serialize)]
struct LapData {
    id: String,
    delta: String,
    total: String,
}

#[derive(Clone, Serialize)]
struct TimerData {
    time: String,
    progress: f64,
    state: String,
}

#[derive(Clone, Serialize)]
struct AlarmData {
    times: Vec<String>,
    labels: Vec<String>,
    enabled: Vec<bool>,
    repeats: Vec<[bool; 7]>,
}

fn format_duration(d: std::time::Duration) -> String {
    let secs = d.as_secs();
    let hours = secs / 3600;
    let mins = (secs % 3600) / 60;
    let secs = secs % 60;
    let millis = d.subsec_millis() / 10;
    format!("{:02}:{:02}:{:02}.{:02}", hours, mins, secs, millis)
}

fn format_timer_duration(d: std::time::Duration) -> String {
    let secs = d.as_secs();
    let hours = secs / 3600;
    let mins = (secs % 3600) / 60;
    let secs = secs % 60;
    format!("{:02}:{:02}:{:02}", hours, mins, secs)
}

struct AppState {
    world_clocks: WorldClockState,
    stopwatch: Stopwatch,
    timer: Timer,
    alarms: AlarmState,
}

static STATE: Mutex<Option<AppState>> = Mutex::new(None);

fn with_state<F, R>(f: F) -> R
where
    F: FnOnce(&mut AppState) -> R,
{
    let mut guard = STATE.lock().unwrap();
    let state = guard.as_mut().expect("klock_init() must be called first");
    f(state)
}

#[wasm_bindgen]
pub fn klock_init() {
    let cfg = Config::default();
    let world_clocks = WorldClockState::new(cfg.world_clocks);
    let stopwatch = Stopwatch::new();
    let timer = Timer::new();
    let mut alarms = AlarmState::new();
    alarms.alarms = cfg.alarms;

    let mut guard = STATE.lock().unwrap();
    *guard = Some(AppState {
        world_clocks,
        stopwatch,
        timer,
        alarms,
    });
}

#[wasm_bindgen]
pub fn get_full_state() -> JsValue {
    with_state(|state| {
        let now = Local::now();

        let world_clocks = state.world_clocks.clocks.iter().map(|c| {
            let time = now.with_timezone(&c.timezone);
            WorldClockData {
                name: c.city.clone(),
                time: time.format("%H:%M:%S").to_string(),
                offset: time.format("%:z").to_string(),
            }
        }).collect();

        let laps = state.stopwatch.laps.iter().map(|l| LapData {
            id: format!("{}", l.number),
            delta: format_duration(l.delta),
            total: format_duration(l.total),
        }).collect();

        let remaining = state.timer.remaining();
        let total_secs = state.timer.duration.as_secs() as f64;
        let progress = if total_secs > 0.0 {
            1.0 - (remaining.as_secs() as f64 / total_secs)
        } else {
            0.0
        };

        let full = FullState {
            clock: ClockState {
                time: now.format("%H:%M:%S").to_string(),
                date: now.format("%A, %d %B %Y").to_string(),
                world_clocks,
            },
            stopwatch: StopwatchData {
                time: format_duration(state.stopwatch.elapsed()),
                is_running: state.stopwatch.running,
                laps,
            },
            timer: TimerData {
                time: format_timer_duration(remaining),
                progress,
                state: format!("{:?}", state.timer.state).to_lowercase(),
            },
            alarms: AlarmData {
                times: state.alarms.alarms.iter().map(|a| a.time.clone()).collect(),
                labels: state.alarms.alarms.iter().map(|a| a.label.clone()).collect(),
                enabled: state.alarms.alarms.iter().map(|a| a.enabled).collect(),
                repeats: state.alarms.alarms.iter().map(|a| a.repeat.to_days()).collect(),
            },
        };

        serde_wasm_bindgen::to_value(&full).unwrap()
    })
}

// Stopwatch commands
#[wasm_bindgen]
pub fn stopwatch_toggle() {
    with_state(|s| s.stopwatch.toggle());
}

#[wasm_bindgen]
pub fn stopwatch_lap() {
    with_state(|s| s.stopwatch.lap());
}

#[wasm_bindgen]
pub fn stopwatch_reset() {
    with_state(|s| s.stopwatch.reset());
}

// Timer commands
#[wasm_bindgen]
pub fn timer_toggle() {
    with_state(|s| s.timer.toggle());
}

#[wasm_bindgen]
pub fn timer_tick() {
    with_state(|s| s.timer.tick());
}

#[wasm_bindgen]
pub fn timer_adjust(field: &str, delta: i32) {
    with_state(|s| {
        if s.timer.state != TimerState::Idle { return; }
        let idx = match field {
            "hours" => 0,
            "minutes" => 1,
            "seconds" => 2,
            _ => return,
        };
        s.timer.edit_idx = idx;
        s.timer.change_time(delta > 0);
    });
}

#[wasm_bindgen]
pub fn timer_preset(minutes: u64) {
    with_state(|s| s.timer.set_preset(minutes));
}

#[wasm_bindgen]
pub fn timer_reset() {
    with_state(|s| s.timer.reset());
}

// Alarm commands
#[wasm_bindgen]
pub fn alarm_toggle(index: usize) {
    with_state(|s| {
        s.alarms.selected = index;
        s.alarms.toggle();
    });
}

#[wasm_bindgen]
pub fn alarm_delete(index: usize) {
    with_state(|s| {
        s.alarms.selected = index;
        s.alarms.delete();
    });
}

#[wasm_bindgen]
pub fn alarm_save(time: &str, label: &str, is_new: bool, index: i32, days: JsValue) {
    let days_vec: Vec<bool> = serde_wasm_bindgen::from_value(days).unwrap_or_default();
    let days_arr: [bool; 7] = days_vec.try_into().unwrap_or([false; 7]);
    with_state(|s| {
        if is_new {
            s.alarms.begin_add();
        } else if index >= 0 {
            s.alarms.selected = index as usize;
            s.alarms.begin_edit();
        }
        s.alarms.edit_time = time.to_string();
        s.alarms.edit_label = label.to_string();
        s.alarms.edit_repeat = Some(RepeatPattern::from_days(&days_arr));
        s.alarms.save_edit();
    });
}

// World clock commands
#[wasm_bindgen]
pub fn clock_search(query: &str) -> JsValue {
    with_state(|s| {
        s.world_clocks.search_query = query.to_string();
        s.world_clocks.update_search();
        let results: Vec<String> = s.world_clocks.search_results.iter().map(|tz| tz.name().to_string()).collect();
        serde_wasm_bindgen::to_value(&results).unwrap()
    })
}

#[wasm_bindgen]
pub fn clock_add(index: usize) {
    with_state(|s| {
        s.world_clocks.search_selected = index;
        s.world_clocks.confirm_add();
    });
}

#[wasm_bindgen]
pub fn clock_delete(index: usize) {
    with_state(|s| {
        s.world_clocks.selected = Some(index);
        s.world_clocks.delete();
    });
}
