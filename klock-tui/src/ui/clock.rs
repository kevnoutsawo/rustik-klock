use chrono::Local;
use ratatui::{
    layout::{Alignment, Constraint, Direction, Layout, Rect},
    style::{Color, Style},
    widgets::{Block, Borders, Paragraph, Row, Table, TableState},
    Frame,
};
use crate::{app::App, ui::widgets::BigText};

pub fn draw(f: &mut Frame, app: &mut App, area: Rect) {
    let chunks = Layout::default()
        .direction(Direction::Vertical)
        .constraints([
            Constraint::Length(7), // Big Clock
            Constraint::Length(2), // Date
            Constraint::Min(0),    // World Clocks table
        ])
        .split(area);

    let now = Local::now();
    let time_str = now.format("%H:%M:%S").to_string();
    let date_str = now.format("%A, %d %B %Y").to_string();

    let clock_block = Block::default()
        .style(Style::default().fg(Color::Rgb(255, 165, 0))); // Warm amber

    f.render_widget(clock_block, chunks[0]);

    let text_width = time_str.chars().map(|_| 8).sum::<u16>();
    let x_offset = chunks[0].x + (chunks[0].width.saturating_sub(text_width)) / 2;
    let y_offset = chunks[0].y + (chunks[0].height.saturating_sub(5)) / 2;
    
    let big_rect_width = text_width.min(chunks[0].width);
    let big_rect_height = 5.min(chunks[0].height);
    let big_rect = Rect::new(x_offset, y_offset, big_rect_width, big_rect_height);

    let big_text = BigText::new(&time_str).style(Style::default().fg(Color::Rgb(255, 165, 0)));
    f.render_widget(big_text, big_rect);

    let date_p = Paragraph::new(date_str)
        .alignment(Alignment::Center)
        .style(Style::default().fg(Color::Cyan));
    f.render_widget(date_p, chunks[1]);

    let mut rows = vec![];
    for wc in &app.world_clocks.clocks {
        let tz_time = now.with_timezone(&wc.timezone);
        let time_str = tz_time.format("%H:%M:%S").to_string();
        let offset = tz_time.format("%z").to_string(); // e.g. +0530
        
        rows.push(Row::new(vec![
            wc.city.clone(),
            format!("{}", wc.timezone),
            time_str,
            offset,
        ]));
    }

    let widths = [
        Constraint::Percentage(25),
        Constraint::Percentage(25),
        Constraint::Percentage(25),
        Constraint::Percentage(25),
    ];

    let table = Table::new(rows, widths)
        .header(Row::new(vec!["City", "Timezone", "Current Time", "Offset"]).style(Style::default().fg(Color::Yellow)))
        .block(Block::default().borders(Borders::ALL).title(" World Clocks "))
        .row_highlight_style(Style::default().fg(Color::Black).bg(Color::Cyan))
        .highlight_symbol(">> ")
        .column_spacing(2);

    // Bridge core's selected index to ratatui's TableState
    let mut table_state = TableState::default();
    table_state.select(app.world_clocks.selected);
    f.render_stateful_widget(table, chunks[2], &mut table_state);
    // Write back any changes ratatui made
    app.world_clocks.selected = table_state.selected();

    if app.world_clocks.is_adding {
        // Draw inline input box
        let input_area = Rect::new(
            chunks[2].x,
            chunks[2].bottom().saturating_sub(3),
            chunks[2].width,
            3,
        );
        let help_text = format!("Search timezone: {}", app.world_clocks.search_query);
        let input_block = Paragraph::new(help_text)
            .block(Block::default().borders(Borders::ALL).style(Style::default().fg(Color::Yellow)));
        
        // Use Clear to wipe background
        f.render_widget(ratatui::widgets::Clear, input_area);
        f.render_widget(input_block, input_area);

        // Optional blinking cursor
        let cursor_x = input_area.x + 18 + app.world_clocks.search_query.len() as u16;
        let cursor_y = input_area.y + 1;
        if cursor_x < input_area.x + input_area.width - 1 {
            f.set_cursor_position((cursor_x, cursor_y));
        }

        // Draw results popup
        if !app.world_clocks.search_results.is_empty() {
            let num_res = app.world_clocks.search_results.len() as u16;
            let popup_height = num_res + 2; // + borders
            let popup_width = 40;
            let popup_y = input_area.y.saturating_sub(popup_height);
            let popup_area = Rect::new(
                input_area.x + 2,
                popup_y,
                popup_width.min(input_area.width.saturating_sub(4)),
                popup_height,
            );

            let items: Vec<ratatui::widgets::ListItem> = app.world_clocks.search_results
                .iter()
                .enumerate()
                .map(|(i, tz)| {
                    let mut style = Style::default();
                    if i == app.world_clocks.search_selected {
                        style = style.fg(Color::Black).bg(Color::Cyan);
                    }
                    ratatui::widgets::ListItem::new(tz.name()).style(style)
                })
                .collect();

            let list = ratatui::widgets::List::new(items)
                .block(Block::default().borders(Borders::ALL).style(Style::default().fg(Color::Cyan)));

            f.render_widget(ratatui::widgets::Clear, popup_area);
            f.render_widget(list, popup_area);
        }
    }
}
