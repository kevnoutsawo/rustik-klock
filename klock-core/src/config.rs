use serde::{Deserialize, Serialize};
use crate::models::{alarm::Alarm, world_clock::WorldClock};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Config {
    pub alarms: Vec<Alarm>,
    pub world_clocks: Vec<WorldClock>,
}

impl Default for Config {
    fn default() -> Self {
        Self {
            alarms: vec![],
            world_clocks: vec![
                WorldClock { city: "New York".to_string(), timezone: chrono_tz::America::New_York },
                WorldClock { city: "London".to_string(), timezone: chrono_tz::Europe::London },
                WorldClock { city: "Tokyo".to_string(), timezone: chrono_tz::Asia::Tokyo },
                WorldClock { city: "Sydney".to_string(), timezone: chrono_tz::Australia::Sydney },
                WorldClock { city: "Dubai".to_string(), timezone: chrono_tz::Asia::Dubai },
            ],
        }
    }
}

#[cfg(feature = "native")]
mod native {
    use super::Config;
    use std::{fs, path::PathBuf};

    pub fn get_config_path() -> Option<PathBuf> {
        dirs::config_dir().map(|mut p| {
            p.push("rustik-klock");
            p.push("config.json");
            p
        })
    }

    pub fn load() -> Config {
        if let Some(path) = get_config_path()
            && let Ok(data) = fs::read_to_string(path)
            && let Ok(config) = serde_json::from_str(&data)
        {
            return config;
        }
        Config::default()
    }

    pub fn save(config: &Config) {
        if let Some(path) = get_config_path() {
            if let Some(parent) = path.parent() {
                let _ = fs::create_dir_all(parent);
            }
            if let Ok(data) = serde_json::to_string_pretty(config) {
                let _ = fs::write(path, data);
            }
        }
    }
}

#[cfg(feature = "native")]
pub use native::{get_config_path, load, save};
