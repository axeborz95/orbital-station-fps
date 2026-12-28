import * as THREE from "three";

// Координаты препятствий используются и при отрисовке, и при столкновениях.
export function createArena(scene) {
  const obstacles = [];
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const material = (color, options = {}) => new THREE.MeshStandardMaterial({
    color, roughness: 0.72, metalness: 0.35, ...options
  });
  const hull = material(0x263444);
  const panel = material(0x354758);
  const dark = material(0x111c29);
  const floor = material(0x253340);
  const trim = material(0x54687a);
  const cyan = material(0x58c9e4, { emissive: 0x1596be, emissiveIntensity: 1.7 });
  const amber = material(0xd68b3e, { emissive: 0x7e3b09, emissiveIntensity: 0.7 });
  const crate = material(0x80603d);
  const crateEdge = material(0x423a30);

  function block(x, y, z, w, h, d, mat, { solid = false, shadow = false } = {}) {
    const mesh = new THREE.Mesh(boxGeometry, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    scene.add(mesh);
    if (solid) {
      obstacles.push(new THREE.Box3(
        new THREE.Vector3(x - w / 2, y - h / 2, z - d / 2),
        new THREE.Vector3(x + w / 2, y + h / 2, z + d / 2)
      ));
    }
    return mesh;
  }

  // Корпус отсека: 32 × 48 метров.
  block(0, -0.24, 0, 32.5, 0.48, 48.5, dark);
  block(0, 6.35, 0, 32.5, 0.5, 48.5, hull);
  block(-16.25, 3, 0, 0.5, 6, 48, hull, { solid: true });
  block(16.25, 3, 0, 0.5, 6, 48, hull, { solid: true });
  block(0, 3, -24.25, 32.5, 6, 0.5, hull, { solid: true });
  block(0, 3, 24.25, 32.5, 6, 0.5, hull, { solid: true });

  for (let x = -14; x <= 14; x += 4) {
    for (let z = -22; z <= 22; z += 4) {
      block(x, 0.012, z, 3.94, 0.025, 3.94, floor);
    }
  }
  // Световые дорожки и металлические пороги.
  for (const x of [-2.1, 2.1]) {
    for (let z = -22; z <= 22; z += 3) {
      block(x, 0.035, z, 0.09, 0.025, 1.75, cyan);
    }
  }
  for (const side of [-1, 1]) {
    for (let z = -22; z <= 22; z += 4) {
      block(side * 15.94, 3.1, z, 0.16, 4.75, 3.7, panel);
      block(side * 15.78, 3.2, z - 1.9, 0.3, 5.9, 0.16, trim);
      block(side * 15.75, 4.9, z, 0.13, 0.13, 2.9, cyan);
      block(side * 15.75, 0.65, z, 0.14, 0.12, 2.8, amber);
    }
  }
  for (let z = -21; z <= 21; z += 6) {
    block(0, 5.96, z, 31.7, 0.25, 0.28, trim);
    block(0, 5.78, z, 3.5, 0.08, 0.36, cyan);
  }

  // Панорамный иллюминатор в дальней стене.
  block(0, 3.65, -23.88, 10.8, 3.45, 0.22, dark);
  const space = new THREE.MeshBasicMaterial({ color: 0x09162c });
  block(0, 3.65, -23.72, 10.25, 2.9, 0.1, space);
  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(1.55, 32, 24),
    material(0x356cb0, { emissive: 0x132b56, emissiveIntensity: 0.8 })
  );
  planet.position.set(2.6, 3.3, -24.1);
  scene.add(planet);
  // Планета находится перед плоскостью космоса, внутри рамки.
  planet.position.z = -23.48;
  planet.scale.set(0.76, 0.76, 0.12);
  const star = new THREE.MeshBasicMaterial({ color: 0xb6d9ff });
  for (let i = 0; i < 36; i++) {
    const x = -4.8 + ((i * 73) % 97) / 97 * 9.6;
    const y = 2.35 + ((i * 41) % 89) / 89 * 2.6;
    if (x < 1.1) block(x, y, -23.60, 0.035, 0.035, 0.035, star);
  }
  for (const x of [-5.35, 0, 5.35]) block(x, 3.65, -23.48, 0.16, 3.5, 0.18, trim);
  for (const y of [1.95, 5.35]) block(0, y, -23.48, 10.8, 0.15, 0.18, cyan);
  block(0, 2.7, 23.9, 4.2, 5.1, 0.2, dark);
  block(0, 2.7, 23.76, 0.1, 4.8, 0.15, amber);

  function addCrate(x, z, size = 1.7) {
    const y = size / 2 + 0.03;
    block(x, y, z, size, size, size, crate, { solid: true, shadow: true });
    const edge = 0.12;
    for (const dy of [-size / 2 + edge / 2, size / 2 - edge / 2]) {
      block(x, y + dy, z, size + 0.035, edge, size + 0.035, crateEdge);
    }
    for (const dx of [-size / 2 + edge / 2, size / 2 - edge / 2]) {
      block(x + dx, y, z, edge, size, size + 0.04, crateEdge);
    }
    block(x, y + 0.05, z + size / 2 + 0.025, size * 0.42, 0.12, 0.04, amber);
  }
  for (const [x, z, size] of [
    [-5, 12, 1.8], [5, 10, 1.8], [-8, 4, 2.1], [7, 1, 2],
    [-4, -3, 1.7], [4, -7, 2.2], [-8, -13, 1.9], [8, -15, 1.7],
    [-13, 15, 1.8], [13, 7, 2], [-13, -8, 1.7], [12, -20, 1.8]
  ]) addCrate(x, z, size);

  scene.add(new THREE.HemisphereLight(0xb5dcff, 0x28313e, 1.55));
  const sun = new THREE.DirectionalLight(0xc7e8ff, 2.1);
  sun.position.set(4, 12, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -23, right: 23, top: 30, bottom: -30, near: 1, far: 65 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.025;
  scene.add(sun);
  for (const z of [-19, -6, 7, 20]) {
    const light = new THREE.PointLight(0x49c9ff, 28, 13, 2);
    light.position.set(0, 4.9, z);
    scene.add(light);
  }
  return { obstacles, bounds: { minX: -16, maxX: 16, minZ: -24, maxZ: 24 } };
}

export function createArcadeModel(scene, camera) {
  scene.add(camera);
  const model = new THREE.Group();
  camera.add(model);
  const dark = new THREE.MeshStandardMaterial({ color: 0x28323e, metalness: 0.65, roughness: 0.43 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x647483, metalness: 0.7, roughness: 0.4 });
  const warm = new THREE.MeshStandardMaterial({ color: 0x414d5b, roughness: 0.6, metalness: 0.45 });
  const accent = new THREE.MeshStandardMaterial({ color: 0xffb45a, emissive: 0x6e2908 });
  function panel(x, y, z, w, h, d, material, angle = 0) {
    const b = Math.min(w, h, d) * 0.12;
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2 + b, -h / 2 + b);
    shape.lineTo(w / 2 - b, -h / 2 + b);
    shape.lineTo(w / 2 - b, h / 2 - b);
    shape.lineTo(-w / 2 + b, h / 2 - b);
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: d - 2 * b, bevelEnabled: true, bevelThickness: b,
      bevelSize: b, bevelSegments: 2, steps: 1
    });
    geometry.translate(0, 0, -d / 2 + b);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.x = angle;
    model.add(mesh);
    return mesh;
  }
  // Условный аркадный силуэт для камеры.
  panel(0, 0, 0, 0.13, 0.14, 0.38, dark);
  panel(0, 0.075, -0.03, 0.10, 0.035, 0.31, metal);
  panel(0, -0.015, -0.25, 0.12, 0.12, 0.19, warm);
  panel(0, -0.01, 0.25, 0.105, 0.115, 0.18, warm);
  panel(0, -0.07, 0.33, 0.11, 0.18, 0.055, dark, -0.18);
  panel(0, -0.12, 0.035, 0.08, 0.19, 0.095, dark, -0.23);
  panel(0, -0.15, -0.10, 0.085, 0.22, 0.11, metal, 0.25);
  panel(0, 0.105, 0.105, 0.055, 0.055, 0.045, dark);
  panel(0, 0.105, -0.17, 0.04, 0.045, 0.04, dark);
  for (const side of [-1, 1]) {
    panel(side * 0.068, 0.005, -0.06, 0.008, 0.024, 0.18, accent);
    for (let i = 0; i < 4; i++) {
      panel(side * 0.067, -0.035, -0.16 + i * 0.046, 0.009, 0.027, 0.018, dark);
    }
  }
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.24, 12), metal);
  tip.rotation.x = Math.PI / 2;
  tip.position.z = -0.43;
  model.add(tip);
  const flash = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshBasicMaterial({ color: 0xffcf79 }));
  flash.position.z = -0.56;
  model.add(flash);
  const glow = new THREE.PointLight(0xffa448, 0, 4, 2);
  glow.position.copy(flash.position);
  model.add(glow);
  let kick = 0, flashTime = 0;
  function pose() {
    model.position.set(0.34, -0.25 + kick * 0.035, -0.85 + kick * 0.045);
    model.rotation.set(0.035 + kick * 0.13, 0.48, -0.035);
    flash.visible = flashTime > 0;
    flash.scale.set(0.045, 0.045, 0.095);
    glow.intensity = flashTime > 0 ? 3 : 0;
  }
  pose();
  return {
    pulse() { kick = 1; flashTime = 0.055; pose(); },
    update(dt) {
      kick = Math.max(0, kick - dt * 7);
      flashTime = Math.max(0, flashTime - dt);
      pose();
    },
    setVisible(value) { model.visible = value; }
  };
}

export function createArcadeSession(scene, camera, obstacles, canvas, robots) {
  const model = createArcadeModel(scene, camera);
  const raycaster = new THREE.Raycaster();
  raycaster.far = 45;
  const scratch = new THREE.Vector3();
  const marks = [];
  const markGeometry = new THREE.CircleGeometry(0.045, 12);
  const markMaterial = new THREE.MeshBasicMaterial({ color: 0xffad59, side: THREE.DoubleSide });
  const normal = new THREE.Vector3();
  const forward = new THREE.Vector3(0, 0, 1);
  const chargeText = document.getElementById("charge");
  let active = false, heldKey = false, heldClick = false;
  let charge = 30, cooldown = 0, recharge = 0;
  let audio;
  function soundCue() {
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      audio ??= new Audio();
      if (audio.state === "suspended") audio.resume().catch(() => {});
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      const now = audio.currentTime;
      tone.type = "triangle";
      tone.frequency.setValueAtTime(170, now);
      tone.frequency.exponentialRampToValueAtTime(55, now + 0.07);
      volume.gain.setValueAtTime(0.035, now);
      volume.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      tone.connect(volume);
      volume.connect(audio.destination);
      tone.start(now);
      tone.stop(now + 0.09);
      tone.onended = () => { tone.disconnect(); volume.disconnect(); };
    } catch (_) { /* Звук необязателен. */ }
  }
  function markSurface(box, point) {
    const distances = [
      [Math.abs(point.x - box.min.x), -1, 0, 0], [Math.abs(point.x - box.max.x), 1, 0, 0],
      [Math.abs(point.y - box.min.y), 0, -1, 0], [Math.abs(point.y - box.max.y), 0, 1, 0],
      [Math.abs(point.z - box.min.z), 0, 0, -1], [Math.abs(point.z - box.max.z), 0, 0, 1]
    ];
    distances.sort((a, b) => a[0] - b[0]);
    normal.set(distances[0][1], distances[0][2], distances[0][3]);
    const mark = new THREE.Mesh(markGeometry, markMaterial);
    mark.position.copy(point).addScaledVector(normal, 0.012);
    mark.quaternion.setFromUnitVectors(forward, normal);
    scene.add(mark);
    marks.push(mark);
    if (marks.length > 50) scene.remove(marks.shift());
  }

  function display() {
    chargeText.textContent = recharge > 0 ? "Перезарядка…" : "Патроны " + charge + " / 30";
  }
  function pulse() {
    if (!active || cooldown > 0 || recharge > 0 || charge <= 0) return;
    charge--;
    if (charge === 0) recharge = 1.5;
    cooldown = 1 / 8;
    model.pulse();
    soundCue();
    camera.updateMatrixWorld();
    scene.updateMatrixWorld();
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    let distance = 45;
    let surface = null;
    for (const obstacle of obstacles) {
      if (raycaster.ray.intersectBox(obstacle, scratch)) {
        const hitDistance = scratch.distanceTo(raycaster.ray.origin);
        if (hitDistance < distance) { distance = hitDistance; surface = obstacle; }
      }
    }
    const targets = robots.targets();
    const hits = raycaster.intersectObjects(targets.map(target => target.body), true);
    if (hits.length && hits[0].distance < distance) {
      distance = hits[0].distance;
      const target = targets.find(item => {
        let object = hits[0].object;
        while (object) {
          if (object === item.body) return true;
          object = object.parent;
        }
        return false;
      });
      if (target) robots.hit(target);
      surface = null;
    }
    if (surface) {
      raycaster.ray.at(distance, scratch);
      markSurface(surface, scratch);
    }
    display();
  }
  function rechargeCharge() {
    if (active && recharge <= 0 && charge < 30) {
      recharge = 1.5;
      display();
    }
  }
  document.addEventListener("keydown", event => {
    if (!active) return;
    if (event.code === "KeyF" || event.code === "KeyR") {
      event.preventDefault();
      if (event.repeat) return;
      if (event.code === "KeyF") { heldKey = true; pulse(); }
      else rechargeCharge();
    }
  });
  document.addEventListener("keyup", event => { if (event.code === "KeyF") heldKey = false; });
  canvas.addEventListener("mousedown", event => {
    if (active && event.button === 0) { heldClick = true; pulse(); }
  });
  document.addEventListener("mouseup", event => { if (event.button === 0) heldClick = false; });
  display();
  return {
    reset() {
      charge = 30; cooldown = 0; recharge = 0;
      heldKey = false; heldClick = false;
      for (const mark of marks) scene.remove(mark);
      marks.length = 0;
      display();
    },
    setActive(value) {
      active = value;
      model.setVisible(value);
      if (!value) { heldKey = false; heldClick = false; }
    },
    update(dt) {
      if (!active || dt <= 0) return;
      cooldown = Math.max(0, cooldown - dt);
      if (recharge > 0) {
        recharge = Math.max(0, recharge - dt);
        if (recharge === 0) { charge = 30; display(); }
      }
      model.update(dt);
      if (heldKey || heldClick) pulse();
    }
  };
}

export function createRobotWaves(scene, obstacles, camera, onFinish) {
  const units = [];
  const healthLabel = document.getElementById("health");
  const waveLabel = document.getElementById("wave");
  const scoreLabel = document.getElementById("score");
  const damageLayer = document.getElementById("damage");
  const message = document.getElementById("wave-message");
  const bossMeter = document.getElementById("boss-meter");
  const bossHealth = document.getElementById("boss-health");
  const bossCount = document.getElementById("boss-count");
  const step = 0.8, nx = 39, nz = 59, x0 = -15.2, z0 = -23.2;
  let health = 100, wave = 1, score = 0, waiting = 0, damage = 0;
  let announced = 0, started = false, ended = false, navTimer = 0;
  const metal = new THREE.MeshStandardMaterial({ color: 0x455466, metalness: 0.6, roughness: 0.42 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x172332, metalness: 0.5 });
  const plate = new THREE.MeshStandardMaterial({ color: 0x8193a2, metalness: 0.5 });
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const jointGeo = new THREE.SphereGeometry(1, 10, 8);
  function clear(x, z, r) {
    if (x < -16 + r || x > 16 - r || z < -24 + r || z > 24 - r) return false;
    for (const b of obstacles) {
      if (b.max.y < 0.1) continue;
      const dx = Math.max(b.min.x - x, 0, x - b.max.x);
      const dz = Math.max(b.min.z - z, 0, z - b.max.z);
      if (dx * dx + dz * dz < r * r) return false;
    }
    return true;
  }
  function segment(x, z, tx, tz, r) {
    const n = Math.max(1, Math.ceil(Math.hypot(tx - x, tz - z) / 0.2));
    for (let i = 1; i <= n; i++) {
      if (!clear(x + (tx - x) * i / n, z + (tz - z) * i / n, r)) return false;
    }
    return true;
  }
  function grid(radius) {
    const open = new Uint8Array(nx * nz);
    for (let i = 0; i < open.length; i++) {
      open[i] = clear(x0 + (i % nx) * step, z0 + Math.floor(i / nx) * step, radius + 0.03) ? 1 : 0;
    }
    return { radius, open, dist: new Int32Array(nx * nz) };
  }
  const grids = [grid(0.72), grid(1.75)];
  function coords(i) { return [x0 + (i % nx) * step, z0 + Math.floor(i / nx) * step]; }
  function buildField(g) {
    g.dist.fill(-1);
    let root = -1, best = Infinity;
    for (let i = 0; i < g.open.length; i++) {
      if (!g.open[i]) continue;
      const [x, z] = coords(i);
      const d = (x - camera.position.x) ** 2 + (z - camera.position.z) ** 2;
      if (d < best) { best = d; root = i; }
    }
    if (root < 0) return;
    const queue = new Int32Array(nx * nz);
    let head = 0, tail = 0;
    queue[tail++] = root; g.dist[root] = 0;
    while (head < tail) {
      const i = queue[head++], col = i % nx;
      for (const j of [col > 0 ? i - 1 : -1, col < nx - 1 ? i + 1 : -1, i - nx, i + nx]) {
        if (j < 0 || j >= nx * nz || !g.open[j] || g.dist[j] !== -1) continue;
        const [ax, az] = coords(i), [bx, bz] = coords(j);
        if (!segment(ax, az, bx, bz, g.radius)) continue;
        g.dist[j] = g.dist[i] + 1; queue[tail++] = j;
      }
    }
  }
  function waypoint(u) {
    const x = u.body.position.x, z = u.body.position.z;
    const tx = camera.position.x, tz = camera.position.z;
    if (segment(x, z, tx, tz, u.radius)) return [tx, tz];
    const g = grids[u.boss ? 1 : 0];
    const cx = Math.round((x - x0) / step), cz = Math.round((z - z0) / step);
    let choice = null, best = Infinity;
    for (let iz = Math.max(0, cz - 2); iz <= Math.min(nz - 1, cz + 2); iz++) {
      for (let ix = Math.max(0, cx - 2); ix <= Math.min(nx - 1, cx + 2); ix++) {
        const i = iz * nx + ix;
        if (g.dist[i] < 0) continue;
        const [px, pz] = coords(i);
        const d = Math.hypot(px - x, pz - z);
        const value = g.dist[i] + d / step;
        if (d > 0.08 && value < best && segment(x, z, px, pz, u.radius)) {
          best = value; choice = [px, pz];
        }
      }
    }
    return choice;
  }
  function makeRobot(x, z, boss) {
    const body = new THREE.Group();
    const glow = new THREE.MeshStandardMaterial({ color: 0xff9b45, emissive: 0x652400 });
    function part(geo, mat, px, py, pz, sx, sy, sz, parent = body) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(px, py, pz); m.scale.set(sx, sy, sz);
      m.castShadow = true; parent.add(m); return m;
    }
    const limbs = [];
    for (const side of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(side * 0.24, 0.83, 0);
      body.add(leg); limbs.push(leg);
      part(boxGeo, metal, 0, -0.28, 0, 0.28, 0.55, 0.32, leg);
      part(jointGeo, dark, 0, -0.53, 0, 0.15, 0.15, 0.15, leg);
      part(boxGeo, plate, 0, -0.69, 0.06, 0.32, 0.25, 0.5, leg);
      part(jointGeo, dark, side * 0.56, 1.34, 0, 0.19, 0.19, 0.19);
      part(boxGeo, metal, side * 0.65, 1.04, 0, 0.25, 0.54, 0.3);
      part(boxGeo, plate, side * 0.65, 0.75, 0.06, 0.26, 0.23, 0.34);
    }
    part(boxGeo, dark, 0, 0.85, 0, 0.68, 0.25, 0.38);
    part(boxGeo, metal, 0, 1.19, 0, 0.85, 0.55, 0.45);
    part(boxGeo, plate, 0, 1.25, 0.23, 0.63, 0.32, 0.09);
    part(boxGeo, dark, 0, 1.57, 0, 0.24, 0.2, 0.23);
    part(boxGeo, metal, 0, 1.77, 0, 0.52, 0.35, 0.43);
    part(boxGeo, glow, 0, 1.79, 0.225, 0.37, 0.09, 0.025);
    part(boxGeo, glow, 0, 1.26, 0.285, 0.13, 0.15, 0.025);
    if (boss) body.scale.setScalar(2.45);
    body.position.set(x, 0.03, z);
    scene.add(body);
    return { body, limbs, glow, boss, radius: boss ? 1.75 : 0.72,
      hp: boss ? 50 : 3, warning: 0, flash: 0, phase: Math.random() * 6.28 };
  }
  function hud() {
    healthLabel.textContent = "Здоровье " + health;
    waveLabel.textContent = "Волна " + wave + " / 5";
    scoreLabel.textContent = "Счёт " + score;
    const boss = units.find(u => u.boss);
    bossMeter.hidden = !boss;
    if (boss) {
      bossHealth.value = boss.hp;
      bossCount.textContent = boss.hp + " / 50";
    }
  }
  function clearUnits() {
    for (const u of units) { scene.remove(u.body); u.glow.dispose(); }
    units.length = 0;
  }
  function bestScore() {
    try {
      const n = Number(localStorage.getItem("orbital-best"));
      return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
    } catch (_) { return 0; }
  }
  function finish(won) {
    ended = true;
    const best = Math.max(bestScore(), score);
    try { localStorage.setItem("orbital-best", String(best)); } catch (_) {}
    onFinish({ won, score, best });
  }
  function spawn() {
    const boss = wave === 5;
    const count = boss ? 1 : 3 + (wave - 1) * 2;
    const radius = boss ? 1.75 : 0.72;
    const candidates = [];
    for (let z = -22; z <= 22; z += 2) {
      for (let x = -14; x <= 14; x += 2) {
        if (clear(x, z, radius + 0.15) &&
            Math.hypot(x - camera.position.x, z - camera.position.z) >= 7) candidates.push([x, z]);
      }
    }
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    for (const [x, z] of candidates) {
      if (units.length >= Math.min(count, 12)) break;
      if (units.some(u => Math.hypot(u.body.position.x - x, u.body.position.z - z) < radius * 2 + 0.3)) continue;
      units.push(makeRobot(x, z, boss));
    }
    started = true; announced = 2; navTimer = 0;
    message.textContent = boss ? "Волна 5 · Босс" : "Волна " + wave;
    hud();
  }
  return {
    reset() {
      clearUnits();
      health = 100; wave = 1; score = 0; waiting = 0; damage = 0;
      announced = 0; started = false; ended = false; navTimer = 0;
      damageLayer.style.opacity = 0; message.textContent = ""; hud();
    },
    setTestWave(number) { wave = Math.max(1, Math.min(5, number)); hud(); },
    endTest() { if (!ended) { health = 0; hud(); finish(false); } },
    getWave: () => wave,
    targets: () => units,
    hit(u) {
      const index = units.indexOf(u);
      if (index < 0 || ended) return;
      u.hp--; u.flash = 0.15;
      if (u.boss) hud();
      if (u.hp <= 0) {
        scene.remove(u.body); u.glow.dispose(); units.splice(index, 1);
        score += 100; hud();
        if (wave === 5 && units.length === 0) finish(true);
      }
    },
    update(dt) {
      if (ended || dt <= 0) return;
      if (!started) spawn();
      announced = Math.max(0, announced - dt);
      if (announced === 0 && waiting === 0) message.textContent = "";
      damage = Math.max(0, damage - dt * 1.8);
      damageLayer.style.opacity = String(damage * 0.85);
      if (units.length === 0) {
        if (waiting === 0) { waiting = 5; message.textContent = "Следующая волна через 5 с"; }
        else {
          waiting = Math.max(0, waiting - dt);
          message.textContent = "Следующая волна через " + Math.ceil(waiting) + " с";
          if (waiting === 0) { wave++; spawn(); }
        }
        return;
      }
      navTimer -= dt;
      if (navTimer <= 0) { for (const g of grids) buildField(g); navTimer = 0.4; }
      for (const u of units) {
        const p = u.body.position;
        const dx = camera.position.x - p.x, dz = camera.position.z - p.z;
        const distance = Math.hypot(dx, dz);
        const contact = u.radius + 0.65;
        u.flash = Math.max(0, u.flash - dt);
        u.phase += dt * 7;
        const above = camera.position.y - 1.62 > (u.boss ? 4.8 : 1.95);
        if (distance > contact || above) {
          const next = waypoint(u);
          if (next) {
            const vx = next[0] - p.x, vz = next[1] - p.z;
            const len = Math.hypot(vx, vz);
            if (len > 0.001) {
              const amount = Math.min(len, dt * (u.boss ? 1.25 : 1.8));
              const x = p.x + vx / len * amount, z = p.z + vz / len * amount;
              if (clear(x, z, u.radius)) { p.x = x; p.z = z; }
              u.body.rotation.y = Math.atan2(vx, vz);
            }
          }
          u.warning = 0;
        } else {
          u.warning += dt;
          if (u.warning >= 0.5) {
            health = Math.max(0, health - 10); damage = 1; u.warning = -0.5; hud();
            if (health === 0) { finish(false); return; }
          }
        }
        u.limbs[0].rotation.x = Math.sin(u.phase) * 0.22;
        u.limbs[1].rotation.x = -Math.sin(u.phase) * 0.22;
        u.glow.emissive.setHex(u.flash > 0 ? 0xffffff : u.warning > 0 ? 0xff3108 : 0x652400);
      }
    }
  };
}
