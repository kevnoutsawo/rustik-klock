use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum RepeatPattern {
    Once,
    Daily,
    Weekdays,
    Weekends,
    Custom(Vec<u32>), // 0 = Sun, 1 = Mon ... 6 = Sat
}

impl RepeatPattern {
    /// Convert to a 7-element bool array ordered Mon..Sun (UI order).
    pub fn to_days(&self) -> [bool; 7] {
        match self {
            RepeatPattern::Once => [false; 7],
            RepeatPattern::Daily => [true; 7],
            RepeatPattern::Weekdays => [true, true, true, true, true, false, false],
            RepeatPattern::Weekends => [false, false, false, false, false, true, true],
            RepeatPattern::Custom(days) => {
                // Internal: 0=Sun..6=Sat → UI: 0=Mon..6=Sun
                let mut out = [false; 7];
                for &d in days {
                    let ui_idx = if d == 0 { 6 } else { (d - 1) as usize };
                    if ui_idx < 7 { out[ui_idx] = true; }
                }
                out
            }
        }
    }

    /// Create from a 7-element bool array ordered Mon..Sun (UI order).
    pub fn from_days(days: &[bool; 7]) -> Self {
        let all_on = days.iter().all(|&d| d);
        let none_on = days.iter().all(|&d| !d);
        let weekdays = days[..5].iter().all(|&d| d) && !days[5] && !days[6];
        let weekends = !days[..5].iter().any(|&d| d) && days[5] && days[6];

        if none_on { RepeatPattern::Once }
        else if all_on { RepeatPattern::Daily }
        else if weekdays { RepeatPattern::Weekdays }
        else if weekends { RepeatPattern::Weekends }
        else {
            // UI: 0=Mon..6=Sun → Internal: 0=Sun..6=Sat
            let custom: Vec<u32> = days.iter().enumerate()
                .filter(|(_, on)| **on)
                .map(|(i, _)| if i == 6 { 0 } else { (i + 1) as u32 })
                .collect();
            RepeatPattern::Custom(custom)
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Alarm {
    pub id: usize,
    pub time: String, // "HH:MM"
    pub label: String,
    pub enabled: bool,
    pub repeat: RepeatPattern,
}

impl Default for Alarm {
    fn default() -> Self {
        Self {
            id: 0,
            time: "08:00".to_string(),
            label: "Wake Up".to_string(),
            enabled: true,
            repeat: RepeatPattern::Daily,
        }
    }
}

#[derive(Debug, Clone, Default)]
pub struct AlarmState {
    pub alarms: Vec<Alarm>,
    pub selected: usize,
    pub showing_edit_popup: bool,
    // Simple state for currently edited alarm
    pub edit_time: String,
    pub edit_label: String,
    pub edit_repeat: Option<RepeatPattern>,
    pub is_new: bool,
    // What is currently focused in the popup 0=time, 1=label
    pub edit_focus: usize,
    // Triggered alarm overlay
    pub triggered_alarm_id: Option<usize>,
}

impl AlarmState {
    pub fn new() -> Self {
        Self {
            alarms: vec![],
            selected: 0,
            showing_edit_popup: false,
            edit_time: String::new(),
            edit_label: String::new(),
            edit_repeat: None,
            is_new: false,
            edit_focus: 0,
            triggered_alarm_id: None,
        }
    }

    pub fn next(&mut self) {
        if !self.alarms.is_empty() {
            self.selected = (self.selected + 1) % self.alarms.len();
        }
    }

    pub fn previous(&mut self) {
        if !self.alarms.is_empty() {
            if self.selected > 0 {
                self.selected -= 1;
            } else {
                self.selected = self.alarms.len() - 1;
            }
        }
    }

    pub fn toggle(&mut self) {
        if let Some(alarm) = self.alarms.get_mut(self.selected) {
            alarm.enabled = !alarm.enabled;
        }
    }

    pub fn delete(&mut self) {
        if !self.alarms.is_empty() {
            self.alarms.remove(self.selected);
            if self.selected >= self.alarms.len() && self.selected > 0 {
                self.selected -= 1;
            }
        }
    }

    pub fn begin_add(&mut self) {
        self.showing_edit_popup = true;
        self.is_new = true;
        self.edit_time = "08:00".to_string();
        self.edit_label = "New Alarm".to_string();
        self.edit_focus = 0;
    }

    pub fn begin_edit(&mut self) {
        if let Some(alarm) = self.alarms.get(self.selected) {
            self.showing_edit_popup = true;
            self.is_new = false;
            self.edit_time = alarm.time.clone();
            self.edit_label = alarm.label.clone();
            self.edit_focus = 0;
        }
    }

    pub fn save_edit(&mut self) {
        let max_id = self.alarms.iter().map(|a| a.id).max().unwrap_or(0);
        
        // Ensure format is parsed correctly and formatted to HH:MM if it was e.g. "9:5"
        let parts: Vec<&str> = self.edit_time.split(':').collect();
        let formatted_time = if parts.len() == 2 {
            let h = parts[0].parse::<u32>().unwrap_or(0);
            let m = parts[1].parse::<u32>().unwrap_or(0);
            format!("{:02}:{:02}", h.min(23), m.min(59))
        } else {
            "00:00".to_string()
        };

        let repeat = self.edit_repeat.take().unwrap_or(RepeatPattern::Once);
        if self.is_new {
            self.alarms.push(Alarm {
                id: max_id + 1,
                time: formatted_time,
                label: self.edit_label.clone(),
                enabled: true,
                repeat,
            });
            self.selected = self.alarms.len() - 1;
        } else if let Some(alarm) = self.alarms.get_mut(self.selected) {
            alarm.time = formatted_time;
            alarm.label = self.edit_label.clone();
            alarm.repeat = repeat;
        }
        self.showing_edit_popup = false;
    }

    pub fn is_valid_time(&self, time_str: &str) -> bool {
        let parts: Vec<&str> = time_str.split(':').collect();
        if parts.len() != 2 {
            return false;
        }
        
        let Ok(h) = parts[0].parse::<u32>() else { return false; };
        let Ok(m) = parts[1].parse::<u32>() else { return false; };
        
        h < 24 && m < 60
    }
}
