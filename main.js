import * as THREE from "three";
import { createArena, createArcadeSession, createRobotWaves } from "./arena.js";
import { createPlayer } from "./player.js";
import { createScreen } from "./screen.js";

const viewport = document.getElementById("viewport");

function startGame() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  viewport.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x080e19);
  const camera = new THREE.PerspectiveCamera(72, 1, 0.08, 100);
  const arena = createArena(scene);
  const player = createPlayer(camera, arena.obstacles, arena.bounds, renderer.domElement);
  const robots = createRobotWaves(scene, arena.obstacles, camera, result => screen.finish(result));
  const arcade = createArcadeSession(scene, camera, arena.obstacles, renderer.domElement, robots);
  const screen = createScreen(renderer.domElement, player, () => {
    player.reset();
    arcade.reset();
    robots.reset();
  });
  const qa = new URLSearchParams(location.search).get("qa") === "1";
  const performanceLabel = document.getElementById("performance");
  const qaPanel = document.getElementById("qa-panel");
  qaPanel.hidden = !qa;
  if (qa) {
    const events = document.getElementById("qa-events");
    const logEvent = event => {
      events.textContent = event.type + " · " + document.visibilityState +
        " · фокус " + (document.hasFocus() ? "да" : "нет") + " · " +
        new Date().toLocaleTimeString();
    };
    document.addEventListener("visibilitychange", logEvent);
    window.addEventListener("blur", logEvent);
    window.addEventListener("focus", logEvent);
    document.getElementById("qa-boss").addEventListener("click", () => {
      screen.startTest();
      robots.setTestWave(5);
      resetMeter();
    });
    document.getElementById("qa-end").addEventListener("click", () => {
      if (screen.isPlaying()) robots.endTest();
    });
  }
  let meterStart, meterWave, frames = 0, updateTotal = 0, renderTotal = 0;
  function resetMeter() {
    meterStart = undefined; meterWave = undefined;
    frames = 0; updateTotal = 0; renderTotal = 0;
  }
  function measure(time, updateMs, renderMs) {
    const wave = robots.getWave();
    if (meterStart === undefined || meterWave !== wave) {
      resetMeter(); meterStart = time; meterWave = wave;
    }
    frames++; updateTotal += updateMs; renderTotal += renderMs;
    performanceLabel.hidden = !qa && wave !== 5;
    if (time - meterStart >= 1000) {
      const fps = frames * 1000 / (time - meterStart);
      performanceLabel.textContent = fps.toFixed(1) + " FPS · логика " +
        (updateTotal / frames).toFixed(1) + " мс · рендер CPU " +
        (renderTotal / frames).toFixed(1) + " мс · вызовы " + renderer.info.render.calls;
      meterStart = time; frames = 0; updateTotal = 0; renderTotal = 0;
    }
  }
  let needsRender = true;

  function resize() {
    const width = Math.max(viewport.clientWidth, 1);
    const height = Math.max(viewport.clientHeight, 1);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    needsRender = true;
  }
  window.addEventListener("resize", resize);
  resize();

  let previousTime;
  function frame(time) {
    if (screen.isPlaying() && (document.hidden ||
        (previousTime !== undefined && time - previousTime > 1000))) {
      screen.pause();
    }
    if (screen.isPlaying()) {
      const updateStart = performance.now();
      const dt = previousTime === undefined ? 0 : Math.min((time - previousTime) / 1000, 0.1);
      previousTime = time;
      player.update(dt);
      robots.update(dt);
      if (!screen.isPlaying()) {
        arcade.setActive(false);
        renderer.render(scene, camera);
        needsRender = false;
        requestAnimationFrame(frame);
        return;
      }
      arcade.setActive(true);
      arcade.update(dt);
      const renderStart = performance.now();
      renderer.render(scene, camera);
      const renderEnd = performance.now();
      measure(time, renderStart - updateStart, renderEnd - renderStart);
      needsRender = false;
    } else {
      resetMeter();
      performanceLabel.hidden = true;
      arcade.setActive(false);
      previousTime = undefined;
      if (needsRender) {
        renderer.render(scene, camera);
        needsRender = false;
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

try {
  startGame();
} catch (error) {
  document.getElementById("status").textContent = "Не удалось запустить 3D. Открой игру в браузере с поддержкой WebGL.";
  document.getElementById("start").disabled = true;
  console.error(error);
}
