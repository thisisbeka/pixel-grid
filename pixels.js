'use strict';

function points(x, y, endX, endY) {
  const steps = Math.max(Math.abs(endX - x), Math.abs(endY - y));
  if (steps === 0) return [[x,y]];
  return Array.from({length:steps + 1}, (_, i) => [
    Math.round(x + (endX - x) * i / steps),
    Math.round(y + (endY - y) * i / steps)
  ]);
}

class Drawing {
  constructor(size, cells = null) {
    if (!Number.isInteger(size) || size < 1 || size > 64) throw RangeError('Размер вне диапазона.');
    this.size = size;
    this.cells = cells ? [...cells] : Array(size * size).fill(null);
    if (this.cells.length !== size * size) throw RangeError('Неверное количество клеток.');
    this.undoStack = [];
    this.redoStack = [];
    this.start = null;
  }
  begin() { this.start ??= this.cells.slice(); }
  commit() {
    if (this.start?.some((value,i) => this.cells[i] !== value)) {
      this.undoStack.push(this.start);
      if (this.undoStack.length > 60) this.undoStack.shift();
      this.redoStack.length = 0;
    }
    this.start = null;
  }
  undo() {
    this.commit();
    if (!this.undoStack.length) return;
    this.redoStack.push(this.cells);
    this.cells = this.undoStack.pop();
  }
  redo() {
    this.commit();
    if (!this.redoStack.length) return;
    this.undoStack.push(this.cells);
    this.cells = this.redoStack.pop();
  }
  inside(x,y) {
    return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < this.size && y < this.size;
  }
  stroke(from, to, color, mirror = false) {
    if (!this.inside(...from) || !this.inside(...to)) return;
    this.begin();
    for (const [x,y] of points(...from, ...to)) {
      this.cells[y * this.size + x] = color;
      if (mirror) this.cells[(y + 1) * this.size - x - 1] = color;
    }
  }
  fill(x,y,color) {
    if (!this.inside(x,y)) return;
    const target = this.cells[y * this.size + x];
    if (target === color) return;
    this.begin();
    const pending = [[x,y]];
    while (pending.length) {
      const [px,py] = pending.pop();
      const i = py * this.size + px;
      if (!this.inside(px,py) || this.cells[i] !== target) continue;
      this.cells[i] = color;
      pending.push([px-1,py],[px+1,py],[px,py-1],[px,py+1]);
    }
    this.commit();
  }
}

if (typeof module !== 'undefined') module.exports = {Drawing, points};
