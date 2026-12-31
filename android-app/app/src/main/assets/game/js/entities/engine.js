import { SHIPS_CONFIG } from '../config/ships.js';
import { WEAPONS_CONFIG } from '../config/weapons.js';
import { DIFFICULTIES_CONFIG } from '../config/difficulties.js';
import { ENEMY_TYPES, buildWavePlan } from '../config/waves.js';
import { ObjectPool } from '../core/pool.js';
import { storage } from '../core/storage.js';
import { synth } from '../audio/synth.js';
import { SpaceBackground } from '../graphics/background.js';
import {
  drawPlayerShip,
  drawFuryMegaLaser,
  drawEnemy,
  drawBoss,
  drawPlayerBullets,
  drawEnemyBullets,
  drawBeams,
  drawDrops,
  drawParticles,
  drawFloatingTexts,
  drawWatermark,
} from '../graphics/renderer.js';

export class GameEngine {
  constructor(canvas, input, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.input = input;
    this.cb = callbacks;

    this.w = 450;
    this.h = 800;
    this.dpr = 1;
    this.bg = new SpaceBackground(this.w, this.h);

    // Object Pools cố định (60 FPS, không tạo rác GC)
    this.playerBullets = new ObjectPool(340, () => ({
      kind: 'plasma',
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      speed: 650,
      damage: 15,
      radius: 5,
      color: '#00f7ff',
      life: 2,
      smokeTimer: 0,
      pierceLeft: 1,
      bouncesLeft: 0,
      lastHitId: -1,
    }));

    this.enemyBullets = new ObjectPool(520, () => ({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 5,
      color: '#ff1744',
      shape: 'spike',
      life: 8,
    }));

    this.enemies = new ObjectPool(90, () => ({
      uid: 0,
      type: 'drone',
      formation: 'v_shape',
      index: 0,
      count: 1,
      x: 0,
      y: 0,
      entryX: 0,
      entryY: 0,
      homeX: 0,
      homeY: 0,
      radius: 15,
      hp: 30,
      maxHp: 30,
      score: 100,
      coins: 2,
      color: '#00e5ff',
      accent: '#7c3aed',
      fireInterval: 2.5,
      fireTimer: 1.5,
      bulletSpeed: 200,
      age: 0,
      tilt: 0,
      hitFlash: 0,
    }));

    this.particles = new ObjectPool(500, () => ({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 3,
      color: '#00f3ff',
      life: 0.4,
      maxLife: 0.4,
    }));

    this.drops = new ObjectPool(90, () => ({
      kind: 'coin',
      x: 0,
      y: 0,
      vx: 0,
      vy: 80,
      value: 1,
      life: 14,
      magnetized: false,
    }));

    this.beams = new ObjectPool(56, () => ({
      kind: 'laser',
      x1: 0,
      y1: 0,
      x2: 0,
      y2: 0,
      width: 4,
      color: '#ff176b',
      life: 0.14,
      maxLife: 0.14,
      seed: 0,
    }));

    this.floatingTexts = new ObjectPool(48, () => ({
      x: 0,
      y: 0,
      vy: -36,
      text: '',
      color: '#ffd43b',
      size: 13,
      life: 0.7,
      maxLife: 0.7,
    }));

    this.state = 'menu';
    this.time = 0;
    this.lastFrame = 0;
    this.rafId = null;
    this.nextEnemyUid = 1;

    this.shipCfg = SHIPS_CONFIG.cyber_dart;
    this.diffCfg = DIFFICULTIES_CONFIG.normal;
    this.weaponId = 'plasma';
    this.player = {
      x: 225,
      y: 660,
      hp: 100,
      maxHp: 100,
      shields: 0,
      maxShield: 3,
      empCount: 1,
      tempPower: 0,
      fireTimer: 0,
      voidLaserTimer: 2.0,
      stingerTimer: 1.1,
      invulnTimer: 0,
      fury: 0,
      furyActive: false,
      furyTimer: 0,
      furyBeamTick: 0,
    };

    this.score = 0;
    this.runCoins = 0;
    this.wave = 1;
    this.wavePlan = null;
    this.waveTime = 0;
    this.spawnCursor = 0;
    this.waveClearDelay = 0;
    this.bannerTimer = 0;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.boss = null;
    this.lastHudSync = 0;
  }

  resize(cssWidth, cssHeight) {
    const safeW = Math.max(280, cssWidth);
    const safeH = Math.max(460, cssHeight);
    this.w = 450;
    this.h = Math.max(740, Math.min(980, Math.round((450 * safeH) / safeW)));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.bg.resize(this.w, this.h);
    this.input.setLogicalSize(this.w, this.h);

    this.player.x = Math.max(26, Math.min(this.w - 26, this.player.x));
    this.player.y = Math.max(70, Math.min(this.h - 46, this.player.y));
  }

  startLoop() {
    if (this.rafId !== null) return;
    this.lastFrame = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
      this.lastFrame = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  startMatch() {
    this.shipCfg = SHIPS_CONFIG[storage.data.selectedShip] || SHIPS_CONFIG.cyber_dart;
    this.diffCfg = DIFFICULTIES_CONFIG[storage.data.difficulty] || DIFFICULTIES_CONFIG.normal;
    this.weaponId = storage.data.selectedWeapon || 'plasma';

    this.playerBullets.clear();
    this.enemyBullets.clear();
    this.enemies.clear();
    this.particles.clear();
    this.drops.clear();
    this.beams.clear();
    this.floatingTexts.clear();

    const startShield = Math.min(
      this.shipCfg.maxShield,
      this.shipCfg.startShield + (this.diffCfg.bonusStartShield || 0)
    );
    const startEmp = this.shipCfg.passiveKey === 'valkyrie_fury' ? 2 : 1;

    this.player = {
      x: this.w * 0.5,
      y: this.h - 115,
      hp: this.shipCfg.hp,
      maxHp: this.shipCfg.hp,
      shields: startShield,
      maxShield: this.shipCfg.maxShield,
      empCount: startEmp,
      tempPower: 0,
      fireTimer: 0,
      voidLaserTimer: this.shipCfg.voidLaserInterval || 2.0,
      stingerTimer: this.shipCfg.stingerInterval || 1.1,
      invulnTimer: 1.0,
      fury: 0,
      furyActive: false,
      furyTimer: 0,
      furyBeamTick: 0,
    };

    this.score = 0;
    this.runCoins = 0;
    this.wave = 0;
    this.boss = null;
    this.waveClearDelay = 0;
    this.shakeTimer = 0;
    this.input.reset();
    this.state = 'playing';

    this._advanceNextWave();
    this._syncHud(true);
  }

  pause() {
    if (this.state === 'playing') this.state = 'paused';
  }

  resume() {
    if (this.state === 'paused') {
      this.input.reset();
      this.state = 'playing';
    }
  }

  returnToMenu() {
    this.state = 'menu';
    this.playerBullets.clear();
    this.enemyBullets.clear();
    this.enemies.clear();
    this.drops.clear();
    this.beams.clear();
    this.boss = null;
  }

  cycleWeaponInMatch() {
    if (this.state !== 'playing') return;
    const keys = Object.keys(WEAPONS_CONFIG);
    const idx = keys.indexOf(this.weaponId);
    this.weaponId = keys[(idx + 1) % keys.length];
    storage.selectWeapon(this.weaponId);
    synth.playClick();
    this._spawnFloatingText(
      this.player.x,
      this.player.y - 34,
      WEAPONS_CONFIG[this.weaponId].shortName,
      WEAPONS_CONFIG[this.weaponId].color,
      13
    );
    this._syncHud(true);
  }

  triggerEmp() {
    if (this.state !== 'playing' || this.player.empCount <= 0) return false;
    this.player.empCount -= 1;
    synth.playEmp();
    this._triggerShake(0.38, 10);

    const bm = this.beams.acquire();
    bm.kind = 'emp';
    bm.x1 = this.player.x;
    bm.y1 = this.player.y;
    bm.x2 = this.player.x;
    bm.y2 = this.player.y;
    bm.width = Math.max(this.w, this.h) * 1.15;
    bm.color = '#00f3ff';
    bm.life = 0.45;
    bm.maxLife = 0.45;

    for (let i = this.enemyBullets.active.length - 1; i >= 0; i--) {
      const eb = this.enemyBullets.active[i];
      this._spawnBurst(eb.x, eb.y, '#00f3ff', 2, 70);
      this.enemyBullets.releaseAt(i);
    }

    for (let i = this.enemies.active.length - 1; i >= 0; i--) {
      this._damageEnemyAt(i, 95, false);
    }
    if (this.boss) {
      this._damageBoss(160, false);
    }

    this._spawnFloatingText(this.w * 0.5, this.h * 0.45, 'EMP SHOCKWAVE!', '#00f3ff', 18);
    this._syncHud(true);
    return true;
  }

  _addFury(amount) {
    if (this.player.furyActive || this.state !== 'playing') return;
    const gain = amount * (this.shipCfg.furyGainMult || 1) * (this.diffCfg.furyGainMult || 1);
    this.player.fury = Math.min(100, this.player.fury + gain);
    if (this.player.fury >= 100) {
      this._activateFuryMode();
    }
  }

  _activateFuryMode() {
    this.player.fury = 100;
    this.player.furyActive = true;
    this.player.furyTimer = this.shipCfg.furyDuration || 5.5;
    this.player.furyBeamTick = 0;
    synth.playFuryActivate();
    this._triggerShake(0.32, 8);
    this.bg.triggerWarp(3.2);
    this._spawnFloatingText(this.w * 0.5, this.h * 0.38, 'SIÊU NỘ: BẤT TỬ & MEGA LASER!', '#ffd43b', 16);
    this._syncHud(true);
  }

  _updateFuryMode(dt) {
    if (!this.player.furyActive) return;
    this.player.furyTimer -= dt;
    const totalDur = this.shipCfg.furyDuration || 5.5;
    this.player.fury = Math.max(0, (this.player.furyTimer / totalDur) * 100);

    // Tia Mega Laser đốt sát thương liên tục toàn bộ địch trên cột thẳng đứng
    this.player.furyBeamTick -= dt;
    if (this.player.furyBeamTick <= 0) {
      this.player.furyBeamTick = 0.075;
      const beamHalfW = 44;
      const px = this.player.x;
      const py = this.player.y - 20;

      for (let i = this.enemies.active.length - 1; i >= 0; i--) {
        const e = this.enemies.active[i];
        if (e.y <= py && Math.abs(e.x - px) <= e.radius + beamHalfW) {
          this._spawnBurst(e.x, e.y, '#ffd43b', 3, 130);
          this._damageEnemyAt(i, 30 * this.shipCfg.damage, false);
        }
      }
      if (this.boss && this.boss.y <= py && Math.abs(this.boss.x - px) <= this.boss.radius + beamHalfW) {
        this._spawnBurst(px, this.boss.y + 24, '#ffd43b', 4, 150);
        this._damageBoss(38 * this.shipCfg.damage, false);
      }
    }

    if (this.player.furyTimer <= 0) {
      this.player.furyActive = false;
      this.player.fury = 0;
      this.player.invulnTimer = 1.0;
      // Xóa đạn gần tàu khi vừa tắt Nộ để an toàn
      for (let i = this.enemyBullets.active.length - 1; i >= 0; i--) {
        const eb = this.enemyBullets.active[i];
        if (Math.hypot(eb.x - this.player.x, eb.y - this.player.y) < 160) {
          this._spawnBurst(eb.x, eb.y, '#ffd43b', 2, 60);
          this.enemyBullets.releaseAt(i);
        }
      }
      this._syncHud(true);
    }
  }

  _advanceNextWave() {
    this.wave += 1;
    this.waveTime = 0;
    this.spawnCursor = 0;
    this.waveClearDelay = 0;
    this.bg.triggerWarp(2.2);

    if (this.shipCfg.passiveKey === 'shield_regen_2waves' && this.wave > 1 && (this.wave - 1) % 2 === 0) {
      if (this.player.shields < this.player.maxShield) {
        this.player.shields += 1;
        this._spawnFloatingText(this.player.x, this.player.y - 36, '+1 TITAN SHIELD', '#00ff88', 13);
      }
    }

    this.wavePlan = buildWavePlan(this.wave, this.w, this.diffCfg);
    if (this.wavePlan.isBoss) {
      this._spawnBoss(this.wavePlan.boss);
      synth.playBossWarning();
    }

    this.bannerTimer = 2.1;
    if (this.cb.onBanner) {
      this.cb.onBanner(this.wavePlan.bannerSub, this.wavePlan.bannerMain, this.wavePlan.isBoss);
    }
    this._syncHud(true);
  }

  _spawnBoss(cfg) {
    this.boss = {
      name: cfg.name,
      tier: cfg.tier,
      x: this.w * 0.5,
      y: -90,
      targetY: 132,
      radius: cfg.radius,
      hp: cfg.hp,
      maxHp: cfg.hp,
      score: cfg.score,
      coins: cfg.coins,
      age: 0,
      patternIdx: 0,
      patternTimer: 0,
      fireTimer: 0.9,
      spiralAngle: 0,
      hitFlash: 0,
    };
  }

  update(dt) {
    this.time += dt;
    this.bg.update(dt);

    if (this.state !== 'playing') return;

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0 && this.cb.onBannerHide) {
        this.cb.onBannerHide();
      }
    }
    if (this.shakeTimer > 0) this.shakeTimer -= dt;
    if (this.player.invulnTimer > 0) this.player.invulnTimer -= dt;

    const baseSpeed = 320 * this.shipCfg.speed;
    const delta = this.input.consumeDelta(dt, baseSpeed);
    const maxStep = 45 * this.shipCfg.speed;
    this.player.x += Math.max(-maxStep, Math.min(maxStep, delta.dx));
    this.player.y += Math.max(-maxStep, Math.min(maxStep, delta.dy));
    this.player.x = Math.max(24, Math.min(this.w - 24, this.player.x));
    this.player.y = Math.max(82, Math.min(this.h - 42, this.player.y));

    this._updateFuryMode(dt);
    this._updateShooting(dt);
    this._updateWaveSpawns(dt);
    this._updateEnemies(dt);
    this._updateBoss(dt);
    this._updatePlayerBullets(dt);
    this._updateEnemyBullets(dt);
    this._updateDrops(dt);
    this._updateEffects(dt);

    const waveFinished =
      this.wavePlan &&
      this.spawnCursor >= this.wavePlan.spawns.length &&
      this.enemies.active.length === 0 &&
      !this.boss;

    if (waveFinished) {
      this.waveClearDelay += dt;
      if (this.waveClearDelay >= 1.15) {
        this._advanceNextWave();
      }
    }

    if (this.time - this.lastHudSync >= 0.08) {
      this._syncHud(false);
    }
  }

  _getEffectiveWeaponLevel() {
    const baseLv = storage.getWeaponLevel(this.weaponId);
    return Math.min(8, baseLv + this.player.tempPower);
  }

  _updateShooting(dt) {
    const wCfg = WEAPONS_CONFIG[this.weaponId];
    const effLv = this._getEffectiveWeaponLevel();
    const rateMult = this.shipCfg.fireRate * (1 + Math.min(3, this.player.tempPower) * 0.07);
    const cooldown = Math.max(0.068, wCfg.baseCooldown / rateMult);

    this.player.fireTimer -= dt;
    if (this.player.fireTimer <= 0) {
      this.player.fireTimer = cooldown;
      this._fireMainWeapon(wCfg, effLv);
      if (!this.player.furyActive) synth.playShot(this.weaponId);
    }

    if (this.shipCfg.voidLaserInterval) {
      this.player.voidLaserTimer -= dt;
      if (this.player.voidLaserTimer <= 0) {
        this.player.voidLaserTimer = this.shipCfg.voidLaserInterval;
        this._firePiercingLaserLine(this.player.x - 14, this.player.y - 16, 36 * this.shipCfg.damage, 4.5, '#c039ff');
        this._firePiercingLaserLine(this.player.x + 14, this.player.y - 16, 36 * this.shipCfg.damage, 4.5, '#c039ff');
        synth.playShot('laser');
      }
    }

    if (this.shipCfg.passiveKey === 'twin_stinger') {
      this.player.stingerTimer -= dt;
      if (this.player.stingerTimer <= 0) {
        this.player.stingerTimer = this.shipCfg.stingerInterval || 1.1;
        this._spawnPlayerBullet('railgun', this.player.x - 12, this.player.y - 14, -22, -880, 26 * this.shipCfg.damage, 4, '#facc15', 2);
        this._spawnPlayerBullet('railgun', this.player.x + 12, this.player.y - 14, 22, -880, 26 * this.shipCfg.damage, 4, '#facc15', 2);
      }
    }
  }

  _rollPlayerDamage(baseDamage) {
    const isCrit = Math.random() < this.shipCfg.critChance;
    const dmg = baseDamage * this.shipCfg.damage * (isCrit ? this.shipCfg.critMult : 1);
    return { dmg, isCrit };
  }

  _fireMainWeapon(wCfg, effLv) {
    const px = this.player.x;
    const py = this.player.y - 20;
    const levelScale = 1 + (effLv - 1) * 0.16;
    const baseDmg = wCfg.baseDamage * levelScale;

    if (this.weaponId === 'plasma') {
      const streams = effLv >= 5 ? 5 : effLv >= 3 ? 3 : effLv >= 2 ? 2 : 1;
      if (streams === 1) {
        this._spawnPlayerBullet('plasma', px, py, 0, -720, baseDmg, 5, wCfg.color);
      } else if (streams === 2) {
        this._spawnPlayerBullet('plasma', px - 9, py, 0, -720, baseDmg * 0.85, 5, wCfg.color);
        this._spawnPlayerBullet('plasma', px + 9, py, 0, -720, baseDmg * 0.85, 5, wCfg.color);
      } else if (streams === 3) {
        this._spawnPlayerBullet('plasma', px, py - 4, 0, -740, baseDmg * 0.85, 5, wCfg.color);
        this._spawnPlayerBullet('plasma', px - 12, py, -65, -720, baseDmg * 0.78, 4.5, wCfg.color);
        this._spawnPlayerBullet('plasma', px + 12, py, 65, -720, baseDmg * 0.78, 4.5, wCfg.color);
      } else {
        const angles = [-0.24, -0.11, 0, 0.11, 0.24];
        for (const a of angles) {
          this._spawnPlayerBullet(
            'plasma',
            px + Math.sin(a) * 18,
            py,
            Math.sin(a) * 740,
            -Math.cos(a) * 740,
            baseDmg * 0.65,
            4.5,
            wCfg.color
          );
        }
      }
    } else if (this.weaponId === 'spread') {
      const pellets = effLv >= 5 ? 9 : effLv >= 3 ? 7 : 5;
      const spreadArc = effLv >= 5 ? 0.88 : 0.72;
      for (let i = 0; i < pellets; i++) {
        const t = pellets === 1 ? 0 : i / (pellets - 1) - 0.5;
        const angle = t * spreadArc;
        const spd = 650;
        this._spawnPlayerBullet(
          'spread',
          px + Math.sin(angle) * 10,
          py,
          Math.sin(angle) * spd,
          -Math.cos(angle) * spd,
          baseDmg * 0.72,
          4.2,
          wCfg.color
        );
      }
    } else if (this.weaponId === 'laser') {
      const width = 4 + Math.min(4, effLv * 0.65);
      this._firePiercingLaserLine(px, py, baseDmg * 1.15, width, wCfg.color);
      if (effLv >= 3) {
        this._firePiercingLaserLine(px - 18, py + 8, baseDmg * 0.55, width * 0.65, '#ff73b9');
        this._firePiercingLaserLine(px + 18, py + 8, baseDmg * 0.55, width * 0.65, '#ff73b9');
      }
    } else if (this.weaponId === 'missile') {
      const count = effLv >= 5 ? 4 : effLv >= 3 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * 16;
        const b = this._spawnPlayerBullet('missile', px + offset, py + 4, offset * 6, -390, baseDmg * 0.9, 6, wCfg.color);
        b.speed = 460;
        b.life = 2.8;
      }
    } else if (this.weaponId === 'chakram') {
      const count = effLv >= 4 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const angle = (i - (count - 1) / 2) * 0.32;
        const b = this._spawnPlayerBullet(
          'chakram',
          px + Math.sin(angle) * 12,
          py,
          Math.sin(angle) * 540,
          -Math.cos(angle) * 540,
          baseDmg * 0.95,
          8,
          wCfg.color,
          3
        );
        b.bouncesLeft = 2;
      }
    } else if (this.weaponId === 'nova') {
      const count = effLv >= 4 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const ox = count === 2 ? (i === 0 ? -12 : 12) : 0;
        this._spawnPlayerBullet('nova', px + ox, py, ox * 2, -520, baseDmg * 1.15, 8.5, wCfg.color);
      }
    } else if (this.weaponId === 'railgun') {
      const count = effLv >= 4 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const ox = count === 2 ? (i === 0 ? -10 : 10) : 0;
        this._spawnPlayerBullet('railgun', px + ox, py, 0, -980, baseDmg * 1.1, 5.5, wCfg.color, 2);
      }
    } else {
      const bolts = effLv >= 4 ? 2 : 1;
      for (let i = 0; i < bolts; i++) {
        const offset = bolts === 2 ? (i === 0 ? -10 : 10) : 0;
        this._spawnPlayerBullet('lightning', px + offset, py, offset * 2, -620, baseDmg, 6, wCfg.color);
      }
    }
  }

  _spawnPlayerBullet(kind, x, y, vx, vy, damage, radius, color, pierceLeft = 1) {
    const b = this.playerBullets.acquire();
    b.kind = kind;
    b.x = x;
    b.y = y;
    b.vx = vx;
    b.vy = vy;
    b.speed = Math.hypot(vx, vy) || 600;
    b.damage = damage;
    b.radius = radius;
    b.color = color;
    b.life = 2.4;
    b.smokeTimer = 0;
    b.pierceLeft = pierceLeft;
    b.bouncesLeft = 0;
    b.lastHitId = -1;
    return b;
  }

  _firePiercingLaserLine(x, startY, rawDamage, width, color) {
    const bm = this.beams.acquire();
    bm.kind = 'laser';
    bm.x1 = x;
    bm.y1 = startY;
    bm.x2 = x;
    bm.y2 = 0;
    bm.width = width;
    bm.color = color;
    bm.life = 0.13;
    bm.maxLife = 0.13;

    const halfW = width + 8;
    for (let i = this.enemies.active.length - 1; i >= 0; i--) {
      const e = this.enemies.active[i];
      if (e.y <= startY && Math.abs(e.x - x) <= e.radius + halfW) {
        const { dmg, isCrit } = this._rollPlayerDamage(rawDamage);
        this._spawnBurst(e.x, e.y, color, 4, 110);
        this._addFury(0.14);
        this._damageEnemyAt(i, dmg, isCrit);
      }
    }
    if (this.boss && this.boss.y <= startY && Math.abs(this.boss.x - x) <= this.boss.radius + halfW) {
      const { dmg, isCrit } = this._rollPlayerDamage(rawDamage);
      this._spawnBurst(x, this.boss.y + 18, color, 5, 130);
      this._addFury(0.14);
      this._damageBoss(dmg, isCrit);
    }
  }

  _updateWaveSpawns(dt) {
    if (!this.wavePlan || this.wavePlan.isBoss) return;
    this.waveTime += dt;
    while (this.spawnCursor < this.wavePlan.spawns.length) {
      const spec = this.wavePlan.spawns[this.spawnCursor];
      if (this.waveTime < spec.delay) break;
      this.spawnCursor += 1;

      const tCfg = ENEMY_TYPES[spec.type];
      const e = this.enemies.acquire();
      e.uid = this.nextEnemyUid++;
      e.type = spec.type;
      e.formation = spec.formation;
      e.index = spec.index;
      e.count = spec.count;
      e.x = spec.entryX;
      e.y = spec.entryY;
      e.entryX = spec.entryX;
      e.entryY = spec.entryY;
      e.homeX = spec.homeX;
      e.homeY = spec.homeY;
      e.radius = tCfg.radius;
      e.hp = Math.round(tCfg.baseHp * spec.hpScale);
      e.maxHp = e.hp;
      e.score = Math.round(tCfg.score * (this.diffCfg.scoreMult || 1));
      e.coins = Math.max(1, Math.round(tCfg.coins * (this.diffCfg.coinMult || 1)));
      e.color = tCfg.color;
      e.accent = tCfg.accent;
      const fireDiv = this.diffCfg.fireRateMult || 1;
      e.fireInterval = Math.max(0.75, (tCfg.fireInterval - this.wave * 0.04) / fireDiv);
      e.fireTimer = (0.7 + Math.random() * 1.3) / fireDiv;
      e.bulletSpeed = (tCfg.bulletSpeed + Math.min(95, this.wave * 5)) * (this.diffCfg.bulletSpeedMult || 1);
      e.age = 0;
      e.tilt = 0;
      e.hitFlash = 0;
    }
  }

  _updateEnemies(dt) {
    for (let i = this.enemies.active.length - 1; i >= 0; i--) {
      const e = this.enemies.active[i];
      e.age += dt;
      if (e.hitFlash > 0) e.hitFlash -= dt;

      let targetX = e.homeX;
      let targetY = e.homeY;
      if (e.age < 1.1) {
        const p = Math.min(1, e.age / 1.1);
        const ease = 1 - Math.pow(1 - p, 3);
        const prevX = e.x;
        e.x = e.entryX + (e.homeX - e.entryX) * ease;
        e.y = e.entryY + (e.homeY - e.entryY) * ease;
        e.tilt = Math.max(-0.45, Math.min(0.45, (e.x - prevX) * 0.08));
      } else {
        const t = e.age - 1.1;
        if (e.formation === 'v_shape') {
          targetX = e.homeX + Math.sin(t * 1.9) * 42;
          targetY = e.homeY + Math.sin(t * 3.1 + e.index * 0.3) * 16;
        } else if (e.formation === 'zigzag') {
          targetX = e.homeX + Math.sin(t * 2.8 + e.index * 0.45) * 58;
          targetY = e.homeY + Math.cos(t * 2.1) * 20;
        } else if (e.formation === 'circle') {
          const baseAngle = (e.index / Math.max(1, e.count)) * Math.PI * 2 + t * 1.5;
          const cx = this.w * 0.5 + Math.sin(t * 0.9) * 55;
          const cy = 185 + Math.cos(t * 1.1) * 22;
          targetX = cx + Math.cos(baseAngle) * 120;
          targetY = cy + Math.sin(baseAngle) * 68;
        } else {
          targetX = e.homeX + Math.sin(t * 2.2 + (e.index % 2 === 0 ? 0 : Math.PI)) * 38;
          targetY = e.homeY + Math.sin(t * 1.4) * 24;
        }

        const prevX = e.x;
        e.x += (targetX - e.x) * Math.min(1, dt * 4.5);
        e.y += (targetY - e.y) * Math.min(1, dt * 4.5);
        e.tilt = Math.max(-0.4, Math.min(0.4, (e.x - prevX) * 0.1));
      }

      // Địch bắn đạn ĐỎ/HỒNG GAI NHỌN (dễ phân biệt tuyệt đối với hạt vàng)
      e.fireTimer -= dt;
      if (e.fireTimer <= 0 && e.y > 30 && e.y < this.h * 0.72) {
        e.fireTimer = e.fireInterval * (0.85 + Math.random() * 0.35);
        const aim = Math.atan2(this.player.y - e.y, this.player.x - e.x);
        if (e.type === 'cruiser' || (this.diffCfg.extraBullets && e.type === 'interceptor')) {
          const spread = e.type === 'cruiser' ? 0.24 : 0.18;
          for (let k = -1; k <= 1; k++) {
            this._spawnEnemyBullet(
              e.x,
              e.y + 12,
              Math.cos(aim + k * spread) * e.bulletSpeed,
              Math.sin(aim + k * spread) * e.bulletSpeed,
              5.4,
              '#ff0055',
              e.type === 'cruiser' ? 'star' : 'spike'
            );
          }
        } else {
          this._spawnEnemyBullet(
            e.x,
            e.y + 10,
            Math.cos(aim) * e.bulletSpeed,
            Math.sin(aim) * e.bulletSpeed,
            4.8,
            '#ff1744',
            'spike'
          );
        }
      }

      const hitDist = e.radius + this.shipCfg.hitbox;
      if (Math.hypot(e.x - this.player.x, e.y - this.player.y) < hitDist) {
        this._damagePlayer(24);
        this._damageEnemyAt(i, 999, false);
      }
    }
  }

  _updateBoss(dt) {
    const b = this.boss;
    if (!b) return;

    b.age += dt;
    if (b.hitFlash > 0) b.hitFlash -= dt;

    if (b.y < b.targetY) {
      b.y += 110 * dt;
      return;
    }

    b.x = this.w * 0.5 + Math.sin(b.age * 1.15) * (this.w * 0.26);
    b.y = b.targetY + Math.sin(b.age * 2.0) * 14;

    b.patternTimer += dt;
    if (b.patternTimer >= 5.2) {
      b.patternTimer = 0;
      b.patternIdx = (b.patternIdx + 1) % 3;
    }

    const phase2 = b.hp < b.maxHp * 0.5 || Boolean(this.diffCfg.hellPatterns);
    const spdMult = this.diffCfg.bulletSpeedMult || 1.0;
    const rateDiv = this.diffCfg.fireRateMult || 1.0;

    b.fireTimer -= dt;
    if (b.fireTimer <= 0) {
      if (b.patternIdx === 0) {
        b.fireTimer = (phase2 ? 0.16 : 0.21) / rateDiv;
        b.spiralAngle += 0.34;
        const arms = phase2 ? 5 : 4;
        for (let k = 0; k < arms; k++) {
          const a = b.spiralAngle + (k * Math.PI * 2) / arms;
          this._spawnEnemyBullet(b.x, b.y + 12, Math.cos(a) * 175 * spdMult, Math.sin(a) * 175 * spdMult, 5.5, '#ff1744', 'spike');
        }
      } else if (b.patternIdx === 1) {
        b.fireTimer = (phase2 ? 0.85 : 1.05) / rateDiv;
        b.spiralAngle += 0.42;
        const total = 24;
        for (let k = 0; k < total; k++) {
          if (k % 8 === 0 || k % 8 === 1) continue;
          const a = b.spiralAngle + (k * Math.PI * 2) / total;
          this._spawnEnemyBullet(b.x, b.y + 10, Math.cos(a) * 165 * spdMult, Math.sin(a) * 165 * spdMult, 5.8, '#ff0055', 'star');
        }
      } else {
        b.fireTimer = (phase2 ? 0.42 : 0.55) / rateDiv;
        const aim = Math.atan2(this.player.y - b.y, this.player.x - b.x);
        for (let k = -2; k <= 2; k++) {
          const a = aim + k * 0.22;
          this._spawnEnemyBullet(b.x - 46, b.y + 18, Math.cos(a) * 205 * spdMult, Math.sin(a) * 205 * spdMult, 5.2, '#ff3b1f', 'spike');
          this._spawnEnemyBullet(b.x + 46, b.y + 18, Math.cos(a) * 205 * spdMult, Math.sin(a) * 205 * spdMult, 5.2, '#ff0055', 'spike');
        }
      }
    }

    if (Math.hypot(b.x - this.player.x, b.y - this.player.y) < b.radius * 0.82 + this.shipCfg.hitbox) {
      this._damagePlayer(30);
    }
  }

  _updatePlayerBullets(dt) {
    for (let i = this.playerBullets.active.length - 1; i >= 0; i--) {
      const b = this.playerBullets.active[i];
      b.life -= dt;

      if (b.kind === 'missile') {
        const target = this._findNearestEnemy(b.x, b.y);
        if (target) {
          const desired = Math.atan2(target.y - b.y, target.x - b.x);
          const current = Math.atan2(b.vy, b.vx);
          let diff = desired - current;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const turn = Math.max(-dt * 7.5, Math.min(dt * 7.5, diff));
          const nextA = current + turn;
          b.vx = Math.cos(nextA) * b.speed;
          b.vy = Math.sin(nextA) * b.speed;
        }
        b.smokeTimer -= dt;
        if (b.smokeTimer <= 0) {
          b.smokeTimer = 0.025;
          const p = this.particles.acquire();
          p.x = b.x;
          p.y = b.y + 4;
          p.vx = (Math.random() - 0.5) * 26;
          p.vy = 38 + Math.random() * 22;
          p.size = 3.2;
          p.color = '#39ff14';
          p.life = 0.24;
          p.maxLife = 0.24;
        }
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;

      // Nảy tường cho Cyber Chakram
      if (b.kind === 'chakram' && b.bouncesLeft > 0) {
        if (b.x <= 16 && b.vx < 0) {
          b.x = 16;
          b.vx = -b.vx;
          b.bouncesLeft -= 1;
        } else if (b.x >= this.w - 16 && b.vx > 0) {
          b.x = this.w - 16;
          b.vx = -b.vx;
          b.bouncesLeft -= 1;
        }
      }

      if (b.life <= 0 || b.y < -45 || b.y > this.h + 45 || b.x < -55 || b.x > this.w + 55) {
        this.playerBullets.releaseAt(i);
        continue;
      }

      let bulletRemoved = false;

      for (let j = this.enemies.active.length - 1; j >= 0; j--) {
        const e = this.enemies.active[j];
        if (b.lastHitId === e.uid) continue;
        if (Math.hypot(b.x - e.x, b.y - e.y) <= b.radius + e.radius) {
          let baseDmg = b.damage;
          if (b.kind === 'railgun' && e.type === 'cruiser') baseDmg *= 1.45;
          const { dmg, isCrit } = this._rollPlayerDamage(baseDmg);
          this._onPlayerBulletImpact(b, e.x, e.y, dmg, e);
          this._damageEnemyAt(j, dmg, isCrit);
          b.lastHitId = e.uid;
          b.pierceLeft -= 1;
          if (b.pierceLeft <= 0) {
            this.playerBullets.releaseAt(i);
            bulletRemoved = true;
          }
          break;
        }
      }
      if (bulletRemoved) continue;

      if (this.boss && b.lastHitId !== -999 && Math.hypot(b.x - this.boss.x, b.y - this.boss.y) <= b.radius + this.boss.radius * 0.86) {
        let baseDmg = b.damage;
        if (b.kind === 'railgun') baseDmg *= 1.45;
        const { dmg, isCrit } = this._rollPlayerDamage(baseDmg);
        this._onPlayerBulletImpact(b, b.x, b.y, dmg, null);
        this._damageBoss(dmg, isCrit);
        b.lastHitId = -999;
        b.pierceLeft -= 1;
        if (b.pierceLeft <= 0) {
          this.playerBullets.releaseAt(i);
        }
      }
    }
  }

  _onPlayerBulletImpact(bullet, hitX, hitY, dmg, primaryEnemy) {
    this._spawnBurst(hitX, hitY, bullet.color, 4, 120);
    this._addFury(bullet.kind === 'spread' ? 0.05 : 0.12);

    // Nova Cannon: vòng nổ xung kích diện rộng
    if (bullet.kind === 'nova') {
      const ring = this.beams.acquire();
      ring.kind = 'nova_ring';
      ring.x1 = hitX;
      ring.y1 = hitY;
      ring.x2 = hitX;
      ring.y2 = hitY;
      ring.width = 86;
      ring.color = '#ff8800';
      ring.life = 0.24;
      ring.maxLife = 0.24;

      this._spawnBurst(hitX, hitY, '#ff6b00', 10, 190);
      for (let k = this.enemies.active.length - 1; k >= 0; k--) {
        const other = this.enemies.active[k];
        if (other !== primaryEnemy && Math.hypot(other.x - hitX, other.y - hitY) <= 86) {
          this._damageEnemyAt(k, dmg * 0.55, false);
        }
      }
    }

    if (this.shipCfg.aoeBonus > 0) {
      const aoeDmg = dmg * this.shipCfg.aoeBonus;
      const aoeRadius = 64;
      this._spawnBurst(hitX, hitY, '#ffaa00', 5, 160);
      for (let k = this.enemies.active.length - 1; k >= 0; k--) {
        const other = this.enemies.active[k];
        if (other !== primaryEnemy && Math.hypot(other.x - hitX, other.y - hitY) <= aoeRadius) {
          this._damageEnemyAt(k, aoeDmg, false);
        }
      }
    }

    if (bullet.kind === 'lightning') {
      const effLv = this._getEffectiveWeaponLevel();
      const maxJumps = effLv >= 4 ? 3 : 2;
      let prevX = hitX;
      let prevY = hitY;
      const visited = new Set();
      if (primaryEnemy) visited.add(primaryEnemy);

      for (let jump = 0; jump < maxJumps; jump++) {
        let best = null;
        let bestIdx = -1;
        let bestDist = 175;
        for (let k = 0; k < this.enemies.active.length; k++) {
          const cand = this.enemies.active[k];
          if (visited.has(cand)) continue;
          const d = Math.hypot(cand.x - prevX, cand.y - prevY);
          if (d < bestDist) {
            bestDist = d;
            best = cand;
            bestIdx = k;
          }
        }
        if (!best) break;
        visited.add(best);

        const arc = this.beams.acquire();
        arc.kind = 'lightning';
        arc.x1 = prevX;
        arc.y1 = prevY;
        arc.x2 = best.x;
        arc.y2 = best.y;
        arc.width = 3;
        arc.color = '#d946ef';
        arc.life = 0.14;
        arc.maxLife = 0.14;
        arc.seed = Math.random() * 100;

        prevX = best.x;
        prevY = best.y;
        this._spawnBurst(best.x, best.y, '#e879f9', 4, 100);
        this._damageEnemyAt(bestIdx, dmg * 0.72, false);
      }
    }
  }

  _findNearestEnemy(x, y) {
    let best = this.boss;
    let bestDist = best ? Math.hypot(best.x - x, best.y - y) : Infinity;
    for (let i = 0; i < this.enemies.active.length; i++) {
      const e = this.enemies.active[i];
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    return best;
  }

  _damageEnemyAt(index, dmg, isCrit) {
    const e = this.enemies.active[index];
    if (!e) return;
    e.hp -= dmg;
    e.hitFlash = 0.06;
    if (isCrit) {
      this._spawnFloatingText(e.x, e.y - 16, 'CRIT!', '#f0abfc', 12);
    }

    if (e.hp <= 0) {
      const ex = e.x;
      const ey = e.y;
      const col = e.color;
      const score = e.score;
      const coins = e.coins;
      const type = e.type;
      this.enemies.releaseAt(index);

      this.score += score;
      this._addFury(type === 'cruiser' ? 3.5 : 1.8);
      synth.playExplosion(type === 'cruiser');
      this._spawnBurst(ex, ey, col, type === 'cruiser' ? 22 : 13, 210);
      this._maybeSpawnDrop(ex, ey, coins, type === 'cruiser' ? 0.34 : 0.2);
    } else {
      synth.playHit();
    }
  }

  _damageBoss(dmg, isCrit) {
    const b = this.boss;
    if (!b) return;
    b.hp -= dmg;
    b.hitFlash = 0.05;
    this._addFury(0.12);
    if (isCrit && Math.random() < 0.45) {
      this._spawnFloatingText(b.x + (Math.random() - 0.5) * 50, b.y, 'CRIT!', '#f0abfc', 14);
    }

    if (b.hp <= 0) {
      const bx = b.x;
      const by = b.y;
      this.score += b.score;
      this.runCoins += b.coins;
      storage.addCoins(b.coins);
      this._addFury(18);
      this.boss = null;
      synth.playExplosion(true);
      this._triggerShake(0.55, 13);
      this._spawnBurst(bx, by, '#ff1e8a', 46, 300);
      this._spawnBurst(bx, by, '#00f3ff', 32, 240);
      this._spawnFloatingText(bx, by, `+${b.coins} XU BOSS!`, '#ffd43b', 17);

      this._spawnDrop('power', bx - 32, by, 1);
      this._spawnDrop('shield', bx, by, 1);
      this._spawnDrop('emp', bx + 32, by, 1);
      this._syncHud(true);
    }
  }

  _maybeSpawnDrop(x, y, coinCount, bonusChance) {
    this._spawnDrop('coin', x, y, coinCount);
    const roll = Math.random();
    if (roll < bonusChance * 0.45) {
      this._spawnDrop('power', x + 12, y, 1);
    } else if (roll < bonusChance * 0.8) {
      this._spawnDrop('shield', x - 12, y, 1);
    } else if (roll < bonusChance) {
      this._spawnDrop('emp', x, y - 10, 1);
    }
  }

  _spawnDrop(kind, x, y, value) {
    const d = this.drops.acquire();
    d.kind = kind;
    d.x = x;
    d.y = y;
    d.vx = (Math.random() - 0.5) * 45;
    d.vy = 85;
    d.value = value;
    d.life = 14;
    d.magnetized = false;
  }

  _spawnEnemyBullet(x, y, vx, vy, radius, color, shape = 'spike') {
    const eb = this.enemyBullets.acquire();
    eb.x = x;
    eb.y = y;
    eb.vx = vx;
    eb.vy = vy;
    eb.radius = radius;
    eb.color = color;
    eb.shape = shape;
    eb.life = 8;
  }

  _updateEnemyBullets(dt) {
    for (let i = this.enemyBullets.active.length - 1; i >= 0; i--) {
      const eb = this.enemyBullets.active[i];
      eb.life -= dt;
      eb.x += eb.vx * dt;
      eb.y += eb.vy * dt;

      if (eb.life <= 0 || eb.x < -30 || eb.x > this.w + 30 || eb.y < -30 || eb.y > this.h + 30) {
        this.enemyBullets.releaseAt(i);
        continue;
      }

      const dist = Math.hypot(eb.x - this.player.x, eb.y - this.player.y);
      if (this.player.furyActive && dist <= 38) {
        // Hào quang Bất Tử tự thiêu hủy đạn địch chạm vào
        this._spawnBurst(eb.x, eb.y, '#ffd43b', 3, 90);
        this.enemyBullets.releaseAt(i);
        continue;
      }

      if (dist <= eb.radius + this.shipCfg.hitbox) {
        this.enemyBullets.releaseAt(i);
        this._damagePlayer(18);
      }
    }
  }

  _damagePlayer(rawAmount) {
    if (this.player.furyActive || this.player.invulnTimer > 0) return;

    // Nội tại Quantum Spectre: 22% né tránh đạn tự động
    if (this.shipCfg.passiveKey === 'quantum_phase' && Math.random() < 0.22) {
      this.player.invulnTimer = 0.55;
      this._spawnBurst(this.player.x, this.player.y, '#a78bfa', 10, 140);
      this._spawnFloatingText(this.player.x, this.player.y - 26, 'PHASE DODGE!', '#a78bfa', 12);
      return;
    }

    if (this.player.shields > 0) {
      this.player.shields -= 1;
      this.player.invulnTimer = 1.1;
      this._triggerShake(0.22, 6);
      this._spawnBurst(this.player.x, this.player.y, '#00f3ff', 16, 190);
      this._spawnFloatingText(this.player.x, this.player.y - 26, 'SHIELD BLOCK!', '#00f3ff', 13);
      synth.playExplosion(false);
      this._syncHud(true);
      return;
    }

    const amount = Math.max(6, Math.round(rawAmount * (this.diffCfg.playerDamageTakenMult || 1)));
    this.player.hp = Math.max(0, this.player.hp - amount);
    this.player.invulnTimer = 0.85;
    this._triggerShake(0.28, 8);
    this._spawnBurst(this.player.x, this.player.y, '#ff3355', 16, 190);
    synth.playExplosion(false);
    this._syncHud(true);

    if (this.player.hp <= 0) {
      this._endMatch();
    }
  }

  _endMatch() {
    this.state = 'gameover';
    synth.playExplosion(true);
    this._spawnBurst(this.player.x, this.player.y, '#ffffff', 34, 260);
    storage.updateHighScore(this.score);
    this._syncHud(true);
    if (this.cb.onGameOver) {
      this.cb.onGameOver({
        score: this.score,
        highScore: storage.data.highScore,
        wave: this.wave,
        coinsEarned: this.runCoins,
      });
    }
  }

  _updateDrops(dt) {
    const magnetR = this.shipCfg.magnetRadius;
    for (let i = this.drops.active.length - 1; i >= 0; i--) {
      const d = this.drops.active[i];
      d.life -= dt;

      const dx = this.player.x - d.x;
      const dy = this.player.y - d.y;
      const dist = Math.hypot(dx, dy);

      if (d.kind === 'coin' && dist < magnetR && dist > 1) {
        d.magnetized = true;
        const pull = 400;
        d.vx = (dx / dist) * pull;
        d.vy = (dy / dist) * pull;
      } else {
        d.magnetized = false;
        d.vx *= 0.96;
        d.vy = Math.min(115, d.vy + 45 * dt);
      }

      d.x += d.vx * dt;
      d.y += d.vy * dt;

      if (dist <= 26) {
        if (d.kind === 'coin') {
          this.runCoins += d.value;
          storage.addCoins(d.value);
          this._addFury(1.1);
          synth.playCoin();
          this._spawnFloatingText(d.x, d.y - 10, `+${d.value} XU`, '#00ffaa', 11);
        } else if (d.kind === 'power') {
          this._addFury(3.5);
          if (this.player.tempPower < 3) {
            this.player.tempPower += 1;
            this._spawnFloatingText(d.x, d.y - 14, 'OVERDRIVE +1', '#ff2e93', 13);
          } else {
            this.score += 350;
            this._spawnFloatingText(d.x, d.y - 14, '+350 MAX PWR', '#ff2e93', 12);
          }
          synth.playPowerup();
        } else if (d.kind === 'shield') {
          this._addFury(2.5);
          if (this.player.shields < this.player.maxShield) {
            this.player.shields += 1;
            this._spawnFloatingText(d.x, d.y - 14, '+1 SHIELD', '#00f3ff', 13);
          } else {
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + 20);
            this._spawnFloatingText(d.x, d.y - 14, '+20 HP', '#00ff88', 13);
          }
          synth.playPowerup();
        } else if (d.kind === 'emp') {
          this._addFury(2.5);
          if (this.player.empCount < 3) {
            this.player.empCount += 1;
            this._spawnFloatingText(d.x, d.y - 14, '+1 EMP BOMB', '#e879f9', 13);
          } else {
            this.score += 400;
            this._spawnFloatingText(d.x, d.y - 14, '+400 MAX EMP', '#e879f9', 12);
          }
          synth.playPowerup();
        }
        this.drops.releaseAt(i);
        this._syncHud(true);
        continue;
      }

      if (d.life <= 0 || d.y > this.h + 30) {
        this.drops.releaseAt(i);
      }
    }
  }

  _updateEffects(dt) {
    for (let i = this.particles.active.length - 1; i >= 0; i--) {
      const p = this.particles.active[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      if (p.life <= 0) this.particles.releaseAt(i);
    }

    for (let i = this.beams.active.length - 1; i >= 0; i--) {
      const bm = this.beams.active[i];
      bm.life -= dt;
      if (bm.life <= 0) this.beams.releaseAt(i);
    }

    for (let i = this.floatingTexts.active.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts.active[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      if (ft.life <= 0) this.floatingTexts.releaseAt(i);
    }
  }

  _spawnBurst(x, y, color, count, maxSpeed) {
    for (let i = 0; i < count; i++) {
      const p = this.particles.acquire();
      const a = Math.random() * Math.PI * 2;
      const spd = (0.25 + Math.random() * 0.75) * maxSpeed;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(a) * spd;
      p.vy = Math.sin(a) * spd;
      p.size = 2 + Math.random() * 3.2;
      p.color = color;
      p.life = 0.25 + Math.random() * 0.25;
      p.maxLife = p.life;
    }
  }

  _spawnFloatingText(x, y, text, color, size = 12) {
    const ft = this.floatingTexts.acquire();
    ft.x = Math.max(48, Math.min(this.w - 48, x));
    ft.y = y;
    ft.vy = -38;
    ft.text = text;
    ft.color = color;
    ft.size = size;
    ft.life = 0.72;
    ft.maxLife = 0.72;
  }

  _triggerShake(duration, intensity) {
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  _syncHud(force) {
    this.lastHudSync = this.time;
    if (!this.cb.onHudUpdate) return;
    this.cb.onHudUpdate({
      hp: Math.ceil(this.player.hp),
      maxHp: this.player.maxHp,
      shields: this.player.shields,
      maxShield: this.player.maxShield,
      empCount: this.player.empCount,
      powerLevel: this._getEffectiveWeaponLevel(),
      fury: Math.round(this.player.fury),
      furyActive: this.player.furyActive,
      difficulty: this.diffCfg,
      wave: this.wave,
      score: this.score,
      coins: storage.data.coins,
      weaponId: this.weaponId,
      boss: this.boss
        ? {
            name: this.boss.name,
            hp: Math.max(0, this.boss.hp),
            maxHp: this.boss.maxHp,
            phase: this.boss.hp < this.boss.maxHp * 0.5 ? 'PHASE 2 • OVERDRIVE' : 'PHASE 1',
          }
        : null,
      force,
    });
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    if (this.shakeTimer > 0) {
      const mag = this.shakeIntensity * (this.shakeTimer / 0.35);
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    this.bg.draw(ctx);

    if (this.state !== 'menu') {
      if (this.player.furyActive && this.player.hp > 0) {
        drawFuryMegaLaser(ctx, this.player.x, this.player.y, this.shipCfg, this.time);
      }

      drawDrops(ctx, this.drops.active, this.time, this.player.x, this.player.y);
      drawBeams(ctx, this.beams.active);
      drawPlayerBullets(ctx, this.playerBullets.active, this.time);

      for (let i = 0; i < this.enemies.active.length; i++) {
        drawEnemy(ctx, this.enemies.active[i], this.time);
      }
      if (this.boss) {
        drawBoss(ctx, this.boss, this.time);
      }

      drawEnemyBullets(ctx, this.enemyBullets.active, this.time);

      if (this.player.hp > 0) {
        drawPlayerShip(ctx, this.player.x, this.player.y, this.shipCfg, this.time, {
          shields: this.player.shields,
          invulnTimer: this.player.invulnTimer,
          showHitbox: this.input.isDragging,
          furyActive: this.player.furyActive,
          furyRatio: this.player.fury / 100,
        });
      }

      drawParticles(ctx, this.particles.active);
      drawFloatingTexts(ctx, this.floatingTexts.active);
      drawWatermark(ctx, this.h);
    }

    ctx.restore();
  }
}
