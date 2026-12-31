import { SHIPS_CONFIG } from '../config/ships.js';
import { WEAPONS_CONFIG } from '../config/weapons.js';
import { DIFFICULTIES_CONFIG } from '../config/difficulties.js';

const STORAGE_KEY = 'neon_striker_save_v1';

const DEFAULT_SAVE = {
  coins: 9999999,
  starter9999999Granted: true,
  highScore: 0,
  unlockedShips: ['cyber_dart'],
  selectedShip: 'cyber_dart',
  selectedWeapon: 'plasma',
  difficulty: 'normal',
  weaponLevels: {
    plasma: 1,
    spread: 1,
    laser: 1,
    missile: 1,
    lightning: 1,
    chakram: 1,
    nova: 1,
    railgun: 1,
  },
  soundEnabled: true,
  githubRepo: 'TQUOC-dev/NeonStriker',
};

function cloneDefault() {
  return JSON.parse(JSON.stringify(DEFAULT_SAVE));
}

function sanitizeSave(raw) {
  const data = cloneDefault();
  if (!raw || typeof raw !== 'object') return data;

  if (Number.isFinite(raw.coins) && raw.coins >= 0) data.coins = Math.floor(raw.coins);
  if (raw.starter9999999Granted !== true) {
    data.coins = Math.max(data.coins, 9999999);
    data.starter9999999Granted = true;
  }
  if (Number.isFinite(raw.highScore) && raw.highScore >= 0) data.highScore = Math.floor(raw.highScore);

  if (Array.isArray(raw.unlockedShips)) {
    const valid = raw.unlockedShips.filter((id) => Boolean(SHIPS_CONFIG[id]));
    if (!valid.includes('cyber_dart')) valid.unshift('cyber_dart');
    data.unlockedShips = [...new Set(valid)];
  }

  if (SHIPS_CONFIG[raw.selectedShip] && data.unlockedShips.includes(raw.selectedShip)) {
    data.selectedShip = raw.selectedShip;
  }
  if (WEAPONS_CONFIG[raw.selectedWeapon]) {
    data.selectedWeapon = raw.selectedWeapon;
  }
  if (DIFFICULTIES_CONFIG[raw.difficulty]) {
    data.difficulty = raw.difficulty;
  }

  if (raw.weaponLevels && typeof raw.weaponLevels === 'object') {
    for (const id of Object.keys(WEAPONS_CONFIG)) {
      const lv = Number(raw.weaponLevels[id]);
      if (Number.isFinite(lv)) {
        data.weaponLevels[id] = Math.max(1, Math.min(WEAPONS_CONFIG[id].maxLevel, Math.floor(lv)));
      }
    }
  }

  if (typeof raw.soundEnabled === 'boolean') data.soundEnabled = raw.soundEnabled;
  if (typeof raw.githubRepo === 'string' && raw.githubRepo.includes('/')) {
    data.githubRepo = raw.githubRepo.trim();
  }
  return data;
}

class SaveManager {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      if (window.NeonNative && typeof window.NeonNative.loadSave === 'function') {
        const nativeRaw = window.NeonNative.loadSave();
        if (nativeRaw) {
          const parsedRaw = JSON.parse(nativeRaw);
          const sanitized = sanitizeSave(parsedRaw);
          const json = JSON.stringify(sanitized);
          localStorage.setItem(STORAGE_KEY, json);
          if (parsedRaw.starter9999999Granted !== true && typeof window.NeonNative.writeSave === 'function') {
            window.NeonNative.writeSave(json);
          }
          return sanitized;
        }
      }
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsedRaw = JSON.parse(raw);
        const sanitized = sanitizeSave(parsedRaw);
        if (parsedRaw.starter9999999Granted !== true) {
          const json = JSON.stringify(sanitized);
          localStorage.setItem(STORAGE_KEY, json);
          if (window.NeonNative && typeof window.NeonNative.writeSave === 'function') {
            window.NeonNative.writeSave(json);
          }
        }
        return sanitized;
      }
    } catch (_) {}
    return cloneDefault();
  }

  save() {
    const json = JSON.stringify(this.data);
    try {
      localStorage.setItem(STORAGE_KEY, json);
    } catch (_) {}
    try {
      if (window.NeonNative && typeof window.NeonNative.writeSave === 'function') {
        window.NeonNative.writeSave(json);
      }
    } catch (_) {}
  }

  addCoins(amount) {
    if (!Number.isFinite(amount) || amount <= 0) return;
    this.data.coins += Math.floor(amount);
    this.save();
  }

  updateHighScore(score) {
    if (score > this.data.highScore) {
      this.data.highScore = Math.floor(score);
      this.save();
      return true;
    }
    return false;
  }

  isShipUnlocked(shipId) {
    return this.data.unlockedShips.includes(shipId);
  }

  unlockShip(shipId) {
    const cfg = SHIPS_CONFIG[shipId];
    if (!cfg || this.isShipUnlocked(shipId)) return false;
    if (this.data.coins < cfg.cost) return false;
    this.data.coins -= cfg.cost;
    this.data.unlockedShips.push(shipId);
    this.data.selectedShip = shipId;
    this.save();
    return true;
  }

  selectShip(shipId) {
    if (!this.isShipUnlocked(shipId)) return false;
    this.data.selectedShip = shipId;
    this.save();
    return true;
  }

  selectWeapon(weaponId) {
    if (!WEAPONS_CONFIG[weaponId]) return false;
    this.data.selectedWeapon = weaponId;
    this.save();
    return true;
  }

  setDifficulty(diffId) {
    if (!DIFFICULTIES_CONFIG[diffId]) return false;
    this.data.difficulty = diffId;
    this.save();
    return true;
  }

  getWeaponLevel(weaponId) {
    return this.data.weaponLevels[weaponId] || 1;
  }

  upgradeWeapon(weaponId) {
    const cfg = WEAPONS_CONFIG[weaponId];
    if (!cfg) return false;
    const lv = this.getWeaponLevel(weaponId);
    if (lv >= cfg.maxLevel) return false;
    const cost = cfg.upgradeCosts[lv];
    if (this.data.coins < cost) return false;
    this.data.coins -= cost;
    this.data.weaponLevels[weaponId] = lv + 1;
    this.data.selectedWeapon = weaponId;
    this.save();
    return true;
  }

  setSoundEnabled(enabled) {
    this.data.soundEnabled = Boolean(enabled);
    this.save();
  }

  setGithubRepo(repo) {
    if (repo && repo.includes('/')) {
      this.data.githubRepo = repo.trim();
      this.save();
    }
  }
}

export const storage = new SaveManager();
