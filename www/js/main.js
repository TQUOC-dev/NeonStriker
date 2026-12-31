import { InputController } from './core/input.js';
import { GameEngine } from './entities/engine.js';
import { UpdateClient } from './platform/updater.js';
import { UIController } from './ui/ui-controller.js';
import { synth } from './audio/synth.js';

const stageEl = document.getElementById('game-stage');
const canvasEl = document.getElementById('game-canvas');
const appShell = document.getElementById('app-shell');
const btnToggleFrame = document.getElementById('btn-toggle-frame');

let uiController = null;

const input = new InputController(canvasEl, () => {
  if (engine.state === 'playing') engine.triggerEmp();
});

const engine = new GameEngine(canvasEl, input, {
  onHudUpdate: (hud) => uiController && uiController.onHudUpdate(hud),
  onBanner: (sub, main, isBoss) => uiController && uiController.onBanner(sub, main, isBoss),
  onBannerHide: () => uiController && uiController.onBannerHide(),
  onGameOver: (summary) => uiController && uiController.onGameOver(summary),
});

const updater = new UpdateClient();
uiController = new UIController(engine, updater);

function syncCanvasSize() {
  const rect = stageEl.getBoundingClientRect();
  engine.resize(rect.width, rect.height);
}

window.addEventListener('resize', syncCanvasSize);
if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(syncCanvasSize).observe(stageEl);
}

btnToggleFrame.addEventListener('click', () => {
  synth.playClick();
  const isPhone = appShell.classList.contains('frame-phone');
  appShell.classList.toggle('frame-phone', !isPhone);
  appShell.classList.toggle('frame-full', isPhone);
  btnToggleFrame.textContent = isPhone ? '🖥 Toàn màn hình' : '📱 Khung ĐT';
  requestAnimationFrame(syncCanvasSize);
});

// Vòng lặp phụ cho Hangar preview tàu + đạn
let lastPreviewAt = performance.now();
function previewTick(now) {
  const dt = Math.min(0.05, (now - lastPreviewAt) / 1000);
  lastPreviewAt = now;
  uiController.updatePreviewAnimation(dt);
  requestAnimationFrame(previewTick);
}

// Khởi động
syncCanvasSize();
engine.startLoop();
requestAnimationFrame(previewTick);
updater.init();

// Hỗ trợ nút Back vật lý trên Android
window.__onAndroidBack = () => {
  if (engine.state === 'playing') {
    engine.pause();
    document.getElementById('pause-modal').classList.remove('hidden');
    return true;
  }
  if (!document.getElementById('hangar-screen').classList.contains('hidden')) {
    uiController.showMenu();
    return true;
  }
  return false;
};

if (window.NeonNative && typeof window.NeonNative.markBootSuccess === 'function') {
  window.NeonNative.markBootSuccess();
}
