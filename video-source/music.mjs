import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const sampleRate = 48000;
const tau = Math.PI * 2;

function makeBuffer(seconds) {
  return { frames: Math.ceil(seconds * sampleRate), left: new Float32Array(Math.ceil(seconds * sampleRate)), right: new Float32Array(Math.ceil(seconds * sampleRate)) };
}

function addNote(buffer, start, duration, frequency, amplitude, pan = 0, kind = 'pluck') {
  const first = Math.max(0, Math.floor(start * sampleRate));
  const end = Math.min(buffer.frames, Math.floor((start + duration) * sampleRate));
  const leftGain = Math.cos((pan + 1) * Math.PI / 4), rightGain = Math.sin((pan + 1) * Math.PI / 4);
  for (let i = first; i < end; i++) {
    const t = i / sampleRate - start;
    let envelope, sample;
    if (kind === 'pad') {
      envelope = Math.min(1, t / .72, (duration - t) / .92);
      envelope = Math.max(0, envelope) * (.82 + .18 * Math.sin(t * .72));
      const phase = tau * frequency * t;
      sample = Math.sin(phase) * .66 + Math.sin(phase * 2.006 + .3) * .2 + Math.sin(phase * 3.01) * .09;
    } else {
      const attack = Math.min(1, t / .012);
      envelope = attack * Math.exp(-t * (kind === 'bell' ? 2.2 : 3.7));
      const bend = 1 + .003 * Math.exp(-t * 8) * Math.sin(t * 5);
      const phase = tau * frequency * t * bend;
      sample = Math.sin(phase) + Math.sin(phase * 2.01) * .34 + Math.sin(phase * 3.98) * .14;
      if (kind === 'bell') sample = Math.sin(phase) * .7 + Math.sin(phase * 2.76) * .23 + Math.sin(phase * 5.4) * .1;
    }
    const value = sample * envelope * amplitude;
    buffer.left[i] += value * leftGain;
    buffer.right[i] += value * rightGain;
  }
}

function addFrameDrum(buffer, start, amplitude = .025) {
  const first = Math.max(0, Math.floor(start * sampleRate));
  const end = Math.min(buffer.frames, first + Math.floor(.22 * sampleRate));
  for (let i = first; i < end; i++) {
    const t = (i - first) / sampleRate;
    const body = Math.sin(tau * (104 - 125 * t) * t) * Math.exp(-t * 17);
    const rattle = Math.sin(i * .071) * Math.sin(i * .113) * Math.exp(-t * 45) * .12;
    const value = (body + rattle) * amplitude;
    buffer.left[i] += value * .72;
    buffer.right[i] += value * .72;
  }
}

function writeWav(buffer, path, fadeOut = 0) {
  const dataBytes = buffer.frames * 4;
  const wav = Buffer.allocUnsafe(44 + dataBytes);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + dataBytes, 4); wav.write('WAVE', 8);
  wav.write('fmt ', 12); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22);
  wav.writeUInt32LE(sampleRate, 24); wav.writeUInt32LE(sampleRate * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34);
  wav.write('data', 36); wav.writeUInt32LE(dataBytes, 40);
  const total = buffer.frames / sampleRate;
  for (let i = 0; i < buffer.frames; i++) {
    const t = i / sampleRate;
    const fadeIn = Math.min(1, t / .85);
    const fade = fadeOut ? Math.min(1, (total - t) / fadeOut) : 1;
    const softClip = v => Math.tanh(v * 1.25) / 1.25;
    const left = Math.max(-1, Math.min(1, softClip(buffer.left[i]) * fadeIn * fade));
    const right = Math.max(-1, Math.min(1, softClip(buffer.right[i]) * fadeIn * fade));
    wav.writeInt16LE(Math.round(left * 32767), 44 + i * 4);
    wav.writeInt16LE(Math.round(right * 32767), 46 + i * 4);
  }
  return writeFile(path, wav);
}

const scale = [293.66, 311.13, 369.99, 392, 440, 466.16, 554.37, 587.33, 622.25, 739.99, 783.99, 880];
const melody = [0, 2, 3, 4, 6, 4, 3, 2, 0, 1, 2, 4, 3, 2, 0, 4, 6, 7, 6, 4, 3, 2, 0, 4, 6, 9, 8, 6, 4, 3, 2, 0];

export async function renderMusic(directory) {
  await mkdir(directory, { recursive: true });
  const teaserLength = 14.6, teaserBeat = 60 / 96;
  const teaser = makeBuffer(teaserLength);
  // Slow, warm strings build from uncertainty into a hopeful D-Hijaz inspired plucked theme.
  const teaserChords = [
    [73.42, 110, 146.83], [58.27, 87.31, 116.54], [73.42, 110, 146.83],
    [65.41, 98, 130.81], [73.42, 110, 146.83], [82.41, 110, 164.81],
  ];
  for (let bar = 0; bar < 6; bar++) {
    const start = bar * teaserBeat * 4;
    for (const [i, frequency] of teaserChords[bar].entries()) addNote(teaser, start, teaserBeat * 4.5, frequency, .024 - i * .003, (i - 1) * .25, 'pad');
    addNote(teaser, start, teaserBeat * 4, teaserChords[bar][0] / 2, .043, 0, 'pad');
  }
  for (let beat = 0; beat < 24; beat++) {
    const t = beat * teaserBeat;
    if (beat % 4 === 0) addFrameDrum(teaser, t, beat < 4 ? .012 : .026);
    if (beat % 2 === 1 && beat > 3) addFrameDrum(teaser, t, .012);
  }
  for (let i = 0; i < 31; i++) {
    const beat = i * .75 + (i % 3 === 2 ? .25 : 0);
    const start = beat * teaserBeat;
    if (start > teaserLength - .6) continue;
    const lift = Math.max(0, Math.min(1, (start - 2.7) / 2.2));
    const degree = melody[i % melody.length];
    const oct = i % 7 === 5 ? .5 : 1;
    addNote(teaser, start, .95, scale[degree] * oct, .012 + lift * .014, Math.sin(i * .8) * .38, i % 6 === 4 ? 'bell' : 'pluck');
  }
  await writeWav(teaser, join(directory, 'teaser-score.wav'), .85);

  const worldBeat = 60 / 84, worldBars = 16, worldLength = worldBeat * 4 * worldBars;
  const world = makeBuffer(worldLength);
  const progression = [
    [73.42, 87.31, 110, 146.83], [98, 116.54, 146.83, 196],
    [116.54, 146.83, 174.61, 233.08], [110, 130.81, 164.81, 220],
  ];
  for (let bar = 0; bar < worldBars; bar++) {
    const start = bar * worldBeat * 4, chord = progression[bar % 4];
    for (const [i, frequency] of chord.entries()) addNote(world, start, worldBeat * 4, frequency, i === 0 ? .025 : .016, (i - 1.5) * .22, 'pad');
  }
  for (let beat = 0; beat < worldBars * 4; beat++) {
    const t = beat * worldBeat;
    if (beat % 4 === 0) addFrameDrum(world, t, .02);
    else if (beat % 2 === 0) addFrameDrum(world, t, .009);
  }
  for (let step = 0; step < worldBars * 2; step++) {
    const start = step * worldBeat * 2 + (step % 4 === 3 ? worldBeat * .25 : 0);
    if (start > worldLength - .75) continue;
    const degree = melody[(step * 2 + 3) % melody.length];
    addNote(world, start, 1.05, scale[degree], .012, Math.sin(step * .67) * .45, step % 7 === 5 ? 'bell' : 'pluck');
  }
  await writeWav(world, join(directory, 'world-ambience.wav'));
  return { teaser: join(directory, 'teaser-score.wav'), world: join(directory, 'world-ambience.wav'), worldDuration: worldLength };
}
