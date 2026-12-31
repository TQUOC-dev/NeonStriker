import { SHIPS_CONFIG } from '../config/ships.js';

/**
 * Vẽ toàn bộ đồ họa Procedural Neon (không dùng file ảnh bên ngoài).
 * Kết hợp shadowBlur có kiểm soát cho tàu/boss/laser và additive ('lighter') cho đạn & hạt.
 */

export function drawPlayerShip(ctx, x, y, shipCfg, time, options = {}) {
  const {
    scale = 1,
    shields = 0,
    invulnTimer = 0,
    showHitbox = false,
    thrusterBoost = 1,
  } = options;

  if (invulnTimer > 0 && Math.floor(invulnTimer * 18) % 2 === 1) {
    ctx.globalAlpha = 0.45;
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Lửa động cơ Neon phía sau
  const flameH = (12 + Math.sin(time * 42) * 4) * thrusterBoost;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const flameGrad = ctx.createLinearGradient(0, 12, 0, 12 + flameH);
  flameGrad.addColorStop(0, '#ffffff');
  flameGrad.addColorStop(0.35, shipCfg.thrusterColor);
  flameGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = flameGrad;

  if (shipCfg.shape === 'titan' || shipCfg.shape === 'flare') {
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

  // Thân phi thuyền phát sáng vector theo từng mẫu
  ctx.shadowBlur = 14;
  ctx.shadowColor = shipCfg.primaryColor;
  ctx.lineWidth = 2;
  ctx.strokeStyle = shipCfg.primaryColor;
  ctx.fillStyle = '#091126';

  ctx.beginPath();
  if (shipCfg.shape === 'dart') {
    ctx.moveTo(0, -24);
    ctx.lineTo(7, -5);
    ctx.lineTo(22, 12);
    ctx.lineTo(9, 10);
    ctx.lineTo(5, 16);
    ctx.lineTo(-5, 16);
    ctx.lineTo(-9, 10);
    ctx.lineTo(-22, 12);
    ctx.lineTo(-7, -5);
  } else if (shipCfg.shape === 'viper') {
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
  } else if (shipCfg.shape === 'titan') {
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
  } else if (shipCfg.shape === 'flare') {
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
  } else {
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
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cánh phụ / Đường gân Neon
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

  // Hiển thị tâm hitbox khi đang giữ/kéo tàu (giúp né đạn Bullet Hell chuẩn xác)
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

export function drawEnemy(ctx, e, time) {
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
    // Ruồi cyber cánh nhọn
    ctx.moveTo(0, 15);
    ctx.lineTo(14, -4);
    ctx.lineTo(7, -14);
    ctx.lineTo(0, -8);
    ctx.lineTo(-7, -14);
    ctx.lineTo(-14, -4);
  } else if (e.type === 'interceptor') {
    // Chiến đấu cơ 2 mũi ngược
    ctx.moveTo(0, 17);
    ctx.lineTo(16, 2);
    ctx.lineTo(11, -15);
    ctx.lineTo(4, -7);
    ctx.lineTo(-4, -7);
    ctx.lineTo(-11, -15);
    ctx.lineTo(-16, 2);
  } else {
    // Cruiser giáp lục giác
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

  // Mắt / Lõi
  ctx.fillStyle = flash ? '#ffffff' : e.accent;
  ctx.beginPath();
  ctx.arc(0, 0, e.type === 'cruiser' ? 6 : 4, 0, Math.PI * 2);
  ctx.fill();

  // Thanh máu nhỏ nếu bị thương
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

  // Hào quang nền Boss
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

  // Thân giáp chính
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

  // Cánh pháo phụ hai bên
  ctx.strokeStyle = sec;
  ctx.shadowColor = sec;
  ctx.lineWidth = 2;
  ctx.strokeRect(-54, -8, 16, 28);
  ctx.strokeRect(38, -8, 16, 28);

  // Vòng lõi năng lượng xoay ở tâm
  ctx.save();
  ctx.rotate(time * 2.4);
  ctx.strokeStyle = '#ffd43b';
  ctx.shadowColor = '#ffd43b';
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

export function drawPlayerBullets(ctx, bullets) {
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
    }
  }
  ctx.restore();
}

export function drawEnemyBullets(ctx, bullets) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < bullets.length; i++) {
    const b = bullets[i];
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius + 2.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius * 0.58, 0, Math.PI * 2);
    ctx.fill();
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
      // Vẽ tia sét ziczac giữa 2 điểm
      const dx = bm.x2 - bm.x1;
      const dy = bm.y2 - bm.y1;
      const segs = 5;
      ctx.strokeStyle = '#d946ef';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(bm.x1, bm.y1);
      for (let s = 1; s < segs; s++) {
        const t = s / segs;
        const jitter = (Math.sin(bm.seed + s * 13.7) * 14);
        ctx.lineTo(bm.x1 + dx * t + jitter, bm.y1 + dy * t - jitter * 0.5);
      }
      ctx.lineTo(bm.x2, bm.y2);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    } else if (bm.kind === 'emp') {
      const r = bm.width * (1 - alpha);
      ctx.strokeStyle = '#00f3ff';
      ctx.lineWidth = 6 * alpha + 1;
      ctx.beginPath();
      ctx.arc(bm.x1, bm.y1, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

export function drawDrops(ctx, drops, time) {
  ctx.save();
  for (let i = 0; i < drops.length; i++) {
    const d = drops[i];
    ctx.save();
    ctx.translate(d.x, d.y);
    const pulse = 1 + Math.sin(time * 9 + i) * 0.08;
    ctx.scale(pulse, pulse);

    if (d.kind === 'coin') {
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#ffd43b';
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff9db';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('◈', 0, 0.5);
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

export function renderShipMiniPreview(canvas, shipId, time = 0) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const cfg = SHIPS_CONFIG[shipId] || SHIPS_CONFIG.cyber_dart;
  drawPlayerShip(ctx, w / 2, h / 2 + 4, cfg, time, {
    scale: 1.55,
    shields: cfg.startShield > 0 ? 1 : 0,
    thrusterBoost: 1.1,
  });
}
