use chrono_tz::{Tz, TZ_VARIANTS};
use serde::{Deserialize, Serialize};
use ratatui::widgets::TableState;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WorldClock {
    pub city: String,
    pub timezone: Tz,
}

#[derive(Debug, Clone)]
pub struct WorldClockState {
    pub clocks: Vec<WorldClock>,
    pub table_state: TableState,
    pub is_adding: bool,
    pub search_query: String,
    pub search_results: Vec<Tz>,
    pub search_selected: usize,
}

impl WorldClockState {
    pub fn new(clocks: Vec<WorldClock>) -> Self {
        let mut state = TableState::default();
        if !clocks.is_empty() {
            state.select(Some(0));
        }
        Self {
            clocks,
            table_state: state,
            is_adding: false,
            search_query: String::new(),
            search_results: vec![],
            search_selected: 0,
        }
    }

    pub fn next(&mut self) {
        if self.clocks.is_empty() { return; }
        let i = match self.table_state.selected() {
            Some(i) => if i >= self.clocks.len().saturating_sub(1) { 0 } else { i + 1 },
            None => 0,
        };
        self.table_state.select(Some(i));
    }

    pub fn previous(&mut self) {
        if self.clocks.is_empty() { return; }
        let i = match self.table_state.selected() {
            Some(i) => if i == 0 { self.clocks.len().saturating_sub(1) } else { i - 1 },
            None => 0,
        };
        self.table_state.select(Some(i));
    }

    pub fn delete(&mut self) {
        if let Some(i) = self.table_state.selected() {
            if i < self.clocks.len() {
                self.clocks.remove(i);
                if self.clocks.is_empty() {
                    self.table_state.select(None);
                } else if i >= self.clocks.len() {
                    self.table_state.select(Some(self.clocks.len() - 1));
                }
            }
        }
    }

    pub fn begin_add(&mut self) {
        self.is_adding = true;
        self.search_query.clear();
        self.update_search();
    }

    pub fn update_search(&mut self) {
        let query = self.search_query.to_lowercase();
        self.search_results = TZ_VARIANTS
            .iter()
            .filter(|tz| tz.name().to_lowercase().contains(&query))
            .take(8)
            .copied()
            .collect();
        self.search_selected = 0;
    }

    pub fn search_next(&mut self) {
        if self.search_results.is_empty() { return; }
        self.search_selected = (self.search_selected + 1) % self.search_results.len();
    }

    pub fn search_prev(&mut self) {
        if self.search_results.is_empty() { return; }
        if self.search_selected == 0 {
            self.search_selected = self.search_results.len() - 1;
        } else {
            self.search_selected -= 1;
        }
    }

    pub fn confirm_add(&mut self) {
        if let Some(tz) = self.search_results.get(self.search_selected) {
            let name = tz.name();
            let city = name.split('/').last().unwrap_or(name).replace("_", " ");
            self.clocks.push(WorldClock { city, timezone: *tz });
            self.table_state.select(Some(self.clocks.len() - 1));
        }
        self.is_adding = false;
    }

    pub fn move_up(&mut self) {
        if let Some(i) = self.table_state.selected() {
            if i > 0 && i < self.clocks.len() {
                self.clocks.swap(i, i - 1);
                self.table_state.select(Some(i - 1));
            }
        }
    }

    pub fn move_down(&mut self) {
        if let Some(i) = self.table_state.selected() {
            if i < self.clocks.len().saturating_sub(1) {
                self.clocks.swap(i, i + 1);
                self.table_state.select(Some(i + 1));
            }
        }
    }
}
