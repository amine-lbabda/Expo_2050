let audioContext;
let masterGain;
let scheduler;
let closeTimer;
let nextBeat = 0;
let beatNumber = 0;

function makeTone(frequency, start, duration, volume, shape = 'sine', cutoff = 1200) {
  const ctx = audioContext;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc.type = shape;
  osc.frequency.setValueAtTime(frequency, start);
  filter.type = 'lowpass'; filter.frequency.setValueAtTime(cutoff, start);
  gain.gain.setValueAtTime(.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(.0002, volume), start + .018);
  gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
  osc.connect(filter); filter.connect(gain); gain.connect(masterGain);
  osc.start(start); osc.stop(start + duration + .03);
}

function makeDrum(start, bright = false) {
  const ctx = audioContext;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  osc.type = bright ? 'triangle' : 'sine';
  osc.frequency.setValueAtTime(bright ? 185 : 112, start);
  osc.frequency.exponentialRampToValueAtTime(bright ? 92 : 48, start + (bright ? .09 : .18));
  filter.type = 'lowpass'; filter.frequency.value = bright ? 1500 : 420;
  gain.gain.setValueAtTime(.0001, start); gain.gain.exponentialRampToValueAtTime(bright ? .065 : .13, start + .008);
  gain.gain.exponentialRampToValueAtTime(.0001, start + (bright ? .12 : .25));
  osc.connect(filter); filter.connect(gain); gain.connect(masterGain); osc.start(start); osc.stop(start + .28);
}

export function startFutureScore() {
  if (closeTimer) { window.clearTimeout(closeTimer); closeTimer = undefined; }
  if (audioContext && audioContext.state !== 'closed') {
    masterGain.gain.setTargetAtTime(.42, audioContext.currentTime, .08);
    audioContext.resume();
    return;
  }
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  audioContext = new AudioContextClass();
  audioContext.resume();
  masterGain = audioContext.createGain(); masterGain.gain.value = .42; masterGain.connect(audioContext.destination);

  // A warm, slow-moving maqam-inspired pad under a restrained synthetic pulse.
  [73.42, 110, 146.83].forEach((frequency, index) => {
    const osc = audioContext.createOscillator(); const filter = audioContext.createBiquadFilter(); const gain = audioContext.createGain();
    osc.type = index === 0 ? 'triangle' : 'sawtooth'; osc.frequency.value = frequency;
    filter.type = 'lowpass'; filter.frequency.value = index === 0 ? 190 : 420;
    gain.gain.value = [.045, .018, .013][index];
    osc.connect(filter); filter.connect(gain); gain.connect(masterGain); osc.start();
  });

  const tempo = 112, interval = 60 / tempo;
  const scale = [293.66, 311.13, 369.99, 392, 440, 466.16, 554.37, 587.33]; // D Hijaz color
  nextBeat = audioContext.currentTime + .12; beatNumber = 0;
  scheduler = window.setInterval(() => {
    const horizon = audioContext.currentTime + .16;
    while (nextBeat < horizon) {
      const beat = beatNumber % 8;
      if (beat === 0 || beat === 4) makeDrum(nextBeat, false);
      if (beat === 2 || beat === 6) makeDrum(nextBeat, true);
      if (beat === 1 || beat === 5) makeTone([110, 146.83, 98, 130.81][Math.floor(beatNumber / 8) % 4], nextBeat, .3, .055, 'triangle', 480);
      if ([0, 3, 5, 7].includes(beat)) {
        const note = scale[(Math.floor(beatNumber * 1.7) + [0, 2, 4, 1][Math.floor(beatNumber / 8) % 4]) % scale.length];
        makeTone(note, nextBeat, beat === 0 ? .48 : .27, .036, 'triangle', 2200);
      }
      nextBeat += interval / 2; beatNumber++;
    }
  }, 70);
}

export function stopFutureScore() {
  if (scheduler) window.clearInterval(scheduler);
  scheduler = undefined;
  if (masterGain && audioContext && audioContext.state !== 'closed') {
    masterGain.gain.setTargetAtTime(.0001, audioContext.currentTime, .08);
    closeTimer = window.setTimeout(() => { audioContext?.close(); audioContext = undefined; masterGain = undefined; closeTimer = undefined; }, 450);
  }
}
