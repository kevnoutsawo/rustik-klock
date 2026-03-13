use rodio::{OutputStream, Sink, source::Source};
use std::thread;
use std::sync::mpsc;
use std::time::Duration;

pub enum AudioEvent {
    PlayAlarm,
    PlayTimer,
    PlayLapTick,
    PlaySnooze,
}

pub struct AudioThread {
    sender: mpsc::Sender<AudioEvent>,
}

impl AudioThread {
    pub fn new() -> Self {
        let (sender, receiver) = mpsc::channel::<AudioEvent>();
        
        thread::spawn(move || {
            let (_stream, stream_handle) = match OutputStream::try_default() {
                Ok(res) => res,
                Err(_) => return, // silent failure
            };
            
            let sink = match Sink::try_new(&stream_handle) {
                Ok(s) => s,
                Err(_) => return,
            };

            while let Ok(event) = receiver.recv() {
                match event {
                    AudioEvent::PlayAlarm => {
                        // A warm, rising 4-note arpeggio (C5->E5->G5->C6), looped 3x
                        for _ in 0..3 {
                            let freqs = [523.25, 659.25, 783.99, 1046.50];
                            for f in freqs {
                                let note = rodio::source::SineWave::new(f)
                                    .take_duration(Duration::from_millis(150))
                                    .amplify(0.20)
                                    .fade_in(Duration::from_millis(5));
                                sink.append(note);
                                let gap = rodio::source::Zero::<f32>::new(1, 44100)
                                    .take_duration(Duration::from_millis(20));
                                sink.append(gap);
                            }
                        }
                    }
                    AudioEvent::PlayTimer => {
                        // A bright 3-note chime (G5->C6->E6)
                        let freqs = [783.99, 1046.50, 1318.51];
                        for (i, f) in freqs.iter().enumerate() {
                            let is_last = i == 2;
                            let dur = if is_last { 600 } else { 200 };
                            let note = rodio::source::SineWave::new(*f)
                                .take_duration(Duration::from_millis(dur))
                                .amplify(0.25)
                                .fade_in(Duration::from_millis(5));
                            
                            sink.append(note);
                        }
                    }
                    AudioEvent::PlayLapTick => {
                        // Single short soft tick
                        let note = rodio::source::SineWave::new(1000.0)
                            .take_duration(Duration::from_millis(30))
                            .amplify(0.10)
                            .fade_in(Duration::from_millis(2));
                        sink.append(note);
                    }
                    AudioEvent::PlaySnooze => {
                        // Two quick descending soft tones (E5->C5)
                        for f in [659.25, 523.25] {
                            let note = rodio::source::SineWave::new(f)
                                .take_duration(Duration::from_millis(80))
                                .amplify(0.15)
                                .fade_in(Duration::from_millis(5));
                            sink.append(note);
                        }
                    }
                }
                
                // Don't sleep until end for tick and snooze as we want them snappy and overlapping 
                // However sink is sequential. Since this is in a thread, sleep_until_end blocks this thread
                // but if we are just enqueuing we can let rodio play it asynchronously unless we need to clear.
                // The issue with sleep_until_end is that if multiple events pile up they will queue.
                // Actually, if we don't sleep, `sink` might be dropped or we might process the next event.
                // But `sink` lives outside the loop.
                // The only problem is if we want immediate playback, we shouldn't block the receiver.
                // Oh wait, `sink.append` adds to the queue. If we block `recv()`, it doesn't matter too much unless events come in during play.
                // Let's remove `sink.sleep_until_end()` so it can instantly add to queue and go back to recv.
            }
        });

        Self { sender }
    }

    pub fn play_alarm(&self) {
        let _ = self.sender.send(AudioEvent::PlayAlarm);
    }
    
    pub fn play_timer(&self) {
        let _ = self.sender.send(AudioEvent::PlayTimer);
    }

    pub fn play_lap_tick(&self) {
        let _ = self.sender.send(AudioEvent::PlayLapTick);
    }

    pub fn play_snooze(&self) {
        let _ = self.sender.send(AudioEvent::PlaySnooze);
    }
}
