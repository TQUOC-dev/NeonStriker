/**
 * Nền vũ trụ tối với tinh vân Synthwave, lưới không gian và 3 lớp sao Parallax.
 */
export class SpaceBackground {
  constructor(width = 450, height = 800) {
    this.w = width;
    this.h = height;
    this.gridOffset = 0;
    this.warpBoost = 0;
    this.stars = [];
    this.nebulae = [
      { x: 0.22, y: 0.24, r: 190, color: 'rgba(139, 92, 246, 0.14)', speed: 9 },
      { x: 0.8, y: 0.56, r: 220, color: 'rgba(0, 243, 255, 0.11)', speed: 12 },
      { x: 0.36, y: 0.82, r: 170, color: 'rgba(255, 30, 138, 0.10)', speed: 7 },
    ];
    this._initStars();
  }

  resize(width, height) {
    this.w = width;
    this.h = height;
    if (this.stars.length === 0) this._initStars();
  }

  _initStars() {
    const layers = [
      { count: 38, speed: 24, size: 1.1, alpha: 0.45, color: '#a5b4fc' },
      { count: 28, speed: 58, size: 1.6, alpha: 0.72, color: '#67e8f9' },
      { count: 16, speed: 115, size: 2.2, alpha: 0.92, color: '#ffffff' },
    ];
    this.stars = [];
    for (const layer of layers) {
      for (let i = 0; i < layer.count; i++) {
        this.stars.push({
          x: Math.random() * this.w,
          y: Math.random() * this.h,
          speed: layer.speed * (0.85 + Math.random() * 0.3),
          size: layer.size,
          alpha: layer.alpha * (0.65 + Math.random() * 0.35),
          color: layer.color,
          twinkle: Math.random() * Math.PI * 2,
        });
      }
    }
  }

  triggerWarp(amount = 2.5) {
    this.warpBoost = Math.max(this.warpBoost, amount);
  }

  update(dt) {
    const mult = 1 + this.warpBoost;
    this.warpBoost = Math.max(0, this.warpBoost - dt * 1.8);
    this.gridOffset = (this.gridOffset + 48 * mult * dt) % 56;

    for (let i = 0; i < this.stars.length; i++) {
      const s = this.stars[i];
      s.y += s.speed * mult * dt;
      s.twinkle += dt * 3;
      if (s.y > this.h + 10) {
        s.y = -10;
        s.x = Math.random() * this.w;
      }
    }

    for (let i = 0; i < this.nebulae.length; i++) {
      const n = this.nebulae[i];
      n.y += (n.speed * dt) / this.h;
      if (n.y > 1.35) {
        n.y = -0.35;
        n.x = 0.15 + Math.random() * 0.7;
      }
    }
  }

  draw(ctx) {
    // 1. Nền vũ trụ sâu
    const bgGrad = ctx.createLinearGradient(0, 0, 0, this.h);
    bgGrad.addColorStop(0, '#04020d');
    bgGrad.addColorStop(0.55, '#090620');
    bgGrad.addColorStop(1, '#071127');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.w, this.h);

    // 2. Tinh vân mờ
    for (let i = 0; i < this.nebulae.length; i++) {
      const n = this.nebulae[i];
      const cx = n.x * this.w;
      const cy = n.y * this.h;
      const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, n.r);
      g.addColorStop(0, n.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - n.r, cy - n.r, n.r * 2, n.r * 2);
    }

    // 3. Lưới Synthwave mờ tạo chiều sâu tốc độ
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 243, 255, 0.055)';
    ctx.lineWidth = 1;
    const step = 56;
    for (let x = (this.w % step) / 2; x < this.w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.h);
      ctx.stroke();
    }
    for (let y = this.gridOffset; y < this.h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.w, y);
      ctx.stroke();
    }
    ctx.restore();

    // 4. 3 lớp sao cuộn Parallax
    const warpLen = this.warpBoost * 11;
    for (let i = 0; i < this.stars.length; i++) {
      const s = this.stars[i];
      const a = s.alpha * (0.75 + 0.25 * Math.sin(s.twinkle));
      ctx.globalAlpha = a;
      ctx.fillStyle = s.color;
      if (warpLen > 1 && s.speed > 50) {
        ctx.fillRect(s.x, s.y - warpLen, s.size, s.size + warpLen);
      } else {
        ctx.fillRect(s.x, s.y, s.size, s.size);
      }
    }
    ctx.globalAlpha = 1;
  }
}
