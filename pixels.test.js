const test = require('node:test');
const assert = require('node:assert/strict');
const {Drawing,points} = require('./pixels');

test('fast brush motion paints every step', () => {
  assert.deepEqual(points(3,2,0,0),[[3,2],[2,1],[1,1],[0,0]]);
  assert.deepEqual(points(1,1,1,1),[[1,1]]);
});
test('whole stroke is undone and redone together', () => {
  const d = new Drawing(4);
  d.stroke([0,1],[3,1],'a');
  d.stroke([3,1],[3,3],'b');
  d.commit();
  d.undo();
  assert.ok(d.cells.every(c => c === null));
  d.redo();
  assert.equal(d.cells.filter(Boolean).length,6);
});
test('fill respects edges and does not cross diagonals', () => {
  const d = new Drawing(2,[null,'b','b',null]);
  d.fill(0,0,'a');
  assert.deepEqual(d.cells,['a','b','b',null]);
  d.fill(0,0,'a');
  assert.equal(d.undoStack.length,1);
});
test('large uniform region is safe to fill', () => {
  const d = new Drawing(64);
  d.fill(0,0,'a');
  assert.equal(d.cells.filter(Boolean).length,4096);
  d.undo();
  assert.equal(d.cells.filter(Boolean).length,0);
});
test('mirrored erasure and divergent history', () => {
  const d = new Drawing(4);
  d.stroke([0,0],[0,0],'a',true);
  d.commit();
  assert.equal(d.cells[3],'a');
  d.undo();
  d.fill(0,0,'b');
  d.redo();
  d.stroke([0,0],[0,0],null,true);
  assert.deepEqual(d.cells.slice(0,4),[null,'b','b',null]);
});
test('ignore out-of-bounds input and cap history', () => {
  const d = new Drawing(1);
  d.stroke([0,0],[2,0],'a');
  assert.deepEqual(d.cells,[null]);
  for (let i=0;i<80;i++) d.fill(0,0,String(i));
  assert.equal(d.undoStack.length,60);
  assert.throws(() => new Drawing(65));
});
