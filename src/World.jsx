import { useEffect, useRef } from 'react';
import * as THREE from 'three';

const districts = [
  { id: 'atelier', name: 'The Human + AI Atelier', label: '01 · TUNIS MAKERS QUARTER', copy: 'Newcomers learn through real team projects. AI copilots coach and surface options; task robots move and sort. People create, make accountable decisions, mentor, and work together.', x: -34, z: -24, color: '#56d2c0' },
  { id: 'sunfield', name: 'The Living Sunfield', label: '02 · SOUTHERN REGENERATION BELT', copy: 'Autonomous machines handle routine inspection and irrigation while solar engineers, growers, and water stewards guide decisions and restore the land.', x: 34, z: -55, color: '#f0be67' },
  { id: 'coast', name: 'The Blue Commons Lab', label: '03 · MEDITERRANEAN COAST', copy: 'Robotic systems sort and sample materials. Local researchers work together on the judgment, invention, and care that healthier coastlines need.', x: 0, z: -105, color: '#71c4d0' },
];

const mat = (color, roughness = .8, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

function circleHitsCollider(x, z, radius, collider) {
  const nearX = THREE.MathUtils.clamp(x, collider.x - collider.halfWidth, collider.x + collider.halfWidth);
  const nearZ = THREE.MathUtils.clamp(z, collider.z - collider.halfDepth, collider.z + collider.halfDepth);
  return (x - nearX) ** 2 + (z - nearZ) ** 2 < radius ** 2;
}

function box(parent, x, y, z, w, h, d, material, ry = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y + h / 2, z); mesh.rotation.y = ry; mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}

function cylinder(parent, x, y, z, top, bottom, height, material, sides = 12) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, sides), material);
  mesh.position.set(x, y + height / 2, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}

function makeLabelTexture(title, subtitle) {
  const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 240;
  const ctx = canvas.getContext('2d'); ctx.fillStyle = '#12343b'; ctx.fillRect(0, 0, 1024, 240);
  ctx.strokeStyle = '#e6463e'; ctx.lineWidth = 9; ctx.strokeRect(10, 10, 1004, 220);
  ctx.fillStyle = '#fbf2df'; ctx.font = '700 56px Arial'; ctx.fillText(title.toUpperCase(), 42, 108);
  ctx.fillStyle = '#e7bb78'; ctx.font = '28px monospace'; ctx.fillText(subtitle.toUpperCase(), 44, 174);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function addSign(parent, x, y, z, w, h, title, sub, ry = 0) {
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(w, h), makeLabelTexture(title, sub));
  sign.position.set(x, y, z); sign.rotation.y = ry; parent.add(sign); return sign;
}

function makeArch(parent, x, z, width, height, thickness, material) {
  const group = new THREE.Group(); group.position.set(x, 0, z); parent.add(group);
  box(group, -width / 2 + thickness / 2, 0, 0, thickness, height - width * .5, thickness, material);
  box(group, width / 2 - thickness / 2, 0, 0, thickness, height - width * .5, thickness, material);
  const curve = new THREE.EllipseCurve(0, 0, (width - thickness) / 2, (width - thickness) / 2, 0, Math.PI, false, 0);
  const points = curve.getPoints(36).map(p => new THREE.Vector3(p.x, p.y + height - width * .5, 0));
  const arch = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 52, thickness / 2, 10, false), material);
  arch.castShadow = true; group.add(arch); return group;
}

function addPalm(parent, x, z, scale = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(scale); parent.add(g);
  const bark = mat('#805e43'); const greens = [mat('#597850'), mat('#78925c'), mat('#93a56b')];
  for (let i = 0; i < 8; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(.16 - i * .009, .22 - i * .01, .48, 8), bark);
    seg.position.y = .24 + i * .44; seg.position.x = Math.sin(i * .46) * .1; seg.castShadow = true; g.add(seg);
  }
  const top = new THREE.Vector3(0, 3.85, 0);
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI * 2 / 10, dir = new THREE.Vector3(Math.cos(a), -.22 + Math.sin(a * 4) * .06, Math.sin(a));
    const tip = top.clone().addScaledVector(dir, 2.8); tip.y += .28;
    const mid = top.clone().lerp(tip, .53); mid.y += .55;
    const curve = new THREE.QuadraticBezierCurve3(top, mid, tip);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, .065, 5), greens[i % greens.length]));
    for (let j = 1; j <= 5; j++) {
      const p = curve.getPoint(j / 6), tangent = curve.getTangent(j / 6), side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
      for (const sign of [-1, 1]) {
        const leafEnd = p.clone().addScaledVector(side, sign * (.66 - j * .045)); leafEnd.y -= .34;
        const d = new THREE.Vector3().subVectors(leafEnd, p), blade = new THREE.Mesh(new THREE.ConeGeometry(.085, d.length(), 5), greens[(i + j) % 3]);
        blade.position.copy(p).add(leafEnd).multiplyScalar(.5); blade.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(blade);
      }
    }
  }
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5, fruit = new THREE.Mesh(new THREE.SphereGeometry(.1, 8, 6), mat('#cc8137')); fruit.position.set(Math.cos(a) * .3, 3.72, Math.sin(a) * .3); g.add(fruit); }
  return g;
}

function makeWorker(parent, x, z, shirt, role = 'maker', facing = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = facing; parent.add(g);
  const skin = mat(['#bd7957', '#e1ac7a', '#875a44'][Math.abs(Math.round(x * 7 + z)) % 3]);
  const shirtMat = mat(shirt), pants = mat('#32434a'), boots = mat('#203238');
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.21, .48, 4, 9), shirtMat); torso.position.y = 1.13; torso.castShadow = true; g.add(torso);
  const jacket = new THREE.Mesh(new THREE.BoxGeometry(.39, .43, .28), mat(role === 'solar' ? '#e4aa43' : role === 'lab' ? '#4fb9b6' : '#d84a40', .47)); jacket.position.set(0, 1.12, .07); g.add(jacket);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.18, 14, 12), skin); head.position.y = 1.72; head.castShadow = true; g.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(.185, 12, 8, 0, Math.PI * 2, 0, Math.PI * .47), mat('#2a2926')); hair.position.y = 1.78; g.add(hair);
  const segment = (a, b, radius, material) => { const d = new THREE.Vector3().subVectors(b, a), m = new THREE.Mesh(new THREE.CylinderGeometry(radius * .7, radius, d.length(), 8), material); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.castShadow = true; g.add(m); return m; };
  const leftLeg = segment(new THREE.Vector3(-.12, .78, 0), new THREE.Vector3(-.16, .16, 0), .105, pants), rightLeg = segment(new THREE.Vector3(.12, .78, 0), new THREE.Vector3(.16, .16, 0), .105, pants);
  cylinder(g, -.16, 0, .04, .09, .1, .16, boots, 8); cylinder(g, .16, 0, .04, .09, .1, .16, boots, 8);
  const leftArm = segment(new THREE.Vector3(-.25, 1.38, 0), new THREE.Vector3(-.45, .96, .05), .075, shirtMat), rightArm = segment(new THREE.Vector3(.25, 1.38, 0), new THREE.Vector3(.45, 1.02, .08), .075, shirtMat);
  const helmet = role === 'solar' ? new THREE.Mesh(new THREE.SphereGeometry(.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#e4ac48')) : null;
  if (helmet) { helmet.position.y = 1.84; g.add(helmet); }
  if (role === 'lab') { const visor = new THREE.Mesh(new THREE.BoxGeometry(.3, .11, .08), new THREE.MeshPhysicalMaterial({ color: '#9ce1da', roughness: .2, transparent: true, opacity: .78 })); visor.position.set(0, 1.73, .16); g.add(visor); }
  if (role === 'maker') { const cap = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .07, 12), mat('#1f5264')); cap.position.y = 1.91; g.add(cap); }
  const prop = box(g, .48, 1, .15, role === 'solar' ? .5 : .36, .3, .055, mat(role === 'solar' ? '#194759' : '#2d444c', .4, .15));
  return { group: g, leftLeg, rightLeg, leftArm, rightArm, phase: Math.abs(x * .7 + z), baseX: x, baseZ: z, stroll: Math.round(Math.abs(x * 3.1 + z)) % 4 === 0, prop };
}

function makeTaskRobot(parent, x, z, color = '#e1b765') {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const shell = mat(color, .38, .32), trim = mat('#24464d', .35, .32), screen = new THREE.MeshBasicMaterial({ color: '#83e7d8' });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.3, .38, .22, 12), trim); base.position.y = .28; base.castShadow = true; g.add(base);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(.29, .045, 8, 16), shell); belt.rotation.x = Math.PI / 2; belt.position.y = .39; g.add(belt);
  for (const side of [-1, 1]) { const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.105, .105, .12, 12), mat('#172e32', .8)); wheel.rotation.z = Math.PI / 2; wheel.position.set(side * .29, .2, 0); g.add(wheel); }
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.2, .25, 4, 8), shell); torso.position.y = .75; torso.castShadow = true; g.add(torso);
  const head = new THREE.Mesh(new THREE.BoxGeometry(.42, .31, .34), trim); head.position.y = 1.15; head.castShadow = true; g.add(head);
  const visor = new THREE.Mesh(new THREE.PlaneGeometry(.29, .12), screen); visor.position.set(0, 1.16, .176); g.add(visor);
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(.095, 10, 8), shell); shoulder.position.set(side * .25, .84, 0); g.add(shoulder);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(.055, .07, .33, 8), trim); arm.position.set(side * .32, .63, .03); arm.rotation.z = side * -.28; g.add(arm);
    const gripper = new THREE.Mesh(new THREE.BoxGeometry(.14, .08, .12), shell); gripper.position.set(side * .37, .45, .08); g.add(gripper);
  }
  const tray = new THREE.Mesh(new THREE.BoxGeometry(.34, .12, .28), mat('#d8e2d4', .65)); tray.position.set(0, .51, -.27); tray.castShadow = true; g.add(tray);
  return { group: g, x, z, phase: (x + z) * .17 };
}

function makeZelligeMaterial() {
  const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 256;
  const ctx = canvas.getContext('2d'); ctx.fillStyle = '#ddcaa6'; ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#f5e8ce'; ctx.lineWidth = 5; ctx.strokeRect(3, 3, 250, 250);
  for (const x of [0, 128, 256]) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke(); }
  for (const y of [0, 128, 256]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke(); }
  for (const [cx, cy] of [[64, 64], [192, 64], [64, 192], [192, 192]]) {
    ctx.save(); ctx.translate(cx, cy);
    ctx.beginPath();
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 33 : 58; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.closePath(); ctx.fillStyle = 'rgba(31, 83, 98, .2)'; ctx.fill(); ctx.strokeStyle = 'rgba(31, 83, 98, .46)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fillStyle = 'rgba(211, 60, 55, .62)'; ctx.fill();
    ctx.restore();
  }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.repeat.set(42, 46); texture.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: texture, color: '#f6efdf', roughness: .93 });
}

function makeExpoGate(parent, z, title, subtitle, blue, cobalt, gold, red) {
  const gate = makeArch(parent, 0, z, 13.1, 7.5, .48, blue);
  makeArch(parent, 0, z + .08, 12.48, 7.16, .1, gold);
  makeArch(parent, 0, z - .09, 11.95, 6.86, .1, cobalt);
  for (const side of [-1, 1]) {
    const pilaster = box(parent, side * 6.4, .15, z, .48, 4.8, .55, cobalt);
    box(parent, side * 6.4, 4.78, z, .9, .2, .83, gold);
    box(parent, side * 6.4, .55, z + .34, .65, .09, .11, red);
    box(parent, side * 6.4, .86, z + .34, .65, .06, .11, gold);
    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(.22, 0), new THREE.MeshBasicMaterial({ color: '#ffe0a1' })); lantern.position.set(side * 5.25, 4.45, z + .2); parent.add(lantern);
    const glow = new THREE.PointLight('#f4c77d', 1.8, 8, 2); glow.position.copy(lantern.position); parent.add(glow);
    pilaster.castShadow = true;
  }
  const sign = addSign(parent, 0, 4.65, z + .42, 6.3, 1.18, title, subtitle);
  sign.position.z = z + .52;
  const starShape = new THREE.Shape();
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 - Math.PI / 2, r = i % 2 ? .22 : .48; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? starShape.lineTo(x, y) : starShape.moveTo(x, y); }
  starShape.closePath();
  const star = new THREE.Mesh(new THREE.ShapeGeometry(starShape), red); star.position.set(0, 6.92, z + .34); parent.add(star);
  const medallion = new THREE.Mesh(new THREE.TorusGeometry(.64, .055, 8, 40), gold); medallion.position.set(0, 6.92, z + .33); parent.add(medallion);
  for (const side of [-1, 1]) {
    const pole = cylinder(parent, side * 7.2, 1.5, z, .045, .06, 3.6, gold, 8);
    const banner = box(parent, side * 7.2, 2.45, z, .78, 1.65, .045, side < 0 ? red : blue, side * -.06);
    banner.material = mat(side < 0 ? '#d7413c' : '#22586b', .75);
    pole.castShadow = true;
  }
  gate.userData.gate = true; gate.userData.medallion = medallion; gate.userData.star = star;
  return gate;
}

function addCommunityPavilion(parent, x, z, title, subtitle, accent) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const cream = mat('#eee2cb'), deep = mat('#244f5d', .48, .15), highlight = mat(accent, .48, .08);
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, .16, 40), cream); floor.position.y = .08; floor.receiveShadow = true; g.add(floor);
  for (const [px, pz] of [[-4,-2.8],[4,-2.8],[-4,2.8],[4,2.8]]) {
    cylinder(g, px, .12, pz, .18, .28, 3.8, deep, 14);
    const capital = new THREE.Mesh(new THREE.CylinderGeometry(.28, .2, .18, 12), highlight); capital.position.set(px, 3.92, pz); g.add(capital);
  }
  for (let i = -3; i <= 3; i++) box(g, i, 4.1, 0, .08, .12, 6.4, highlight);
  box(g, 0, 4.22, 0, 9.4, .12, 7.2, deep);
  makeArch(g, 0, 3.55, 4.1, 3.55, .18, highlight);
  box(g, 0, .18, -2.9, 6.9, .32, .24, deep);
  for (const sx of [-1, 1]) {
    box(g, sx * 2.45, .76, -2.66, .1, 1.15, .09, highlight);
    box(g, sx * 3.15, .76, -2.66, .1, 1.15, .09, highlight);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.15, .78), new THREE.MeshBasicMaterial({ color: sx < 0 ? '#42aeb2' : '#e0b468', transparent: true, opacity: .84 })); screen.position.set(sx * 2.8, 2.18, -2.62); g.add(screen);
    box(g, sx * 2.8, .48, 2.4, 2.5, .1, .62, deep);
    for (const leg of [-1, 1]) cylinder(g, sx * 2.8 + leg * .9, .1, 2.4, .055, .06, .38, highlight, 8);
  }
  const disc = new THREE.Mesh(new THREE.TorusGeometry(2.15, .045, 8, 48), highlight); disc.rotation.x = Math.PI / 2; disc.position.y = .21; g.add(disc);
  for (const sx of [-1, 1]) {
    const planter = new THREE.Mesh(new THREE.CylinderGeometry(.72, .5, .54, 10), mat('#a96348')); planter.position.set(sx * 5.1, .27, 2.5); g.add(planter);
    const plant = new THREE.Mesh(new THREE.IcosahedronGeometry(.72, 1), mat(sx < 0 ? '#61824e' : '#7d9655')); plant.position.set(sx * 5.1, .95, 2.5); plant.scale.y = 1.1; g.add(plant);
  }
  addSign(g, 0, 4.82, 3.73, 6.7, 1.05, title, subtitle);
  const light = new THREE.PointLight(accent, 2.4, 12, 2); light.position.set(0, 3.5, 0); g.add(light);
  return g;
}

function addSouqStall(parent, x, z, side, index, blue, cobalt, red, gold) {
  const stall = new THREE.Group(); stall.position.set(x, 0, z); parent.add(stall);
  const trim = index % 2 ? red : cobalt, shade = index % 2 ? blue : red;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(6.1, .12, 5.5), mat('#bd9c70', .95)); deck.position.y = .06; deck.receiveShadow = true; stall.add(deck);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cylinder(stall, sx * 2.72, .1, sz * 2.15, .07, .09, 3.1, blue, 8);
  box(stall, 0, 3.15, 0, 6.3, .18, 5.3, shade);
  for (let i = 0; i < 9; i++) {
    const stripe = box(stall, -2.8 + i * .7, 3.02, 0, .35, .07, 5.28, i % 2 ? cobalt : trim);
    stripe.material = mat(i % 2 ? '#de4a43' : index % 2 ? '#2787a0' : '#1c6277', .6);
  }
  box(stall, 0, 1.05, side * -.3, 4.4, .9, .72, blue);
  box(stall, 0, 1.55, side * -.3, 4.55, .12, .84, gold);
  for (let i = 0; i < 7; i++) {
    const display = new THREE.Mesh(i % 3 === 0 ? new THREE.SphereGeometry(.26, 8, 6) : new THREE.CylinderGeometry(.2, .24, .35, 8), mat(['#e2a345','#d65245','#67945b','#4ba5a5'][i % 4]));
    display.position.set(-1.6 + (i % 4) * 1.05, 1.65 + (i % 3) * .06, side * -.3 + (i > 3 ? .13 : -.13)); display.castShadow = true; stall.add(display);
  }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.5, .63), makeLabelTexture(['FUTURE SOUQ','BLUE MARKET','MAKERS · TUNIS','COASTAL CRAFT'][index % 4], ['MEET · MAKE · SHARE','LOCAL WORK · 2050','TOOLS FOR PEOPLE'][index % 3]));
  sign.position.set(-side * 3.17, 2.45, 0); sign.rotation.y = -side * Math.PI / 2; stall.add(sign);
  const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(.15), new THREE.MeshBasicMaterial({ color: '#f0c36d' })); lamp.position.set(-side * 2.6, 2.8, 2.25); stall.add(lamp);
  const glow = new THREE.PointLight(index % 2 ? '#54d2dc' : '#f24d49', 1.8, 8, 2); glow.position.copy(lamp.position); stall.add(glow);
  return stall;
}

function makeStreetCrowd(parent, centerX, centerZ, count, index, shared, size = 1, spreadX = 1) {
  const group = new THREE.Group(); group.position.set(centerX, 0, centerZ); parent.add(group);
  const people = [], { body, head, hair, arm, leg, outfits, skins, hairMats, wraps, bags } = shared;
  const poses = spreadX < .5 ? ['walk','walk','talk','point','browse'] : ['talk','browse','point','carry'];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + index * .43;
    const person = new THREE.Group();
    const radiusX = (2.4 + (i % 2) * .6) * size * spreadX, radiusZ = (2.2 + (i % 3) * .2) * size;
    const px = Math.cos(angle) * radiusX, pz = Math.sin(angle) * radiusZ;
    person.position.set(px, 0, pz); person.rotation.y = Math.atan2(-px, -pz); person.scale.setScalar(.88 + ((i * 7 + index) % 5) * .065); group.add(person);
    const outfit = outfits[(i + index * 2) % outfits.length], skin = skins[(i * 3 + index) % skins.length];
    const torso = new THREE.Mesh(body, outfit); torso.position.y = 1.04; person.add(torso);
    const face = new THREE.Mesh(head, skin); face.position.set(0, 1.7, .025); person.add(face);
    if ((i + index) % 3 !== 0) { const coiffure = new THREE.Mesh(hair, hairMats[(i + index) % hairMats.length]); coiffure.position.set(0, 1.78, -.005); person.add(coiffure); }
    else { const wrap = new THREE.Mesh(head, wraps[(i + index) % wraps.length]); wrap.scale.set(1.08, .78, 1.08); wrap.position.y = 1.78; person.add(wrap); }
    const leftArm = new THREE.Mesh(arm, outfit), rightArm = new THREE.Mesh(arm, outfit);
    leftArm.position.set(-.28, 1.12, .02); rightArm.position.set(.28, 1.12, .02);
    leftArm.rotation.z = .13; rightArm.rotation.z = -.13; person.add(leftArm, rightArm);
    const legs=[];for (const side of [-1, 1]) { const trouser = new THREE.Mesh(leg, shared.trousers); trouser.position.set(side * .115, .35, 0); person.add(trouser); legs.push(trouser); }
    if ((i + index) % 4 === 1) { const bag = new THREE.Mesh(bags, shared.leather); bag.position.set(.33, .8, -.16); person.add(bag); }
    const pose = poses[(i + index) % poses.length];
    if (pose === 'point') rightArm.rotation.z = -.72;
    if (pose === 'carry') { leftArm.rotation.z = .55; rightArm.rotation.z = -.45; }
    people.push({ group: person, leftArm, rightArm, legs, originX: centerX, originZ: centerZ, baseLeft: leftArm.rotation.z, baseRight: rightArm.rotation.z, baseYaw: person.rotation.y, baseX: px, baseZ: pz, wanderX: Math.max(.18,radiusX*.45), wanderZ: Math.max(.3,radiusZ*.48), phase: index * 2.1 + i * .73, pose });
  }
  return people;
}

function makeCompanionDrone(parent) {
  const guide = new THREE.Group(); guide.name = 'Nabi companion drone'; parent.add(guide);
  const cyan = mat('#61d9de', .24, .24, { emissive: '#0b8994', emissiveIntensity: 2.2 });
  const red = mat('#df413d', .3, .14, { emissive: '#791e27', emissiveIntensity: 1.15 });
  const dark = mat('#236b7b', .3, .28, { emissive: '#073c52', emissiveIntensity: .62 });
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(.29, 2), cyan); guide.add(core);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(.42, 20, 14, 0, Math.PI * 2, 0, Math.PI * .68), dark); shell.rotation.x = Math.PI; guide.add(shell);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(.53, .045, 8, 36), cyan); halo.rotation.x = Math.PI / 2; guide.add(halo);
  const redMark = new THREE.Mesh(new THREE.TorusGeometry(.2, .042, 8, 24, Math.PI * 1.6), red); redMark.position.set(0, .13, .36); redMark.rotation.z = -.5; guide.add(redMark);
  for (let i = 0; i < 3; i++) {
    const vane = new THREE.Mesh(new THREE.ConeGeometry(.09, .43, 5), i === 1 ? red : cyan);
    const a = i * Math.PI * 2 / 3; vane.position.set(Math.cos(a) * .47, -.05, Math.sin(a) * .47); vane.rotation.z = -Math.cos(a) * .7; guide.add(vane);
  }
  const light = new THREE.PointLight('#38cde0', 2.5, 8, 2); light.position.y = -.18; guide.add(light);
  return guide;
}

function addMedinaLandmark(parent, x, z, scale, materials, seed = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(scale); parent.add(g);
  const { plaster, blue, cobalt, gold, red } = materials;
  // A compact, layered medina workshop with roof terraces, horseshoe arches,
  // mashrabiya screens and a tiled dome. These larger silhouettes give the
  // promenade a continuous skyline between the expo gateways.
  box(g, 0, 0, 0, 10, 5.2, 8, plaster);
  box(g, 0, 5.15, 0, 10.5, .3, 8.5, blue);
  box(g, 0, 5.35, -3.7, 10.1, 2.1, .48, plaster);
  box(g, 0, 7.42, -3.7, 10.1, .16, .56, gold);
  for (let i = -4; i <= 4; i += 2) {
    box(g, i, 5.4, -3.38, .12, 1.35, .09, cobalt);
    box(g, i, 6.72, -3.38, .48, .12, .12, gold);
  }
  for (const side of [-1, 1]) {
    for (let j = -1; j <= 1; j++) {
      const wx = side * 4.98, wz = j * 2.25;
      box(g, wx, 2.35, wz, .13, 1.65, 1.05, blue);
      box(g, wx + side * .08, 2.35, wz, .04, 1.3, .78, cobalt);
      for (let slat = -2; slat <= 2; slat++) box(g, wx + side * .14, 2.35, wz + slat * .14, .045, 1.3, .045, gold);
      box(g, wx + side * .15, 3.22, wz, .56, .09, 1.32, gold);
      for (let post = -2; post <= 2; post++) cylinder(g, wx + side * .45, 3.31, wz + post * .27, .035, .04, .55, blue, 6);
    }
  }
  for (let i = -4; i <= 4; i += 1) {
    const windowZ = -3.78;
    box(g, i, 1.7, windowZ, .52, .95, .08, i % 2 === 0 ? cobalt : blue);
    box(g, i, 2.22, windowZ - .06, .68, .1, .2, gold);
    box(g, i, 1.18, windowZ - .06, .68, .08, .2, gold);
  }
  // Paired rooftop domes with cobalt ribs and a small crescent finial.
  for (const dx of [-2.85, 2.85]) {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.25, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), cobalt);
    dome.position.set(dx, 7.5, .7); dome.castShadow = true; g.add(dome);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      const rib = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(dx + Math.cos(a) * 1.24, 7.5, .7 + Math.sin(a) * 1.24),
        new THREE.Vector3(dx + Math.cos(a) * .7, 8.58, .7 + Math.sin(a) * .7),
        new THREE.Vector3(dx, 8.75, .7)), 12, .035, 6, false), gold);
      g.add(rib);
    }
    cylinder(g, dx, 8.72, .7, .04, .055, .42, gold, 8);
    const crescent = new THREE.Mesh(new THREE.TorusGeometry(.19, .035, 8, 24, Math.PI * 1.55), red);
    crescent.position.set(dx, 9.1, .7); crescent.rotation.z = -.45; g.add(crescent);
  }
  // A projecting public-work sign, lanterns and terracotta pots make the
  // landmark read at street scale as a place people use.
  box(g, 0, 4.25, -4.15, 3.3, .95, .16, blue);
  box(g, 0, 4.25, -4.25, 3.06, .72, .04, red);
  addSign(g, 0, 4.25, -4.29, 2.95, .63, seed % 2 ? 'MAKER SOUQ' : 'SKILLS STUDIO', 'PEOPLE · CRAFT · FUTURE');
  for (const side of [-1, 1]) {
    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(.2), new THREE.MeshBasicMaterial({ color: '#ffdb9b' }));
    lantern.position.set(side * 5.12, 3.5, -2.2); g.add(lantern);
    const light = new THREE.PointLight('#e7ac62', 2.2, 8, 2); light.position.copy(lantern.position); g.add(light);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(.42, .3, .48, 10), mat('#a95f48')); pot.position.set(side * 5.2, .24, 4.6); g.add(pot);
    const shrub = new THREE.Mesh(new THREE.IcosahedronGeometry(.62, 1), mat(side < 0 ? '#628650' : '#8b9d59')); shrub.position.set(side * 5.2, .8, 4.6); shrub.scale.y = 1.3; g.add(shrub);
  }
  for (const side of [-1, 1]) {
    box(g, side * 5.2, .1, 0, .8, .2, 8, gold);
  }
  return g;
}

function addGlowRing(parent, x, z, color) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.8, .055, 10, 64), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .8 }));
  ring.rotation.x = Math.PI / 2; ring.position.set(x, .17, z); parent.add(ring);
  const pillar = new THREE.Mesh(new THREE.OctahedronGeometry(.27), new THREE.MeshBasicMaterial({ color })); pillar.position.set(x, 4.9, z); parent.add(pillar);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(.42, .035, 8, 28), new THREE.MeshBasicMaterial({ color: '#fff1d4' })); halo.position.copy(pillar.position); parent.add(halo);
  return { ring, pillar, halo };
}

function buildWorld(scene) {
  const white = mat('#f4ecda'), plaster = mat('#ded2bb'), blue = mat('#21566a'), cobalt = mat('#317d91'), red = mat('#d93d39'), sand = mat('#c5a579'), olive = mat('#728b52'), green = mat('#548153'), gold = mat('#d6a65d', .45, .28), dark = mat('#263a3c', .42, .18), glass = new THREE.MeshPhysicalMaterial({ color: '#a6d8d0', roughness: .17, metalness: .08, transmission: .26, transparent: true, opacity: .56 });
  const group = new THREE.Group(), colliders = []; scene.add(group);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(260, 280, 72, 72), makeZelligeMaterial());
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, -.05, -43); floor.receiveShadow = true; group.add(floor);
  const pathMaterial = makeZelligeMaterial(); pathMaterial.map.repeat.set(2.2, 25); pathMaterial.color.set('#f8f0df');
  const path = new THREE.Mesh(new THREE.PlaneGeometry(12.6, 142), pathMaterial); path.rotation.x = -Math.PI / 2; path.position.set(0, .012, -47); path.receiveShadow = true; group.add(path);
  for (const side of [-1, 1]) {
    const border = new THREE.Mesh(new THREE.PlaneGeometry(.58, 141), mat('#23586a', .62, .12)); border.rotation.x = -Math.PI / 2; border.position.set(side * 5.8, .028, -47); group.add(border);
    const stitch = new THREE.Mesh(new THREE.PlaneGeometry(.11, 141), mat('#dfa95f', .56, .1, { emissive: '#614821', emissiveIntensity: .18 })); stitch.rotation.x = -Math.PI / 2; stitch.position.set(side * 5.47, .032, -47); group.add(stitch);
  }
  const lightPath = new THREE.Mesh(new THREE.PlaneGeometry(.2, 136), mat('#2e6c78', .5, .1, { emissive: '#1b5360', emissiveIntensity: .5 })); lightPath.rotation.x = -Math.PI / 2; lightPath.position.set(0, .042, -47); group.add(lightPath);
  for (let z = -13; z >= -121; z -= 13.5) {
    box(group, 0, .025, z, 12.6, .035, .13, mat('#c69e65', .75));
    for (const side of [-1, 1]) {
      const tile = new THREE.Mesh(new THREE.OctahedronGeometry(.24, 0), mat(side < 0 ? '#d33d39' : '#1d596b', .55, .08)); tile.scale.set(1, .2, 1); tile.position.set(side * 4.9, .08, z); group.add(tile);
    }
  }
  // Inlaid eight-point star paving at the arrival court.
  const mosaic = new THREE.Group(); mosaic.position.set(0, .4, 4.5); group.add(mosaic);
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, radius = i % 2 ? 3.4 : 6.4, tile = new THREE.Mesh(new THREE.BoxGeometry(1.06, .055, 1.06), i % 2 ? blue : red); tile.position.set(Math.cos(a) * radius, 0, Math.sin(a) * radius); tile.rotation.y = a; mosaic.add(tile); }
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, .12, 64), plaster); plaza.position.set(0, .31, 4.5); plaza.receiveShadow = true; group.add(plaza);
  for (let ring = 0; ring < 3; ring++) {
    const trim = new THREE.Mesh(new THREE.TorusGeometry(8.6 - ring * .62, .055, 8, 96), mat(ring === 1 ? '#d6483e' : '#2a6170', .52, .12)); trim.rotation.x = Math.PI / 2; trim.position.set(0, .39 + ring * .006, 4.5); group.add(trim);
  }
  // White and cobalt riad pavilion, open in the middle, with true lancet arches and patterned shutters.
  const riad = new THREE.Group(); riad.position.set(0, 0, 4.5); group.add(riad);
  box(riad, 0, .05, 0, 18, .22, 13, white); box(riad, -6.8, 0, -5.8, 4.2, 3.55, .38, white); box(riad, 6.8, 0, -5.8, 4.2, 3.55, .38, white);
  box(riad, -8.75, 0, 0, .4, 3.55, 11.6, white); box(riad, 8.75, 0, 0, .4, 3.55, 11.6, white);
  box(riad, -5.55, 0, 5.75, 5.2, 3.2, .42, white); box(riad, 5.55, 0, 5.75, 5.2, 3.2, .42, white);
  for (const x of [-2.82, 2.82]) { cylinder(riad, x, 0, 5.75, .22, .3, 3.35, blue, 16); }
  makeArch(riad, 0, 5.82, 5.2, 3.55, .34, blue);
  // Side arches, shade screens, a blue door and ornamental lintels.
  for (const side of [-1, 1]) {
    for (let z = -3.7; z <= 3.8; z += 3.7) { makeArch(riad, side * 8.72, z, 2.4, 3.05, .19, cobalt); }
    for (let z = -4.7; z <= 4.8; z += 1.05) box(riad, side * 8.49, 2.55, z, .07, 1.65, .09, blue);
  }
  box(riad, 0, .15, -6.04, 18,.14,.62,blue);box(riad,0,3.47,-6.04,18,.12,.62,blue);box(riad,0,3.55,-.2,18,.14,13,blue);
  for (let x=-8;x<=8;x+=1){box(riad,x,3.67,0,.07,.24,12.8,plaster)}
  const door = box(riad, 0, .05, 5.98, 1.85, 2.5, .12, blue); door.material = mat('#174454');
  for (let i=0;i<6;i++){box(riad,-.74+i*.3,.34,6.06,.07,1.92,.045,gold)}
  box(riad,0,2.63,6.06,1.9,.1,.06,red);addSign(group,0,3.48,11.04,7.2,1.5,'AHLA BIKOM','Welcome to the future');
  // Courtyard fountain, tile rim, citrus garden and hanging brass lanterns.
  const fountain=new THREE.Mesh(new THREE.CylinderGeometry(2.25,2.5,.42,48),blue);fountain.position.set(0,.24,2.1);fountain.castShadow=true;riad.add(fountain);
  const water=new THREE.Mesh(new THREE.CircleGeometry(2.08,48),new THREE.MeshPhysicalMaterial({color:'#57b9b6',roughness:.14,metalness:.18,transparent:true,opacity:.9}));water.rotation.x=-Math.PI/2;water.position.set(0,.47,2.1);riad.add(water);
  cylinder(riad,0,.48,2.1,.3,.42,2.3,white,12);const jet=new THREE.Mesh(new THREE.ConeGeometry(.19,.65,8),new THREE.MeshBasicMaterial({color:'#a6eef0'}));jet.position.set(0,1.8,2.1);riad.add(jet);
  for(let i=0;i<4;i++){const x=i%2?-6:6,z=i<2?-3.5:3.8;addPalm(group,x,z,.72)}
  for(const [x,z] of [[-7,-4],[7,-4],[-7,4],[7,4]]){const glow=new THREE.PointLight('#edb66b',8,10,2);glow.position.set(x,3.1,z);group.add(glow);box(group,x,2.8,z,.26,.42,.26,gold)}
  // Medina side streets establish a recognizable Tunis/Sidi Bou Said silhouette.
  const façades=[white,plaster,mat('#ede6d5'),mat('#d5c9b5')];
  for(const side of [-1,1])for(let i=0;i<10;i++){
    const z=3-i*4.6,x=side*(14+(i%3)*2.2),w=5+(i%2)*1.2,h=4.1+(i%4)*.38,d=4.2+(i%2)*.5,fac=façades[i%façades.length];
    const frontZ=z+d/2+.06;
    const sideStreet=i===3||i===7;
    if(sideStreet){
      const postWidth=.72,clearHeight=3.35;
      for(const edge of [-1,1]){
        const postX=x+edge*(w/2-postWidth/2);
        box(group,postX,0,z,postWidth,clearHeight,d,cobalt);
        box(group,postX,1.1,z+side*.12,.13,1.95,d+.08,gold);
        colliders.push({x:postX,z,halfWidth:postWidth/2,halfDepth:d/2});
      }
      box(group,x,3.3,z,w,.28,d,blue);box(group,x,3.52,z,w,.08,d,red);
      box(group,x,3.6,z,w,h-3.6,d,fac);box(group,x,h,z,w,.2,d,blue);
      const lintelGlow=mat('#49cbd2',.35,.12,{emissive:'#147c89',emissiveIntensity:.8});
      box(group,x,3.08,frontZ+.08,w-.85,.07,.08,lintelGlow);
    }else{
      colliders.push({x,z,halfWidth:w/2,halfDepth:d/2});
      box(group,x,0,z,w,h,d,fac);box(group,x,h,z,w,.2,d,blue);
    }
    box(group,x,0,frontZ,1.14,2.18,.14,blue);
    makeArch(group,x,frontZ+.13,1.66,2.48,.13,cobalt);
    for(let stripe=0;stripe<5;stripe++)box(group,x-.42+stripe*.21,.24,frontZ+.22,.045,1.78,.035,gold);
    box(group,x,2.47,frontZ+.17,1.8,.1,.13,gold);
    for(let q=-1;q<=1;q+=2){
      const wx=x+q*1.48;
      box(group,wx,1.62,frontZ+.035,.84,1.08,.12,blue);
      const frame=makeArch(group,wx,frontZ+.15,1.12,1.46,.075,gold);frame.position.y=1.47;
      for(let bar=-1;bar<=1;bar++)box(group,wx+bar*.2,1.78,frontZ+.23,.035,.74,.035,gold);
      box(group,wx,2.65,frontZ+.24,1.28,.075,.42,gold,.08*side);
      box(group,wx,1.51,frontZ+.24,1.08,.075,.38,gold,.08*side);
      for(let post=-2;post<=2;post++)cylinder(group,wx+post*.25,2.73,frontZ+.4,.028,.035,.55,gold,6);
    }
    for(let b=-.48;b<=.49;b+=.16)box(group,x+b,1.18,frontZ+.19,.035,1.45,.04,gold);
    box(group,x,3.75,frontZ+.5,2.65,.13,1.05,blue,.08*side);
    for(let k=-1;k<=1;k++)cylinder(group,x+k*1.02,0,z+d/2+.62,.055,.065,2.45,gold,8);
    const lantern=new THREE.Mesh(new THREE.OctahedronGeometry(.15),new THREE.MeshBasicMaterial({color:'#ffe1a6'}));lantern.position.set(x,3.25,frontZ+.48);group.add(lantern);
  }
  // Set dressing along the promenade: benches, mosaic planters, engraved lamps and palms.
  for(let z=9;z>=-75;z-=14){for(const side of [-1,1]){const x=side*6.1;cylinder(group,x,0,z,.095,.15,4.6,blue,10);box(group,x,4.35,z,.78,.49,.78,dark);const bulb=new THREE.Mesh(new THREE.SphereGeometry(.16,10,8),new THREE.MeshBasicMaterial({color:'#ffe0a2'}));bulb.position.set(x,4.35,z);group.add(bulb);const light=new THREE.PointLight('#f2ba6b',1.4,11,2);light.position.set(x,4.1,z);group.add(light);}}
  for(let i=0;i<8;i++){const z=8-i*10;for(const side of [-1,1]){const x=side*(9.1+(i%2)*.5);const pot=new THREE.Mesh(new THREE.CylinderGeometry(.62,.42,.62,8),mat(i%2?'#ad6247':'#9b674c'));pot.position.set(x,.31,z);group.add(pot);const shrub=new THREE.Mesh(new THREE.IcosahedronGeometry(.75,1),i%2?green:olive);shrub.position.set(x,1.12,z);shrub.scale.y=.82;shrub.castShadow=true;group.add(shrub)}}
  // Give the medina promenade the scale of a public place: six open market
  // stalls, each with a small group browsing, selling, and comparing work.
  // The stalls and crowds stay on the outer paving so the central route stays clear.
  const crowdShared = {
    body: new THREE.CapsuleGeometry(.2, .45, 3, 6), head: new THREE.SphereGeometry(.145, 9, 7), hair: new THREE.SphereGeometry(.154, 9, 6, 0, Math.PI * 2, 0, Math.PI * .58),
    arm: new THREE.CylinderGeometry(.05, .067, .4, 6), leg: new THREE.CylinderGeometry(.07, .085, .43, 6), bags: new THREE.BoxGeometry(.28,.34,.14),
    outfits: ['#d64f46','#177c91','#dca95d','#4f846a','#d8c4a1','#456f8b','#a75a42','#7b7394'].map(color=>mat(color,.78)),
    skins: ['#bc7658','#dfa77b','#865743','#edc49c'].map(color=>mat(color)),
    hairMats: ['#252a2d','#34271f','#523a2b','#181f25'].map(color=>mat(color)),
    wraps: ['#f0dfc1','#d84a42','#1d6278','#dfb35d'].map(color=>mat(color)),
    trousers: mat('#33444a'), leather: mat('#72513a'),
  };
  const crowd=[];
  const marketStops=[[12.7,-14,0],[-12.7,-32,1],[12.7,-49,2],[-12.7,-67,3],[12.7,-85,4],[-12.7,-103,5]];
  marketStops.forEach(([x,z,i])=>{
    const side=Math.sign(x);addSouqStall(group,x,z,side,i,blue,cobalt,red,gold);
    colliders.push({x,z,halfWidth:2.8,halfDepth:2.4});
    crowd.push(...makeStreetCrowd(group,x,z,6,i,crowdShared));
  });
  // Add visible pedestrian knots right along both curbs. At the entrance the
  // crowd reads immediately, then repeats in smaller groups down the route.
  // A narrow cross-street spread preserves a generous clear lane for visitors.
  [-18,-33,-48,-63,-78,-93,-108].forEach((z,row)=>[-1,1].forEach(side=>{
    crowd.push(...makeStreetCrowd(group,side*5,z,row<2?4:3,12+row*2+(side>0?1:0),crowdShared,.82,.15));
  }));
  // A busy open learning circle ties the market street to the work story.
  crowd.push(...makeStreetCrowd(group,0,-31,8,9,crowdShared,1.42));
  // Build an inhabited skyline on both sides of the central promenade. The
  // stepped roofs, domes, blue screens and small public signs keep the route
  // visually connected to its Tunisian work districts instead of fading into
  // empty terrain between gateways.
  const skylineMaterials = { plaster, blue, cobalt, gold, red };
  for (let row = 0; row < 3; row++) {
    const z = -34 - row * 28;
    for (const side of [-1, 1]) {
      const offset = row % 2 ? 25.5 : 21.5;
      addMedinaLandmark(group, side * offset, z, row === 1 ? .84 : .78, skylineMaterials, row + (side > 0 ? 1 : 0));
    }
  }
  // A sequence of monumental, illuminated zellige gateways makes the promenade feel like an inhabited city.
  const gates = [
    makeExpoGate(group, -18, 'TUNIS · 2050', 'LEARN · MAKE · SHARE', blue, cobalt, gold, red),
    makeExpoGate(group, -52, 'SKILLS FOR THE FUTURE', 'PRACTICE · MENTOR · GROW', blue, cobalt, gold, red),
    makeExpoGate(group, -88, 'THE BLUE COMMONS', 'RESEARCH · REPAIR · RETURN', blue, cobalt, gold, red),
  ];
  for(const z of [-18,-52,-88])for(const side of [-1,1])colliders.push({x:side*6.4,z,halfWidth:.52,halfDepth:.55});
  addCommunityPavilion(group, -25.5, -42, 'SKILL EXCHANGE', 'Learn · practice · share', '#55b9b3');
  addCommunityPavilion(group, 25.5, -73, 'MAKER SOUQ', 'Ideas · craft · collaboration', '#dca960');
  addCommunityPavilion(group, -25.5, -101, 'COMMONS STUDIO', 'Research · community · care', '#64aec0');

  const workers = [], robots = [];
  const learningCircle = new THREE.Group(); learningCircle.position.set(0, 0, -31); group.add(learningCircle);
  cylinder(learningCircle, 0, .02, 0, 5.5, 5.5, .2, plaster, 48);
  const gatheringRim = new THREE.Mesh(new THREE.TorusGeometry(5.1, .09, 8, 64), mat('#23596b', .5, .18)); gatheringRim.rotation.x = Math.PI / 2; gatheringRim.position.y = .15; learningCircle.add(gatheringRim);
  const makerTable = box(learningCircle, 0, .78, 0, 3.4, .22, 2.5, dark);
  box(learningCircle, 0, 1.02, 0, 3.05, .06, 2.15, mat('#48aeb0', .24, .24, { emissive: '#1b7c80', emissiveIntensity: .65 }));
  for (const [x, z] of [[-1.2,-.8],[1.2,-.8],[-1.2,.8],[1.2,.8]]) cylinder(learningCircle, x, .12, z, .07, .08, .66, gold, 8);
  const demoHolo = new THREE.Mesh(new THREE.IcosahedronGeometry(.82, 2), new THREE.MeshStandardMaterial({ color: '#8ce2d5', wireframe: true, emissive: '#177c77', emissiveIntensity: 1.6 })); demoHolo.position.set(0, 2.25, -.05); learningCircle.add(demoHolo);
  const demoOrbit = new THREE.Mesh(new THREE.TorusGeometry(1.35, .045, 8, 56), mat('#e7b866', .38, .24, { emissive: '#704b18', emissiveIntensity: .45 })); demoOrbit.position.copy(demoHolo.position); demoOrbit.rotation.set(.8, .2, .2); learningCircle.add(demoOrbit);
  for (const [x, z, shirt, facing] of [[-3,-1.8,'#c56f50',.7],[3,-1.8,'#4b8290',-.7],[-3,1.8,'#d6ad65',2.4],[3,1.8,'#628866',-2.4]]) workers.push(makeWorker(learningCircle, x, z, shirt, 'maker', facing));
  robots.push(makeTaskRobot(learningCircle, 4.45, 0, '#68b9b3'));
  addSign(learningCircle, 0, 5.15, -3.1, 7.1, 1.12, 'OPEN LEARNING COMMONS', 'AI COPILOTS · HUMAN-LED TEAMS');
  // Human + AI Atelier — craft hall, shade canopy, workbenches and glowing shared design table.
  const a=districts[0];const atelier=new THREE.Group();atelier.position.set(a.x,0,a.z);group.add(atelier);
  box(atelier,0,.08,0,25,.22,18,plaster);box(atelier,-8,0,-6,8.3,5.8,.4,white);box(atelier,8,0,-6,8.3,5.8,.4,white);box(atelier,-12,0,0,.38,4.8,11,white);box(atelier,12,0,0,.38,4.8,11,white);
  box(atelier,0,5.5,-6,25,.3,.7,blue);box(atelier,0,5.48,0,25,.2,18,blue);
  for(let x=-10;x<=10;x+=2){box(atelier,x,1.15,-5.73,.08,3.7,.08,blue);box(atelier,x,1.15,5.72,.08,3.7,.08,blue)}
  for(let x=-9;x<=9;x+=3){box(atelier,x,.85,0,2.45,.16,1.3,dark);box(atelier,x,1.15,-.7,1.9,.72,.07,blue);box(atelier,x,1.18,-.76,1.64,.52,.025,mat('#113644',.25,.2,{emissive:'#137680',emissiveIntensity:.55}));for(let leg of [-.88,.88])cylinder(atelier,x+leg,.12,0,.065,.08,.72,blue,8)}
  const holo=new THREE.Mesh(new THREE.IcosahedronGeometry(1.38,2),new THREE.MeshStandardMaterial({color:'#51d4c7',wireframe:true,emissive:'#11837c',emissiveIntensity:1.7}));holo.position.set(0,2.1,0);atelier.add(holo);
  for(let i=0;i<3;i++){const orbit=new THREE.Mesh(new THREE.TorusGeometry(1.85+i*.33,.035,8,80),mat(i===1?'#df5449':'#e9bc77',.4,.1,{emissive:i===1?'#742723':'#61491d',emissiveIntensity:.5}));orbit.position.set(0,2.1,0);orbit.rotation.set(.5+i*.45,.2+i*.42,.35);atelier.add(orbit)}
  for(let side of [-1,1])for(let i=0;i<5;i++){const x=side*(7+i%2),z=-3.8+i*1.85;box(atelier,x,.8,z,1.65,.12,1,blue);cylinder(atelier,x,.05,z,.15,.18,.7,gold,8)}
  for(let i=0;i<5;i++){const z=-3.5+i*1.7;const worker=makeWorker(group,a.x-3+(i%2)*6,a.z+z,['#bd674b','#467887','#c49c60','#62836b','#4d7186'][i],'maker',Math.PI);worker.group.userData.phase=i*1.1;workers.push(worker)}
  // Small service robots take the repeatable movement and sorting tasks around the human design floor.
  robots.push(makeTaskRobot(atelier,-5,2.7),makeTaskRobot(atelier,5,-2.8,'#65bdb0'));
  addSign(group,a.x,5.1,a.z-6.24,10,1.55,'THE HUMAN + AI ATELIER','AI copilots · people create, decide, connect');
  // Human-scale woven canopies, satellite nodes and rooftops tie old craft to new tools.
  for(const side of [-1,1]){for(let i=0;i<4;i++){const x=side*(4+i*2.4),post=cylinder(atelier,x,0,5.2,.055,.07,3.5,gold,8);box(atelier,x,3.48,5.2,2.4,.09,1.2,mat(i%2?'#ca654d':'#2c7080',.7));} }
  // Living Sunfield — dunes, solar glass, irrigation, shade, wind and thriving crop beds.
  const s=districts[1];const sunfield=new THREE.Group();sunfield.position.set(s.x,0,s.z);group.add(sunfield);box(sunfield,0,.06,0,31,.2,22,sand);
  for(let row=0;row<5;row++)for(let col=0;col<6;col++){const x=-12+col*4.5,z=-8+row*3.8;const panel=new THREE.Mesh(new THREE.BoxGeometry(3.5,.13,2.25),mat('#10465e',.24,.45,{emissive:'#0e3850',emissiveIntensity:.45}));panel.position.set(x,1.1,z);panel.rotation.x=-.23;panel.castShadow=true;sunfield.add(panel);box(sunfield,x, .04,z, .085,1.05,.085,gold);box(sunfield,x, .04,z+1.55,.085,1.05,.085,gold);for(let q=-1;q<=1;q++){const line=new THREE.Mesh(new THREE.BoxGeometry(.035,.012,2.05),mat('#59aec0',.24,.25,{emissive:'#176879',emissiveIntensity:.4}));line.position.set(x+q*1.03,1.19,z);line.rotation.x=-.23;sunfield.add(line)}}
  for(let i=0;i<3;i++){const x=-12+i*12;cylinder(sunfield,x,0,-11,.1,.16,5.2,white,10);const rotor=new THREE.Group();rotor.position.set(x,5.15,-11);sunfield.add(rotor);for(let j=0;j<3;j++){const arm=new THREE.Group();arm.rotation.z=j*Math.PI*2/3;rotor.add(arm);const blade=new THREE.Mesh(new THREE.BoxGeometry(.17,3.2,.12),white);blade.position.y=1.65;blade.castShadow=true;arm.add(blade)}rotor.userData.spin=i;}
  const rotors=sunfield.children.filter(c=>c.userData.spin!==undefined);
  // Research conservatory: curved glass, shade panels and whitewashed Omani/Tunisian pergola cues.
  const greenhouse=new THREE.Group();greenhouse.position.set(-16,0,8);sunfield.add(greenhouse);for(let x=-5;x<=5;x+=2.5)cylinder(greenhouse,x,0,0,.08,.1,3.4,blue,8);
  for(let i=0;i<7;i++){const hoop=new THREE.Mesh(new THREE.TorusGeometry(5,.055,6,40,Math.PI),blue);hoop.rotation.z=Math.PI;hoop.position.set(-5+i*1.65,3.25,0);greenhouse.add(hoop)}
  const glassWall=new THREE.Mesh(new THREE.BoxGeometry(11,.14,9),glass);glassWall.position.set(0,1.65,0);greenhouse.add(glassWall);
  for(let row=0;row<5;row++){box(sunfield,-16,.08,5+row*1.3,10,.12,.65,mat(row%2?'#60774a':'#819a54'));for(let j=0;j<8;j++){const sprout=new THREE.Mesh(new THREE.ConeGeometry(.16,.65+(j%3)*.12,5),j%2?green:olive);sprout.position.set(-20+j*1.1,.45,5+row*1.3);sunfield.add(sprout)}}
  box(sunfield,17,0,0,7,4,7,white);box(sunfield,17,4,0,7,.22,7,blue);for(let i=0;i<4;i++)box(sunfield,17,1.4,-3.58+i*.19,.13,2.1,.08,cobalt);
  for(let i=0;i<6;i++){const x=-13+i*5.2;const strip=box(sunfield,x,0,10,1.15,.45,3,green);for(let q=0;q<4;q++){const fruit=new THREE.Mesh(new THREE.SphereGeometry(.18,8,7),mat(q%2?'#dca250':'#829850'));fruit.position.set(x-.35+(q%2)*.65,.75,10+(q%3)*.3);sunfield.add(fruit)}}
  addPalm(group,s.x-19,s.z+12,1.3);addPalm(group,s.x+19,s.z+12,1.2);addPalm(group,s.x-19,s.z-12,1.12);addPalm(group,s.x+20,s.z-5,.95);
  const solarWorkers=[];for(let i=0;i<7;i++){const w=makeWorker(group,s.x-13+(i%4)*7,s.z+((i%2)?8:-6),['#466f78','#c16a49','#6d8651','#b58e55','#527b91','#b2664e','#54836b'][i],'solar',Math.PI*.68);solarWorkers.push(w)}
  for(let i=0;i<8;i++){const waterpipe=box(sunfield,-15+i*4.3,.12,11.8,.1,.36,11,blue);waterpipe.material=mat('#348892',.4,.15,{emissive:'#16454a',emissiveIntensity:.25})}
  addSign(group,s.x,5.15,s.z-11.4,11,1.55,'THE LIVING SUNFIELD','Clean power · shared harvest');
  // Blue Commons on the Mediterranean: broad sea, coastal gardens and an elegant marine lab.
  const c=districts[2];const coast=new THREE.Group();coast.position.set(c.x,0,c.z);group.add(coast);
  const seaMat=new THREE.MeshStandardMaterial({color:'#3f9697',roughness:.2,metalness:.25,transparent:true,opacity:.92,emissive:'#155355',emissiveIntensity:.14});const sea=new THREE.Mesh(new THREE.PlaneGeometry(130,48,80,35),seaMat);sea.rotation.x=-Math.PI/2;sea.position.set(0,.05,17);coast.add(sea);
  const shore=new THREE.Mesh(new THREE.PlaneGeometry(92,22),mat('#dcc390'));shore.rotation.x=-Math.PI/2;shore.position.set(0,.035,4);coast.add(shore);
  const lab=new THREE.Group();lab.position.set(0,0,-3);coast.add(lab);box(lab,0,.08,0,25,.22,18,plaster);
  box(lab,-2,0,-7,16,5.5,.4,white);box(lab,10,0,-7,.4,4,8,white);box(lab,-12,0,1,.4,3.5,10,blue);box(lab,12,0,1,.4,3.5,10,blue);
  for(let i=-5;i<=5;i+=2.5){cylinder(lab,i,0,-4,.18,.23,4.6,blue,12);cylinder(lab,i,0,4,.18,.23,3.7,blue,12)}
  for(let i=0;i<6;i++){const windowPane=new THREE.Mesh(new THREE.PlaneGeometry(2,2.2),glass);windowPane.position.set(-10+i*3.25,2.65,-6.77);lab.add(windowPane);box(lab,-10+i*3.25,1.53,-6.79,2.05,.08,.09,blue);box(lab,-10+i*3.25,3.77,-6.79,2.05,.08,.09,blue)}
  box(lab,0,5.55,-7,26,.22,18,blue);for(let x=-11;x<=11;x+=2.2)box(lab,x,5.68,-7,.05,.2,17,white);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(3.35,32,18,0,Math.PI*2,0,Math.PI/2),new THREE.MeshPhysicalMaterial({color:'#8ad1ca',roughness:.18,metalness:.12,transparent:true,opacity:.44,side:THREE.DoubleSide}));dome.position.set(8,0,2);lab.add(dome);for(let i=0;i<8;i++){const a=i*Math.PI/4;box(lab,8+Math.cos(a)*3.2,0,2+Math.sin(a)*3.2,.08,3.2,.08,gold)}
  for(let i=0;i<6;i++){const x=-10+i*4;const pod=new THREE.Mesh(new THREE.IcosahedronGeometry(.85,1),mat(i%2?'#56aeb0':'#d3ad65',.3,.2,{emissive:'#135153',emissiveIntensity:.35}));pod.position.set(x,.9,1.5);lab.add(pod);cylinder(lab,x,0,1.5,.7,.8,.17,blue,12)}
  addSign(group,0,5.1,c.z-10.24,11,1.5,'BLUE COMMONS LAB','Research · repair · return');
  for(let i=0;i<3;i++){const x=-12+i*12;addPalm(group,x,8+i%2*2,.9)}
  // Sea grasses, dunes and restorative mangroves populate the waterline.
  for(let i=0;i<38;i++){const x=-22+(i*7.31)%44,z=8+(i%5)*2.2;const reed=new THREE.Mesh(new THREE.ConeGeometry(.09,.8+(i%4)*.2,5),i%2?green:olive);reed.position.set(x,.43,z);reed.rotation.z=Math.sin(i*2)*.2;group.add(reed)}
  const boat=new THREE.Group();boat.position.set(15,.4,18);coast.add(boat);const hull=new THREE.Mesh(new THREE.CapsuleGeometry(.62,4.2,5,12),blue);hull.rotation.x=Math.PI/2;hull.scale.set(1,.6,.8);boat.add(hull);box(boat,0,.85,0,1.7,1.2,1.45,white);box(boat,0,1.48,0,1.22,.08,1.2,blue);
  const labWorkers=[];for(let i=0;i<6;i++){const w=makeWorker(group,c.x-9+(i%3)*8,c.z+((i%2)?-1:6),['#4a8894','#be654f','#c19c5b','#537c6c','#4a6f8e','#a9644d'][i],'lab',Math.PI);labWorkers.push(w)}
  // Shoreline repair quay: robotic sorting feeds a human-led repair and reuse bench.
  const quay=new THREE.Group();quay.position.set(17,0,-89);group.add(quay);box(quay,0,.06,0,10,.18,6,plaster);
  for(let i=0;i<3;i++){const bin=box(quay,-3.2+i*3.2,.2,-1.2,2.5,1.15,1.8,mat(['#317b7d','#b94b42','#d4a45c'][i],.48,.12));box(quay,-3.2+i*3.2,1.38,-1.2,2.18,.08,1.5,blue);for(let q=-1;q<=1;q++)box(quay,-3.2+i*3.2+q*.38,.72,-.24,.12,.75,.08,gold)}
  box(quay,0,.2,2,4.5,1.8,.8,blue);box(quay,0,2.08,2,4.1,.08,.55,gold);
  robots.push(makeTaskRobot(group,15,-89,'#60c2bb'));addSign(group,17,3.6,-92.2,8,1.15,'REPAIR + REUSE QUAY','SORT · INSPECT · REPAIR');
  // A working promenade needs people between the landmarks as well as inside
  // them: pairs compare ideas, apprentices carry prototypes, and stewards
  // guide visitors toward the next district. Keep the center lane clear.
  const promenadePeople = [
    [-10,-13,'#c66c52','maker',.55],[-12,-16,'#558895','lab',-.45],[10,-20,'#6f8a57','solar',2.7],
    [-10,-43,'#b99057','maker',.7],[11,-47,'#4b8190','lab',-2.8],[-12,-52,'#bd6a50','maker',.4],[10,-57,'#6b8a5b','solar',3.2],
    [-11,-66,'#4e8390','lab',.65],[12,-71,'#d0a354','maker',-2.9],[-10,-78,'#c56d50','maker',.2],[11,-83,'#68865a','solar',2.8],
    [-12,-91,'#4e7c8c','lab',.4],[10,-96,'#bd7957','maker',-2.7],[-10,-104,'#6c895b','solar',.7],[12,-109,'#c39a56','maker',-3.1],
  ];
  promenadePeople.forEach(([x,z,shirt,role,facing],i)=>{
    const worker=makeWorker(group,x,z,shirt,role,facing);
    worker.phase=i*1.27; worker.group.userData.activity=i%3===0?'walking':i%3===1?'talking':'working';
    workers.push(worker);
  });
  const missionBeacons=[];
  const storyNpcs = [
    { id: 'nour', name: 'Nour', role: 'CRAFT ENGINEER', x: -35, z: -22, shirt: '#bd684e', visualRole: 'maker', facing: .3, missionStep: 0, line: 'Our AI copilot compares salt-safe shells and models how they wear. I use that evidence alongside craft knowledge and reef safety to choose what we prototype.' },
    { id: 'sami', name: 'Sami', role: 'APPRENTICE MENTOR', x: 0, z: -26.5, shirt: '#c39b5d', visualRole: 'maker', facing: Math.PI, missionStep: 1, line: 'The learning circle lets new workers practice with an AI coach that offers hints. I mentor them through the tricky moments and check that the skill is safe to use on the job.' },
    { id: 'yassine', name: 'Yassine', role: 'WATER STEWARD', x: 32, z: -54, shirt: '#568776', visualRole: 'solar', facing: 2.8, missionStep: 2, line: 'We sent service robots to repeat salinity and irrigation checks. AI flagged a water anomaly. I checked it with growers and the coastal team; now we choose where the clean water goes.' },
    { id: 'fares', name: 'Fares', role: 'SOLAR TECHNICIAN', x: 26, z: -62, shirt: '#477f8e', visualRole: 'solar', facing: 1.3, missionStep: 3, line: 'The solar array and crop sensors give us a live view of supply and demand. The forecast helps, but growers and stewards decide how to share scarce water fairly.' },
    { id: 'leila', name: 'Leila', role: 'MARINE RESEARCHER', x: -2, z: -102, shirt: '#478991', visualRole: 'lab', facing: 0, missionStep: 4, line: 'The buoy, rover, and AI map turned thousands of readings into a pattern. Researchers, fishers, and residents interpreted the evidence together and shaped a restoration plan.' },
    { id: 'amel', name: 'Amel', role: 'CIRCULARITY LEAD', x: 21, z: -87, shirt: '#b87350', visualRole: 'lab', facing: -1.2, missionStep: 5, line: 'The sorting robot separates common materials and flags uncertain pieces. Our repair team identifies what can be fixed, reused, or redesigned instead of sending it to waste.' },
  ].map(person => {
    const worker = makeWorker(group, person.x, person.z, person.shirt, person.visualRole, person.facing);
    workers.push(worker);
    const beacon=new THREE.Group();beacon.position.set(person.x,0,person.z);group.add(beacon);
    const beam=new THREE.Mesh(new THREE.CylinderGeometry(.055,.34,2.7,10,1,true),new THREE.MeshBasicMaterial({color:'#65edf0',transparent:true,opacity:.23,depthWrite:false}));beam.position.y=3.05;beacon.add(beam);
    const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.48,0),new THREE.MeshBasicMaterial({color:'#f1c36f'}));gem.position.y=4.75;beacon.add(gem);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.72,.075,8,32),new THREE.MeshBasicMaterial({color:'#e74943'}));ring.rotation.x=Math.PI/2;ring.position.y=4.7;beacon.add(ring);
    const labelMap=makeLabelTexture(person.name,'NEXT STORY STOP').map;
    const label=new THREE.Sprite(new THREE.SpriteMaterial({map:labelMap,transparent:true,depthTest:false}));label.scale.set(4.5,1.05,1);label.position.y=5.8;label.renderOrder=10;beacon.add(label);
    missionBeacons.push({beacon,gem,ring,beam});
    return { ...person, worker };
  });
  // Seeded silhouettes along the open horizon and drifting research drones overhead.
  // Rounded, faceted Atlas foothills keep the horizon rooted in Tunisia rather than a pyramid silhouette.
  for(let i=0;i<7;i++){const x=-104+i*29,h=19+(i*13%19),width=16+(i%3)*5,m=new THREE.Mesh(new THREE.IcosahedronGeometry(1,2),mat(i%2?'#786d5b':'#66726b'));m.position.set(x,h/2-1.7,-151-(i%4)*14);m.scale.set(width,h/2+1.7,width*.78);m.rotation.y=i*.52;group.add(m)}
  const drones=[];for(let i=0;i<7;i++){const g=new THREE.Group();g.position.set(-18+i*6,6+(i%3)*.9,-10-i*13);group.add(g);const core=new THREE.Mesh(new THREE.OctahedronGeometry(.29),mat(i%2?'#e7b65e':'#58c7bb',.3,.2,{emissive:i%2?'#794b19':'#155d59',emissiveIntensity:.8}));g.add(core);for(let q=0;q<4;q++){const orbit=new THREE.Mesh(new THREE.TorusGeometry(.18,.024,5,16),gold);orbit.position.set(Math.cos(q*Math.PI/2)*.56,0,Math.sin(q*Math.PI/2)*.56);g.add(orbit)}drones.push({group:g,phase:i*1.4});}
  // Glowing portals mark the entrances to all three districts.
  const portals=districts.map(d=>addGlowRing(group,d.x,d.z+11,d.color));
  const guideDrone = makeCompanionDrone(group);
  const actors=[];
  // The vista is framed as a walkable diorama: layered dunes instead of isolated cone props.
  for(const side of [-1,1]){const rows=52,cols=24,positions=[],colors=[],indices=[];for(let r=0;r<=rows;r++){const v=r/rows,z=24-v*180;for(let q=0;q<=cols;q++){const u=q/cols,distance=u*88,x=side*(58+distance);let y=.3+Math.max(0,Math.sin(distance*.07+side)*2.4+Math.sin(distance*.18-v*7)*1.5+Math.cos(v*18+side)*.9)*1.7;y+=Math.sin(distance*.035+v*20)*.45;positions.push(x,y,z);const col=new THREE.Color('#71614a').lerp(new THREE.Color('#b99b6d'),THREE.MathUtils.smoothstep(y,1,9));colors.push(col.r,col.g,col.b);}}const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));const idx=[],stride=cols+1;for(let r=0;r<rows;r++)for(let q=0;q<cols;q++){const i=r*stride+q;if(side>0)idx.push(i,i+1,i+stride,i+1,i+stride+1,i+stride);else idx.push(i,i+stride,i+1,i+1,i+stride,i+stride+1)}geometry.setIndex(idx);geometry.computeVertexNormals();const ridge=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide}));ridge.receiveShadow=true;group.add(ridge);}
  // Solid boundaries for halls and equipment keep the player from cutting through walls.
  colliders.push(
    {x:-46,z:-24,halfWidth:.45,halfDepth:5.7},{x:-22,z:-24,halfWidth:.45,halfDepth:5.7},
    {x:-34,z:-30,halfWidth:8.2,halfDepth:.45},
    {x:51,z:-55,halfWidth:3.6,halfDepth:3.6},
    {x:-2,z:-115,halfWidth:8,halfDepth:.45},{x:10,z:-112,halfWidth:.45,halfDepth:4},{x:-12,z:-104,halfWidth:.45,halfDepth:5},{x:12,z:-104,halfWidth:.45,halfDepth:5},
  );
  return { group, colliders, riad, holo, demoHolo, demoOrbit, gates, portals, drones, guideDrone, missionBeacons, storyNpcs, crowd, rotors, robots, workers: [...workers, ...solarWorkers, ...labWorkers], sea, boat, actors };
}

export default function World({ persona, view, onZoneChange, onToggleView, onNearbyNPC, onNPCInteract, onPositionChange, missionStep = 0, active }) {
  const canvasRef = useRef(null), controlsRef = useRef({ persona, view, onZoneChange });
  useEffect(() => { controlsRef.current = { persona, view, onZoneChange, onToggleView, onNearbyNPC, onNPCInteract, onPositionChange, missionStep }; }, [persona, view, onZoneChange, onToggleView, onNearbyNPC, onNPCInteract, onPositionChange, missionStep]);
  useEffect(() => {
    const canvas = canvasRef.current;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7)); renderer.setSize(innerWidth, innerHeight);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
    const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2('#d1b58d', .0038);
    const camera = new THREE.PerspectiveCamera(64, innerWidth / innerHeight, .1, 420); camera.position.set(0, 1.7, -8); camera.rotation.y = 0;
    scene.add(new THREE.HemisphereLight(0xe6f2e8, 0x69503b, 1.7));
    const sun = new THREE.DirectionalLight('#ffdbab', 3.25); sun.position.set(-38, 54, 24); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = -100; sun.shadow.camera.right = 100; sun.shadow.camera.top = 90; sun.shadow.camera.bottom = -110; sun.shadow.bias = -.0003; scene.add(sun);
    const fill = new THREE.DirectionalLight('#78bac6', .52); fill.position.set(45, 19, -60); scene.add(fill);
    const skyCanvas=document.createElement('canvas');skyCanvas.width=1024;skyCanvas.height=512;const skyCtx=skyCanvas.getContext('2d'),skyGradient=skyCtx.createLinearGradient(0,0,0,512);skyGradient.addColorStop(0,'#0c1a38');skyGradient.addColorStop(.25,'#23445e');skyGradient.addColorStop(.43,'#a74d3c');skyGradient.addColorStop(.56,'#ffb24f');skyGradient.addColorStop(.72,'#e6a964');skyGradient.addColorStop(1,'#383047');skyCtx.fillStyle=skyGradient;skyCtx.fillRect(0,0,1024,512);const sunGlow=skyCtx.createRadialGradient(735,338,3,735,338,190);sunGlow.addColorStop(0,'rgba(255,236,176,1)');sunGlow.addColorStop(.17,'rgba(255,158,68,.62)');sunGlow.addColorStop(1,'rgba(255,104,66,0)');skyCtx.fillStyle=sunGlow;skyCtx.fillRect(520,120,430,430);const skyTexture=new THREE.CanvasTexture(skyCanvas);skyTexture.colorSpace=THREE.SRGBColorSpace;scene.add(new THREE.Mesh(new THREE.SphereGeometry(300,48,28),new THREE.MeshBasicMaterial({map:skyTexture,side:THREE.BackSide,depthWrite:false,fog:false})));
    const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(7.5, 32, 24), new THREE.MeshBasicMaterial({ color: '#ffe0af' })); sunDisc.position.set(56, 24, -178); scene.add(sunDisc);
    const world = buildWorld(scene), player = { x: 0, z: -8, yaw: 0, pitch: 0, vx: 0, vz: 0, y: 0, vy: 0, grounded: true };
    const avatar = new THREE.Group(); scene.add(avatar);
    const coat = new THREE.Mesh(new THREE.CapsuleGeometry(.35, .7, 6, 12), mat('#d56c4f')); coat.position.y = .87; avatar.add(coat);
    const head = new THREE.Mesh(new THREE.SphereGeometry(.24, 18, 14), mat('#b87958')); head.position.y = 1.52; avatar.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(.245, 14, 10, 0, Math.PI*2, 0, Math.PI*.55), mat('#282d2b')); hair.position.y=1.58; avatar.add(hair);
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(.29,.075,8,28),mat('#e3b65f')); scarf.position.y=1.34; scarf.rotation.x=Math.PI/2; avatar.add(scarf);
    const pack = box(avatar,0,1.05,-.26,.46,.54,.28,mat('#244d57'));const legs=[],avatarArms=[];for(const side of [-1,1]){const leg=cylinder(avatar,side*.15,.02,0,.09,.13,.78,mat('#29434b'),10);legs.push(leg);const arm=cylinder(avatar,side*.34,.86,0,.08,.105,.72,mat('#d56c4f'),10);arm.rotation.z=side*.2;avatarArms.push(arm);}
    avatar.visible = false;
    const keys = new Set(); const nearbyNpcRef = { current: null }; let pointerLocked=false, touchMove={x:0,y:0}, lookPointer=null, joystickPointer=null, joystickOrigin=null;
    const onKeyDown=e=>{keys.add(e.code);if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();if(e.code==='KeyV'&&!e.repeat){controlsRef.current.onToggleView?.()}if(e.code==='Space'&&!e.repeat&&player.grounded){player.vy=6;player.grounded=false}if(e.code==='KeyE'&&nearbyNpcRef.current&&!e.repeat){document.exitPointerLock?.();controlsRef.current.onNPCInteract?.(nearbyNpcRef.current)}};
    const onKeyUp=e=>keys.delete(e.code); const onLock=()=>{pointerLocked=document.pointerLockElement===canvas};
    const onMouse=e=>{if(pointerLocked){player.yaw-=e.movementX*.0022;player.pitch=THREE.MathUtils.clamp(player.pitch-e.movementY*.0018,-.6,.6)}};
    const onCanvasClick=()=>{if(innerWidth>800)canvas.requestPointerLock?.()};
    window.addEventListener('keydown',onKeyDown);window.addEventListener('keyup',onKeyUp);document.addEventListener('pointerlockchange',onLock);document.addEventListener('mousemove',onMouse);canvas.addEventListener('click',onCanvasClick);
    const joystick=document.querySelector('.touch-stick'), lookArea=document.querySelector('.touch-look');
    const onJoyDown=e=>{joystickPointer=e.pointerId;joystickOrigin={x:e.clientX,y:e.clientY};joystick?.setPointerCapture(e.pointerId)};
    const onJoyMove=e=>{if(e.pointerId!==joystickPointer||!joystickOrigin)return;const dx=e.clientX-joystickOrigin.x,dy=e.clientY-joystickOrigin.y;touchMove={x:THREE.MathUtils.clamp(dx/40,-1,1),y:THREE.MathUtils.clamp(dy/40,-1,1)};if(joystick){joystick.style.setProperty('--dx',`${THREE.MathUtils.clamp(dx,-42,42)}px`);joystick.style.setProperty('--dy',`${THREE.MathUtils.clamp(dy,-42,42)}px`)}};
    const onJoyUp=()=>{joystickPointer=null;joystickOrigin=null;touchMove={x:0,y:0};joystick?.style.setProperty('--dx','0px');joystick?.style.setProperty('--dy','0px')};
    const onLookDown=e=>{lookPointer={id:e.pointerId,x:e.clientX,y:e.clientY};lookArea?.setPointerCapture(e.pointerId)};
    const onLookMove=e=>{if(!lookPointer||lookPointer.id!==e.pointerId)return;player.yaw-=(e.clientX-lookPointer.x)*.006;player.pitch=THREE.MathUtils.clamp(player.pitch-(e.clientY-lookPointer.y)*.004,-.58,.58);lookPointer={id:e.pointerId,x:e.clientX,y:e.clientY}};
    const onLookUp=()=>lookPointer=null;
    joystick?.addEventListener('pointerdown',onJoyDown);joystick?.addEventListener('pointermove',onJoyMove);joystick?.addEventListener('pointerup',onJoyUp);joystick?.addEventListener('pointercancel',onJoyUp);lookArea?.addEventListener('pointerdown',onLookDown);lookArea?.addEventListener('pointermove',onLookMove);lookArea?.addEventListener('pointerup',onLookUp);
    let previousZone='',lastTime=performance.now(),frame=0,animateId;
    const animate=now=>{animateId=requestAnimationFrame(animate);const dt=Math.min((now-lastTime)/1000,.04);lastTime=now;const t=now*.001;
      let f=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-touchMove.y;let side=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+touchMove.x;const len=Math.hypot(f,side)||1;f/=len;side/=len;
      const hasInput=Math.hypot(f,side)>.001, speed=keys.has('ShiftLeft')||keys.has('ShiftRight')?11.5:8.2;
      const desiredX=(-Math.sin(player.yaw)*f+Math.cos(player.yaw)*side)*speed,desiredZ=(-Math.cos(player.yaw)*f-Math.sin(player.yaw)*side)*speed;
      const response=1-Math.exp(-(hasInput?16:7.5)*dt);player.vx+=(desiredX-player.vx)*response;player.vz+=(desiredZ-player.vz)*response;
      const collides=(x,z)=>world.colliders.some(c=>circleHitsCollider(x,z,.42,c))||world.crowd.some(p=>Math.hypot(x-(p.originX+p.group.position.x),z-(p.originZ+p.group.position.z))<.76)||world.storyNpcs.some(n=>Math.hypot(x-n.x,z-n.z)<.76);
      const nextX=THREE.MathUtils.clamp(player.x+player.vx*dt,-57.5,57.5);if(!collides(nextX,player.z))player.x=nextX;else player.vx=0;
      const nextZ=THREE.MathUtils.clamp(player.z+player.vz*dt,-117.5,17.5);if(!collides(player.x,nextZ))player.z=nextZ;else player.vz=0;
      player.vy-=17*dt;player.y+=player.vy*dt;if(player.y<=0){player.y=0;player.vy=0;player.grounded=true}
      const moving=Math.hypot(player.vx,player.vz)>.25,gait=moving?Math.sin(t*10):Math.sin(t*1.8)*.08;
      avatar.position.set(player.x,player.y+(moving?Math.abs(gait)*.035:Math.sin(t*1.8)*.012),player.z);avatar.rotation.y=player.yaw;avatar.visible=controlsRef.current.view==='third';coat.material.color.set(controlsRef.current.persona.color);legs.forEach((leg,i)=>{leg.rotation.z=(i===0?1:-1)*gait*.42});avatarArms.forEach((arm,i)=>{arm.rotation.z=(i===0?1:-1)*(.18+gait*.2)});
      const target=districts.find(d=>Math.hypot(player.x-d.x,player.z-(d.z+11))<9);const id=target?.id||'';if(id!==previousZone){previousZone=id;controlsRef.current.onZoneChange(target||null)}
      let nearestNpc=null,nearestDistance=4.1;for(const npc of world.storyNpcs){const distance=Math.hypot(player.x-npc.x,player.z-npc.z);if(distance<nearestDistance){nearestDistance=distance;nearestNpc=npc}}
      if(nearestNpc?.id!==nearbyNpcRef.current?.id){const npcData=nearestNpc?{id:nearestNpc.id,name:nearestNpc.name,role:nearestNpc.role,line:nearestNpc.line,missionStep:nearestNpc.missionStep}:null;nearbyNpcRef.current=npcData;controlsRef.current.onNearbyNPC?.(npcData)}
      world.holo.rotation.y=t*.27;world.holo.rotation.x=Math.sin(t*.31)*.12;world.demoHolo.rotation.y=-t*.38;world.demoHolo.rotation.z=Math.sin(t*.7)*.08;world.demoOrbit.rotation.z=t*.34;world.gates.forEach((gate,i)=>{gate.userData.medallion.rotation.z=Math.sin(t*.45+i)*.12});world.portals.forEach((p,i)=>{p.pillar.position.y=4.8+Math.sin(t*1.4+i)*.18;p.ring.material.opacity=.6+.2*Math.sin(t*1.8+i)});
      world.portals.forEach((p,i)=>{const activeStop=i===controlsRef.current.missionStep;p.ring.scale.setScalar(activeStop ? 1.28 : .76);p.ring.material.opacity=activeStop ? .92 : .2;p.pillar.material.color.set(activeStop?'#7be4e8':'#567a7b')});
      world.missionBeacons.forEach((b,i)=>{const active=i===controlsRef.current.missionStep;b.beacon.visible=active;if(active){b.gem.rotation.y=t*.8;b.gem.position.y=4.75+Math.sin(t*2.4)*.12;b.ring.rotation.z=t*.45;b.beam.material.opacity=.16+.08*Math.sin(t*2)}});
      const guideTarget=districts[Math.min(controlsRef.current.missionStep,districts.length-1)];const guideDx=guideTarget.x-player.x,guideDz=guideTarget.z+11-player.z,guideLength=Math.hypot(guideDx,guideDz)||1;world.guideDrone.position.set(player.x-Math.sin(player.yaw)*3+Math.cos(player.yaw)*.55+guideDx/guideLength*.4,2.5+Math.sin(t*2.1)*.13,player.z-Math.cos(player.yaw)*3-Math.sin(player.yaw)*.55+guideDz/guideLength*.4);world.guideDrone.rotation.set(.08*Math.sin(t),Math.atan2(guideDx,-guideDz)+t*.35,.08*Math.cos(t*.8));world.guideDrone.scale.setScalar(.33+.012*Math.sin(t*3));
      world.drones.forEach((d,i)=>{d.group.position.y=6+(i%3)*.9+Math.sin(t*.6+d.phase)*.35;d.group.rotation.y=t*.38+d.phase});
      world.rotors.forEach((r,i)=>{r.rotation.z=t*.65+i});
      world.robots.forEach(r=>{r.group.position.x=r.x+Math.sin(t*.48+r.phase)*.62;r.group.position.z=r.z+Math.cos(t*.48+r.phase)*.48;r.group.rotation.y=Math.sin(t*.48+r.phase)*.36});
      world.workers.forEach(w=>{
        const gait=Math.sin(t*2.6+w.phase),stride=w.stroll ? .28 : 0;
        w.group.position.x=w.baseX+Math.sin(t*.43+w.phase)*stride;
        w.group.position.z=w.baseZ+Math.cos(t*.43+w.phase)*stride*.8;
        w.group.position.y=Math.abs(gait)*.028;
        w.leftArm.rotation.z=gait*(w.stroll ? .24 : .12)+Math.sin(t*.9+w.phase)*.06;
        w.rightArm.rotation.z=-gait*(w.stroll ? .24 : .12)+Math.sin(t*.9+w.phase+1)*.07;
        w.leftLeg.rotation.z=-gait*(w.stroll ? .31 : .08);w.rightLeg.rotation.z=gait*(w.stroll ? .31 : .08);
      });
      world.crowd.forEach(p=>{
        const gesture=Math.sin(t*(p.pose==='walk'?5.8:p.pose==='talk'?3.3:2.2)+p.phase),turn=Math.sin(t*.8+p.phase);
        if(p.pose==='walk'){
          const route=t*.85+p.phase;
          p.group.position.x=p.baseX+Math.sin(route)*p.wanderX;
          p.group.position.z=p.baseZ+Math.cos(route)*p.wanderZ;
          p.group.position.y=Math.abs(gesture)*.035;
          p.group.rotation.y=Math.atan2(Math.cos(route)*p.wanderX,-Math.sin(route)*p.wanderZ);
          p.legs[0].rotation.z=gesture*.55;p.legs[1].rotation.z=-gesture*.55;
          p.leftArm.rotation.z=p.baseLeft+gesture*.25;p.rightArm.rotation.z=p.baseRight-gesture*.25;
        }else{
          p.group.position.y=.012+Math.abs(gesture)*.025;p.group.rotation.y=p.baseYaw+turn*.055;
          p.leftArm.rotation.z=p.baseLeft+gesture*(p.pose==='talk' ? .31 : p.pose==='browse' ? .16 : .11);
          p.rightArm.rotation.z=p.baseRight-gesture*(p.pose==='talk' ? .34 : p.pose==='browse' ? .18 : .12);
          p.legs[0].rotation.z=gesture*.035;p.legs[1].rotation.z=-gesture*.035;
        }
        p.worldX=p.originX+p.group.position.x;p.worldZ=p.originZ+p.group.position.z;
      });
      const follow=controlsRef.current.view==='third';if(follow){const desired=new THREE.Vector3(player.x+Math.sin(player.yaw)*5,3.1,player.z+Math.cos(player.yaw)*5);camera.position.lerp(desired,1-Math.exp(-7*dt));camera.lookAt(player.x,1.05,player.z)}else{camera.position.set(player.x,1.68,player.z);camera.rotation.order='YXZ';camera.rotation.set(player.pitch,player.yaw,0)}
      if(frame%8===0)controlsRef.current.onPositionChange?.({x:player.x,z:player.z,yaw:player.yaw});
      frame++;if(frame%2===0)renderer.render(scene,camera);
    };animateId=requestAnimationFrame(animate);
    const onResize=()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight)};window.addEventListener('resize',onResize);
    return()=>{cancelAnimationFrame(animateId);window.removeEventListener('keydown',onKeyDown);window.removeEventListener('keyup',onKeyUp);window.removeEventListener('resize',onResize);document.removeEventListener('pointerlockchange',onLock);document.removeEventListener('mousemove',onMouse);canvas.removeEventListener('click',onCanvasClick);joystick?.removeEventListener('pointerdown',onJoyDown);joystick?.removeEventListener('pointermove',onJoyMove);joystick?.removeEventListener('pointerup',onJoyUp);joystick?.removeEventListener('pointercancel',onJoyUp);lookArea?.removeEventListener('pointerdown',onLookDown);lookArea?.removeEventListener('pointermove',onLookMove);lookArea?.removeEventListener('pointerup',onLookUp);renderer.dispose();scene.traverse(o=>{o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose()});};
  }, []);
  return <><canvas className="world-canvas" ref={canvasRef} aria-label="Explore the Tunisia 2050 world" />
    <div className={`touch-controls ${active ? '' : 'is-hidden'}`}><div className="touch-stick"><i /></div><div className="touch-look" /></div>
  </>;
}
