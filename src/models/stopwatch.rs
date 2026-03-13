use std::time::{Duration, Instant};
use ratatui::widgets::TableState;

#[derive(Debug, Clone)]
pub struct Lap {
    pub number: usize,
    pub delta: Duration,
    pub total: Duration,
}

#[derive(Debug, Clone)]
pub struct Stopwatch {
    pub running: bool,
    start_time: Option<Instant>,
    accumulated: Duration,
    pub laps: Vec<Lap>,
    pub scroll_state: TableState,
}

impl Default for Stopwatch {
    fn default() -> Self {
        Self {
            running: false,
            start_time: None,
            accumulated: Duration::ZERO,
            laps: Vec::new(),
            scroll_state: TableState::default(),
        }
    }
}

impl Stopwatch {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn toggle(&mut self) {
        if self.running {
            // Pause
            if let Some(st) = self.start_time {
                self.accumulated += st.elapsed();
            }
            self.running = false;
            self.start_time = None;
        } else {
            // Start
            self.running = true;
            self.start_time = Some(Instant::now());
        }
    }

    pub fn reset(&mut self) {
        self.running = false;
        self.start_time = None;
        self.accumulated = Duration::ZERO;
        self.laps.clear();
        self.scroll_state.select(None);
    }

    pub fn lap(&mut self) {
        if self.running {
            let total = self.elapsed();
            let previous_total = self.laps.last().map(|l| l.total).unwrap_or(Duration::ZERO);
            let delta = total.saturating_sub(previous_total);
            self.laps.push(Lap {
                number: self.laps.len() + 1,
                delta,
                total,
            });
            self.scroll_top();
        }
    }

    pub fn elapsed(&self) -> Duration {
        match self.start_time {
            Some(st) => self.accumulated + st.elapsed(),
            None => self.accumulated,
        }
    }

    pub fn scroll_up(&mut self) {
        if self.laps.is_empty() { return; }
        let i = match self.scroll_state.selected() {
            Some(i) => if i == 0 { 0 } else { i - 1 },
            None => 0,
        };
        self.scroll_state.select(Some(i));
    }

    pub fn scroll_down(&mut self) {
        if self.laps.is_empty() { return; }
        let i = match self.scroll_state.selected() {
            Some(i) => {
                if i >= self.laps.len().saturating_sub(1) {
                    self.laps.len() - 1
                } else {
                    i + 1
                }
            }
            None => 0,
        };
        self.scroll_state.select(Some(i));
    }

    pub fn scroll_top(&mut self) {
        if !self.laps.is_empty() {
            self.scroll_state.select(Some(0));
        } else {
            self.scroll_state.select(None);
        }
    }
}
