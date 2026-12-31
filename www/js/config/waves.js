/**
 * Cấu hình Wave & Đội hình kiểu Galaga / Space Shooter:
 * - v_shape: Đội hình chữ V
 * - zigzag: Lướt ziczac hình sin
 * - circle: Xoay vòng tròn cổ điển
 * - pincer: Gọng kìm hai cánh
 * - Boss khổng lồ xuất hiện mỗi 5 Wave (Wave 5, 10, 15, ...)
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
    color: '#ff2e93',
    accent: '#ff9e00',
    fireInterval: 2.0,
    bulletSpeed: 225,
  },
  cruiser: {
    id: 'cruiser',
    radius: 22,
    baseHp: 95,
    score: 340,
    coins: 6,
    color: '#a855f7',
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

export function buildWavePlan(waveNumber, stageWidth) {
  if (waveNumber % 5 === 0) {
    const tier = Math.floor(waveNumber / 5);
    return {
      wave: waveNumber,
      isBoss: true,
      formation: 'boss',
      bannerSub: '⚠ CẢNH BÁO BOSS KHỔNG LỒ ⚠',
      bannerMain: BOSS_NAMES[(tier - 1) % BOSS_NAMES.length],
      boss: {
        tier,
        name: BOSS_NAMES[(tier - 1) % BOSS_NAMES.length],
        hp: 1500 + (tier - 1) * 1150,
        radius: 56,
        score: 2500 * tier,
        coins: 45 + tier * 20,
      },
      spawns: [],
    };
  }

  const formation = FORMATIONS[(waveNumber - 1) % FORMATIONS.length];
  const hpScale = 1 + (waveNumber - 1) * 0.16;
  const count = Math.min(18, 8 + Math.floor(waveNumber * 1.15));
  const spawns = [];
  const centerX = stageWidth * 0.5;

  for (let i = 0; i < count; i++) {
    let type = 'drone';
    if (waveNumber >= 2 && i % 3 === 1) type = 'interceptor';
    if (waveNumber >= 4 && i % 5 === 0) type = 'cruiser';

    let homeX = centerX;
    let homeY = 120;
    let entryX = centerX;
    let delay = i * 0.14;

    if (formation === 'v_shape') {
      const side = i % 2 === 0 ? 1 : -1;
      const rank = Math.ceil(i / 2);
      homeX = centerX + side * rank * 34;
      homeY = 105 + rank * 28;
      entryX = centerX + side * 140;
      delay = rank * 0.16;
    } else if (formation === 'zigzag') {
      const cols = 5;
      const col = i % cols;
      const row = Math.floor(i / cols);
      homeX = 68 + col * ((stageWidth - 136) / (cols - 1));
      homeY = 100 + row * 54;
      entryX = row % 2 === 0 ? -30 : stageWidth + 30;
      delay = i * 0.12;
    } else if (formation === 'circle') {
      const angle = (i / count) * Math.PI * 2;
      homeX = centerX + Math.cos(angle) * 125;
      homeY = 185 + Math.sin(angle) * 72;
      entryX = centerX;
      delay = i * 0.09;
    } else {
      // pincer
      const isLeft = i % 2 === 0;
      const idx = Math.floor(i / 2);
      homeX = isLeft ? 72 + (idx % 3) * 44 : stageWidth - 72 - (idx % 3) * 44;
      homeY = 105 + Math.floor(idx / 3) * 52;
      entryX = isLeft ? -35 : stageWidth + 35;
      delay = idx * 0.15;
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
      homeY: Math.max(84, Math.min(290, homeY)),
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
    bannerSub: labelMap[formation],
    bannerMain: `WAVE ${waveNumber}`,
    spawns,
  };
}
