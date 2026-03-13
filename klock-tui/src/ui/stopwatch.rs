use ratatui::{
    layout::{Constraint, Direction, Layout, Margin, Rect},
    style::{Color, Style},
    widgets::{Block, Borders, Row, Scrollbar, ScrollbarOrientation, ScrollbarState, Table, TableState},
    Frame,
};
use crate::{app::App, ui::widgets::BigText};

pub fn draw(f: &mut Frame, app: &mut App, area: Rect) {
    let chunks = Layout::default()
        .direction(Direction::Vertical)
        .constraints([
            Constraint::Length(7), // Big Clock
            Constraint::Min(0),    // Laps table
        ])
        .split(area);

    let elapsed = app.stopwatch.elapsed();
    let millis = elapsed.subsec_millis() / 10; // centiseconds
    let secs = elapsed.as_secs() % 60;
    let mins = (elapsed.as_secs() / 60) % 60;
    let hours = elapsed.as_secs() / 3600;

    let time_str = if hours > 0 {
        format!("{:02}:{:02}:{:02}.{:02}", hours, mins, secs, millis)
    } else {
        format!("{:02}:{:02}.{:02}", mins, secs, millis)
    };

    let clock_block = Block::default()
        .style(Style::default().fg(Color::Rgb(0, 255, 255))); // Cyan

    f.render_widget(clock_block, chunks[0]);

    let text_width = time_str.chars().map(|_| 8).sum::<u16>();
    let x_offset = chunks[0].x + (chunks[0].width.saturating_sub(text_width)) / 2;
    let y_offset = chunks[0].y + (chunks[0].height.saturating_sub(5)) / 2;
    
    let big_rect_width = text_width.min(chunks[0].width);
    let big_rect_height = 5.min(chunks[0].height);
    let big_rect = Rect::new(x_offset, y_offset, big_rect_width, big_rect_height);

    let color = if app.stopwatch.running { Color::Rgb(0, 255, 255) } else { Color::DarkGray };
    let big_text = BigText::new(&time_str).style(Style::default().fg(color));
    f.render_widget(big_text, big_rect);

    // Laps
    let mut rows = vec![];
    let laps = &app.stopwatch.laps;
    
    // Find fastest and slowest
    let mut fastest_idx = None;
    let mut slowest_idx = None;
    if laps.len() > 1 {
        let mut min_d = std::time::Duration::MAX;
        let mut max_d = std::time::Duration::ZERO;
        for (i, lap) in laps.iter().enumerate() {
            if lap.delta < min_d { min_d = lap.delta; fastest_idx = Some(i); }
            if lap.delta > max_d { max_d = lap.delta; slowest_idx = Some(i); }
        }
    }

    for (i, lap) in laps.iter().enumerate().rev() {
        let total_secs = lap.total.as_secs();
        let total_ms = lap.total.subsec_millis() / 10;
        let total_str = format!("{:02}:{:02}:{:02}.{:02}", total_secs/3600, (total_secs/60)%60, total_secs%60, total_ms);

        let delta_secs = lap.delta.as_secs();
        let delta_ms = lap.delta.subsec_millis() / 10;
        let delta_str = format!("+{:02}:{:02}:{:02}.{:02}", delta_secs/3600, (delta_secs/60)%60, delta_secs%60, delta_ms);

        let mut row_style = Style::default();
        if Some(i) == fastest_idx {
            row_style = row_style.fg(Color::Green);
        } else if Some(i) == slowest_idx {
            row_style = row_style.fg(Color::Red);
        }

        rows.push(Row::new(vec![
            format!("{:02}", lap.number),
            delta_str,
            total_str,
        ]).style(row_style));
    }

    let widths = [
        Constraint::Percentage(20),
        Constraint::Percentage(40),
        Constraint::Percentage(40),
    ];

    let table = Table::new(rows, widths)
        .header(Row::new(vec!["Lap", "Lap Time", "Total Time"]).style(Style::default().fg(Color::Yellow)))
        .block(Block::default().borders(Borders::ALL).title(" Laps "))
        .column_spacing(2);

    // Bridge core's selected index to ratatui's TableState
    let mut table_state = TableState::default();
    table_state.select(app.stopwatch.selected);
    f.render_stateful_widget(table, chunks[1], &mut table_state);
    app.stopwatch.selected = table_state.selected();

    let laps_len = laps.len();
    if laps_len > 0 {
        let scrollbar = Scrollbar::default()
            .orientation(ScrollbarOrientation::VerticalRight)
            .begin_symbol(Some("▲"))
            .end_symbol(Some("▼"));
        
        let mut scrollbar_state = ScrollbarState::new(laps_len.saturating_sub(1))
            .position(app.stopwatch.selected.unwrap_or(0));
            
        f.render_stateful_widget(
            scrollbar,
            chunks[1].inner(Margin { vertical: 1, horizontal: 0 }),
            &mut scrollbar_state,
        );
    }
}
