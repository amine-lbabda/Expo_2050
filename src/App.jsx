import { useEffect, useRef, useState } from 'react';
import World from './World.jsx';
import { startFutureScore, stopFutureScore } from './music.js';

const people = {
  maker: { label: 'Maker', color: '#dc7054' },
  steward: { label: 'Eco-steward', color: '#5fa77b' },
  researcher: { label: 'Researcher', color: '#588cac' },
};

const missionChoices = [
  { prompt: 'What should the AI copilot do at this design table?', options: ['Compare shell materials and show their trade-offs', 'Choose a shell and send it straight to production', 'Replace the maker’s material knowledge'], correct: 0, why: ['A copilot can rapidly compare salt wear, repairability, and reef safety. The maker weighs those options and owns the final choice.', 'Skipping human review can miss local conditions and safety concerns.', 'The model lacks hands-on craft knowledge; AI should strengthen the maker’s decision, not remove it.'] },
  { prompt: 'How should the learning commons help a new worker?', options: ['Have AI certify skills without a human review', 'Keep new workers away from tools until they learn alone', 'Let AI coach practice while an experienced worker mentors'], correct: 2, why: ['AI can give useful feedback, but it cannot take responsibility for safety or understand every learner’s context.', 'People learn better with support and a chance to practice; isolation slows learning and blocks collaboration.', 'Guided practice gives workers a safe way to learn, while a human mentor adds context, feedback, and accountability.'] },
  { prompt: 'Which work belongs to the field robots?', options: ['Decide which farms receive scarce water', 'Repeat the salinity and irrigation readings', 'Set the restoration priorities for the region'], correct: 1, why: ['Water allocation affects people and ecosystems; it needs human judgment and community input.', 'Robots can reliably collect repetitive readings. Stewards use that evidence to make decisions with growers.', 'Machines can map conditions, but priorities involve values and trade-offs that people must own.'] },
  { prompt: 'The solar system spots a dry crop row. What is the best team response?', options: ['Let the control system divert water automatically with no review', 'Ignore the sensor and stop monitoring the field', 'Use the forecast as advice; let the steward and growers decide the water plan'], correct: 2, why: ['Automatic control can miss an unusual condition or a community priority. People should review consequential changes.', 'Monitoring helps catch stress early. The useful choice is to combine sensor evidence with human oversight.', 'AI can connect forecasts and crop readings, while the steward and growers balance yield, water limits, and local needs.'] },
  { prompt: 'How should the coast team use buoy and rover data?', options: ['Ask AI to decide which community gets protected', 'Let AI surface patterns, then check them with researchers and residents', 'Use only one reading and discard the rest'], correct: 1, why: ['Protection choices affect livelihoods and communities. AI can inform the choice, but people must decide together.', 'AI can sift many readings quickly; researchers and coastal residents interpret them together and decide what action makes sense.', 'Several sources help reveal change over time and reduce the chance of acting on a misleading reading.'] },
  { prompt: 'At the repair quay, what should happen to recovered materials?', options: ['Discard anything a robot cannot identify instantly', 'Replace repair workers with a single automated sorting line', 'Let robots sort repeatably; have people decide what to repair and reuse'], correct: 2, why: ['Uncertain items need human inspection; throwing them away wastes resources and learning.', 'Automation should remove hazardous repetition and support skilled repair, not erase the people who understand how to reuse materials.', 'Robots can sort at scale, while repairers use skill and judgment to recover useful materials and design the next cycle.'] },
];

export default function App() {
  const [teaser, setTeaser] = useState(true);
  const [view, setView] = useState('first');
  const [persona, setPersona] = useState('researcher');
  const [zone, setZone] = useState(null);
  const [nearbyNPC, setNearbyNPC] = useState(null);
  const [playerPosition, setPlayerPosition] = useState({ x: 0, z: -8, yaw: 0 });
  const [dialogue, setDialogue] = useState(null);
  const [storyChoice, setStoryChoice] = useState(null);
  const [choiceHistory, setChoiceHistory] = useState([]);
  const [missionStep, setMissionStep] = useState(0);
  const [showFuture, setShowFuture] = useState(false);
  const [fieldNoteOpen, setFieldNoteOpen] = useState(false);
  const [guide, setGuide] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const videoRef = useRef(null);
  const worldAudioRef = useRef(null);
  const missions = [
    { district: 'HUMAN + AI ATELIER', target: 'NOUR · CRAFT ENGINEER', asset: 'Copilot design table', title: 'Design with an AI copilot', objective: 'Meet Nour at the glowing design table. Learn how AI can compare material options.' },
    { district: 'OPEN LEARNING COMMONS', target: 'SAMI · APPRENTICE MENTOR', asset: 'Holographic learning circle', title: 'Learn with a human mentor', objective: 'Meet Sami at the learning circle. See how AI coaching and human mentorship work together.' },
    { district: 'LIVING SUNFIELD', target: 'YASSINE · WATER STEWARD', asset: 'Field survey robots', title: 'Automate repetitive fieldwork', objective: 'Meet Yassine by the crop beds. Delegate routine readings to robots.' },
    { district: 'LIVING SUNFIELD', target: 'FARES · SOLAR TECHNICIAN', asset: 'Solar and irrigation network', title: 'Keep people in control', objective: 'Meet Fares beside the solar array. Use AI forecasts to support a human water decision.' },
    { district: 'BLUE COMMONS LAB', target: 'LEILA · MARINE RESEARCHER', asset: 'Coastal sensor lab', title: 'Turn evidence into shared action', objective: 'Meet Leila at the marine lab. Combine buoy data with local knowledge.' },
    { district: 'BLUE COMMONS SHORE', target: 'AMEL · CIRCULARITY LEAD', asset: 'Repair and reuse station', title: 'Close the materials loop', objective: 'Meet Amel at the shore station. Pair robotic sorting with human repair skills.' },
  ];
  const currentMission = missions[Math.min(missionStep, missions.length - 1)];
  const openDialogue = npc => { setDialogue(npc); setStoryChoice(null); };
  const continueStory = () => {
    if (dialogue?.missionStep === missionStep && storyChoice) {
      const question=missionChoices[missionStep],answerIndex=question.options.indexOf(storyChoice),next=missionStep+1;
      setChoiceHistory(history => [...history, { stop: missionStep, decision: storyChoice, correct: answerIndex===question.correct }]);
      setMissionStep(Math.min(next, missions.length));
      if(next===missions.length)setShowFuture(true);
    }
    setDialogue(null); setStoryChoice(null);
  };

  const enterWorld = () => setTeaser(false);
  const toggleView = () => setView(current => current === 'first' ? 'third' : 'first');
  const toggleSound = () => {
    const enabled = !soundOn;
    const video = videoRef.current;
    const ambience = worldAudioRef.current;
    if (video) video.muted = !enabled;
    if (ambience) {
      ambience.volume = enabled && !teaser ? .16 : 0;
      if (enabled) ambience.play().catch(() => {});
      else { ambience.pause(); ambience.currentTime = 0; }
    }
    if (enabled && !teaser) startFutureScore();
    else stopFutureScore();
    if (enabled && teaser && video) video.play().catch(() => {});
    setSoundOn(enabled);
  };

  useEffect(() => {
    const ambience = worldAudioRef.current;
    if (!ambience) return;
    if (!soundOn) { ambience.pause(); ambience.currentTime = 0; stopFutureScore(); return; }
    ambience.volume = teaser ? 0 : .16;
    if (teaser) { stopFutureScore(); ambience.pause(); return; }
    ambience.play().catch(() => {});
    startFutureScore();
  }, [soundOn, teaser]);

  return (
    <main className="app-shell">
      <World persona={people[persona]} view={view} active={!teaser} missionStep={missionStep} onZoneChange={setZone} onPositionChange={setPlayerPosition} onNearbyNPC={setNearbyNPC} onNPCInteract={openDialogue} onToggleView={toggleView} />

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

        <aside className="mission-rail" aria-live="polite">
          <span className="mission-overline"><i /> GUIDED TOUR · 6 STOPS · ~6–7 MIN</span>
          <div className="mission-progress" aria-label={`Mission ${Math.min(missionStep+1, missions.length)} of ${missions.length}`}>
            {missions.map((mission,i)=><i key={mission.district} className={i<missionStep?'is-done':i===missionStep?'is-current':''}/>) }
            <b>{String(Math.min(missionStep+1,missions.length)).padStart(2,'0')} <span>/ {String(missions.length).padStart(2,'0')}</span></b>
          </div>
          <strong>{missionStep < missions.length ? currentMission.title : 'Tour complete'}</strong>
          <span>{missionStep < missions.length ? currentMission.objective : `You connected AI support, robot-run routines, and human judgment through ${choiceHistory.length} team decisions.`}</span>
          {missionStep < missions.length && <small className="mission-target">{currentMission.asset} · {currentMission.target} <b>· TALK TO ADVANCE</b></small>}
          <small className="guide-drone-label">NABI · COMPANION DRONE</small>
        </aside>
        {missionStep < missions.length && <NavigationHUD player={playerPosition} missionStep={missionStep} missions={missions} />}

        {nearbyNPC && !dialogue && <button className="talk-prompt" onClick={() => openDialogue(nearbyNPC)}><kbd>E</kbd><span>Talk with <b>{nearbyNPC.name}</b></span><i>↗</i></button>}

        {fieldNoteOpen ? <section className="world-title-card" aria-label="Field note">
          <button className="field-note-close" onClick={() => setFieldNoteOpen(false)} aria-label="Hide field note">×</button>
          <span className="eyebrow">{zone?.label || 'TUNISIA · 2050'}</span>
          <h1>{zone?.name || 'A coast worth listening to'}</h1>
          <p>{zone?.copy || 'AI supports the team. Robots take repetitive work. People create, decide, mentor, and connect.'}</p>
          <div className="district-count"><i /><i /><i /><span>{zone ? 'DISTRICT DISCOVERED' : 'THREE PLACES · ONE SHARED FUTURE'}</span></div>
        </section> : <button className="field-note-tab" onClick={() => setFieldNoteOpen(true)}>FIELD NOTE <span>＋</span></button>}

        {!guide && <div className="world-hint">W A S D <b>MOVE</b><br />SHIFT <b>RUN</b> · SPACE <b>JUMP</b><br />MOUSE <b>LOOK</b><br />V <b>CHANGE VIEW</b><br />E <b>TALK</b></div>}
      </div>

      {dialogue && <div className="dialogue-backdrop" role="presentation">
        <section className="dialogue-card" role="dialog" aria-modal="true" aria-labelledby="dialogue-name">
          <div className="dialogue-topline"><span className="drone-dot" /> TOUR STOP {String(missionStep+1).padStart(2,'0')} / 06 · {dialogue.role}</div>
          <button className="dialogue-close" aria-label="Close conversation" onClick={() => setDialogue(null)}>×</button>
          <h2 id="dialogue-name">{dialogue.name}</h2>
          <p>{dialogue.line}</p>
          {dialogue.missionStep === missionStep && missionChoices[missionStep] && <div className="mission-decision">
            <span className="mission-asset-tag">{currentMission.asset} · KNOWLEDGE CHECK</span>
            <strong>{missionChoices[missionStep].prompt}</strong>
            <div>{missionChoices[missionStep].options.map((choice,index)=><button key={choice} className={`decision-option ${storyChoice===choice?'is-selected':''}`} aria-pressed={storyChoice===choice} onClick={()=>setStoryChoice(choice)}><i>0{index+1}</i>{choice}</button>)}</div>
            {storyChoice && (()=>{const q=missionChoices[missionStep],answerIndex=q.options.indexOf(storyChoice),correct=answerIndex===q.correct;return <div className={`decision-feedback ${correct?'is-correct':'is-wrong'}`} aria-live="polite"><b>{correct?'CORRECT':'NOT QUITE'}</b><p>{q.why[answerIndex]}</p>{!correct&&<p><strong>Best answer:</strong> {q.options[q.correct]}</p>}</div>})()}
          </div>}
          <div className="dialogue-footer"><span>{dialogue.missionStep===missionStep?currentMission.district:'You can explore and return to the active stop any time.'}</span>
            <button className="accent-button" disabled={dialogue.missionStep===missionStep&&!storyChoice} onClick={continueStory}>{dialogue.missionStep === missionStep ? 'Continue tour' : 'Close conversation'} <span>↗</span></button>
          </div>
        </section>
      </div>}

      {showFuture && <div className="future-reveal-backdrop"><section className="future-reveal" role="dialog" aria-modal="true" aria-labelledby="future-title"><span className="eyebrow">TUNISIA 2050 · TOUR COMPLETE</span><h2 id="future-title">The future of work is a team.</h2><p>Across the Atelier, Sunfield, and Blue Commons, technology took on comparison, repetition, and pattern-finding. People brought craft, care, creativity, and judgment to the work that shapes their communities.</p><div className="future-pillars"><article><b>AI COPILOTS</b><span>Help people learn and compare options.</span></article><article><b>ROBOTS</b><span>Take repetitive and hazardous tasks.</span></article><article><b>PEOPLE</b><span>Create, decide, mentor, and connect.</span></article></div><div className="future-score">KNOWLEDGE CHECKS <b>{choiceHistory.filter(item=>item.correct).length} / 6 CORRECT</b></div><button className="accent-button" onClick={()=>setShowFuture(false)}>Explore the expo freely <span>↗</span></button></section></div>}

      {guide && <div className="guide-backdrop" onClick={() => setGuide(false)}><section className="guide-card" onClick={(e) => e.stopPropagation()}>
        <button className="guide-close" onClick={() => setGuide(false)} aria-label="Close guide">×</button>
        <span className="eyebrow">VISITOR FIELD GUIDE</span><h2>Work changes. People stay central.</h2>
        <p>AI copilots help people learn, explore options, and make informed decisions. Robots carry out repetitive tasks. People keep the creative work, judgment, mentorship, and human connection.</p>
        <p>Move with <b>W A S D</b> or arrow keys. Hold <b>SHIFT</b> to run and press <b>SPACE</b> to jump. Click the scene to capture your mouse, then move it to look around. When the talk prompt appears, press <b>E</b> or tap it to speak with a worker. Tap the viewpoint button or press <b>V</b> to see your persona. On touchscreens, use the left movement pad and swipe the right side to look.</p>
        <p>Follow Nabi between the Human + AI Atelier, the Living Sunfield, and the Blue Commons Lab. Each worker adds a piece to one coast-restoration story.</p>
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

function NavigationHUD({ player, missionStep, missions }) {
  const targets = [{x:-35,z:-22},{x:0,z:-26.5},{x:32,z:-54},{x:26,z:-62},{x:-2,z:-102},{x:21,z:-87}];
  const target = targets[Math.min(missionStep,targets.length-1)];
  const dx=target.x-player.x,dz=target.z-player.z,distance=Math.hypot(dx,dz);
  const angle=Math.atan2(dx,-dz)-player.yaw;
  const direction=Math.abs(angle)<.38?'AHEAD':Math.cos(angle)>0?'RIGHT':'LEFT';
  return <aside className="navigation-hud" aria-label="Next mission navigation">
    <span className="navigation-label"><i /> FOLLOW THE BEACON</span>
    <div className="navigation-target"><span className="nav-arrow" style={{transform:`rotate(${angle}rad)`}}>➤</span><b>{missions[missionStep].target.split(' · ')[0]}</b><span>{Math.round(distance)}m <i>· {direction}</i></span></div>
    <small>NABI IS GUIDING YOU</small>
  </aside>;
}
