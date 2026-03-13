use std::time::{Duration, Instant};

#[derive(Debug, Clone, PartialEq)]
pub enum TimerState {
    Idle,
    Running,
    Paused,
    Finished,
}

#[derive(Debug, Clone)]
pub struct Timer {
    pub state: TimerState,
    pub duration: Duration,
    start_time: Option<Instant>,
    remaining_at_pause: Duration,
    pub edit_idx: usize, // 0=HH, 1=MM, 2=SS
    pub flash_state: bool,
}

impl Default for Timer {
    fn default() -> Self {
        Self {
            state: TimerState::Idle,
            duration: Duration::from_secs(5 * 60), // default 5 mins
            start_time: None,
            remaining_at_pause: Duration::from_secs(5 * 60),
            edit_idx: 1,
            flash_state: false,
        }
    }
}

impl Timer {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn remaining(&self) -> Duration {
        match self.state {
            TimerState::Idle => self.duration,
            TimerState::Paused | TimerState::Finished => self.remaining_at_pause,
            TimerState::Running => {
                let elapsed = self.start_time.unwrap().elapsed();
                self.remaining_at_pause.saturating_sub(elapsed)
            }
        }
    }

    pub fn tick(&mut self) {
        if self.state == TimerState::Running {
            if self.remaining().is_zero() {
                self.state = TimerState::Finished;
                self.remaining_at_pause = Duration::ZERO;
            }
        } else if self.state == TimerState::Finished {
            // Flash roughly every 500ms. Since tick is ~60ms, toggle every 8 ticks
            // For simplicity, let UI handle time-based flashing based on local time or we can keep a counter here.
            // Let's just do a simple flip flop
            self.flash_state = !self.flash_state;
        }
    }

    pub fn toggle(&mut self) {
        match self.state {
            TimerState::Idle => {
                if self.duration > Duration::ZERO {
                    self.state = TimerState::Running;
                    self.start_time = Some(Instant::now());
                    self.remaining_at_pause = self.duration;
                }
            }
            TimerState::Running => {
                self.state = TimerState::Paused;
                self.remaining_at_pause = self.remaining();
            }
            TimerState::Paused => {
                self.state = TimerState::Running;
                self.start_time = Some(Instant::now());
            }
            TimerState::Finished => {
                self.reset();
            }
        }
    }

    pub fn reset(&mut self) {
        self.state = TimerState::Idle;
        self.start_time = None;
        self.remaining_at_pause = self.duration;
        self.flash_state = false;
    }

    pub fn change_time(&mut self, up: bool) {
        if self.state != TimerState::Idle { return; }
        
        let delta = match self.edit_idx {
            0 => 3600,
            1 => 60,
            2 => 1,
            _ => 0,
        };

        if up {
            self.duration += Duration::from_secs(delta);
        } else if self.duration >= Duration::from_secs(delta) {
            self.duration -= Duration::from_secs(delta);
        }
    }

    pub fn set_preset(&mut self, mins: u64) {
        if self.state == TimerState::Idle {
            self.duration = Duration::from_secs(mins * 60);
        }
    }

    pub fn cycle_edit(&mut self, forward: bool) {
        if self.state != TimerState::Idle { return; }
        if forward {
            self.edit_idx = (self.edit_idx + 1) % 3;
        } else {
            self.edit_idx = (self.edit_idx + 2) % 3;
        }
    }
}
