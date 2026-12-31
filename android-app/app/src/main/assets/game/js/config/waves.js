import { DIFFICULTIES_CONFIG } from './difficulties.js';

/**
 * Cấu hình Wave & Đội hình kiểu Galaga / Space Shooter hỗ trợ 4 cấp độ khó.
 */
export const ENEMY_TYPES = {
  drone: {
    id: 'drone',
    radius: 15,
    baseHp: 26,
    score: 100,
    coins: 2,
    color: '#00e5ff',
    accent: '#7c3aed',
    fireInterval: 2.6,
    bulletSpeed: 190,
  },
  interceptor: {
    id: 'interceptor',
    radius: 17,
    baseHp: 44,
    score: 180,
    coins: 3,
    color: '#a855f7',
    accent: '#ff2e93',
    fireInterval: 2.0,
    bulletSpeed: 225,
  },
  cruiser: {
    id: 'cruiser',
    radius: 22,
    baseHp: 95,
    score: 340,
    coins: 6,
    color: '#f43f5e',
    accent: '#00f3ff',
    fireInterval: 1.75,
    bulletSpeed: 205,
  },
};

const FORMATIONS = ['v_shape', 'zigzag', 'circle', 'pincer'];

const BOSS_NAMES = [
  'CYBER OVERLORD',
  'SYNTH HYDRA',
  'VOID DREADNOUGHT',
  'NEON SERAPHIM',
];

export function buildWavePlan(waveNumber, stageWidth, diffCfg = DIFFICULTIES_CONFIG.normal) {
  const hpMult = diffCfg.enemyHpMult || 1.0;

  if (waveNumber % 5 === 0) {
    const tier = Math.floor(waveNumber / 5);
    return {
      wave: waveNumber,
      isBoss: true,
      formation: 'boss',
      bannerSub: `⚠ CẢNH BÁO BOSS (${diffCfg.shortName}) ⚠`,
      bannerMain: BOSS_NAMES[(tier - 1) % BOSS_NAMES.length],
      boss: {
        tier,
        name: BOSS_NAMES[(tier - 1) % BOSS_NAMES.length],
        hp: Math.round((1500 + (tier - 1) * 1150) * hpMult),
        radius: 56,
        score: Math.round(2500 * tier * (diffCfg.scoreMult || 1)),
        coins: Math.round((45 + tier * 20) * (diffCfg.coinMult || 1)),
      },
      spawns: [],
    };
  }

  const formation = FORMATIONS[(waveNumber - 1) % FORMATIONS.length];
  const hpScale = (1 + (waveNumber - 1) * 0.16) * hpMult;
  const count = Math.max(6, Math.min(24, 8 + Math.floor(waveNumber * 1.15) + (diffCfg.spawnBonus || 0)));
  const spawns = [];
  const centerX = stageWidth * 0.5;

  for (let i = 0; i < count; i++) {
    let type = 'drone';
    if (waveNumber >= 2 && i % 3 === 1) type = 'interceptor';
    if (diffCfg.id === 'hell' && i % 2 === 1) type = 'interceptor';
    if ((waveNumber >= 4 || diffCfg.id === 'hard' || diffCfg.id === 'hell') && i % 5 === 0) type = 'cruiser';

    let homeX = centerX;
    let homeY = 120;
    let entryX = centerX;
    let delay = i * 0.13;

    if (formation === 'v_shape') {
      const side = i % 2 === 0 ? 1 : -1;
      const rank = Math.ceil(i / 2);
      homeX = centerX + side * rank * 32;
      homeY = 105 + rank * 26;
      entryX = centerX + side * 140;
      delay = rank * 0.15;
    } else if (formation === 'zigzag') {
      const cols = 5;
      const col = i % cols;
      const row = Math.floor(i / cols);
      homeX = 64 + col * ((stageWidth - 128) / (cols - 1));
      homeY = 100 + row * 50;
      entryX = row % 2 === 0 ? -30 : stageWidth + 30;
      delay = i * 0.11;
    } else if (formation === 'circle') {
      const angle = (i / count) * Math.PI * 2;
      homeX = centerX + Math.cos(angle) * 125;
      homeY = 185 + Math.sin(angle) * 72;
      entryX = centerX;
      delay = i * 0.085;
    } else {
      const isLeft = i % 2 === 0;
      const idx = Math.floor(i / 2);
      homeX = isLeft ? 68 + (idx % 3) * 44 : stageWidth - 68 - (idx % 3) * 44;
      homeY = 105 + Math.floor(idx / 3) * 48;
      entryX = isLeft ? -35 : stageWidth + 35;
      delay = idx * 0.14;
    }

    spawns.push({
      type,
      hpScale,
      formation,
      index: i,
      count,
      delay,
      entryX,
      entryY: -45 - (i % 3) * 18,
      homeX: Math.max(38, Math.min(stageWidth - 38, homeX)),
      homeY: Math.max(84, Math.min(300, homeY)),
    });
  }

  const labelMap = {
    v_shape: 'ĐỘI HÌNH CHỮ V',
    zigzag: 'ĐỘI HÌNH ZICZAC',
    circle: 'VÒNG XOÁY NEON',
    pincer: 'GỌNG KÌM ĐÔI',
  };

  return {
    wave: waveNumber,
    isBoss: false,
    formation,
    bannerSub: `${labelMap[formation]} • ${diffCfg.shortName}`,
    bannerMain: `WAVE ${waveNumber}`,
    spawns,
  };
}
