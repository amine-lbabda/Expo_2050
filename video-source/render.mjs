import sharp from 'sharp';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderMusic } from './music.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const out = join(root, 'public', 'teaser.mp4');
const frames = ['01-risk', '02-chart', '03-copilot', '04-shared-world'];
const frameCount = 120;
const work = await mkdtemp(join(tmpdir(), 'tunisia2050-'));
const clamp = value => Math.max(0, Math.min(1, value));
const ease = value => { const p = clamp(value); return 1 - (1 - p) ** 3; };

function animateSvg(svg, scene, time) {
  if (scene === 0) {
    const bob = Math.sin(time * 2.4) * 5;
    const pulse = .72 + .28 * Math.sin(time * 5.2);
    svg = svg.replace('translate(425 703)', `translate(425 ${(703 + bob).toFixed(2)})`);
    svg = svg.replace('stroke-width="21" stroke-linecap="round" stroke-linejoin="round"/>', `stroke-width="${(20 + pulse * 3).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round" opacity="${pulse.toFixed(2)}"/>`);
    const scanX = 900 + time / 4 * 920;
    svg = svg.replace('</svg>', `<path d="M${scanX.toFixed(1)} 110V850" stroke="#79d2c7" stroke-width="2" opacity=".28"/><circle cx="${scanX.toFixed(1)}" cy="720" r="5" fill="#a9e8dc" opacity=".6"/></svg>`);
  }
  if (scene === 1) {
    const widths = [109, 275, 449, 150, 250, 433];
    const delays = [.25, .62, .99, .48, .85, 1.22];
    for (let i = 0; i < widths.length; i++) {
      const shown = Math.max(0, widths[i] * ease((time - delays[i]) / 1.2));
      const old = `width="${widths[i]}" height="24"`;
      svg = svg.replace(old, `width="${shown.toFixed(2)}" height="24"`);
    }
  }
  if (scene === 2) {
    const orbit = Math.sin(time * .55) * 3.5;
    const human = Math.sin(time * 2.1) * 5;
    const robot = Math.sin(time * 2.4 + .7) * 4;
    svg = svg.replace('translate(1090 468)', `translate(1090 468) rotate(${orbit.toFixed(2)})`);
    svg = svg.replace('translate(760 800)', `translate(760 ${(800 + human).toFixed(2)})`);
    svg = svg.replace('translate(1508 665)', `translate(1508 ${(665 + robot).toFixed(2)})`);
  }
  if (scene === 3) {
    const sway = Math.sin(time * 1.4) * 2.1;
    const p1 = Math.sin(time * 1.8) * 4, p2 = Math.sin(time * 1.8 + 1.2) * 4, p3 = Math.sin(time * 1.8 + 2.4) * 4;
    svg = svg.replace('translate(790 655)', `translate(790 655) rotate(${sway.toFixed(2)} 134 65)`);
    svg = svg.replace('translate(1655 714)', `translate(1655 714) rotate(${sway.toFixed(2)})`);
    svg = svg.replace('translate(652 690)', `translate(652 ${(690 + p1).toFixed(2)})`);
    svg = svg.replace('translate(1211 690)', `translate(1211 ${(690 + p2).toFixed(2)})`);
    svg = svg.replace('translate(1510 710)', `translate(1510 ${(710 + p3).toFixed(2)})`);
    const glintX = 210 + (time / 4) * 410;
    svg = svg.replace('</svg>', `<path d="M${glintX.toFixed(1)} 654l25-79 18 0-25 79Z" fill="#fff3cf" opacity=".22"/></svg>`);
  }
  return svg;
}

function runFfmpeg(args) {
  const result = spawnSync('ffmpeg', args, { cwd: root, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`ffmpeg exited with ${result.status}`);
}

try {
  await mkdir(join(root, 'public'), { recursive: true });
  for (let scene = 0; scene < frames.length; scene++) {
    const svg = await readFile(join(here, `${frames[scene]}.svg`), 'utf8');
    for (let frame = 0; frame < frameCount; frame++) {
      const time = frame / 30;
      const file = join(work, `${frames[scene]}-${String(frame).padStart(3, '0')}.png`);
      await sharp(Buffer.from(animateSvg(svg, scene, time)), { density: 96 }).resize(1920, 1080, { fit: 'fill' }).png().toFile(file);
    }
  }

  const music = await renderMusic(work);
  let args = ['-y', '-hide_banner', '-loglevel', 'warning'];
  for (const name of frames) args.push('-framerate', '30', '-start_number', '0', '-i', join(work, `${name}-%03d.png`));
  args.push('-i', music.teaser);
  const zoom = "zoompan=z='min(zoom+0.00028,1.034)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1920x1080:fps=30,trim=duration=4,setpts=PTS-STARTPTS,format=yuv420p";
  const graph = [
    ...frames.map((_, i) => `[${i}:v]${zoom}[v${i}]`),
    '[v0][v1]xfade=transition=smoothleft:duration=0.45:offset=3.55[v01]',
    '[v01][v2]xfade=transition=fade:duration=0.45:offset=7.1[v012]',
    '[v012][v3]xfade=transition=smoothleft:duration=0.45:offset=10.65,fade=t=out:st=14.05:d=0.55,format=yuv420p[out]',
  ].join(';');
  args.push('-filter_complex', graph, '-map', '[out]', '-map', '4:a:0', '-af', 'volume=0.72,afade=t=in:st=0:d=0.8,afade=t=out:st=13.8:d=0.8', '-r', '30', '-t', '14.6', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out);
  runFfmpeg(args);

  runFfmpeg(['-y', '-hide_banner', '-loglevel', 'warning', '-i', music.world, '-af', 'volume=0.78', '-c:a', 'libmp3lame', '-b:a', '160k', '-write_xing', '0', join(root, 'public', 'world-ambience.mp3')]);
  console.log(`Wrote animated teaser with soundtrack to ${out}`);
} finally {
  await rm(work, { recursive: true, force: true });
}
