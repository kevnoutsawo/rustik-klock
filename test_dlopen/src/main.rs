use winit::event_loop::EventLoop;
use winit::platform::x11::EventLoopBuilderExtX11;

fn main() {
    let mut builder = winit::event_loop::EventLoop::builder();
    builder.with_x11();
    match builder.build() {
        Ok(_) => println!("X11 EventLoop initialized successfully!"),
        Err(e) => println!("X11 Error: {:?}", e),
    }
}
