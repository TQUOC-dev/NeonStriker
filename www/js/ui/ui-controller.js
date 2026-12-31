import { SHIPS_CONFIG, SHIPS_LIST } from '../config/ships.js';
import { WEAPONS_CONFIG, WEAPONS_LIST, getWeaponUpgradeCost } from '../config/weapons.js';
import { DIFFICULTIES_CONFIG, DIFFICULTIES_LIST } from '../config/difficulties.js';
import { storage } from '../core/storage.js';
import { synth } from '../audio/synth.js';
import {
  drawPlayerShip,
  renderShipMiniPreview,
  renderShipCardThumbnail,
  renderWeaponCardThumbnail,
} from '../graphics/renderer.js';

export class UIController {
  constructor(engine, updater) {
    this.engine = engine;
    this.updater = updater;

    this.hangarTab = 'ships';
    this.previewShipId = storage.data.selectedShip;
    this.previewWeaponId = storage.data.selectedWeapon;
    this.previewTime = 0;
    this.previewBullets = [];
    this.previewFireTimer = 0;
    this.lastCheckResult = null;

    this._cacheElements();
    this._bindEvents();
    this.renderDifficultySelector();
    this.refreshMenu();
    this.syncSoundIcons();
  }

  _cacheElements() {
    this.el = {
      menuScreen: document.getElementById('menu-screen'),
      hangarScreen: document.getElementById('hangar-screen'),
      hud: document.getElementById('hud'),
      pauseModal: document.getElementById('pause-modal'),
      gameoverModal: document.getElementById('gameover-modal'),
      otaModal: document.getElementById('ota-modal'),

      menuCoins: document.getElementById('menu-coins'),
      menuHighscore: document.getElementById('menu-highscore'),
      menuShipCanvas: document.getElementById('menu-ship-canvas'),
      menuShipName: document.getElementById('menu-ship-name'),
      menuWeaponChip: document.getElementById('menu-weapon-chip'),
      difficultyGrid: document.getElementById('difficulty-grid'),
      difficultyDesc: document.getElementById('difficulty-desc'),
      btnMenuSound: document.getElementById('btn-menu-sound'),
      btnHudSound: document.getElementById('btn-hud-sound'),

      hangarCoins: document.getElementById('hangar-coins'),
      hangarPreviewCanvas: document.getElementById('hangar-preview-canvas'),
      previewShipBadge: document.getElementById('preview-ship-badge'),
      previewWeaponBadge: document.getElementById('preview-weapon-badge'),
      tabShips: document.getElementById('tab-ships'),
      tabWeapons: document.getElementById('tab-weapons'),
      hangarList: document.getElementById('hangar-list'),

      hudHpFill: document.getElementById('hud-hp-fill'),
      hudHpText: document.getElementById('hud-hp-text'),
      hudShields: document.getElementById('hud-shields'),
      hudPowerBadge: document.getElementById('hud-power-badge'),
      hudFuryFill: document.getElementById('hud-fury-fill'),
      hudFuryText: document.getElementById('hud-fury-text'),
      hudWave: document.getElementById('hud-wave'),
      hudDiff: document.getElementById('hud-diff'),
      hudScore: document.getElementById('hud-score'),
      hudCoins: document.getElementById('hud-coins'),
      hudWeaponName: document.getElementById('hud-weapon-name'),
      hudEmpCount: document.getElementById('hud-emp-count'),
      btnEmp: document.getElementById('btn-emp'),

      bossHud: document.getElementById('boss-hud'),
      bossName: document.getElementById('boss-name'),
      bossPhase: document.getElementById('boss-phase'),
      bossHpFill: document.getElementById('boss-hp-fill'),

      stageBanner: document.getElementById('stage-banner'),
      stageBannerSub: document.getElementById('stage-banner-sub'),
      stageBannerMain: document.getElementById('stage-banner-main'),

      goScore: document.getElementById('go-score'),
      goHighscore: document.getElementById('go-highscore'),
      goWave: document.getElementById('go-wave'),
      goCoins: document.getElementById('go-coins'),

      otaVersionText: document.getElementById('ota-version-text'),
      otaRepoInput: document.getElementById('ota-repo-input'),
      otaStatusBox: document.getElementById('ota-status-box'),
      btnOtaInstall: document.getElementById('btn-ota-install'),
    };
  }

  _bindEvents() {
    document.getElementById('btn-play').addEventListener('click', () => {
      synth.unlock();
      synth.playClick();
      this.startMatch();
    });

    document.getElementById('btn-hangar').addEventListener('click', () => {
      synth.unlock();
      synth.playClick();
      this.openHangar();
    });

    document.getElementById('btn-hangar-back').addEventListener('click', () => {
      synth.playClick();
      this.el.hangarScreen.classList.add('hidden');
      this.el.menuScreen.classList.remove('hidden');
      this.refreshMenu();
    });

    this.el.tabShips.addEventListener('click', () => {
      synth.playClick();
      this.hangarTab = 'ships';
      this.el.tabShips.classList.add('active');
      this.el.tabWeapons.classList.remove('active');
      this.renderHangarList();
    });

    this.el.tabWeapons.addEventListener('click', () => {
      synth.playClick();
      this.hangarTab = 'weapons';
      this.el.tabWeapons.classList.add('active');
      this.el.tabShips.classList.remove('active');
      this.renderHangarList();
    });

    const toggleSound = () => {
      synth.unlock();
      const next = !storage.data.soundEnabled;
      storage.setSoundEnabled(next);
      synth.setEnabled(next);
      this.syncSoundIcons();
      if (next) synth.playClick();
    };
    this.el.btnMenuSound.addEventListener('click', toggleSound);
    this.el.btnHudSound.addEventListener('click', toggleSound);

    document.getElementById('btn-pause').addEventListener('click', () => {
      synth.playClick();
      this.engine.pause();
      this.el.pauseModal.classList.remove('hidden');
    });

    document.getElementById('btn-resume').addEventListener('click', () => {
      synth.playClick();
      this.el.pauseModal.classList.add('hidden');
      this.engine.resume();
    });

    document.getElementById('btn-restart').addEventListener('click', () => {
      synth.playClick();
      this.el.pauseModal.classList.add('hidden');
      this.startMatch();
    });

    document.getElementById('btn-quit-menu').addEventListener('click', () => {
      synth.playClick();
      this.el.pauseModal.classList.add('hidden');
      this.showMenu();
    });

    document.getElementById('btn-go-retry').addEventListener('click', () => {
      synth.playClick();
      this.el.gameoverModal.classList.add('hidden');
      this.startMatch();
    });

    document.getElementById('btn-go-hangar').addEventListener('click', () => {
      synth.playClick();
      this.el.gameoverModal.classList.add('hidden');
      this.el.hud.classList.add('hidden');
      this.engine.returnToMenu();
      this.openHangar();
    });

    document.getElementById('btn-go-menu').addEventListener('click', () => {
      synth.playClick();
      this.el.gameoverModal.classList.add('hidden');
      this.showMenu();
    });

    document.getElementById('btn-cycle-weapon').addEventListener('click', () => {
      this.engine.cycleWeaponInMatch();
    });

    this.el.btnEmp.addEventListener('click', () => {
      this.engine.triggerEmp();
    });

    document.getElementById('btn-menu-ota').addEventListener('click', () => {
      synth.unlock();
      synth.playClick();
      const meta = this.updater.currentMeta;
      this.el.otaVersionText.textContent = `Phiên bản hiện tại: v${meta.versionName} (OTA #${meta.otaVersion})`;
      this.el.otaRepoInput.value = storage.data.githubRepo || meta.githubRepo;
      this.el.otaModal.classList.remove('hidden');
    });

    document.getElementById('btn-ota-close').addEventListener('click', () => {
      synth.playClick();
      this.el.otaModal.classList.add('hidden');
    });

    document.getElementById('btn-ota-check').addEventListener('click', async () => {
      synth.playClick();
      this.el.otaStatusBox.textContent = 'Đang kết nối GitHub Releases...';
      this.el.btnOtaInstall.classList.add('hidden');
      try {
        const res = await this.updater.checkGithubRelease(this.el.otaRepoInput.value);
        this.lastCheckResult = res;
        this.el.otaStatusBox.textContent = res.message;
        if (res.hasUpdate) {
          this.el.btnOtaInstall.classList.remove('hidden');
        }
      } catch (err) {
        this.el.otaStatusBox.textContent = `Không thể kiểm tra: ${err.message}`;
      }
    });

    this.el.btnOtaInstall.addEventListener('click', () => {
      synth.playClick();
      this.el.otaStatusBox.textContent =
        'Đang tải bản cập nhật APK về máy... (Nếu Android hỏi quyền Cài ứng dụng không rõ nguồn gốc lần đầu, hãy bật Cho phép rồi bấm Cài đặt lại)';
      this.updater.installLatest(this.lastCheckResult);
    });
  }

  renderDifficultySelector() {
    const activeId = storage.data.difficulty || 'normal';
    const activeCfg = DIFFICULTIES_CONFIG[activeId] || DIFFICULTIES_CONFIG.normal;
    this.el.difficultyGrid.innerHTML = '';

    for (const d of DIFFICULTIES_LIST) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSelected = d.id === activeCfg.id;
      btn.className = `diff-btn ${isSelected ? 'active' : ''}`;
      btn.textContent = d.name;
      btn.dataset.diff = d.id;
      if (isSelected) {
        btn.style.borderColor = d.color;
        btn.style.background = d.badgeBg;
        btn.style.boxShadow = `0 0 12px ${d.color}55`;
      }
      btn.addEventListener('click', () => {
        synth.unlock();
        synth.playClick();
        storage.setDifficulty(d.id);
        this.renderDifficultySelector();
      });
      this.el.difficultyGrid.appendChild(btn);
    }

    this.el.difficultyDesc.textContent = activeCfg.desc;
    this.el.difficultyDesc.style.color = activeCfg.color;
  }

  syncSoundIcons() {
    const icon = storage.data.soundEnabled ? '🔊' : '🔇';
    this.el.btnMenuSound.textContent = icon;
    this.el.btnHudSound.textContent = icon;
    synth.setEnabled(storage.data.soundEnabled);
  }

  refreshMenu() {
    const ship = SHIPS_CONFIG[storage.data.selectedShip] || SHIPS_CONFIG.cyber_dart;
    const weapon = WEAPONS_CONFIG[storage.data.selectedWeapon] || WEAPONS_CONFIG.plasma;
    const wLv = storage.getWeaponLevel(weapon.id);

    this.el.menuCoins.textContent = storage.data.coins.toLocaleString('en-US');
    this.el.menuHighscore.textContent = storage.data.highScore.toLocaleString('en-US');
    this.el.menuShipName.textContent = ship.name;
    this.el.menuShipName.style.color = ship.primaryColor;
    this.el.menuWeaponChip.textContent = `${weapon.name} • Lv.${wLv}`;
    renderShipMiniPreview(this.el.menuShipCanvas, ship.id, 0);
    this.renderDifficultySelector();
  }

  showMenu() {
    this.el.hud.classList.add('hidden');
    this.el.hangarScreen.classList.add('hidden');
    this.el.menuScreen.classList.remove('hidden');
    this.engine.returnToMenu();
    this.refreshMenu();
  }

  startMatch() {
    this.el.menuScreen.classList.add('hidden');
    this.el.hangarScreen.classList.add('hidden');
    this.el.pauseModal.classList.add('hidden');
    this.el.gameoverModal.classList.add('hidden');
    this.el.hud.classList.remove('hidden');
    this.engine.startMatch();
  }

  openHangar() {
    this.previewShipId = storage.data.selectedShip;
    this.previewWeaponId = storage.data.selectedWeapon;
    this.el.menuScreen.classList.add('hidden');
    this.el.hangarScreen.classList.remove('hidden');
    this.renderHangarList();
  }

  renderHangarList() {
    this.el.hangarCoins.textContent = storage.data.coins.toLocaleString('en-US');
    const pShip = SHIPS_CONFIG[this.previewShipId];
    const pWeapon = WEAPONS_CONFIG[this.previewWeaponId];
    const pWLv = storage.getWeaponLevel(pWeapon.id);
    this.el.previewShipBadge.textContent = pShip.name.toUpperCase();
    this.el.previewWeaponBadge.textContent = `${pWeapon.shortName} Lv.${pWLv}`;

    const list = this.el.hangarList;
    list.innerHTML = '';

    if (this.hangarTab === 'ships') {
      for (const ship of SHIPS_LIST) {
        const unlocked = storage.isShipUnlocked(ship.id);
        const equipped = storage.data.selectedShip === ship.id;
        const canBuy = storage.data.coins >= ship.cost;

        const card = document.createElement('div');
        card.className = `item-card ${this.previewShipId === ship.id ? 'selected' : ''}`;
        card.innerHTML = `
          <div class="item-card-top">
            <div class="item-title-wrap">
              <canvas class="item-thumb" width="68" height="68"></canvas>
              <div>
                <div class="item-name" style="color:${ship.primaryColor}">${ship.name}</div>
                <div class="item-sub">${ship.role}</div>
              </div>
            </div>
            <button class="card-btn ${equipped ? 'equipped' : unlocked ? 'select' : 'buy'}" type="button" ${!unlocked && !canBuy ? 'disabled' : ''}>
              ${equipped ? 'ĐANG DÙNG' : unlocked ? 'CHỌN TÀU' : `MỞ KHÓA • ${ship.cost}`}
            </button>
          </div>
          <div class="stat-grid">
            <div class="stat-mini"><span>Giáp</span><div class="stat-bar"><i style="width:${ship.statsUI.armor}%;background:${ship.primaryColor}"></i></div></div>
            <div class="stat-mini"><span>Tốc độ</span><div class="stat-bar"><i style="width:${ship.statsUI.speed}%;background:${ship.primaryColor}"></i></div></div>
            <div class="stat-mini"><span>Tốc bắn</span><div class="stat-bar"><i style="width:${ship.statsUI.fireRate}%;background:${ship.primaryColor}"></i></div></div>
            <div class="stat-mini"><span>Hỏa lực</span><div class="stat-bar"><i style="width:${ship.statsUI.power}%;background:${ship.primaryColor}"></i></div></div>
          </div>
          <div class="card-actions">
            <span class="passive-pill">Nội tại: ${ship.passiveLabel}</span>
          </div>
        `;

        const thumb = card.querySelector('.item-thumb');
        renderShipCardThumbnail(thumb, ship.id);

        card.addEventListener('click', (e) => {
          this.previewShipId = ship.id;
          if (e.target.tagName !== 'BUTTON') {
            synth.playClick();
            this.renderHangarList();
          }
        });

        card.querySelector('button').addEventListener('click', (e) => {
          e.stopPropagation();
          this.previewShipId = ship.id;
          if (equipped) return;
          if (unlocked) {
            storage.selectShip(ship.id);
            synth.playClick();
          } else if (storage.unlockShip(ship.id)) {
            synth.playPowerup();
          }
          this.renderHangarList();
        });

        list.appendChild(card);
      }
    } else {
      for (const w of WEAPONS_LIST) {
        const lv = storage.getWeaponLevel(w.id);
        const equipped = storage.data.selectedWeapon === w.id;
        const nextCost = getWeaponUpgradeCost(w.id, lv);
        const canUpgrade = nextCost !== null && storage.data.coins >= nextCost;

        const card = document.createElement('div');
        card.className = `item-card ${this.previewWeaponId === w.id ? 'selected' : ''}`;
        card.innerHTML = `
          <div class="item-card-top">
            <div class="item-title-wrap">
              <canvas class="item-thumb" width="68" height="68"></canvas>
              <div>
                <div class="item-name">${w.name} <small style="color:${w.color}">Lv.${lv}/${w.maxLevel}</small></div>
                <div class="item-sub">${w.desc}</div>
              </div>
            </div>
          </div>
          <div class="card-actions">
            <button class="card-btn ${equipped ? 'equipped' : 'select'}" data-act="select" type="button">
              ${equipped ? 'ĐANG TRANG BỊ' : 'CHỌN ĐẦU ĐẠN'}
            </button>
            <button class="card-btn buy" data-act="upgrade" type="button" ${!canUpgrade ? 'disabled' : ''}>
              ${nextCost === null ? 'CẤP TỐI ĐA' : `NÂNG LV.${lv + 1} • ${nextCost}`}
            </button>
          </div>
        `;

        const thumb = card.querySelector('.item-thumb');
        renderWeaponCardThumbnail(thumb, w.id);

        card.addEventListener('click', (e) => {
          this.previewWeaponId = w.id;
          if (e.target.tagName !== 'BUTTON') {
            synth.playClick();
            this.renderHangarList();
          }
        });

        card.querySelector('[data-act="select"]').addEventListener('click', (e) => {
          e.stopPropagation();
          this.previewWeaponId = w.id;
          storage.selectWeapon(w.id);
          synth.playClick();
          this.renderHangarList();
        });

        card.querySelector('[data-act="upgrade"]').addEventListener('click', (e) => {
          e.stopPropagation();
          this.previewWeaponId = w.id;
          if (storage.upgradeWeapon(w.id)) {
            synth.playPowerup();
            this.renderHangarList();
          }
        });

        list.appendChild(card);
      }
    }
  }

  updatePreviewAnimation(dt) {
    if (this.el.hangarScreen.classList.contains('hidden')) return;
    this.previewTime += dt;

    const canvas = this.el.hangarPreviewCanvas;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(0, 243, 255, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    const offset = (this.previewTime * 36) % 28;
    for (let y = offset; y < h; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const ship = SHIPS_CONFIG[this.previewShipId] || SHIPS_CONFIG.cyber_dart;
    const weapon = WEAPONS_CONFIG[this.previewWeaponId] || WEAPONS_CONFIG.plasma;
    const shipX = w * 0.5;
    const shipY = h * 0.68 + Math.sin(this.previewTime * 3) * 4;

    this.previewFireTimer -= dt;
    if (this.previewFireTimer <= 0) {
      this.previewFireTimer = Math.max(0.14, weapon.baseCooldown);
      if (weapon.id === 'spread') {
        for (let i = -2; i <= 2; i++) {
          this.previewBullets.push({ x: shipX, y: shipY - 22, vx: i * 55, vy: -290, color: weapon.color, kind: 'dot' });
        }
      } else if (weapon.id === 'laser' || weapon.id === 'railgun') {
        this.previewBullets.push({ x: shipX, y: shipY - 24, vx: 0, vy: -460, color: weapon.color, kind: 'beam' });
      } else if (weapon.id === 'chakram') {
        this.previewBullets.push({ x: shipX - 12, y: shipY - 20, vx: -45, vy: -300, color: weapon.color, kind: 'ring' });
        this.previewBullets.push({ x: shipX + 12, y: shipY - 20, vx: 45, vy: -300, color: weapon.color, kind: 'ring' });
      } else if (weapon.id === 'nova') {
        this.previewBullets.push({ x: shipX, y: shipY - 22, vx: 0, vy: -280, color: weapon.color, kind: 'orb' });
      } else {
        this.previewBullets.push({ x: shipX - 8, y: shipY - 20, vx: 0, vy: -320, color: weapon.color, kind: 'dot' });
        this.previewBullets.push({ x: shipX + 8, y: shipY - 20, vx: 0, vy: -320, color: weapon.color, kind: 'dot' });
      }
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = this.previewBullets.length - 1; i >= 0; i--) {
      const b = this.previewBullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      ctx.fillStyle = b.color;
      ctx.strokeStyle = b.color;
      if (b.kind === 'beam') {
        ctx.fillRect(b.x - 2.5, b.y - 26, 5, 30);
      } else if (b.kind === 'ring') {
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 6, 0, Math.PI * 2);
        ctx.stroke();
      } else if (b.kind === 'orb') {
        ctx.beginPath();
        ctx.arc(b.x, b.y, 7, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      if (b.y < -30) this.previewBullets.splice(i, 1);
    }
    ctx.restore();

    drawPlayerShip(ctx, shipX, shipY, ship, this.previewTime, {
      scale: 1.32,
      shields: ship.startShield,
    });
  }

  onHudUpdate(hud) {
    const pct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
    this.el.hudHpFill.style.width = `${pct}%`;
    this.el.hudHpFill.style.background =
      pct < 30 ? 'linear-gradient(90deg, #ff3355, #ff7a18)' : 'linear-gradient(90deg, #00f3ff, #00ff88)';
    this.el.hudHpText.textContent = `${hud.hp}/${hud.maxHp}`;

    let pipsHtml = '';
    for (let i = 0; i < hud.maxShield; i++) {
      pipsHtml += `<span class="shield-pip ${i < hud.shields ? 'active' : ''}"></span>`;
    }
    this.el.hudShields.innerHTML = pipsHtml;

    this.el.hudPowerBadge.textContent = `PWR Lv.${hud.powerLevel}`;

    // Thanh Nộ & Trạng thái Bất Tử
    const furyPct = Math.max(0, Math.min(100, hud.fury || 0));
    this.el.hudFuryFill.style.width = `${furyPct}%`;
    this.el.hudFuryFill.classList.toggle('active', Boolean(hud.furyActive));
    this.el.hudFuryText.textContent = hud.furyActive ? 'BẤT TỬ!' : `${furyPct}%`;

    this.el.hudWave.textContent = hud.boss ? `BOSS W${hud.wave}` : `WAVE ${hud.wave}`;
    if (hud.difficulty) {
      this.el.hudDiff.textContent = hud.difficulty.shortName;
      this.el.hudDiff.style.borderColor = hud.difficulty.color;
      this.el.hudDiff.style.color = hud.difficulty.color;
      this.el.hudDiff.style.background = hud.difficulty.badgeBg;
    }

    this.el.hudScore.textContent = String(hud.score).padStart(6, '0');
    this.el.hudCoins.textContent = hud.coins.toLocaleString('en-US');

    const wCfg = WEAPONS_CONFIG[hud.weaponId];
    this.el.hudWeaponName.textContent = wCfg.shortName;
    this.el.hudWeaponName.style.color = wCfg.color;

    this.el.hudEmpCount.textContent = String(hud.empCount);
    this.el.btnEmp.classList.toggle('empty', hud.empCount <= 0);

    if (hud.boss) {
      this.el.bossHud.classList.remove('hidden');
      this.el.bossName.textContent = hud.boss.name;
      this.el.bossPhase.textContent = hud.boss.phase;
      this.el.bossHpFill.style.width = `${Math.max(0, (hud.boss.hp / hud.boss.maxHp) * 100)}%`;
    } else {
      this.el.bossHud.classList.add('hidden');
    }
  }

  onBanner(sub, main, isBoss) {
    this.el.stageBannerSub.textContent = sub;
    this.el.stageBannerMain.textContent = main;
    this.el.stageBanner.classList.toggle('boss-alert', Boolean(isBoss));
    this.el.stageBanner.classList.remove('hidden');
  }

  onBannerHide() {
    this.el.stageBanner.classList.add('hidden');
  }

  onGameOver(summary) {
    this.el.goScore.textContent = summary.score.toLocaleString('en-US');
    this.el.goHighscore.textContent = summary.highScore.toLocaleString('en-US');
    this.el.goWave.textContent = String(summary.wave);
    this.el.goCoins.textContent = `+${summary.coinsEarned.toLocaleString('en-US')}`;
    this.el.gameoverModal.classList.remove('hidden');
  }
}
