/**
 * Cấu hình 8 loại đầu đạn Neon rực rỡ & bảng nâng cấp vĩnh viễn Lv.1 -> Lv.5.
 */
export const WEAPONS_CONFIG = {
  plasma: {
    id: 'plasma',
    name: 'Plasma',
    shortName: 'PLASMA',
    color: '#00f7ff',
    glowColor: '#00b7ff',
    desc: 'Đạn năng lượng tốc độ cao. Nâng cấp tỏa 2 → 3 → 5 tia xuyên phá đội hình.',
    baseCooldown: 0.145,
    baseDamage: 16,
    upgradeCosts: [0, 180, 360, 620, 950],
    maxLevel: 5,
  },
  spread: {
    id: 'spread',
    name: 'Spread Shotgun',
    shortName: 'SPREAD',
    color: '#ffe100',
    glowColor: '#ff9900',
    desc: 'Bắn chùm 5 → 7 → 9 viên hình quạt. Sát thương dồn cực mạnh ở cự ly gần.',
    baseCooldown: 0.25,
    baseDamage: 12,
    upgradeCosts: [0, 200, 380, 650, 980],
    maxLevel: 5,
  },
  laser: {
    id: 'laser',
    name: 'Piercing Laser',
    shortName: 'LASER',
    color: '#ff176b',
    glowColor: '#ff52a8',
    desc: 'Tia laser hồng đỏ xuyên thẳng qua toàn bộ kẻ địch trên một đường thẳng.',
    baseCooldown: 0.24,
    baseDamage: 24,
    upgradeCosts: [0, 220, 420, 700, 1050],
    maxLevel: 5,
  },
  missile: {
    id: 'missile',
    name: 'Homing Missile',
    shortName: 'MISSILE',
    color: '#39ff14',
    glowColor: '#00d95a',
    desc: 'Tên lửa mini tự bẻ lái truy đuổi kẻ địch gần nhất, để lại vệt khói Neon.',
    baseCooldown: 0.28,
    baseDamage: 26,
    upgradeCosts: [0, 220, 440, 720, 1100],
    maxLevel: 5,
  },
  lightning: {
    id: 'lightning',
    name: 'Chain Lightning',
    shortName: 'LIGHTNING',
    color: '#d946ef',
    glowColor: '#ffffff',
    desc: 'Cầu sét cao thế phóng hồ quang giật lan sang 2–4 kẻ địch lân cận.',
    baseCooldown: 0.23,
    baseDamage: 22,
    upgradeCosts: [0, 240, 460, 750, 1150],
    maxLevel: 5,
  },
  chakram: {
    id: 'chakram',
    name: 'Cyber Chakram',
    shortName: 'CHAKRAM',
    color: '#2dd4bf',
    glowColor: '#5eead4',
    desc: 'Phi tiêu vòng xoay nảy cạnh màn hình và xuyên qua tối đa 3 mục tiêu.',
    baseCooldown: 0.26,
    baseDamage: 23,
    upgradeCosts: [0, 240, 480, 780, 1180],
    maxLevel: 5,
  },
  nova: {
    id: 'nova',
    name: 'Nova Cannon',
    shortName: 'NOVA',
    color: '#ff6b00',
    glowColor: '#ffaa00',
    desc: 'Pháo cầu năng lượng rực cháy phát nổ vòng xung kích gây sát thương diện rộng.',
    baseCooldown: 0.34,
    baseDamage: 32,
    upgradeCosts: [0, 260, 520, 820, 1250],
    maxLevel: 5,
  },
  railgun: {
    id: 'railgun',
    name: 'Hyper Railgun',
    shortName: 'RAILGUN',
    color: '#60a5fa',
    glowColor: '#ffffff',
    desc: 'Đạn điện từ siêu thanh xuyên giáp, gây +45% sát thương lên Boss & Cruiser.',
    baseCooldown: 0.3,
    baseDamage: 36,
    upgradeCosts: [0, 280, 560, 880, 1350],
    maxLevel: 5,
  },
};

export const WEAPONS_LIST = Object.values(WEAPONS_CONFIG);

export function getWeaponUpgradeCost(weaponId, currentLevel) {
  const cfg = WEAPONS_CONFIG[weaponId];
  if (!cfg || currentLevel >= cfg.maxLevel) return null;
  return cfg.upgradeCosts[currentLevel];
}
