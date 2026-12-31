/**
 * Generic Object Pool (O(1) acquire & swap-pop release).
 * Cấp phát sẵn bộ nhớ để không tạo rác GC, giữ ổn định 60 FPS trên Android WebView.
 */
export class ObjectPool {
  constructor(capacity, factory) {
    this.capacity = capacity;
    this.factory = factory;
    this.active = [];
    this.free = [];
    for (let i = 0; i < capacity; i++) {
      const obj = factory();
      obj._active = false;
      this.free.push(obj);
    }
  }

  acquire() {
    let obj;
    if (this.free.length > 0) {
      obj = this.free.pop();
    } else if (this.active.length > 0) {
      // Tái sử dụng phần tử cũ nhất khi đầy pool để tránh tràn bộ nhớ
      obj = this.active[0];
      this.releaseAt(0);
      obj = this.free.pop();
    } else {
      obj = this.factory();
    }
    obj._active = true;
    this.active.push(obj);
    return obj;
  }

  releaseAt(index) {
    const arr = this.active;
    const obj = arr[index];
    obj._active = false;
    const last = arr.length - 1;
    if (index !== last) {
      arr[index] = arr[last];
    }
    arr.pop();
    this.free.push(obj);
  }

  clear() {
    while (this.active.length > 0) {
      const obj = this.active.pop();
      obj._active = false;
      this.free.push(obj);
    }
  }
}
