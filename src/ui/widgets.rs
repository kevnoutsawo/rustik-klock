use ratatui::{
    layout::Rect,
    style::Style,
    widgets::Widget,
    buffer::Buffer,
};

pub const DIGITS: [&[&str]; 12] = [
    &["██████", "██  ██", "██  ██", "██  ██", "██████"], // 0
    &["████  ", "  ██  ", "  ██  ", "  ██  ", "██████"], // 1
    &["██████", "    ██", "██████", "██    ", "██████"], // 2
    &["██████", "    ██", "██████", "    ██", "██████"], // 3
    &["██  ██", "██  ██", "██████", "    ██", "    ██"], // 4
    &["██████", "██    ", "██████", "    ██", "██████"], // 5
    &["██████", "██    ", "██████", "██  ██", "██████"], // 6
    &["██████", "    ██", "    ██", "    ██", "    ██"], // 7
    &["██████", "██  ██", "██████", "██  ██", "██████"], // 8
    &["██████", "██  ██", "██████", "    ██", "██████"], // 9
    &["      ", "  ██  ", "      ", "  ██  ", "      "], // : (idx 10)
    &["      ", "      ", "      ", "  ██  ", "  ██  "], // . (idx 11)
];

pub struct BigText<'a> {
    text: &'a str,
    style: Style,
}

impl<'a> BigText<'a> {
    pub fn new(text: &'a str) -> Self {
        Self {
            text,
            style: Style::default(),
        }
    }

    pub fn style(mut self, style: Style) -> Self {
        self.style = style;
        self
    }
}

impl<'a> Widget for BigText<'a> {
    fn render(self, area: Rect, buf: &mut Buffer) {
        let mut x_offset = area.x;
        let y_offset = area.y;

        for c in self.text.chars() {
            let idx = match c {
                '0'..='9' => c as usize - '0' as usize,
                ':' => 10,
                '.' => 11,
                _ => continue,
            };

            let pattern = DIGITS[idx];
            let width = pattern[0].chars().count() as u16;

            for (row, line) in pattern.iter().enumerate() {
                if y_offset + row as u16 >= area.bottom() || x_offset >= area.right() {
                    continue;
                }
                buf.set_string(x_offset, y_offset + row as u16, line, self.style);
            }

            x_offset += width + 2; // spacing between digits
        }
    }
}
