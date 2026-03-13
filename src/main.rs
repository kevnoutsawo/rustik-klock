mod app;
mod event;
mod ui;
mod models;
mod config;
mod audio;

use anyhow::Result;
use crossterm::{
    event::{DisableMouseCapture, EnableMouseCapture, KeyCode, KeyModifiers},
    execute,
    terminal::{disable_raw_mode, enable_raw_mode, EnterAlternateScreen, LeaveAlternateScreen},
};
use ratatui::{backend::CrosstermBackend, Terminal};
use std::io;

use crate::{
    app::{App, Tab},
    event::{Event, EventHandler},
};

#[tokio::main]
async fn main() -> Result<()> {
    // Setup terminal
    enable_raw_mode()?;
    let mut stdout = io::stdout();
    execute!(stdout, EnterAlternateScreen, EnableMouseCapture)?;
    let backend = CrosstermBackend::new(stdout);
    let mut terminal = Terminal::new(backend)?;

    // Create app and event handler
    let tick_rate = 60;
    let mut events = EventHandler::new(tick_rate);
    let mut app = App::new();

    // Main run loop
    let res = run_app(&mut terminal, &mut events, &mut app).await;

    // Restore terminal
    disable_raw_mode()?;
    execute!(
        terminal.backend_mut(),
        LeaveAlternateScreen,
        DisableMouseCapture
    )?;
    terminal.show_cursor()?;

    if let Err(err) = res {
        println!("{:?}", err);
    }

    Ok(())
}

async fn run_app(
    terminal: &mut Terminal<CrosstermBackend<std::io::Stdout>>,
    events: &mut EventHandler,
    app: &mut App,
) -> Result<()> {
    while app.running {
        terminal.draw(|f| ui::draw(f, app))?;

        match events.next().await? {
            Event::Tick => {
                app.on_tick();
            }
            Event::Key(key_event) => {
                // Global key bindings
                let is_ctrl_c = key_event.modifiers.contains(KeyModifiers::CONTROL) && key_event.code == KeyCode::Char('c');
                if is_ctrl_c || key_event.code == KeyCode::Char('q') {
                    app.quit();
                } else if key_event.code == KeyCode::BackTab {
                    app.active_tab = app.active_tab.previous();
                } else if key_event.code == KeyCode::Tab {
                    app.active_tab = app.active_tab.next();
                } else if key_event.code == KeyCode::Char('?') {
                    app.toggle_help();
                } else if !app.alarms.showing_edit_popup && !app.world_clocks.is_adding && key_event.code == KeyCode::Char('1') {
                    app.active_tab = Tab::Clock;
                } else if !app.alarms.showing_edit_popup && !app.world_clocks.is_adding && key_event.code == KeyCode::Char('2') {
                    app.active_tab = Tab::Stopwatch;
                } else if !app.alarms.showing_edit_popup && !app.world_clocks.is_adding && key_event.code == KeyCode::Char('3') {
                    app.active_tab = Tab::Timer;
                } else if !app.alarms.showing_edit_popup && !app.world_clocks.is_adding && key_event.code == KeyCode::Char('4') {
                    app.active_tab = Tab::Alarms;
                } else {
                    match app.active_tab {
                        Tab::Clock => {
                            if app.world_clocks.is_adding {
                                if key_event.code == KeyCode::Esc {
                                    app.world_clocks.is_adding = false;
                                } else if key_event.code == KeyCode::Enter {
                                    app.world_clocks.confirm_add();
                                } else if key_event.code == KeyCode::Up {
                                    app.world_clocks.search_prev();
                                } else if key_event.code == KeyCode::Down {
                                    app.world_clocks.search_next();
                                } else if key_event.code == KeyCode::Backspace {
                                    app.world_clocks.search_query.pop();
                                    app.world_clocks.update_search();
                                } else if let KeyCode::Char(c) = key_event.code {
                                    app.world_clocks.search_query.push(c);
                                    app.world_clocks.update_search();
                                }
                            } else {
                                if key_event.code == KeyCode::Char('a') {
                                    app.world_clocks.begin_add();
                                } else if key_event.code == KeyCode::Char('d') {
                                    app.world_clocks.delete();
                                } else if key_event.modifiers.contains(KeyModifiers::SHIFT) && key_event.code == KeyCode::Up {
                                    app.world_clocks.move_up();
                                } else if key_event.modifiers.contains(KeyModifiers::SHIFT) && key_event.code == KeyCode::Down {
                                    app.world_clocks.move_down();
                                } else if key_event.code == KeyCode::Up || key_event.code == KeyCode::Char('k') {
                                    app.world_clocks.previous();
                                } else if key_event.code == KeyCode::Down || key_event.code == KeyCode::Char('j') {
                                    app.world_clocks.next();
                                }
                            }
                        }
                        Tab::Stopwatch => {
                            if key_event.code == KeyCode::Char(' ') {
                                app.stopwatch.toggle();
                            } else if key_event.code == KeyCode::Char('r') {
                                app.stopwatch.reset();
                            } else if key_event.code == KeyCode::Char('l') {
                                app.stopwatch.lap();
                                app.audio.play_lap_tick();
                            } else if key_event.code == KeyCode::Up || key_event.code == KeyCode::Char('k') {
                                app.stopwatch.scroll_up();
                            } else if key_event.code == KeyCode::Down || key_event.code == KeyCode::Char('j') {
                                app.stopwatch.scroll_down();
                            } else if key_event.code == KeyCode::Home {
                                app.stopwatch.scroll_top();
                            }
                        }
                        Tab::Timer => {
                            if key_event.code == KeyCode::Char(' ') {
                                app.timer.toggle();
                            } else if key_event.code == KeyCode::Char('r') {
                                app.timer.reset();
                            } else if key_event.code == KeyCode::Enter || key_event.code == KeyCode::Esc {
                                if app.timer.state == crate::models::timer::TimerState::Finished {
                                    app.timer.reset();
                                } else if app.timer.state == crate::models::timer::TimerState::Idle && key_event.code == KeyCode::Enter {
                                    app.timer.toggle();
                                }
                            } else if key_event.code == KeyCode::Up {
                                app.timer.change_time(true);
                            } else if key_event.code == KeyCode::Down {
                                app.timer.change_time(false);
                            } else if key_event.code == KeyCode::Left {
                                app.timer.cycle_edit(false);
                            } else if key_event.code == KeyCode::Right {
                                app.timer.cycle_edit(true);
                            } else if let KeyCode::Char(c) = key_event.code {
                                match c {
                                    '1' => app.timer.set_preset(1),
                                    '2' => app.timer.set_preset(5),
                                    '3' => app.timer.set_preset(10),
                                    '4' => app.timer.set_preset(15),
                                    '5' => app.timer.set_preset(30),
                                    _ => {}
                                }
                            }
                        }
                        Tab::Alarms => {
                            if app.alarms.showing_edit_popup {
                                if key_event.code == KeyCode::Esc {
                                    app.alarms.showing_edit_popup = false;
                                } else if key_event.code == KeyCode::Enter {
                                    if app.alarms.is_valid_time(&app.alarms.edit_time) {
                                        app.alarms.save_edit();
                                    }
                                } else if key_event.code == KeyCode::Up || key_event.code == KeyCode::Down {
                                    app.alarms.edit_focus = (app.alarms.edit_focus + 1) % 2;
                                } else if key_event.code == KeyCode::Backspace {
                                    if app.alarms.edit_focus == 0 {
                                        app.alarms.edit_time.pop();
                                    } else {
                                        app.alarms.edit_label.pop();
                                    }
                                } else if let KeyCode::Char(c) = key_event.code {
                                    if app.alarms.edit_focus == 0 {
                                        if c.is_ascii_digit() || c == ':' {
                                            if app.alarms.edit_time.len() < 5 { // max 5 chars like 23:59
                                                app.alarms.edit_time.push(c);
                                            }
                                        }
                                    } else {
                                        app.alarms.edit_label.push(c);
                                    }
                                }
                            } else if app.alarms.triggered_alarm_id.is_some() {
                                if key_event.code == KeyCode::Enter || key_event.code == KeyCode::Esc {
                                    app.alarms.triggered_alarm_id = None;
                                } else if key_event.code == KeyCode::Char('s') {
                                    // simple snooze for now = dismiss
                                    app.alarms.triggered_alarm_id = None;
                                    app.audio.play_snooze();
                                }
                            } else if key_event.code == KeyCode::Up {
                                app.alarms.previous();
                            } else if key_event.code == KeyCode::Down {
                                app.alarms.next();
                            } else if key_event.code == KeyCode::Char(' ') {
                                app.alarms.toggle();
                            } else if key_event.code == KeyCode::Char('a') {
                                app.alarms.begin_add();
                            } else if key_event.code == KeyCode::Char('e') {
                                app.alarms.begin_edit();
                            } else if key_event.code == KeyCode::Char('d') {
                                app.alarms.delete();
                            }
                        }
                    }
                }
            }
        }
    }
    Ok(())
}
