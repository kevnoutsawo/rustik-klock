use std::sync::Arc;
use tokio::sync::Mutex;
use tauri::{Manager, State, Emitter};
use serde::Serialize;
use klock_core::models::stopwatch::Stopwatch;
use klock_core::models::timer::{Timer, TimerState};
use klock_core::models::alarm::{AlarmState, RepeatPattern};
use klock_core::models::world_clock::WorldClockState;
use klock_core::config;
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

struct AppState {
    world_clocks: Arc<Mutex<WorldClockState>>,
    stopwatch: Arc<Mutex<Stopwatch>>,
    timer: Arc<Mutex<Timer>>,
    alarms: Arc<Mutex<AlarmState>>,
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

#[tauri::command]
async fn get_full_state(state: State<'_, AppState>) -> Result<FullState, String> {
    let now = Local::now();
    let wc = state.world_clocks.lock().await;
    let sw = state.stopwatch.lock().await;
    let tm = state.timer.lock().await;
    let al = state.alarms.lock().await;

    let world_clocks = wc.clocks.iter().map(|c| {
        let time = now.with_timezone(&c.timezone);
        WorldClockData {
            name: c.city.clone(),
            time: time.format("%H:%M:%S").to_string(),
            offset: time.format("%:z").to_string(),
        }
    }).collect();

    let laps = sw.laps.iter().map(|l| LapData {
        id: format!("{}", l.number),
        delta: format_duration(l.delta),
        total: format_duration(l.total),
    }).collect();

    let remaining = tm.remaining();
    let total_secs = tm.duration.as_secs() as f64;
    let progress = if total_secs > 0.0 {
        1.0 - (remaining.as_secs() as f64 / total_secs)
    } else {
        0.0
    };

    Ok(FullState {
        clock: ClockState {
            time: now.format("%H:%M:%S").to_string(),
            date: now.format("%A, %d %B %Y").to_string(),
            world_clocks,
        },
        stopwatch: StopwatchData {
            time: format_duration(sw.elapsed()),
            is_running: sw.running,
            laps,
        },
        timer: TimerData {
            time: format_timer_duration(remaining),
            progress,
            state: format!("{:?}", tm.state).to_lowercase(),
        },
        alarms: AlarmData {
            times: al.alarms.iter().map(|a| a.time.clone()).collect(),
            labels: al.alarms.iter().map(|a| a.label.clone()).collect(),
            enabled: al.alarms.iter().map(|a| a.enabled).collect(),
            repeats: al.alarms.iter().map(|a| a.repeat.to_days()).collect(),
        },
    })
}

// Stopwatch Commands
#[tauri::command]
async fn stopwatch_toggle(state: State<'_, AppState>) -> Result<(), String> {
    state.stopwatch.lock().await.toggle();
    Ok(())
}

#[tauri::command]
async fn stopwatch_lap(state: State<'_, AppState>) -> Result<(), String> {
    state.stopwatch.lock().await.lap();
    Ok(())
}

#[tauri::command]
async fn stopwatch_reset(state: State<'_, AppState>) -> Result<(), String> {
    state.stopwatch.lock().await.reset();
    Ok(())
}

// Timer Commands
#[tauri::command]
async fn timer_toggle(state: State<'_, AppState>) -> Result<(), String> {
    state.timer.lock().await.toggle();
    Ok(())
}

#[tauri::command]
async fn timer_adjust(state: State<'_, AppState>, field: String, delta: i32) -> Result<(), String> {
    let mut tm = state.timer.lock().await;
    if tm.state != TimerState::Idle { return Err("Timer must be idle to adjust".into()); }
    
    let idx = match field.as_str() {
        "hours" => 0,
        "minutes" => 1,
        "seconds" => 2,
        _ => return Err("Invalid field".into()),
    };
    
    tm.edit_idx = idx;
    tm.change_time(delta > 0);
    Ok(())
}

#[tauri::command]
async fn timer_preset(state: State<'_, AppState>, minutes: u64) -> Result<(), String> {
    state.timer.lock().await.set_preset(minutes);
    Ok(())
}

#[tauri::command]
async fn timer_reset(state: State<'_, AppState>) -> Result<(), String> {
    state.timer.lock().await.reset();
    Ok(())
}

// Alarm Commands
#[tauri::command]
async fn alarm_toggle(state: State<'_, AppState>, index: usize) -> Result<(), String> {
    let mut al = state.alarms.lock().await;
    al.selected = index;
    al.toggle();
    let alarms = al.alarms.clone();
    tokio::task::spawn_blocking(move || {
        let mut cfg = config::load();
        cfg.alarms = alarms;
        config::save(&cfg);
    });
    Ok(())
}

#[tauri::command]
async fn alarm_delete(state: State<'_, AppState>, index: usize) -> Result<(), String> {
    let mut al = state.alarms.lock().await;
    al.selected = index;
    al.delete();
    let alarms = al.alarms.clone();
    tokio::task::spawn_blocking(move || {
        let mut cfg = config::load();
        cfg.alarms = alarms;
        config::save(&cfg);
    });
    Ok(())
}

#[tauri::command]
async fn alarm_save(state: State<'_, AppState>, time: String, label: String, is_new: bool, index: i32, days: Vec<bool>) -> Result<(), String> {
    let mut al = state.alarms.lock().await;
    if is_new {
        al.begin_add();
    } else if index >= 0 {
        al.selected = index as usize;
        al.begin_edit();
    }
    al.edit_time = time;
    al.edit_label = label;
    let days_arr: [bool; 7] = days.try_into().unwrap_or([false; 7]);
    al.edit_repeat = Some(RepeatPattern::from_days(&days_arr));
    al.save_edit();
    
    let alarms = al.alarms.clone();
    tokio::task::spawn_blocking(move || {
        let mut cfg = config::load();
        cfg.alarms = alarms;
        config::save(&cfg);
    });
    Ok(())
}

// World Clock Commands
#[tauri::command]
async fn clock_search(state: State<'_, AppState>, query: String) -> Result<Vec<String>, String> {
    let mut wc = state.world_clocks.lock().await;
    wc.search_query = query;
    wc.update_search();
    Ok(wc.search_results.iter().map(|tz| tz.name().to_string()).collect())
}

#[tauri::command]
async fn clock_add(state: State<'_, AppState>, index: usize) -> Result<(), String> {
    let mut wc = state.world_clocks.lock().await;
    wc.search_selected = index;
    wc.confirm_add();
    let clocks = wc.clocks.clone();
    tokio::task::spawn_blocking(move || {
        let mut cfg = config::load();
        cfg.world_clocks = clocks;
        config::save(&cfg);
    });
    Ok(())
}

#[tauri::command]
async fn clock_delete(state: State<'_, AppState>, index: usize) -> Result<(), String> {
    let mut wc = state.world_clocks.lock().await;
    wc.selected = Some(index);
    wc.delete();
    let clocks = wc.clocks.clone();
    tokio::task::spawn_blocking(move || {
        let mut cfg = config::load();
        cfg.world_clocks = clocks;
        config::save(&cfg);
    });
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let cfg = config::load();
    let world_clocks = WorldClockState::new(cfg.world_clocks);
    let stopwatch = Stopwatch::new();
    let timer = Timer::new();
    let mut alarms = AlarmState::new();
    alarms.alarms = cfg.alarms;

    let state = AppState {
        world_clocks: Arc::new(Mutex::new(world_clocks)),
        stopwatch: Arc::new(Mutex::new(stopwatch)),
        timer: Arc::new(Mutex::new(timer)),
        alarms: Arc::new(Mutex::new(alarms)),
    };

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(state)
        .invoke_handler(tauri::generate_handler![
            get_full_state,
            stopwatch_toggle,
            stopwatch_lap,
            stopwatch_reset,
            timer_toggle,
            timer_adjust,
            timer_preset,
            timer_reset,
            alarm_toggle,
            alarm_delete,
            alarm_save,
            clock_search,
            clock_add,
            clock_delete
        ])
        .setup(|app| {
            let handle = app.handle().clone();
            let state = handle.state::<AppState>();
            
            // Background tick loop
            let _sw_clone = Arc::clone(&state.stopwatch);
            let tm_clone = Arc::clone(&state.timer);
            let _al_clone = Arc::clone(&state.alarms);
            
            tauri::async_runtime::spawn(async move {
                loop {
                    tokio::time::sleep(tokio::time::Duration::from_millis(100)).await;
                    
                    {
                        // Stopwatch doesn't need tick()
                        let mut tm = tm_clone.lock().await;
                        tm.tick();
                        
                        // Alarm doesn't have tick(), but we can check for triggers here if needed
                        // For now we assume core handles the time check on tick or we do it here.
                        // Actually core's Alarms don't seem to have a tick method yet.
                    }
                    
                    let _ = handle.emit("tick", ());
                }
            });
            
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
