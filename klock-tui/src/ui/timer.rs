use ratatui::{
    layout::{Alignment, Constraint, Direction, Layout, Rect},
    style::{Color, Style},
    widgets::{Block, Borders, Paragraph, Gauge, Clear},
    Frame,
};
use klock_core::models::timer::TimerState;
use crate::{app::App, ui::widgets::BigText};

pub fn draw(f: &mut Frame, app: &mut App, area: Rect) {
    let timer = &app.timer;
    let remaining = timer.remaining();
    let total = timer.duration;

    let secs = remaining.as_secs() % 60;
    let mins = (remaining.as_secs() / 60) % 60;
    let hours = remaining.as_secs() / 3600;

    let chunks = Layout::default()
        .direction(Direction::Vertical)
        .constraints([
            Constraint::Length(7), // Big text
            Constraint::Length(2), // Progress bar
            Constraint::Min(0),
        ])
        .split(area);

    let color = match timer.state {
        TimerState::Idle => Color::DarkGray,
        TimerState::Running => Color::Rgb(0, 255, 128),
        TimerState::Paused => Color::Yellow,
        TimerState::Finished => {
            if timer.flash_state { Color::Red } else { Color::DarkGray }
        }
    };

    let time_str = format!("{:02}:{:02}:{:02}", hours, mins, secs);

    let text_width = time_str.chars().map(|_| 8).sum::<u16>();
    let x_offset = chunks[0].x + (chunks[0].width.saturating_sub(text_width)) / 2;
    let y_offset = chunks[0].y + (chunks[0].height.saturating_sub(5)) / 2;
    
    let big_rect_width = text_width.min(chunks[0].width);
    let big_rect_height = 5.min(chunks[0].height);
    let big_rect = Rect::new(x_offset, y_offset, big_rect_width, big_rect_height);

    let big_text = BigText::new(&time_str).style(Style::default().fg(color));
    f.render_widget(big_text, big_rect);

    if timer.state == TimerState::Idle {
        let indicator = match timer.edit_idx {
            0 => "   ^^                    ",
            1 => "            ^^           ",
            2 => "                       ^^",
            _ => "",
        };
        let ind_p = Paragraph::new(indicator).alignment(Alignment::Center).style(Style::default().fg(Color::Yellow));
        f.render_widget(ind_p, Rect::new(chunks[0].x, chunks[0].y + chunks[0].height.saturating_sub(1), chunks[0].width, 1));
    } else {
        let ratio = if total.as_secs_f64() > 0.0 {
            remaining.as_secs_f64() / total.as_secs_f64()
        } else {
            0.0
        };
        
        let ratio = ratio.clamp(0.0, 1.0);
        let gauge = Gauge::default()
            .block(Block::default().borders(Borders::NONE))
            .gauge_style(Style::default().fg(color))
            .ratio(ratio)
            .label(format!("{:.0}%", ratio * 100.0));
        f.render_widget(gauge, chunks[1]);
    }

    if timer.state == TimerState::Finished {
        let popup_rect = centered_rect(30, 20, area);
        f.render_widget(Clear, popup_rect);
        let p = Paragraph::new("\nTime's Up!\n(Press Enter or Esc to dismiss)")
            .alignment(Alignment::Center)
            .block(Block::default().borders(Borders::ALL).title(" Timer ").style(Style::default().fg(Color::Red)));
        f.render_widget(p, popup_rect);
    }
}

fn centered_rect(percent_x: u16, percent_y: u16, r: Rect) -> Rect {
    let popup_layout = Layout::default()
        .direction(Direction::Vertical)
        .constraints([
            Constraint::Percentage((100 - percent_y) / 2),
            Constraint::Percentage(percent_y),
            Constraint::Percentage((100 - percent_y) / 2),
        ].as_ref())
        .split(r);

    Layout::default()
        .direction(Direction::Horizontal)
        .constraints([
            Constraint::Percentage((100 - percent_x) / 2),
            Constraint::Percentage(percent_x),
            Constraint::Percentage((100 - percent_x) / 2),
        ].as_ref())
        .split(popup_layout[1])[1]
}
