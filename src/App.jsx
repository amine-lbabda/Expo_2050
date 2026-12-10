import { useEffect, useRef, useState } from 'react';
import World from './World.jsx';

const people = {
  maker: { label: 'Maker', color: '#dc7054' },
  steward: { label: 'Eco-steward', color: '#5fa77b' },
  researcher: { label: 'Researcher', color: '#588cac' },
};

export default function App() {
  const [teaser, setTeaser] = useState(true);
  const [view, setView] = useState('first');
  const [persona, setPersona] = useState('maker');
  const [zone, setZone] = useState(null);
  const [fieldNoteOpen, setFieldNoteOpen] = useState(true);
  const [guide, setGuide] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const videoRef = useRef(null);
  const worldAudioRef = useRef(null);

  const enterWorld = () => setTeaser(false);
  const toggleView = () => setView(current => current === 'first' ? 'third' : 'first');
  const toggleSound = () => {
    const enabled = !soundOn;
    const video = videoRef.current;
    const ambience = worldAudioRef.current;
    if (video) video.muted = !enabled;
    if (ambience) {
      ambience.volume = enabled && !teaser ? .4 : 0;
      if (enabled) ambience.play().catch(() => {});
      else { ambience.pause(); ambience.currentTime = 0; }
    }
    if (enabled && teaser && video) video.play().catch(() => {});
    setSoundOn(enabled);
  };

  useEffect(() => {
    const ambience = worldAudioRef.current;
    if (!ambience) return;
    if (!soundOn) { ambience.pause(); ambience.currentTime = 0; return; }
    ambience.volume = teaser ? 0 : .4;
    ambience.play().catch(() => {});
  }, [soundOn, teaser]);

  return (
    <main className="app-shell">
      <World persona={people[persona]} view={view} active={!teaser} onZoneChange={setZone} onToggleView={toggleView} />

      {teaser && (
        <section className="teaser" aria-label="Future of work teaser">
          <video
            className="teaser-video"
            ref={videoRef}
            src="/teaser.mp4"
            autoPlay
            muted={!soundOn}
            playsInline
            preload="auto"
            onEnded={enterWorld}
            onError={() => document.body.classList.add('teaser-video-missing')}
          />
          <SoundButton enabled={soundOn} onClick={toggleSound} className="sound-teaser" />
          <button className="skip-video" onClick={enterWorld}>Skip film <span>↗</span></button>
          <div className="teaser-progress"><i /></div>
        </section>
      )}

      <div className={`world-interface ${teaser ? 'is-hidden' : ''}`}>
        <header className="world-topbar">
          <div className="world-brand"><FlagMark /><span>TUNISIA 2050<small>WORK · REIMAGINED</small></span></div>
          <div className="world-controls">
            <button className="glass-button" onClick={toggleView}>
              <span className="control-icon">◉</span> {view === 'first' ? 'First person' : 'Third person'}
            </button>
            <label className="persona-select"><span>PERSONA</span><select value={persona} onChange={(e) => setPersona(e.target.value)} aria-label="Choose persona">
              {Object.entries(people).map(([key, p]) => <option value={key} key={key}>{p.label}</option>)}
            </select></label>
            <button className="glass-button guide-button" onClick={() => setGuide(true)}>Field guide</button>
            <SoundButton enabled={soundOn} onClick={toggleSound} className="sound-world" />
          </div>
        </header>

        {fieldNoteOpen ? <section className="world-title-card" aria-label="Field note">
          <button className="field-note-close" onClick={() => setFieldNoteOpen(false)} aria-label="Hide field note">×</button>
          <span className="eyebrow">{zone?.label || 'TUNISIA · 2050'}</span>
          <h1>{zone?.name || 'A workplace built around people'}</h1>
          <p>{zone?.copy || 'AI supports the team. Robots take repetitive work. People create, decide, mentor, and connect.'}</p>
          <div className="district-count"><i /><i /><i /><span>{zone ? 'DISTRICT DISCOVERED' : 'THREE PLACES · ONE SHARED FUTURE'}</span></div>
        </section> : <button className="field-note-tab" onClick={() => setFieldNoteOpen(true)}>FIELD NOTE <span>＋</span></button>}

        {!guide && <div className="world-hint">W A S D <b>MOVE</b><br />MOUSE <b>LOOK</b><br />V <b>CHANGE VIEW</b></div>}
      </div>

      {guide && <div className="guide-backdrop" onClick={() => setGuide(false)}><section className="guide-card" onClick={(e) => e.stopPropagation()}>
        <button className="guide-close" onClick={() => setGuide(false)} aria-label="Close guide">×</button>
        <span className="eyebrow">VISITOR FIELD GUIDE</span><h2>Work changes. People stay central.</h2>
        <p>AI copilots help people learn, explore options, and make informed decisions. Robots carry out repetitive tasks. People keep the creative work, judgment, mentorship, and human connection.</p>
        <p>Move with <b>W A S D</b> or arrow keys. Click the scene to capture your mouse, then move it to look around. Tap the viewpoint button or press <b>V</b> to see your persona. On touchscreens, use the left movement pad and swipe the right side to look.</p>
        <p>Visit the Human + AI Atelier, the Living Sunfield, and the Blue Commons Lab to see this idea across Tunisian workplaces.</p>
        <button className="accent-button" onClick={() => setGuide(false)}>Start exploring <span>↗</span></button>
      </section></div>}
      <audio ref={worldAudioRef} src="/world-ambience.mp3" loop preload="auto" />
    </main>
  );
}

function SoundButton({ enabled, onClick, className = '' }) {
  return <button className={`sound-toggle ${className}`} onClick={onClick} aria-label={enabled ? 'Turn sound off' : 'Turn sound on'} title={enabled ? 'Turn sound off' : 'Turn sound on'}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h4l5 4V6l-5 4H4Z" />{enabled ? <><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" /></> : <path d="m17 9 5 6m0-6-5 6" />}</svg>
    <span>{enabled ? 'Sound on' : className === 'sound-teaser' ? 'Enable sound' : 'Sound off'}</span>
  </button>;
}

function FlagMark() {
  return <span className="flag-mark" aria-hidden="true"><i><b>☾</b><small>★</small></i></span>;
}
