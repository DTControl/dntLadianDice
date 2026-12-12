// LadianDice — physical dice tray.
// Real physics (cannon.js) + 3D rendering (three.js). How it works:
//   1. The game decides every result first (dice.js), so the rules never depend on the physics.
//   2. The throw is simulated in one go, invisibly, until every die is at rest (a few ms of CPU).
//   3. We check which face ended up on top, then relabel the die so that face shows the decided number.
//   4. The recorded throw is played back in real time, with a small jolt on hard landings
//      (speed button: 1x / 2x / 4x, tap the tray to skip).
//   5. The dice fly out of the tray to whoever rolled them.
// If WebGL or the libraries are missing, the tray is skipped and results show instantly.

const Tray = (() => {
  const BASE_SPEED = 0.8;     // 1x playback runs a touch slower than real time
  const SPEEDS = [1, 2, 4];
  const GRAVITY = -22;        // light: dice are tossed up, tumble and hang in the air before they land
  const SETTLE_MS = 1500;     // dice sit still this long after landing, so you can read every roll
  const DEPTH = 4.75;         // smaller = bigger dice (v135: 4.5 -> 3.8; v150: 3.3 -> 3.8; v152, user "4/5s": 3.8 -> 4.75) (the camera frames exactly this depth)          // tray depth in world units. Width follows the box's aspect ratio
  const MAX_STEPS = 60 * 8;   // give up simulating after 8s of game time

  let ready = false;
  let el, labelsEl, titleEl, speedBtn, renderer, scene, camera, width = 12;
  let speedIdx = 0, skip = false, isOpen = false;
  try { speedIdx = Math.max(0, SPEEDS.indexOf(Number(localStorage.getItem('ld-speed')))); } catch (e) {}
  const dice = new Map();     // key -> { dieKey, mesh, labelEl, face }
  const textureCache = new Map();

  // ---------- geometry ----------

  // d6: three.js BoxGeometry face order is +x, -x, +y, -y, +z, -z
  const D6_NORMALS = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  const D6_LABELS = [1, 6, 2, 5, 3, 4]; // opposite faces add to 7

  // Build a convex die from vertices + faces. Faces are fixed to be counter-clockwise from outside.
  // textUp(faceVertexIndices) picks the vertex the number points toward.
  function polyhedron(verts, faces, textUp, uvScale, vShift) {
    const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
    const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
    const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
    const normals = [];
    for (const f of faces) {
      const [a, b, c] = f.map(i => verts[i]);
      let n = cross(sub(b, a), sub(c, a));
      const centre = f.reduce((s, i) => [s[0]+verts[i][0]/f.length, s[1]+verts[i][1]/f.length, s[2]+verts[i][2]/f.length], [0,0,0]);
      if (dot(n, centre) < 0) { f.reverse(); n = n.map(x => -x); }
      const len = Math.hypot(...n);
      normals.push(n.map(x => x / len));
    }
    return { verts, faces, normals, textUp, uvScale, vShift };
  }

  // d10: pentagonal trapezohedron. 10 ring vertices zig-zag around the middle, two tips.
  const D10 = (() => {
    const e = (1 - Math.cos(Math.PI / 5)) / (1 + Math.cos(Math.PI / 5)); // keeps every kite flat
    const v = [];
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      v.push([Math.cos(a), i % 2 ? -e : e, Math.sin(a)]);
    }
    v.push([0, 1, 0]);   // 10 top tip
    v.push([0, -1, 0]);  // 11 bottom tip
    const faces = [];
    for (let k = 0; k < 5; k++) {
      faces.push([10, (2 * k) % 10, (2 * k + 1) % 10, (2 * k + 2) % 10]);      // upper kites
      faces.push([11, (2 * k + 1) % 10, (2 * k + 2) % 10, (2 * k + 3) % 10]);  // lower kites
    }
    const S = 0.78; // size relative to the d6
    // UV: the whole kite fits inside the square face art (see /mnt/project-files/ladiandice/d10/d10_face_template.png).
    return polyhedron(v.map(p => p.map(c => c * S)), faces, f => f.find(i => i >= 10), 1.18, 0.347);
  })();

  // d8: octahedron.
  const D8 = (() => {
    const S = 0.85;
    const v = [[S,0,0],[-S,0,0],[0,S,0],[0,-S,0],[0,0,S],[0,0,-S]];
    const faces = [];
    for (const x of [0, 1]) for (const y of [2, 3]) for (const z of [4, 5]) faces.push([y, x, z]);
    return polyhedron(v, faces, f => f[0], 1.05, 0.45);
  })();

  const SHAPES = { d8: D8, d10: D10 };

  // Small icons drawn on hero dice sides.
  function drawGlyph(g, glyph, color) {
    g.save();
    g.translate(64, 22);
    g.fillStyle = color; g.strokeStyle = color; g.lineWidth = 5; g.lineCap = 'round';
    if (glyph === 'Damage') {          // sword
      g.beginPath(); g.moveTo(-12, 12); g.lineTo(12, -12); g.stroke();
      g.beginPath(); g.moveTo(-14, 2); g.lineTo(-2, 14); g.stroke();
    } else if (glyph === 'Shield') {   // shield
      g.beginPath(); g.moveTo(0, -14); g.lineTo(13, -9); g.lineTo(11, 4); g.lineTo(0, 15); g.lineTo(-11, 4); g.lineTo(-13, -9); g.closePath(); g.fill();
    } else if (glyph === 'Heal') {     // cross
      g.fillRect(-4, -13, 8, 26); g.fillRect(-13, -4, 26, 8);
    } else if (glyph === 'Untargetable') { // crossed-out target
      g.beginPath(); g.arc(0, 0, 12, 0, 7); g.stroke();
      g.beginPath(); g.arc(0, 0, 4, 0, 7); g.fill();
      g.beginPath(); g.moveTo(-14, 14); g.lineTo(14, -14); g.stroke();
    } else if (glyph === 'Recruit') {  // little figure
      g.beginPath(); g.arc(0, -8, 6, 0, 7); g.fill();
      g.beginPath(); g.moveTo(-11, 15); g.quadraticCurveTo(0, -6, 11, 15); g.closePath(); g.fill();
    }
    g.restore();
  }

  // spec: { text, bg, fg, glyph?, mark? }  mark = underline for 6/9
  const imageCache = new Map();
  // Warm the kit faces so the first throw already shows them.
  function preload(urls) { for (const u of urls) if (u && !imageCache.has(u)) imageCache.set(u, Object.assign(new Image(), { src: u })); }
  function faceTexture(spec) {
    const id = JSON.stringify(spec);
    if (textureCache.has(id)) return textureCache.get(id);
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    if (spec.img) { // a face from the Retro Dice kit: pixel art, keep it crisp
      const tex = new THREE.CanvasTexture(c);
      tex.magFilter = THREE.NearestFilter;
      const paint = im => {
        g.imageSmoothingEnabled = false;
        g.drawImage(im, 0, 0, 128, 128);
        if (spec.tint) { g.globalAlpha = 0.35; g.fillStyle = spec.tint; g.fillRect(0, 0, 128, 128); g.globalAlpha = 1; }
        tex.needsUpdate = true;
      };
      const im = imageCache.get(spec.img) || Object.assign(new Image(), { src: spec.img });
      imageCache.set(spec.img, im);
      if (im.complete && im.naturalWidth) paint(im); else im.addEventListener('load', () => { paint(im); draw(); }, { once: true });
      textureCache.set(id, tex);
      return tex;
    }
    g.fillStyle = spec.bg; g.fillRect(0, 0, 128, 128);
    g.fillStyle = spec.fg;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (spec.glyph) drawGlyph(g, spec.glyph, spec.fg);
    if (spec.text !== '' && spec.text != null) {
      const t = String(spec.text);
      const big = spec.glyph ? (t.length > 1 ? 56 : 70) : (t.length > 1 ? 64 : 84);
      g.font = `700 ${big}px "JetBrains Mono", ui-monospace, monospace`;
      g.fillText(t, 64, spec.glyph ? (spec.sub ? 74 : 80) : 68);
      if (spec.mark) g.fillRect(42, 106, 44, 7);
    }
    if (spec.sub) { // special tags, e.g. "U+" — the side does something extra
      g.font = '700 24px "JetBrains Mono", ui-monospace, monospace';
      g.fillText(spec.sub, 64, 112);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    textureCache.set(id, tex);
    return tex;
  }

  function makeMaterials(specs) {
    return specs.map(spec => new THREE.MeshStandardMaterial({
      map: faceTexture(spec), roughness: 0.45, metalness: 0.05, transparent: true,
    }));
  }

  function buildGeometry(shape) {
    const pos = [], uv = [];
    const g = new THREE.BufferGeometry();
    shape.faces.forEach((f, fi) => {
      const p = f.map(i => new THREE.Vector3(...shape.verts[i]));
      const n = new THREE.Vector3(...shape.normals[fi]);
      const centre = p.reduce((s, q) => s.add(q.clone()), new THREE.Vector3()).multiplyScalar(1 / p.length);
      const tip = new THREE.Vector3(...shape.verts[shape.textUp(f)]);
      const up = tip.sub(centre).projectOnPlane(n).normalize();
      const right = new THREE.Vector3().crossVectors(up, n).normalize();
      const toUv = q => {
        const d = q.clone().sub(centre);
        return [0.5 + d.dot(right) / shape.uvScale, shape.vShift + d.dot(up) / shape.uvScale];
      };
      const start = pos.length / 3;
      for (let k = 1; k < p.length - 1; k++) {
        for (const idx of [0, k, k + 1]) { pos.push(p[idx].x, p[idx].y, p[idx].z); uv.push(...toUv(p[idx])); }
      }
      g.addGroup(start, (p.length - 2) * 3, fi);
    });
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  }
  const geometries = {};

  function makeBody(dieKey, mat, mass = 1) {
    let shape;
    const poly = SHAPES[dieKey];
    if (poly) {
      shape = new CANNON.ConvexPolyhedron(poly.verts.map(v => new CANNON.Vec3(...v)), poly.faces.map(f => f.slice()));
    } else {
      shape = new CANNON.Box(new CANNON.Vec3(0.5, 0.5, 0.5));
    }
    const body = new CANNON.Body({ mass, material: mat });
    body.addShape(shape);
    body.linearDamping = 0.1;
    body.angularDamping = 0.1;
    return body;
  }

  function faceNormals(dieKey) { return SHAPES[dieKey] ? SHAPES[dieKey].normals : D6_NORMALS; }
  // Which side number sits on each face before relabelling.
  function baseLabels(dieKey) {
    if (!SHAPES[dieKey]) return D6_LABELS.slice();
    return SHAPES[dieKey].faces.map((_, i) => i + 1);
  }

  function topFace(dieKey, q) {
    const quat = new THREE.Quaternion(q.x, q.y, q.z, q.w);
    let best = -1, bestY = -Infinity;
    faceNormals(dieKey).forEach((n, i) => {
      const y = new THREE.Vector3(...n).applyQuaternion(quat).y;
      if (y > bestY) { bestY = y; best = i; }
    });
    return best;
  }

  // ---------- setup ----------

  // container = the small tray strip in the layout. While rolling it zooms into a big overlay.
  function init(container) {
    el = container;
    titleEl = document.createElement('div');
    titleEl.className = 'tray-title';
    el.appendChild(titleEl);
    speedBtn = document.createElement('button');
    speedBtn.className = 'tray-speed';
    speedBtn.setAttribute('aria-label', 'Dice speed');
    speedBtn.addEventListener('click', e => { e.stopPropagation(); cycleSpeed(); });
    el.appendChild(speedBtn);
    showSpeed();
    // tap the tray while dice roll to skip to the landing; once they lie still, a tap picks the die under the finger
    el.addEventListener('click', e => { if (isOpen) { skip = true; return; } const k = pickAt(e.clientX, e.clientY); if (k && onPick) onPick(k); else if (!k && onTapEmpty && !e.target.closest('button, a')) onTapEmpty(e.clientX, e.clientY); });

    if (typeof THREE === 'undefined' || typeof CANNON === 'undefined') return;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (e) { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    el.insertBefore(renderer.domElement, el.firstChild);
    labelsEl = document.createElement('div');
    labelsEl.className = 'tray-labels';
    el.appendChild(labelsEl);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(20, 2, 1, 100);
    const camY = DEPTH * 1.1 / (2 * Math.tan(10 * Math.PI / 180)); // fov 20: frame the tray's depth, so dice fill it
    camera.position.set(0, camY, camY * 0.184);
    camera.lookAt(0, 0, 0);

    scene.add(new THREE.HemisphereLight(0xfff4e0, 0x202830, 0.75));
    const sun = new THREE.DirectionalLight(0xffffff, 0.9);
    sun.position.set(-5, 14, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 });
    scene.add(sun);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.45 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    geometries.d6 = new THREE.BoxGeometry(1, 1, 1);
    for (const k in SHAPES) geometries[k] = buildGeometry(SHAPES[k]);

    new ResizeObserver(resize).observe(el);
    resize();
    ready = true;
  }

  function showSpeed() { speedBtn.textContent = speedLabel(); }
  function speedLabel() { return `${SPEEDS[speedIdx]}×`; }
  function cycleSpeed() {
    speedIdx = (speedIdx + 1) % SPEEDS.length;
    try { localStorage.setItem('ld-speed', SPEEDS[speedIdx]); } catch (err) {}
    showSpeed();
  }

  function resize() {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h || !renderer) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    width = DEPTH * camera.aspect * 0.95; // fit the tray floor to the visible area
    draw();
  }

  function draw() {
    if (!ready) return;
    placeLabels(); // rings move with their dice before the frame is drawn
    renderer.render(scene, camera);
  }

  // Screen position (viewport px) of a world point.
  function toScreen(v) {
    const r = el.getBoundingClientRect();
    const p = v.clone().project(camera);
    return { x: r.left + (p.x * 0.5 + 0.5) * r.width, y: r.top + (-p.y * 0.5 + 0.5) * r.height };
  }

  function placeLabels() {
    const r = el.getBoundingClientRect();
    for (const d of dice.values()) {
      if (d.ring) d.ring.position.set(d.mesh.position.x, 0.02, d.mesh.position.z);
      if (!d.labelEl) continue;
      const p = toScreen(d.mesh.position.clone().add(new THREE.Vector3(0, 0, 0.9)));
      d.labelEl.style.transform = `translate(${p.x - r.left}px, ${p.y - r.top}px) translate(-50%, 0)`;
    }
  }

  // Which die is under a screen point: a ray first, else the nearest die within reach of a thumb.
  function pickAt(x, y) {
    if (!ready || !dice.size) return null;
    const r = renderer.domElement.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), camera);
    const meshes = [...dice.entries()];
    const hit = ray.intersectObjects(meshes.map(([, d]) => d.mesh))[0];
    if (hit) return meshes.find(([, d]) => d.mesh === hit.object)[0];
    let best = null, bd = 48;
    for (const [k, d] of meshes) { const p = toScreen(d.mesh.position); const dist = Math.hypot(p.x - x, p.y - y); if (dist < bd) { bd = dist; best = k; } }
    return best;
  }
  // Kept dice glow: a gold ring on the floor under them and a KEPT tag.
  function setLocked(keys) {
    if (!ready) return;
    for (const [k, d] of dice) {
      const on = keys.has(k);
      if (on && !d.ring) {
        d.ring = new THREE.Mesh(new THREE.RingGeometry(0.66, 0.86, 40), new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.95 }));
        d.ring.rotation.x = -Math.PI / 2;
        scene.add(d.ring);
      }
      if (d.ring) d.ring.visible = on;
      if (d.labelEl) { d.labelEl.classList.toggle('is-locked', on); d.labelEl.textContent = on ? `${d.label} · KEPT` : d.label; }
    }
    draw();
  }
  let onPick = null, onTapEmpty = null;

  function removeDie(key) {
    const d = dice.get(key);
    if (!d) return;
    scene.remove(d.mesh);
    if (d.ring) scene.remove(d.ring);
    d.labelEl && d.labelEl.remove();
    dice.delete(key);
  }

  // ---------- roll title ----------

  const wait = ms => new Promise(r => setTimeout(r, ms));
  const reduceMotion = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The tray is part of the table and never moves. open/close only set the title and the "rolling" look.
  async function open(title) {
    titleEl.textContent = '';
    void titleEl.offsetWidth; // restart the pop-in
    titleEl.textContent = title || '';
    titleEl.classList.toggle('is-monster', /^monster/i.test(title || ''));
    isOpen = true;
    el.classList.add('is-rolling');
  }
  async function close() {
    isOpen = false;
    titleEl.textContent = '';
    el.classList.remove('is-rolling');
  }

  // A small jolt of the whole tray when a die slams down.
  function thud(strength) {
    Sfx.knock(Math.min(1, strength / 30));
    if (reduceMotion() || !el.animate) return;
    const d = Math.min(3, strength / 12);
    el.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${d}px)` }, { transform: 'translateY(0)' }], { duration: 110, easing: 'ease-out' });
  }

  // ---------- throwing ----------

  // throws: [{ key, dieKey, value (side number that must land on top), label, faces: [spec for side 1, side 2...] }]
  // Clears the tray, throws these dice, and resolves when they have landed.
  // opts.slow: dramatic slow motion (the final reroll).
  // opts.keep: keys of dice already in the tray that stay where they lie (kept dice); the new ones bounce off them.
  function roll(throws, opts = {}) {
    if (!ready) return Promise.resolve();
    const keep = new Set(opts.keep || []);
    for (const key of [...dice.keys()]) if (!keep.has(key) || throws.some(t => t.key === key)) removeDie(key);
    skip = false;

    const world = new CANNON.World();
    world.gravity.set(0, GRAVITY, 0);
    world.broadphase = new CANNON.NaiveBroadphase();
    world.solver.iterations = 14;
    world.allowSleep = false;
    const mat = new CANNON.Material('dice');
    world.addContactMaterial(new CANNON.ContactMaterial(mat, mat, { friction: 0.3, restitution: 0.46 }));

    // floor + 4 walls (planes face into the tray)
    const W = width, D = DEPTH;
    const planes = [
      [[0, 0, 0], [1, 0, 0], -Math.PI / 2],
      [[-W / 2, 0, 0], [0, 1, 0], Math.PI / 2],
      [[W / 2, 0, 0], [0, 1, 0], -Math.PI / 2],
      [[0, 0, -D / 2], [0, 1, 0], 0],
      [[0, 0, D / 2], [0, 1, 0], Math.PI],
    ];
    for (const [p, axis, angle] of planes) {
      const b = new CANNON.Body({ mass: 0, material: mat });
      b.addShape(new CANNON.Plane());
      b.position.set(...p);
      b.quaternion.setFromAxisAngle(new CANNON.Vec3(...axis), angle);
      world.addBody(b);
    }

    for (const d of dice.values()) { // kept dice: solid, unmoving
      const b = makeBody(d.dieKey, mat, 0);
      b.position.set(d.mesh.position.x, d.mesh.position.y, d.mesh.position.z);
      b.quaternion.set(d.mesh.quaternion.x, d.mesh.quaternion.y, d.mesh.quaternion.z, d.mesh.quaternion.w);
      world.addBody(b);
    }
    // dice start bunched on one side and get flung across
    const dir = Math.random() < 0.5 ? 1 : -1;
    const lanes = Math.max(1, Math.min(4, Math.floor(D - 1.4)));
    const bodies = throws.map((t, i) => {
      const b = makeBody(t.dieKey, mat);
      b.linearDamping = 0.08;
      b.angularDamping = 0.04; // keep tumbling
      const lane = i % lanes, col = Math.floor(i / lanes);
      b.position.set(dir * (-W / 2 + 0.8 + Math.min(col * 1.1, W / 3)), 1.8 + (i % 3) * 0.6, -D / 2 + 1 + lane * (D - 2) / Math.max(1, lanes - 1) + (Math.random() - 0.5) * 0.3);
      b.quaternion.setFromEuler(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28);
      b.velocity.set(dir * (W * 0.75 + Math.random() * 3), 5 + Math.random() * 3, (Math.random() - 0.5) * 3); // tossed up (lower now that the camera is closer)
      b.angularVelocity.set((Math.random() - 0.5) * 34, (Math.random() - 0.5) * 34, (Math.random() - 0.5) * 34); // light, chaotic spin
      world.addBody(b);
      return b;
    });

    // simulate the whole throw up front, recording every step
    const frames = [], impacts = [];
    let calm = 0;
    for (let s = 0; s < MAX_STEPS; s++) {
      const before = bodies.map(b => b.velocity.y);
      world.step(1 / 60);
      // a hard landing = a big downward speed that suddenly stops
      const hit = Math.max(0, ...bodies.map((b, k) => (before[k] < -5 && b.velocity.y - before[k] > 5 ? -before[k] * 1.6 : 0)));
      if (hit) impacts.push({ frame: s, strength: hit });
      frames.push(bodies.map(b => [b.position.x, b.position.y, b.position.z, b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w]));
      const moving = bodies.some(b => b.velocity.length() > 0.15 || b.angularVelocity.length() > 0.2);
      calm = moving ? 0 : calm + 1;
      if (calm > 12) break;
    }

    // relabel so the face that landed on top shows the decided value
    const last = frames[frames.length - 1];
    throws.forEach((t, i) => {
      const f = last[i];
      const top = topFace(t.dieKey, { x: f[3], y: f[4], z: f[5], w: f[6] });
      const labels = baseLabels(t.dieKey);
      const j = labels.indexOf(t.value);
      [labels[top], labels[j]] = [labels[j], labels[top]];
      const mesh = new THREE.Mesh(geometries[t.dieKey], makeMaterials(labels.map(side => t.faces[side - 1])));
      mesh.castShadow = true;
      scene.add(mesh);
      const labelEl = document.createElement('div');
      labelEl.className = 'tray-tag' + (t.monster ? ' is-monster' : '');
      labelEl.textContent = t.label;
      labelEl.hidden = true;
      labelsEl.appendChild(labelEl);
      dice.set(t.key, { dieKey: t.dieKey, mesh, labelEl, label: t.label, face: t.faces[t.value - 1] });
    });

    const apply = (idx, a) => {
      const A = frames[Math.min(idx, frames.length - 1)];
      const B = frames[Math.min(idx + 1, frames.length - 1)];
      throws.forEach((t, i) => {
        const d = dice.get(t.key); if (!d) return; // die cleared mid-roll (fight torn down)
        const m = d.mesh;
        m.position.set(A[i][0] + (B[i][0] - A[i][0]) * a, A[i][1] + (B[i][1] - A[i][1]) * a, A[i][2] + (B[i][2] - A[i][2]) * a);
        const qa = new THREE.Quaternion(A[i][3], A[i][4], A[i][5], A[i][6]);
        const qb = new THREE.Quaternion(B[i][3], B[i][4], B[i][5], B[i][6]);
        m.quaternion.copy(qa.slerp(qb, a));
      });
    };

    return new Promise(resolve => {
      const finish = async () => {
        apply(frames.length - 1, 0);
        for (const d of dice.values()) if (d.labelEl) d.labelEl.hidden = false;
        draw();
        el.classList.add('is-settled');
        if (!skip && !reduceMotion()) {
          // let them sit: every result is readable before anything moves
          const until = performance.now() + SETTLE_MS / Math.sqrt(SPEEDS[speedIdx]);
          while (!skip && performance.now() < until) await wait(40);
        }
        el.classList.remove('is-settled');
        resolve();
      };
      if (reduceMotion()) return finish();
      const slow = opts.slow ? 0.42 : 1;
      // Time is accumulated per frame so the speed button works mid-throw.
      let f = 0, prev = performance.now(), nextImpact = 0;
      const tick = now => {
        f += Math.max(0, Math.min(now - prev, 50)) / 1000 * 60 * BASE_SPEED * SPEEDS[speedIdx] * slow;
        prev = now;
        while (nextImpact < impacts.length && impacts[nextImpact].frame <= f) thud(impacts[nextImpact++].strength);
        if (skip || f >= frames.length - 1) return finish();
        apply(Math.floor(f), f - Math.floor(f));
        draw();
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  // ---------- dice leave the tray ----------

  // Every die in the tray becomes a flat chip that flies to its owner's die slot.
  // targets: key -> element (or null to just drop it). The tray shrinks back at the same time.
  async function flyOut(targets, keepOpen, only) { // only: just those dice leave, the rest stay in the tray (v139 Arena)
    const flights = [];
    let i = 0;
    for (const [key, d] of dice) {
      const target = targets[key];
      const from = ready ? toScreen(d.mesh.position) : null;
      if (!target || !from) continue;
      const size = ready ? Math.abs(toScreen(d.mesh.position.clone().add(new THREE.Vector3(0.5, 0, 0))).x - toScreen(d.mesh.position.clone().add(new THREE.Vector3(-0.5, 0, 0))).x) : 30;
      flights.push({ key, from, size, target, face: d.face, delay: i++ * 70 });
    }
    if (only) { for (const fl of flights) removeDie(fl.key); draw(); } else clearDice();
    if (!keepOpen && !only) close();
    if (reduceMotion()) return;
    await Promise.all(flights.map(fl => {
      const to = fl.target.getBoundingClientRect();
      if (!to.width) return null;
      const chip = document.createElement('div');
      chip.className = 'fly-die';
      if (fl.face.img) { chip.classList.add('is-art'); chip.style.backgroundImage = `url("${fl.face.img}")`; }
      else { chip.textContent = fl.face.text === '' || fl.face.text == null ? '–' : fl.face.text; chip.style.background = fl.face.bg; chip.style.color = fl.face.fg; }
      Object.assign(chip.style, { width: to.width + 'px', height: to.height + 'px', fontSize: Math.round(to.height * 0.5) + 'px' });
      document.body.appendChild(chip);
      const s0 = fl.size / to.width;
      const x0 = fl.from.x - to.width / 2, y0 = fl.from.y - to.height / 2;
      const spin = (Math.random() - 0.5) * 90;
      const anim = chip.animate([
        { transform: `translate(${x0}px, ${y0}px) scale(${s0}) rotate(${spin}deg)` },
        { transform: `translate(${(x0 + to.left) / 2}px, ${Math.min(y0, to.top) - 40}px) scale(${(s0 + 1) / 2 * 1.15}) rotate(${spin / 2}deg)`, offset: 0.55 },
        { transform: `translate(${to.left}px, ${to.top}px) scale(1) rotate(0deg)` },
      ], { duration: 560 / Math.sqrt(SPEEDS[speedIdx]), delay: fl.delay / SPEEDS[speedIdx], easing: 'cubic-bezier(.35,.1,.25,1)', fill: 'forwards' });
      return anim.finished.then(() => chip.remove(), () => chip.remove());
    }));
  }

  function clearDice() { for (const key of [...dice.keys()]) removeDie(key); draw(); }

  // A die drawn on its own (hero card): one shared offscreen renderer, copied into the card's 2D canvas,
  // so re-rendering the card never piles up WebGL contexts. rx/ry in degrees.
  let mini = null;
  function drawDie(canvas, dieKey, specs, rx, ry) {
    if (!SHAPES[dieKey] || !canvas) return;
    if (!mini) {
      const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      const sc = new THREE.Scene();
      sc.add(new THREE.AmbientLight(0xffffff, 0.62));
      const dl = new THREE.DirectionalLight(0xffffff, 0.75); dl.position.set(2, 3, 4); sc.add(dl);
      const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20); cam.position.set(0, 0, 3.6);
      mini = { r, sc, cam, mesh: null, id: '' };
    }
    const id = dieKey + JSON.stringify(specs);
    if (mini.id !== id) {
      if (mini.mesh) mini.sc.remove(mini.mesh);
      mini.mesh = new THREE.Mesh(geometries[dieKey] || buildGeometry(SHAPES[dieKey]), makeMaterials(specs));
      mini.sc.add(mini.mesh); mini.id = id;
    }
    const w = canvas.width, h = canvas.height;
    mini.r.setSize(w, h, false);
    mini.mesh.rotation.set(rx * Math.PI / 180, ry * Math.PI / 180, 0);
    mini.r.render(mini.sc, mini.cam);
    const g = canvas.getContext('2d'); g.clearRect(0, 0, w, h); g.drawImage(mini.r.domElement, 0, 0, w, h);
  }

  return { pickAt, setLocked, set onPick(fn) { onPick = fn; }, set onTapEmpty(fn) { onTapEmpty = fn; }, get count() { return dice.size; }, drawDie, get speed() { return SPEEDS[speedIdx]; }, init, open, close, roll, flyOut, preload, cycleSpeed, speedLabel, clear: clearDice, get ready() { return ready; }, get isOpen() { return isOpen; } };
})();
