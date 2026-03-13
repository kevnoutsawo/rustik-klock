import { useState, useEffect } from 'react';
import './App.css';
import { useKlock } from './hooks/useKlock';
import { useAudio } from './hooks/useAudio';
import ClockTab from './components/ClockTab';
import StopwatchTab from './components/StopwatchTab';
import TimerTab from './components/TimerTab';
import AlarmsTab from './components/AlarmsTab';

function App() {
  const [activeTab, setActiveTab] = useState(0);
  const {
    state, swToggle, swLap, swReset,
    tmToggle, tmReset, tmPreset, tmAdjust,
    alToggle, alDelete, alSave,
    wcSearch, wcAdd, wcDelete
  } = useKlock();
  const { playLapTick, onTimerTick } = useAudio();

  // Play timer chime when it transitions to "finished"
  useEffect(() => {
    if (state) onTimerTick(state.timer.state);
  }, [state?.timer.state, onTimerTick]);

  // Wrap swLap to add a tick sound
  const handleLap = async () => {
    playLapTick();
    await swLap();
  };

  if (!state) return <div className="loading">Loading Rustik Klock...</div>;

  return (
    <div className="app-container">
      <header className="header">
        <h1>Rustik Klock</h1>
      </header>

      <nav className="nav-tabs">
        <button 
          className={`nav-tab ${activeTab === 0 ? 'active' : ''}`}
          onClick={() => setActiveTab(0)}
        >Clock</button>
        <button 
          className={`nav-tab ${activeTab === 1 ? 'active' : ''}`}
          onClick={() => setActiveTab(1)}
        >Stopwatch</button>
        <button 
          className={`nav-tab ${activeTab === 2 ? 'active' : ''}`}
          onClick={() => setActiveTab(2)}
        >Timer</button>
        <button 
          className={`nav-tab ${activeTab === 3 ? 'active' : ''}`}
          onClick={() => setActiveTab(3)}
        >Alarms</button>
      </nav>

      <main className="tab-content">
        {activeTab === 0 && (
          <ClockTab 
            data={state.clock} 
            onSearch={wcSearch} 
            onAdd={wcAdd} 
            onDelete={wcDelete} 
          />
        )}
        {activeTab === 1 && (
          <StopwatchTab 
            data={state.stopwatch} 
            onToggle={swToggle} 
            onLap={handleLap}
            onReset={swReset} 
          />
        )}
        {activeTab === 2 && (
          <TimerTab 
            data={state.timer} 
            onToggle={tmToggle} 
            onReset={tmReset} 
            onPreset={tmPreset} 
            onAdjust={tmAdjust} 
          />
        )}
        {activeTab === 3 && (
          <AlarmsTab 
            data={state.alarms} 
            onToggle={alToggle} 
            onSave={alSave} 
            onDelete={alDelete} 
          />
        )}
      </main>
    </div>
  );
}

export default App;
