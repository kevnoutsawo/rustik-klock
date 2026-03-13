pub mod clock;
pub mod stopwatch;
pub mod timer;
pub mod alarm;
pub mod widgets;

use ratatui::{
    layout::{Constraint, Direction, Layout, Rect},
    style::{Color, Modifier, Style},
    text::Line,
    widgets::{Block, Borders, Paragraph, Tabs},
    Frame,
};

use crate::app::{App, Tab};

pub fn draw(f: &mut Frame, app: &mut App) {
    let chunks = Layout::default()
        .direction(Direction::Vertical)
        .margin(1)
        .constraints([
            Constraint::Length(3), // Tabs
            Constraint::Min(0),    // Main content
            Constraint::Length(3), // Footer / Context Help
        ].as_ref())
        .split(f.area());

    draw_tabs(f, app, chunks[0]);
    draw_main(f, app, chunks[1]);
    draw_footer(f, app, chunks[2]);
}

fn draw_tabs(f: &mut Frame, app: &App, area: Rect) {
    let titles: Vec<Line> = vec![
        " Clock [1] ".into(),
        " Stopwatch [2] ".into(),
        " Timer [3] ".into(),
        " Alarms [4] ".into(),
    ];

    let tabs = Tabs::new(titles)
        .block(Block::default().borders(Borders::ALL).title(" Rustik Klock "))
        .select(app.active_tab as usize)
        .style(Style::default().fg(Color::DarkGray))
        .highlight_style(Style::default().fg(Color::Yellow).add_modifier(Modifier::BOLD))
        .divider("│");

    f.render_widget(tabs, area);
}

fn draw_main(f: &mut Frame, app: &mut App, area: Rect) {
    match app.active_tab {
        Tab::Clock => clock::draw(f, app, area),
        Tab::Stopwatch => stopwatch::draw(f, app, area),
        Tab::Timer => timer::draw(f, app, area),
        Tab::Alarms => alarm::draw(f, app, area),
    }
}

fn draw_footer(f: &mut Frame, app: &App, area: Rect) {
    let help_text = match app.active_tab {
        Tab::Clock => "q: Quit | ?: Help",
        Tab::Stopwatch => "Space: Start/Pause | r: Reset | l: Lap | q: Quit | ?: Help",
        Tab::Timer => "Space: Start/Pause | r: Reset | Enter: Confirm | 1-5: Presets | q: Quit | ?: Help",
        Tab::Alarms => "a: Add | d: Delete | e: Edit | Space: Toggle | ↑/↓: Navigate | q: Quit | ?: Help",
    };

    let p = Paragraph::new(help_text)
        .block(Block::default().borders(Borders::ALL))
        .style(Style::default().fg(Color::DarkGray));

    f.render_widget(p, area);
}
