const assert = require('assert');
const { angle, trunkTilt, EXERCISES, RepCounter, SideLock } = require('../src/core.js');
assert(Math.abs(angle({x:0,y:1},{x:0,y:0},{x:1,y:0}) - 90) < 1e-6);
assert(Math.abs(angle({x:-1,y:0},{x:0,y:0},{x:1,y:0}) - 180) < 1e-6);
assert(Number.isNaN(angle({x:0,y:0},{x:0,y:0},{x:1,y:0})));
assert(trunkTilt({x:0,y:1},{x:0,y:0}) < 1e-6);
function run(ex, s) { const c = new RepCounter(ex); s.forEach(([v, t]) => c.update(v, t)); return c; }
function wave(from, to, t0, dur, fps = 30) { const o = []; for (let i = 0; i <= dur * fps; i++) { const ph = i / (dur * fps);
  o.push([from + (to - from) * (0.5 - 0.5 * Math.cos(2 * Math.PI * ph)), t0 + i / fps]); } return o; }
const cat = (...w) => w.flat();
// squat: 5 tam (170->105), 1 sığ ama yeterli genlik (170->145, sayılır, hedef: hayır), 1 hızlı
let t = 0, s = [];
for (let i = 0; i < 5; i++) { s = s.concat(wave(170, 105, t, 3)); t += 3; }
s = s.concat(wave(170, 145, t, 3)); t += 3;
s = s.concat(wave(170, 105, t, 0.8));
let c = run(EXERCISES.squat, s);
assert.strictEqual(c.reps.length, 6, 'squat ' + c.reps.length);   // sığ tekrar (kendi aralığının %38'i) sayılmaz
assert(c.reps.slice(0, 5).every(r => r.reached && !r.fast));
assert.strictEqual(c.reps[5].fast, true);
// yalnız sığ tekrarlar (otur-kalk başlangıcı): sayılır ama hedef açıya ulaşmadı diye işaretlenir
c = run(EXERCISES.squat, cat(wave(170, 145, 0, 3), wave(170, 145, 3, 3), wave(170, 145, 6, 3)));
assert.strictEqual(c.reps.length, 3); assert(c.reps.every(r => !r.reached));
// bir kez çok derin oturma (aykırı) 10 sn sonra aralığı bozmaz
c = run(EXERCISES.squat, cat(wave(170, 60, 0, 3), [[170, 6]], ...[0,1,2,3,4].map(i => wave(170, 130, 14 + i * 3, 3))));
assert(c.reps.length >= 5, 'aykırı sonrası ' + c.reps.length);
// köprü: başlangıç 125, tepe 180 (gerçek videodaki aralık), 4 tekrar
let b = []; for (let i = 0; i < 4; i++) b = b.concat(wave(125, 180, i * 6, 6));
assert.strictEqual(run(EXERCISES.bridge, b).reps.length, 4);
// gürültü ve tek kare sıçramaları tekrar saymaz
let n = []; for (let i = 0; i < 300; i++) n.push([170 + (Math.random() - 0.5) * 6 + (i % 50 === 0 ? 60 : 0), i / 30]);
assert.strictEqual(run(EXERCISES.squat, n).reps.length, 0, 'gürültü');
// genlik eşiğin altında (10°) kıpırdanma sayılmaz
assert.strictEqual(run(EXERCISES.squat, cat(wave(170, 160, 0, 3), wave(170, 160, 3, 3))).reps.length, 0);
// taraf kilidi: ilk 15 kare sol görünür, sonra kısa süreli sağ üstünlük kilidi bozmaz
const mk = (l, r) => { const a = []; for (let i = 0; i < 33; i++) a.push({ x: 0, y: 0, visibility: i % 2 ? l : r }); return a; };
const lock = new SideLock(); for (let i = 0; i < 15; i++) lock.update(mk(0.9, 0.5));
assert.strictEqual(lock.side, 0); lock.update(mk(0.8, 0.9)); assert.strictEqual(lock.side, 0);
// kadraj kontrolü
const { frameCheck, frameAdvice } = require('../src/core.js');
const body = (ankY) => { const a = []; for (let i = 0; i < 33; i++) a.push({ x: 0.5, y: 0.5, visibility: 0.9 }); a[27].y = ankY; a[28].y = ankY; return a; };
let ch = frameCheck(EXERCISES.squat, body(0.9), 0); assert(ch.every(x => x.ok)); assert.strictEqual(frameAdvice(ch), '');
ch = frameCheck(EXERCISES.squat, body(1.05), 0); assert.strictEqual(ch.find(x => x.k === 'ank').ok, false); assert(frameAdvice(ch).startsWith('Ayakların'));
console.log('TÜM TESTLER GEÇTİ (kadraj dahil)');
console.log('TÜM TESTLER GEÇTİ: açı, uyarlanır sayaç (6 squat, sığ tekrar, hedef/hız bayrakları, aykırı kare), köprü, gürültü, küçük genlik, taraf kilidi');
