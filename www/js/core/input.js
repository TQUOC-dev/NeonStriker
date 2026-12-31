/**
 * Hệ thống điều khiển cảm ứng 1 tay theo độ lệch ngón tay (Relative Delta Drag).
 * Người chơi chạm & kéo ở bất cứ đâu trên màn hình; tàu dịch chuyển theo delta
 * để ngón tay không che mất tàu. Hỗ trợ thêm chuột & bàn phím khi chơi thử trên PC.
 */
export class InputController {
  constructor(canvas, onEmpShortcut) {
    this.canvas = canvas;
    this.onEmpShortcut = onEmpShortcut;
    this.activePointerId = null;
    this.lastClientX = 0;
    this.lastClientY = 0;
    this.pendingDx = 0;
    this.pendingDy = 0;
    this.isDragging = false;
    this.sensitivity = 1.15;
    this.keys = new Set();

    this.logicalWidth = 450;
    this.logicalHeight = 800;

    this._bindEvents();
  }

  setLogicalSize(w, h) {
    this.logicalWidth = w;
    this.logicalHeight = h;
  }

  _clientToLogicalScale() {
    const rect = this.canvas.getBoundingClientRect();
    return {
      sx: rect.width > 0 ? this.logicalWidth / rect.width : 1,
      sy: rect.height > 0 ? this.logicalHeight / rect.height : 1,
    };
  }

  _bindEvents() {
    const el = this.canvas;

    // Pointer Events (tương thích cảm ứng Android & chuột)
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (this.activePointerId === null) {
        this.activePointerId = e.pointerId;
        this.lastClientX = e.clientX;
        this.lastClientY = e.clientY;
        this.isDragging = true;
        try {
          el.setPointerCapture(e.pointerId);
        } catch (_) {}
      }
    }, { passive: false });

    el.addEventListener('pointermove', (e) => {
      if (this.activePointerId !== e.pointerId) return;
      e.preventDefault();
      const { sx, sy } = this._clientToLogicalScale();
      const dx = (e.clientX - this.lastClientX) * sx * this.sensitivity;
      const dy = (e.clientY - this.lastClientY) * sy * this.sensitivity;
      this.pendingDx += dx;
      this.pendingDy += dy;
      this.lastClientX = e.clientX;
      this.lastClientY = e.clientY;
    }, { passive: false });

    const releasePointer = (e) => {
      if (this.activePointerId === e.pointerId) {
        this.activePointerId = null;
        this.isDragging = false;
      }
    };
    el.addEventListener('pointerup', releasePointer);
    el.addEventListener('pointercancel', releasePointer);

    // Chặn tuyệt đối cuộn/zoom trình duyệt trên màn hình chạm
    el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    el.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    el.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
        this.keys.add(e.code);
        if (e.code === 'Space' && this.onEmpShortcut) {
          this.onEmpShortcut();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
  }

  consumeDelta(dt, moveSpeed) {
    let dx = this.pendingDx;
    let dy = this.pendingDy;
    this.pendingDx = 0;
    this.pendingDy = 0;

    let kx = 0;
    let ky = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) kx -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) kx += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) ky -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) ky += 1;

    if (kx !== 0 || ky !== 0) {
      const len = Math.hypot(kx, ky);
      dx += (kx / len) * moveSpeed * dt;
      dy += (ky / len) * moveSpeed * dt;
    }

    return { dx, dy };
  }

  reset() {
    this.pendingDx = 0;
    this.pendingDy = 0;
    this.activePointerId = null;
    this.isDragging = false;
  }
}
