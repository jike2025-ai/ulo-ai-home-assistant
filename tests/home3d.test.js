const assert = require('assert');
const H = require('../assets/js/home3d.js');
let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; };
const overlap = p => p.rooms.some((a, i) => p.rooms.some((b, j) => j > i && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h));
const devices = [{ id:'light', room:'Parlour' }, { id:'ac', room:'Bedroom' }, { id:'pump', room:'Compound' }];

Object.values(H.TEMPLATES).forEach(t => {
  const p = H.layout(t);
  ok(p.rooms.length === t.length && !overlap(p) && p.rooms.every(r => r.x + r.w <= 8 && r.y + r.h <= 14), 'template fits');
});
const p = H.fromText('three bedrooms, a sitting room and balcony', ['Parlour', 'Kitchen']);
ok(p.rooms.filter(r => /^Bedroom/.test(r.name)).length === 3, 'counts bedrooms');
ok(['Parlour', 'Balcony', 'Kitchen'].every(x => p.rooms.some(r => r.name === x)), 'keeps device rooms');
ok(!overlap(p) && p.hub === p.rooms[0].id, 'tidy, hub in parlour');
ok(H.fromText('nothing here') === null, 'says so when unclear');
const at = H.place(H.layout(['Parlour', 'Bedroom']), devices);
ok(at.rooms.r0[0].id === 'light' && at.loose[0].id === 'pump', 'devices go to their rooms');
ok(H.fit({ x:9, y:-2, w:20, h:0 }).x === 0 && H.fit({ x:7, y:0, w:4, h:2 }).x === 4, 'stays on the grid');
const q = H.layout(['Parlour']); q.rooms[0].name = 'Sitting room';
ok(H.place(q, devices).rooms.r0.length === 1, 'renamed room keeps its devices');
console.log('home3d.test.js:', n, 'checks passed');
