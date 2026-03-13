use ratatui::{
    layout::{Alignment, Constraint, Direction, Layout, Rect},
    style::{Color, Modifier, Style},
    text::{Line, Span},
    widgets::{Block, Borders, Clear, List, ListItem, Paragraph},
    Frame,
};
use klock_core::models::alarm::RepeatPattern;
use crate::app::App;

pub fn draw(f: &mut Frame, app: &mut App, area: Rect) {
    let state = &mut app.alarms;
    
    let mut items = vec![];
    for (i, alarm) in state.alarms.iter().enumerate() {
        let style = if i == state.selected {
            Style::default().fg(Color::Yellow).add_modifier(Modifier::BOLD)
        } else {
            Style::default()
        };
        
        let toggle = if alarm.enabled { "[x]" } else { "[ ]" };
        let repeating = match &alarm.repeat {
            RepeatPattern::Once => "Once",
            RepeatPattern::Daily => "Daily",
            RepeatPattern::Weekdays => "Weekdays",
            RepeatPattern::Weekends => "Weekends",
            RepeatPattern::Custom(_) => "Custom",
        };
        
        let content = format!("{} {} | {} | {}", toggle, alarm.time, alarm.label, repeating);
        items.push(ListItem::new(content).style(style));
    }
    
    let list = List::new(items)
        .block(Block::default().borders(Borders::ALL).title(" Alarms "));
        
    f.render_widget(list, area);

    if state.showing_edit_popup {
        let title = if state.is_new { " Add Alarm " } else { " Edit Alarm " };
        let popup = centered_rect(50, 40, area);
        f.render_widget(Clear, popup);
        
        let p_style = Style::default().fg(Color::Cyan);
        
        let time_style = if state.edit_focus == 0 { Style::default().fg(Color::Yellow).add_modifier(Modifier::REVERSED) } else { p_style };
        let label_style = if state.edit_focus == 1 { Style::default().fg(Color::Yellow).add_modifier(Modifier::REVERSED) } else { p_style };
        
        let content = vec![
            Line::from(vec![Span::raw("Time  (HH:MM): "), Span::styled(&state.edit_time, time_style)]),
            Line::from(vec![Span::raw("Label        : "), Span::styled(&state.edit_label, label_style)]),
            Line::from(vec![Span::raw("")]),
            Line::from(vec![Span::raw("Up/Down: change field | Type: edit | Enter: save | Esc: cancel")]),
        ];
        
        let p = Paragraph::new(content)
            .block(Block::default().borders(Borders::ALL).title(title));
        f.render_widget(p, popup);
    } else if let Some(triggered_id) = state.triggered_alarm_id {
        let popup = centered_rect(40, 20, area);
        f.render_widget(Clear, popup);
        
        let mut label = "Alarm!";
        if let Some(a) = state.alarms.iter().find(|a| a.id == triggered_id) {
            label = &a.label;
        }
        
        let p = Paragraph::new(format!("\n{}\n\n(Enter/Esc to dismiss, s to snooze)", label))
            .alignment(Alignment::Center)
            .block(Block::default().borders(Borders::ALL).title(" ALARM ").style(Style::default().fg(Color::Red)));
        f.render_widget(p, popup);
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
