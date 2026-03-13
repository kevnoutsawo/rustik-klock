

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
    pub world_clocks: crate::models::world_clock::WorldClockState,
    pub stopwatch: crate::models::stopwatch::Stopwatch,
    pub timer: crate::models::timer::Timer,
    pub alarms: crate::models::alarm::AlarmState,
    pub audio: crate::audio::AudioThread,
}

impl App {
    pub fn new() -> Self {
        let conf = crate::config::load();
        let mut alarms_state = crate::models::alarm::AlarmState::new();
        alarms_state.alarms = conf.alarms.clone();
        
        Self {
            active_tab: Tab::Clock,
            running: true,
            show_help: false,
            stopwatch: crate::models::stopwatch::Stopwatch::new(),
            timer: crate::models::timer::Timer::new(),
            alarms: alarms_state,
            world_clocks: crate::models::world_clock::WorldClockState::new(conf.world_clocks),
            audio: crate::audio::AudioThread::new(),
        }
    }

    pub fn on_tick(&mut self) {
        let timer_was_running = self.timer.state == crate::models::timer::TimerState::Running;
        
        self.timer.tick();
        
        if timer_was_running && self.timer.state == crate::models::timer::TimerState::Finished {
            self.audio.play_timer();
        }

        // naive alarm triggering checking every tick
        // Better to check once per minute or second, but cheap enough
        let now = chrono::Local::now();
        let current_time_str = now.format("%H:%M").to_string();
        
        for alarm in &self.alarms.alarms {
            if alarm.enabled && alarm.time == current_time_str {
                // only trigger if not already triggered to avoid spam
                if self.alarms.triggered_alarm_id != Some(alarm.id) {
                    self.alarms.triggered_alarm_id = Some(alarm.id);
                    self.audio.play_alarm();
                }
            }
        }
    }
    
    pub fn save_config(&self) {
        let conf = crate::config::Config {
            alarms: self.alarms.alarms.clone(),
            world_clocks: self.world_clocks.clocks.clone(),
        };
        crate::config::save(&conf);
    }

    pub fn quit(&mut self) {
        self.save_config();
        self.running = false;
    }
    pub fn toggle_help(&mut self) {
        self.show_help = !self.show_help;
    }
}
