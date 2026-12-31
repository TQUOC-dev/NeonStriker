import { SHIPS_CONFIG } from '../config/ships.js';
import { WEAPONS_CONFIG } from '../config/weapons.js';

/**
 * Vẽ toàn bộ đồ họa Procedural Neon (không dùng file ảnh bên ngoài).
 * Đảm bảo đạn địch (đỏ/hồng gai nhọn) và hạt vàng (lục giác vàng + vòng tròn xanh an toàn)
 * tương phản tuyệt đối để người chơi dễ nhận biết & né tránh.
 */

export function drawPlayerShip(ctx, x, y, shipCfg, time, options = {}) {
  const {
    scale = 1,
    shields = 0,
    invulnTimer = 0,
    showHitbox = false,
    thrusterBoost = 1,
    furyActive = false,
    furyRatio = 0,
  } = options;

  if (!furyActive && invulnTimer > 0 && Math.floor(invulnTimer * 18) % 2 === 1) {
    ctx.globalAlpha = 0.45;
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Hào quang Bất Tử khi bật Siêu Nộ
  if (furyActive) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const auraR = 38 + Math.sin(time * 20) * 4;
    const g = ctx.createRadialGradient(0, 0, 8, 0, 0, auraR);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.35)');
    g.addColorStop(0.5, 'rgba(255, 212, 59, 0.32)');
    g.addColorStop(1, 'rgba(0, 255, 170, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 32 + Math.sin(time * 16) * 2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#00ffaa';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 - time * 5;
      const r = 36;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  } else if (furyRatio > 0.02) {
    // Vòng cung tiến trình tích Nộ mảnh quanh đuôi tàu
    ctx.save();
    ctx.strokeStyle = furyRatio >= 0.8 ? '#ffd43b' : 'rgba(255, 170, 0, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 2, 26, Math.PI * 0.15, Math.PI * 0.15 + Math.PI * 0.7 * furyRatio);
    ctx.stroke();
    ctx.restore();
  }

  // Lửa động cơ Neon phía sau
  const flameH = (12 + Math.sin(time * 42) * 4) * thrusterBoost * (furyActive ? 1.45 : 1);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const flameGrad = ctx.createLinearGradient(0, 12, 0, 12 + flameH);
  flameGrad.addColorStop(0, '#ffffff');
  flameGrad.addColorStop(0.35, furyActive ? '#ffd43b' : shipCfg.thrusterColor);
  flameGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = flameGrad;

  if (shipCfg.shape === 'titan' || shipCfg.shape === 'flare' || shipCfg.shape === 'dragon') {
    ctx.beginPath();
    ctx.moveTo(-11, 14);
    ctx.lineTo(-7, 14 + flameH);
    ctx.lineTo(-3, 14);
    ctx.moveTo(3, 14);
    ctx.lineTo(7, 14 + flameH);
    ctx.lineTo(11, 14);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-5.5, 14);
    ctx.lineTo(0, 15 + flameH);
    ctx.lineTo(5.5, 14);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Thân phi thuyền phát sáng vector theo 10 mẫu
  const mainCol = furyActive ? '#ffd43b' : shipCfg.primaryColor;
  ctx.shadowBlur = 14;
  ctx.shadowColor = mainCol;
  ctx.lineWidth = 2;
  ctx.strokeStyle = mainCol;
  ctx.fillStyle = '#091126';

  ctx.beginPath();
  switch (shipCfg.shape) {
    case 'dart':
      ctx.moveTo(0, -24);
      ctx.lineTo(7, -5);
      ctx.lineTo(22, 12);
      ctx.lineTo(9, 10);
      ctx.lineTo(5, 16);
      ctx.lineTo(-5, 16);
      ctx.lineTo(-9, 10);
      ctx.lineTo(-22, 12);
      ctx.lineTo(-7, -5);
      break;
    case 'viper':
      ctx.moveTo(0, -26);
      ctx.lineTo(5, -6);
      ctx.lineTo(20, 4);
      ctx.lineTo(13, 17);
      ctx.lineTo(4, 11);
      ctx.lineTo(0, 16);
      ctx.lineTo(-4, 11);
      ctx.lineTo(-13, 17);
      ctx.lineTo(-20, 4);
      ctx.lineTo(-5, -6);
      break;
    case 'falcon':
      ctx.moveTo(0, -25);
      ctx.lineTo(6, -12);
      ctx.lineTo(24, -2);
      ctx.lineTo(18, 9);
      ctx.lineTo(9, 6);
      ctx.lineTo(7, 17);
      ctx.lineTo(0, 13);
      ctx.lineTo(-7, 17);
      ctx.lineTo(-9, 6);
      ctx.lineTo(-18, 9);
      ctx.lineTo(-24, -2);
      ctx.lineTo(-6, -12);
      break;
    case 'titan':
      ctx.moveTo(0, -22);
      ctx.lineTo(10, -13);
      ctx.lineTo(13, -3);
      ctx.lineTo(25, 6);
      ctx.lineTo(22, 16);
      ctx.lineTo(10, 14);
      ctx.lineTo(7, 18);
      ctx.lineTo(-7, 18);
      ctx.lineTo(-10, 14);
      ctx.lineTo(-22, 16);
      ctx.lineTo(-25, 6);
      ctx.lineTo(-13, -3);
      ctx.lineTo(-10, -13);
      break;
    case 'hornet':
      ctx.moveTo(0, -25);
      ctx.lineTo(5, -14);
      ctx.lineTo(16, -18);
      ctx.lineTo(12, -2);
      ctx.lineTo(23, 8);
      ctx.lineTo(8, 13);
      ctx.lineTo(0, 19);
      ctx.lineTo(-8, 13);
      ctx.lineTo(-23, 8);
      ctx.lineTo(-12, -2);
      ctx.lineTo(-16, -18);
      ctx.lineTo(-5, -14);
      break;
    case 'flare':
      ctx.moveTo(0, -24);
      ctx.lineTo(9, -8);
      ctx.lineTo(24, -10);
      ctx.lineTo(17, 6);
      ctx.lineTo(22, 15);
      ctx.lineTo(7, 14);
      ctx.lineTo(0, 19);
      ctx.lineTo(-7, 14);
      ctx.lineTo(-22, 15);
      ctx.lineTo(-17, 6);
      ctx.lineTo(-24, -10);
      ctx.lineTo(-9, -8);
      break;
    case 'valkyrie':
      ctx.moveTo(0, -26);
      ctx.lineTo(6, -11);
      ctx.lineTo(14, -15);
      ctx.lineTo(25, 2);
      ctx.lineTo(16, 15);
      ctx.lineTo(7, 11);
      ctx.lineTo(4, 18);
      ctx.lineTo(-4, 18);
      ctx.lineTo(-7, 11);
      ctx.lineTo(-16, 15);
      ctx.lineTo(-25, 2);
      ctx.lineTo(-14, -15);
      ctx.lineTo(-6, -11);
      break;
    case 'spectre':
      ctx.moveTo(0, -25);
      ctx.lineTo(12, -6);
      ctx.lineTo(25, -4);
      ctx.lineTo(15, 7);
      ctx.lineTo(20, 17);
      ctx.lineTo(6, 12);
      ctx.lineTo(0, 18);
      ctx.lineTo(-6, 12);
      ctx.lineTo(-20, 17);
      ctx.lineTo(-15, 7);
      ctx.lineTo(-25, -4);
      ctx.lineTo(-12, -6);
      break;
    case 'dragon':
      ctx.moveTo(0, -27);
      ctx.lineTo(7, -14);
      ctx.lineTo(15, -20);
      ctx.lineTo(18, -6);
      ctx.lineTo(27, 4);
      ctx.lineTo(20, 16);
      ctx.lineTo(11, 12);
      ctx.lineTo(6, 20);
      ctx.lineTo(0, 15);
      ctx.lineTo(-6, 20);
      ctx.lineTo(-11, 12);
      ctx.lineTo(-20, 16);
      ctx.lineTo(-27, 4);
      ctx.lineTo(-18, -6);
      ctx.lineTo(-15, -20);
      ctx.lineTo(-7, -14);
      break;
    default:
      // phantom
      ctx.moveTo(0, -26);
      ctx.lineTo(8, -10);
      ctx.lineTo(23, 8);
      ctx.lineTo(15, 18);
      ctx.lineTo(8, 8);
      ctx.lineTo(3, 17);
      ctx.lineTo(-3, 17);
      ctx.lineTo(-8, 8);
      ctx.lineTo(-15, 18);
      ctx.lineTo(-23, 8);
      ctx.lineTo(-8, -10);
      break;
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Đường gân Neon
  ctx.shadowBlur = 8;
  ctx.strokeStyle = shipCfg.secondaryColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-12, 7);
  ctx.lineTo(-4, -8);
  ctx.lineTo(0, -16);
  ctx.lineTo(4, -8);
  ctx.lineTo(12, 7);
  ctx.stroke();

  // Buồng lái / Lõi năng lượng
  ctx.fillStyle = shipCfg.coreColor;
  ctx.shadowColor = shipCfg.coreColor;
  ctx.beginPath();
  ctx.ellipse(0, -4, 3.2, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tâm hitbox
  if (showHitbox || shipCfg.passiveKey === 'agile_hitbox') {
    ctx.shadowBlur = 8;
    ctx.shadowColor = '#ffffff';
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(2.6, shipCfg.hitbox * 0.28), 0, Math.PI * 2);
    ctx.fill();
  }

  // Khiên năng lượng lục giác
  if (shields > 0) {
    const pulse = 29 + Math.sin(time * 7) * 1.5;
    ctx.shadowBlur = 12;
    ctx.shadowColor = '#00f3ff';
    ctx.strokeStyle = shields >= 2 ? 'rgba(0, 255, 170, 0.85)' : 'rgba(0, 243, 255, 0.8)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + time * 0.9;
      const px = Math.cos(a) * pulse;
      const py = Math.sin(a) * pulse;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  ctx.restore();
  ctx.globalAlpha = 1;
}

export function drawFuryMegaLaser(ctx, x, y, shipCfg, time) {
  const startY = y - 24;
  const pulse = 44 + Math.sin(time * 36) * 6;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Quầng ngoài đại pháo Laser
  const outerGrad = ctx.createLinearGradient(x - pulse, 0, x + pulse, 0);
  outerGrad.addColorStop(0, 'rgba(0,0,0,0)');
  outerGrad.addColorStop(0.25, 'rgba(0, 243, 255, 0.48)');
  outerGrad.addColorStop(0.5, 'rgba(255, 212, 59, 0.92)');
  outerGrad.addColorStop(0.75, 'rgba(0, 243, 255, 0.48)');
  outerGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = outerGrad;
  ctx.fillRect(x - pulse, 0, pulse * 2, startY);

  // Lõi trắng siêu sáng ở giữa
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 10, 0, 20, startY);

  // Dải sóng xoắn kép dọc theo tia Laser
  ctx.strokeStyle = shipCfg.primaryColor || '#00f3ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let py = startY; py >= 0; py -= 16) {
    const ox = Math.sin(py * 0.055 + time * 26) * 20;
    if (py === startY) ctx.moveTo(x + ox, py);
    else ctx.lineTo(x + ox, py);
  }
  ctx.stroke();

  ctx.strokeStyle = '#ffd43b';
  ctx.beginPath();
  for (let py = startY; py >= 0; py -= 16) {
    const ox = -Math.sin(py * 0.055 + time * 26) * 20;
    if (py === startY) ctx.moveTo(x + ox, py);
    else ctx.lineTo(x + ox, py);
  }
  ctx.stroke();

  // Điểm phát tia ở mũi tàu
  const muzzle = ctx.createRadialGradient(x, startY, 2, x, startY, 34);
  muzzle.addColorStop(0, '#ffffff');
  muzzle.addColorStop(0.4, '#ffd43b');
  muzzle.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = muzzle;
  ctx.beginPath();
  ctx.arc(x, startY, 34, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawEnemy(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.tilt || 0);

  const flash = e.hitFlash > 0;
  const primary = flash ? '#ffffff' : e.color;
  ctx.shadowBlur = flash ? 18 : 10;
  ctx.shadowColor = primary;
  ctx.strokeStyle = primary;
  ctx.fillStyle = flash ? 'rgba(255,255,255,0.45)' : '#120824';
  ctx.lineWidth = 2;

  ctx.beginPath();
  if (e.type === 'drone') {
    ctx.moveTo(0, 15);
    ctx.lineTo(14, -4);
    ctx.lineTo(7, -14);
    ctx.lineTo(0, -8);
    ctx.lineTo(-7, -14);
    ctx.lineTo(-14, -4);
  } else if (e.type === 'interceptor') {
    ctx.moveTo(0, 17);
    ctx.lineTo(16, 2);
    ctx.lineTo(11, -15);
    ctx.lineTo(4, -7);
    ctx.lineTo(-4, -7);
    ctx.lineTo(-11, -15);
    ctx.lineTo(-16, 2);
  } else {
    ctx.moveTo(0, 21);
    ctx.lineTo(19, 8);
    ctx.lineTo(22, -10);
    ctx.lineTo(10, -20);
    ctx.lineTo(-10, -20);
    ctx.lineTo(-22, -10);
    ctx.lineTo(-19, 8);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = flash ? '#ffffff' : e.accent;
  ctx.beginPath();
  ctx.arc(0, 0, e.type === 'cruiser' ? 6 : 4, 0, Math.PI * 2);
  ctx.fill();

  if (e.hp < e.maxHp) {
    const bw = e.radius * 1.9;
    const pct = Math.max(0, e.hp / e.maxHp);
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(-bw / 2, -e.radius - 10, bw, 4);
    ctx.fillStyle = primary;
    ctx.fillRect(-bw / 2, -e.radius - 10, bw * pct, 4);
  }

  ctx.restore();
}

export function drawBoss(ctx, boss, time) {
  ctx.save();
  ctx.translate(boss.x, boss.y);

  const flash = boss.hitFlash > 0;
  const col = flash ? '#ffffff' : '#ff1e8a';
  const sec = flash ? '#ffffff' : '#00f3ff';

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const aura = ctx.createRadialGradient(0, 0, 10, 0, 0, 92);
  aura.addColorStop(0, 'rgba(255, 30, 138, 0.28)');
  aura.addColorStop(0.6, 'rgba(184, 41, 255, 0.12)');
  aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, 92, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.shadowBlur = 18;
  ctx.shadowColor = col;
  ctx.strokeStyle = col;
  ctx.fillStyle = '#170623';
  ctx.lineWidth = 2.6;

  ctx.beginPath();
  ctx.moveTo(0, 46);
  ctx.lineTo(26, 30);
  ctx.lineTo(58, 12);
  ctx.lineTo(66, -18);
  ctx.lineTo(36, -42);
  ctx.lineTo(14, -30);
  ctx.lineTo(0, -44);
  ctx.lineTo(-14, -30);
  ctx.lineTo(-36, -42);
  ctx.lineTo(-66, -18);
  ctx.lineTo(-58, 12);
  ctx.lineTo(-26, 30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = sec;
  ctx.shadowColor = sec;
  ctx.lineWidth = 2;
  ctx.strokeRect(-54, -8, 16, 28);
  ctx.strokeRect(38, -8, 16, 28);

  ctx.save();
  ctx.rotate(time * 2.4);
  ctx.strokeStyle = '#ff1744';
  ctx.shadowColor = '#ff1744';
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const r = 17;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = flash ? '#ffffff' : '#ff5ca8';
  ctx.beginPath();
  ctx.arc(0, 0, 9 + Math.sin(time * 10) * 1.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawPlayerBullets(ctx, bullets, time = 0) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  for (let i = 0; i < bullets.length; i++) {
    const b = bullets[i];
    if (b.kind === 'plasma') {
      const angle = Math.atan2(b.vy, b.vx) + Math.PI / 2;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(angle);
      ctx.fillStyle = b.color;
      ctx.fillRect(-3.4, -12, 6.8, 22);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1.5, -10, 3, 18);
      ctx.restore();
    } else if (b.kind === 'spread') {
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius + 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius * 0.55, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.kind === 'missile') {
      const angle = Math.atan2(b.vy, b.vx) + Math.PI / 2;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(angle);
      ctx.fillStyle = '#39ff14';
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(4.5, 6);
      ctx.lineTo(0, 3);
      ctx.lineTo(-4.5, 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1.4, -6, 2.8, 7);
      ctx.restore();
    } else if (b.kind === 'lightning') {
      ctx.fillStyle = '#d946ef';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius + 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius * 0.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.kind === 'chakram') {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(time * 16 + i);
      ctx.strokeStyle = '#2dd4bf';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, b.radius + 1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      for (let k = 0; k < 4; k++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, -b.radius - 4);
        ctx.lineTo(3, -b.radius + 2);
        ctx.lineTo(-3, -b.radius + 2);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    } else if (b.kind === 'nova') {
      ctx.fillStyle = '#ff6b00';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius + 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe875';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius * 0.75, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.kind === 'railgun') {
      const angle = Math.atan2(b.vy, b.vx) + Math.PI / 2;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(angle);
      ctx.fillStyle = '#60a5fa';
      ctx.fillRect(-3.8, -18, 7.6, 36);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1.6, -16, 3.2, 32);
      ctx.restore();
    }
  }
  ctx.restore();
}

/**
 * ĐẠN ĐỊCH: Hình mũi tên kim cương sắc nhọn (spike) hoặc sao gai 4 cánh (star)
 * với viền tối tương phản + màu Đỏ/Hồng Nguy Hiểm, KHÔNG BAO GIỜ dùng hình tròn vàng.
 */
export function drawEnemyBullets(ctx, bullets, time = 0) {
  ctx.save();
  for (let i = 0; i < bullets.length; i++) {
    const b = bullets[i];
    const r = b.radius;
    ctx.save();
    ctx.translate(b.x, b.y);

    if (b.shape === 'star') {
      ctx.rotate(time * 9 + i);
      ctx.fillStyle = '#ff0048';
      ctx.strokeStyle = '#330011';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      const spikes = 4;
      for (let s = 0; s < spikes * 2; s++) {
        const rad = s % 2 === 0 ? r + 3.2 : r * 0.45;
        const a = (s * Math.PI) / spikes;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1.8, r * 0.35), 0, Math.PI * 2);
      ctx.fill();
    } else {
      const angle = Math.atan2(b.vy, b.vx);
      ctx.rotate(angle);

      // Hào quang đỏ nguy hiểm
      ctx.fillStyle = 'rgba(255, 23, 68, 0.36)';
      ctx.beginPath();
      ctx.moveTo(r + 5, 0);
      ctx.lineTo(-r - 2, r + 2.5);
      ctx.lineTo(-r * 0.55, 0);
      ctx.lineTo(-r - 2, -r - 2.5);
      ctx.closePath();
      ctx.fill();

      // Thân mũi nhọn đỏ thẫm viền tối
      ctx.fillStyle = b.color || '#ff1744';
      ctx.strokeStyle = '#29000b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(r + 3.5, 0);
      ctx.lineTo(-r * 0.9, r * 0.95);
      ctx.lineTo(-r * 0.35, 0);
      ctx.lineTo(-r * 0.9, -r * 0.95);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Lõi kim trắng nhọn
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(r + 1.5, 0);
      ctx.lineTo(-r * 0.3, r * 0.38);
      ctx.lineTo(-r * 0.3, -r * 0.38);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }
  ctx.restore();
}

export function drawBeams(ctx, beams) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < beams.length; i++) {
    const bm = beams[i];
    const alpha = Math.max(0, bm.life / bm.maxLife);
    ctx.globalAlpha = alpha;

    if (bm.kind === 'laser') {
      ctx.strokeStyle = bm.color;
      ctx.lineWidth = bm.width * 2.1;
      ctx.beginPath();
      ctx.moveTo(bm.x1, bm.y1);
      ctx.lineTo(bm.x2, bm.y2);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.8, bm.width * 0.65);
      ctx.beginPath();
      ctx.moveTo(bm.x1, bm.y1);
      ctx.lineTo(bm.x2, bm.y2);
      ctx.stroke();
    } else if (bm.kind === 'lightning') {
      const dx = bm.x2 - bm.x1;
      const dy = bm.y2 - bm.y1;
      const segs = 5;
      ctx.strokeStyle = '#d946ef';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(bm.x1, bm.y1);
      for (let s = 1; s < segs; s++) {
        const t = s / segs;
        const jitter = Math.sin(bm.seed + s * 13.7) * 14;
        ctx.lineTo(bm.x1 + dx * t + jitter, bm.y1 + dy * t - jitter * 0.5);
      }
      ctx.lineTo(bm.x2, bm.y2);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    } else if (bm.kind === 'emp' || bm.kind === 'nova_ring') {
      const r = bm.width * (1 - alpha);
      ctx.strokeStyle = bm.color || '#00f3ff';
      ctx.lineWidth = (bm.kind === 'emp' ? 6 : 4) * alpha + 1;
      ctx.beginPath();
      ctx.arc(bm.x1, bm.y1, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

/**
 * HẠT VÀNG XU / KINH NGHIỆM: Ngọc lục giác vàng lật 3D có ngôi sao ✦,
 * bao quanh bởi vòng tròn hào quang xanh ngọc an toàn để phân biệt ngay với đạn đỏ.
 */
export function drawDrops(ctx, drops, time, playerX = 225, playerY = 660) {
  ctx.save();
  for (let i = 0; i < drops.length; i++) {
    const d = drops[i];

    if (d.kind === 'coin' && d.magnetized) {
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 255, 170, 0.25)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(playerX, playerY);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(d.x, d.y);
    const pulse = 1 + Math.sin(time * 9 + i) * 0.08;
    ctx.scale(pulse, pulse);

    if (d.kind === 'coin') {
      // Vòng tròn xanh ngọc báo hiệu vật phẩm AN TOÀN
      ctx.strokeStyle = 'rgba(0, 255, 170, 0.65)';
      ctx.fillStyle = 'rgba(0, 255, 170, 0.12)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Ngọc lục giác vàng xoay lật
      const flipX = 0.68 + Math.abs(Math.cos(time * 4.5 + i)) * 0.32;
      ctx.scale(flipX, 1);
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#ffd43b';
      ctx.fillStyle = '#ffd43b';
      ctx.strokeStyle = '#fff3bf';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3 - Math.PI / 6;
        const px = Math.cos(a) * 8.2;
        const py = Math.sin(a) * 8.2;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fffbe6';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✦', 0, 0.5);
    } else if (d.kind === 'power') {
      ctx.shadowBlur = 14;
      ctx.shadowColor = '#ff2e93';
      ctx.fillStyle = '#ff2e93';
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(10, 0);
      ctx.lineTo(0, 11);
      ctx.lineTo(-10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('P', 0, 0.5);
    } else if (d.kind === 'shield') {
      ctx.shadowBlur = 14;
      ctx.shadowColor = '#00f3ff';
      ctx.fillStyle = 'rgba(0, 243, 255, 0.28)';
      ctx.strokeStyle = '#00f3ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('S', 0, 0.5);
    } else if (d.kind === 'emp') {
      ctx.shadowBlur = 14;
      ctx.shadowColor = '#a855f7';
      ctx.fillStyle = 'rgba(168, 85, 247, 0.35)';
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('EMP', 0, 0.5);
    }

    ctx.restore();
  }
  ctx.restore();
}

export function drawParticles(ctx, particles) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.45 + alpha * 0.65), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

export function drawFloatingTexts(ctx, texts) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < texts.length; i++) {
    const t = texts[i];
    const alpha = Math.max(0, t.life / t.maxLife);
    ctx.globalAlpha = alpha;
    ctx.font = `900 ${t.size}px sans-serif`;
    ctx.fillStyle = t.color;
    ctx.shadowBlur = 8;
    ctx.shadowColor = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

export function drawWatermark(ctx, h) {
  ctx.save();
  ctx.font = '700 10px sans-serif';
  ctx.fillStyle = 'rgba(0, 243, 255, 0.42)';
  ctx.fillText('By TQuoc', 12, h - 12);
  ctx.restore();
}

export function renderShipMiniPreview(canvas, shipId, time = 0) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const cfg = SHIPS_CONFIG[shipId] || SHIPS_CONFIG.cyber_dart;
  drawPlayerShip(ctx, w / 2, h / 2 + 4, cfg, time, {
    scale: 1.5,
    shields: cfg.startShield > 0 ? 1 : 0,
    thrusterBoost: 1.1,
  });
}

/**
 * Vẽ hình ảnh đại diện cho từng Phi Thuyền trên thẻ Cửa hàng (Hangar).
 */
export function renderShipCardThumbnail(canvas, shipId) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const cfg = SHIPS_CONFIG[shipId] || SHIPS_CONFIG.cyber_dart;
  const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w * 0.52);
  g.addColorStop(0, `${cfg.primaryColor}33`);
  g.addColorStop(1, 'rgba(4,2,13,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  drawPlayerShip(ctx, w / 2, h / 2 + 3, cfg, 0.6, {
    scale: 0.98,
    shields: cfg.startShield > 0 ? 1 : 0,
    thrusterBoost: 0.9,
  });
}

/**
 * Vẽ hình ảnh đại diện cho từng Đầu Đạn trên thẻ Cửa hàng (Hangar).
 */
export function renderWeaponCardThumbnail(canvas, weaponId) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const cfg = WEAPONS_CONFIG[weaponId] || WEAPONS_CONFIG.plasma;
  const cx = w / 2;
  const cy = h / 2;

  const bg = ctx.createRadialGradient(cx, cy, 4, cx, cy, w * 0.52);
  bg.addColorStop(0, `${cfg.color}36`);
  bg.addColorStop(1, 'rgba(4,2,13,0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.shadowBlur = 10;
  ctx.shadowColor = cfg.color;

  if (weaponId === 'plasma') {
    for (const ox of [-10, 0, 10]) {
      ctx.fillStyle = cfg.color;
      ctx.fillRect(cx + ox - 2.5, cy - 16 + Math.abs(ox) * 0.4, 5, 24);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx + ox - 1, cy - 14 + Math.abs(ox) * 0.4, 2, 20);
    }
  } else if (weaponId === 'spread') {
    for (let i = -2; i <= 2; i++) {
      const x = cx + i * 9;
      const y = cy - 6 + Math.abs(i) * 4;
      ctx.fillStyle = cfg.color;
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (weaponId === 'laser') {
    ctx.fillStyle = cfg.color;
    ctx.fillRect(cx - 5, 8, 10, h - 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 2, 8, 4, h - 16);
  } else if (weaponId === 'missile') {
    for (const ox of [-10, 10]) {
      ctx.fillStyle = cfg.color;
      ctx.beginPath();
      ctx.moveTo(cx + ox, cy - 15);
      ctx.lineTo(cx + ox + 5, cy + 5);
      ctx.lineTo(cx + ox, cy + 1);
      ctx.lineTo(cx + ox - 5, cy + 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(57,255,20,0.45)';
      ctx.beginPath();
      ctx.arc(cx + ox, cy + 12, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (weaponId === 'lightning') {
    ctx.strokeStyle = cfg.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy + 16);
    ctx.lineTo(cx + 4, cy + 3);
    ctx.lineTo(cx - 6, cy - 3);
    ctx.lineTo(cx + 12, cy - 18);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  } else if (weaponId === 'chakram') {
    ctx.strokeStyle = cfg.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (weaponId === 'nova') {
    const ng = ctx.createRadialGradient(cx, cy, 2, cx, cy, 18);
    ng.addColorStop(0, '#ffffff');
    ng.addColorStop(0.45, '#ffd43b');
    ng.addColorStop(1, 'rgba(255,107,0,0)');
    ctx.fillStyle = ng;
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // railgun
    ctx.fillStyle = cfg.color;
    ctx.fillRect(cx - 4, 8, 8, h - 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 1.5, 8, 3, h - 16);
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy + 8, 12, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
