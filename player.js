export function createPlayer(camera, obstacles, bounds, canvas) {
  const keys = new Set();
  const radius = 0.32, height = 1.8, eye = 1.62, floor = 0.025;
  const skin = 0.001, epsilon = 0.00001;
  const position = { x: 0, y: floor, z: 15 };
  const ceiling = 6.1;
  let mode = null, yaw = 0, pitch = 0, vertical = 0;
  let grounded = true, jumpQueued = false;
  const controls = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowLeft", "ArrowRight",
    "ArrowUp", "ArrowDown", "ShiftLeft", "ShiftRight", "Space"]);

  function syncCamera() {
    camera.position.set(position.x, position.y + eye, position.z);
    camera.rotation.order = "YXZ";
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
  }
  function look(dx, dy) {
    yaw -= dx;
    pitch = Math.max(-Math.PI / 2 + 0.03, Math.min(Math.PI / 2 - 0.03, pitch - dy));
  }
  document.addEventListener("keydown", event => {
    if (!mode || !controls.has(event.code)) return;
    event.preventDefault();
    keys.add(event.code);
    if (event.code === "Space" && !event.repeat) jumpQueued = true;
  });
  document.addEventListener("keyup", event => keys.delete(event.code));
  document.addEventListener("mousemove", event => {
    if (mode === "pointer" && document.pointerLockElement === canvas) {
      look(event.movementX * 0.0022, event.movementY * 0.0022);
      syncCamera();
    }
  });
  function overlaps(minA, maxA, minB, maxB) {
    return maxA > minB + epsilon && minA < maxB - epsilon;
  }
  function horizontal(axis, delta) {
    if (!delta) return;
    const other = axis === "x" ? "z" : "x";
    const lower = axis === "x" ? bounds.minX : bounds.minZ;
    const upper = axis === "x" ? bounds.maxX : bounds.maxZ;
    const old = position[axis];
    let target = Math.max(lower + radius + skin, Math.min(upper - radius - skin, old + delta));
    for (const box of obstacles) {
      if (!overlaps(position.y, position.y + height, box.min.y, box.max.y) ||
          !overlaps(position[other] - radius, position[other] + radius, box.min[other], box.max[other])) continue;
      if (delta > 0 && old + radius <= box.min[axis] + skin + epsilon &&
          target + radius >= box.min[axis]) {
        target = Math.min(target, box.min[axis] - radius - skin);
      } else if (delta < 0 && old - radius >= box.max[axis] - skin - epsilon &&
          target - radius <= box.max[axis]) {
        target = Math.max(target, box.max[axis] + radius + skin);
      }
    }
    position[axis] = target;
  }
  function moveVertical(dt) {
    vertical -= 19 * dt;
    const old = position.y;
    let target = old + vertical * dt;
    let hit = false;
    if (target <= floor) { target = floor; hit = true; }
    if (target + height >= ceiling) { target = ceiling - height; hit = true; }
    for (const box of obstacles) {
      if (!overlaps(position.x - radius, position.x + radius, box.min.x, box.max.x) ||
          !overlaps(position.z - radius, position.z + radius, box.min.z, box.max.z)) continue;
      if (vertical <= 0 && old >= box.max.y - epsilon && target <= box.max.y) {
        target = box.max.y; hit = true;
      } else if (vertical > 0 && old + height <= box.min.y + epsilon && target + height >= box.min.y) {
        target = box.min.y - height; hit = true;
      }
    }
    position.y = target;
    grounded = hit && vertical <= 0;
    if (hit) vertical = 0;
  }
  syncCamera();
  return {
    reset() {
      position.x = 0; position.y = floor; position.z = 15;
      yaw = 0; pitch = 0; vertical = 0; grounded = true;
      keys.clear(); jumpQueued = false;
      syncCamera();
    },
    setMode(nextMode) {
      mode = nextMode;
      keys.clear();
      jumpQueued = false;
    },
    update(dt) {
      if (!mode || dt <= 0) return;
      dt = Math.min(dt, 0.1);
      const pressed = code => keys.has(code) ? 1 : 0;
      const steps = Math.ceil(dt / (1 / 120));
      const step = dt / steps;
      for (let i = 0; i < steps; i++) {
        look((pressed("ArrowRight") - pressed("ArrowLeft")) * 1.9 * step,
          (pressed("ArrowDown") - pressed("ArrowUp")) * 1.5 * step);
        if (jumpQueued) {
          if (grounded) { vertical = 10; grounded = false; }
          jumpQueued = false;
        }
        let forward = pressed("KeyW") - pressed("KeyS");
        let right = pressed("KeyD") - pressed("KeyA");
        const length = Math.hypot(forward, right);
        if (length > 1) { forward /= length; right /= length; }
        const speed = keys.has("ShiftLeft") || keys.has("ShiftRight") ? 8.5 : 5;
        const dx = (-Math.sin(yaw) * forward + Math.cos(yaw) * right) * speed * step;
        const dz = (-Math.cos(yaw) * forward - Math.sin(yaw) * right) * speed * step;
        horizontal("x", dx);
        horizontal("z", dz);
        moveVertical(step);
      }
      syncCamera();
    }
  };
}
