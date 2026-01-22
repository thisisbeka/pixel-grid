'use strict';

const $ = id => document.getElementById(id);
const colors = ['#212638','#535372','#9997bb','#ffffff','#ffd9b2','#ff735e',
  '#ae4557','#ffba3d','#fbe465','#9bde67','#1cb79a','#0f7079',
  '#91e6ff','#3592f0','#4147bb','#9265fa','#f28bd2','#f6f0dc'];
const pattern = [
  '................',
  '.....######.....',
  '....#oooooo#....',
  '...#oooooooo#...',
  '..#oowwoowwoo#..',
  '..#oowwoowwoo#..',
  '.#oooooooooooo#.',
  '.#oooooooooooo#.',
  '.##############.',
  '....#cccccc#....',
  '....#c#cc#c#....',
  '....#cpccpc#....',
  '....#cccccc#....',
  '.....######.....',
  '................',
  '................'
];
const inks = {'#':colors[0],o:colors[5],w:colors[17],c:colors[4],p:colors[16]};
const demo = () => new Drawing(16, [...pattern.join('')].map(symbol => inks[symbol] ?? null));
let model = demo();
const canvas = $('canvas');
let tool = 'pen';
let active = null;
let last;
let cursor = [0,0];

function render() {
  const n = model.size;
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext('2d');
  model.cells.forEach((ink,i) => {
    if (!ink) return;
    ctx.fillStyle = ink;
    ctx.fillRect(i % n, Math.floor(i / n), 1, 1);
  });
  $('undo').disabled = !model.undoStack.length;
  $('redo').disabled = !model.redoStack.length;
  $('size').value = n;
  $('grid').style.backgroundSize = 100 / n + '% ' + 100 / n + '%';
  const px = n * Number($('scale').value);
  $('output').textContent = 'PNG · ' + px + ' × ' + px;
}

function selectTool(name) {
  tool = name;
  for (const button of $('tools').children) {
    button.setAttribute('aria-pressed', button.dataset.tool === name);
  }
}

function setColor(value) {
  $('color').value = value;
  $('hex').textContent = value.toUpperCase();
  if (tool === 'erase' || tool === 'pick') selectTool('pen');
  for (const button of $('palette').children) button.setAttribute('aria-pressed', button.title === value);
}

function position(event) {
  const rect = canvas.getBoundingClientRect();
  const axis = (v,start,length) => Math.max(0,Math.min(model.size-1, Math.floor((v-start)*model.size/length)));
  return [axis(event.clientX, rect.left, rect.width),axis(event.clientY, rect.top, rect.height)];
}

function moveCursor(point) {
  cursor = point;
  const [x,y] = point;
  const unit = 100 / model.size;
  $('cursor').hidden = false;
  Object.assign($('cursor').style,{left:x*unit+'%',top:y*unit+'%',width:unit+'%',height:unit+'%'});
  $('where').textContent = 'X ' + (x + 1) + '  ·  Y ' + (y + 1);
}

function draw(point) {
  const [x,y] = point;
  const selected = $('color').value;
  if (tool === 'bucket') model.fill(x,y,selected);
  else if (tool === 'pick') {
    const value = model.cells[y*model.size+x];
    if (value) setColor(value);
  } else model.stroke(last ?? point,point,tool === 'erase' ? null : selected,$('mirror').checked);
  render();
}

function finish() {
  active = null;
  last = null;
  model.commit();
  render();
}

canvas.onpointerdown = event => {
  if (active !== null || event.button !== 0) return;
  const point = position(event);
  moveCursor(point);
  if (tool === 'pen' || tool === 'erase') {
    canvas.setPointerCapture(event.pointerId);
    active = event.pointerId;
    last = point;
  }
  draw(point);
};
canvas.onpointermove = event => {
  const point = position(event);
  moveCursor(point);
  if (event.pointerId === active) { draw(point); last = point; }
};
canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = event => {
  if (event.pointerId === active) finish();
};
canvas.onpointerleave = canvas.onblur = () => { $('cursor').hidden = true; };
canvas.onfocus = () => moveCursor(cursor);
canvas.onkeydown = event => {
  const directions = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  if (event.key === ' ') {
    event.preventDefault();
    draw(cursor);
    finish();
  }
  if (!Object.hasOwn(directions,event.key)) return;
  event.preventDefault();
  const next = cursor.map((n,i)=>n+directions[event.key][i]);
  if (model.inside(...next)) moveCursor(next);
};
document.onkeydown = event => {
  if (!(event.ctrlKey || event.metaKey) || !['KeyZ','KeyY'].includes(event.code)) return;
  event.preventDefault();
  $(event.code === 'KeyY' || event.shiftKey ? 'redo' : 'undo').click();
};

$('undo').onclick = () => { finish(); model.undo(); render(); };
$('redo').onclick = () => { finish(); model.redo(); render(); };
$('show').onchange = () => { $('grid').hidden = !$('show').checked; };
$('scale').onchange = render;
$('size').onchange = () => {
  if (confirm('Создать пустой холст? Текущий рисунок и история будут потеряны.')) {
    model = new Drawing(Number($('size').value));
    cursor = [0,0];
  }
  render();
};
$('clear').onclick = () => {
  model.begin();
  model.cells.fill(null);
  finish();
};
$('sample').onclick = () => {
  if (!confirm('Заменить рисунок и историю на пример?')) return;
  model = demo();
  cursor = [0,0];
  render();
};
$('png').onclick = () => {
  const output = document.createElement('canvas');
  output.width = output.height = model.size * Number($('scale').value);
  const ctx = output.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(canvas,0,0,output.width,output.height);
  const link = document.createElement('a');
  link.href = output.toDataURL('image/png');
  link.download = 'grid-' + output.width + '.png';
  link.click();
};
for (const button of $('tools').children) button.onclick = () => selectTool(button.dataset.tool);
for (const value of colors) {
  const button = document.createElement('button');
  button.title = value;
  button.setAttribute('aria-label','Цвет '+value);
  button.style.backgroundColor = value;
  button.onclick = () => setColor(value);
  $('palette').append(button);
}
$('color').oninput = () => setColor($('color').value);
selectTool('pen');
setColor($('color').value);
render();
