use klock_core::models::timer::TimerState;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Tab {
    Clock = 0,
    Stopwatch = 1,
    Timer = 2,
    Alarms = 3,
}

impl Tab {
    pub fn next(&self) -> Self {
        match self {
            Tab::Clock => Tab::Stopwatch,
            Tab::Stopwatch => Tab::Timer,
            Tab::Timer => Tab::Alarms,
            Tab::Alarms => Tab::Clock,
        }
    }

    pub fn previous(&self) -> Self {
        match self {
            Tab::Clock => Tab::Alarms,
            Tab::Stopwatch => Tab::Clock,
            Tab::Timer => Tab::Stopwatch,
            Tab::Alarms => Tab::Timer,
        }
    }
}

pub struct App {
    pub active_tab: Tab,
    pub running: bool,
    pub show_help: bool,
    pub world_clocks: klock_core::models::world_clock::WorldClockState,
    pub stopwatch: klock_core::models::stopwatch::Stopwatch,
    pub timer: klock_core::models::timer::Timer,
    pub alarms: klock_core::models::alarm::AlarmState,
    pub audio: klock_core::audio::AudioThread,
}

impl App {
    pub fn new() -> Self {
        let conf = klock_core::config::load();
        let mut alarms_state = klock_core::models::alarm::AlarmState::new();
        alarms_state.alarms = conf.alarms.clone();
        
        Self {
            active_tab: Tab::Clock,
            running: true,
            show_help: false,
            stopwatch: klock_core::models::stopwatch::Stopwatch::new(),
            timer: klock_core::models::timer::Timer::new(),
            alarms: alarms_state,
            world_clocks: klock_core::models::world_clock::WorldClockState::new(conf.world_clocks),
            audio: klock_core::audio::AudioThread::new(),
        }
    }

    pub fn on_tick(&mut self) {
        let timer_was_running = self.timer.state == TimerState::Running;
        
        self.timer.tick();
        
        if timer_was_running && self.timer.state == TimerState::Finished {
            self.audio.play_timer();
        }

        // naive alarm triggering checking every tick
        let now = chrono::Local::now();
        let current_time_str = now.format("%H:%M").to_string();
        
        for alarm in &self.alarms.alarms {
            if alarm.enabled && alarm.time == current_time_str {
                if self.alarms.triggered_alarm_id != Some(alarm.id) {
                    self.alarms.triggered_alarm_id = Some(alarm.id);
                    self.audio.play_alarm();
                }
            }
        }
    }
    
    pub fn save_config(&self) {
        let conf = klock_core::config::Config {
            alarms: self.alarms.alarms.clone(),
            world_clocks: self.world_clocks.clocks.clone(),
        };
        klock_core::config::save(&conf);
    }

    pub fn quit(&mut self) {
        self.save_config();
        self.running = false;
    }

    pub fn toggle_help(&mut self) {
        self.show_help = !self.show_help;
    }
}
