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
let sd = 1; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;  // tohumlu: her çalıştırmada aynı gürültü
let n = []; for (let i = 0; i < 300; i++) n.push([170 + (rnd() - 0.5) * 6 + (i % 50 === 0 ? 60 : 0), i / 30]);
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
// tempo hatası (13.12 deneme kaydı: yavaş yaptığında da 'hızlı' diyordu): ilk tekrar ve her yeni derinlik
const { ReadyGate, voiceIntent, parseHR } = require('../src/core.js');
let st = []; for (let i = 0; i < 30; i++) st.push([170, i / 30]);           // 1 sn ayakta
let t2 = 1; for (let i = 0; i < 4; i++) { st = st.concat(wave(170, 100 - i * 5, t2, 3.5)); t2 += 3.5; } // her tekrar biraz daha derin, 3,5 sn
c = run(EXERCISES.squat, st);
assert.strictEqual(c.reps.length, 4, 'tempo testi tekrar ' + c.reps.length);
assert(c.reps.every(r => !r.fast), 'yavaş tekrarlar hızlı sayıldı: ' + c.reps.map(r => r.total.toFixed(2)));
assert(c.reps.every(r => r.total > 2), 'süre ' + c.reps.map(r => r.total.toFixed(2)));
c = run(EXERCISES.squat, cat(st.slice(0, 30), wave(170, 100, 1, 0.9), wave(170, 100, 1.9, 0.9)));
assert(c.reps.length === 2 && c.reps.every(r => r.fast), 'hızlı tekrarlar yakalanmalı');
// hazır kapısı
const g = new ReadyGate(2); assert(!g.update(true, 0)); assert(!g.update(true, 1.5)); assert(g.update(true, 2.1)); assert(!g.update(false, 2.2)); assert(!g.update(true, 2.3));
// sesli komut
assert.strictEqual(voiceIntent('Başla'), 'start'); assert.strictEqual(voiceIntent('tamam hazırım'), 'start'); assert.strictEqual(voiceIntent('dur'), 'stop'); assert.strictEqual(voiceIntent('bitir lütfen'), 'stop'); assert.strictEqual(voiceIntent('merhaba'), null);
// nabız: 8 bit ve 16 bit biçim
assert.strictEqual(parseHR([0x00, 72]), 72); assert.strictEqual(parseHR([0x01, 0x2c, 0x01]), 300); assert.strictEqual(parseHR([]), null);
const { migrateLog, summarizeSet, viewAdvice, HoldTimer, thighBack, wristSpread } = require('../src/core.js');
// yeni ölçümler
const base = () => Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.9 }));
let L1 = base(); L1[0] = { x: 0.6, y: 0.1 }; L1[11] = L1[12] = { x: 0.5, y: 0.3 }; L1[23] = L1[24] = { x: 0.5, y: 0.55 }; L1[25] = { x: 0.5, y: 0.8 }; L1[26] = { x: 0.42, y: 0.78 };
assert(thighBack(L1, 0, 1) < 1, 'dik bacak ~0'); assert(thighBack(L1, 1, 1) > 15, 'geriye uzanan bacak: ' + thighBack(L1, 1, 1));
let L2 = base(); L2[11] = { x: 0.45, y: 0.3 }; L2[12] = { x: 0.55, y: 0.3 }; L2[15] = { x: 0.48, y: 0.3 }; L2[16] = { x: 0.52, y: 0.3 };
assert(Math.round(wristSpread(L2, 1)) === 40); L2[15] = { x: 0.3, y: 0.3 }; L2[16] = { x: 0.7, y: 0.3 }; assert(Math.round(wristSpread(L2, 1)) === 400);
const ht = new HoldTimer(EXERCISES.balance); for (let i = 0; i <= 50; i++) ht.update(i < 30 || i > 35, i * 0.2);   // 6 sn tut, 1 sn bırak, 3 sn tut
const H = ht.finish(); assert(Math.abs(H.total - 8.8) < 0.3, 'toplam ' + H.total); assert.strictEqual(H.breaks, 1); assert(H.best >= 5.8 && H.best <= 6.2, 'en uzun ' + H.best);
// sıçrama kapısı: tek karelik 52° hatası tekrar saymaz (13.12 iPhone kaydı)
let sp = []; for (let i = 0; i < 60; i++) sp.push([170 + (i % 7) - 3, i / 5]); sp.splice(30, 0, [52, 6.05]);
assert.strictEqual(run(EXERCISES.squat, sp).reps.length, 0, 'sıçrama tekrar saydı');
const pose = (lx, rx) => { const a = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.9 })); a[11] = { x: lx, y: 0.3 }; a[12] = { x: rx, y: 0.3 }; a[23] = { x: lx + 0.01, y: 0.55 }; a[24] = { x: rx - 0.01, y: 0.55 }; return a; };
assert(viewAdvice(EXERCISES.squat, pose(0.42, 0.58)).startsWith('Yan dön'), 'önden duruş yakalanmalı');   // 13.12 denemesi: önden durulmuştu
assert.strictEqual(viewAdvice(EXERCISES.squat, pose(0.49, 0.51)), '');
assert.strictEqual(viewAdvice(EXERCISES.lateral, pose(0.42, 0.58)), '');
assert(viewAdvice(EXERCISES.lateral, pose(0.49, 0.51)).startsWith('Telefona önden'));
const mk2 = (n, dur, rng) => Array.from({ length: n }, (_, i) => ({ extreme: 170 - rng[i], rangeDeg: rng[i], reached: rng[i] >= 60, total: dur[i] }));
let S1 = summarizeSet(EXERCISES.squat, mk2(6, [3, 3, 3.1, 3, 3.2, 3], [62, 63, 61, 62, 60, 62]));
assert.strictEqual(S1.n, 6); assert.strictEqual(S1.peak, 107); assert.strictEqual(S1.fatigue.level, 0); assert.strictEqual(S1.reached, 6);
S1 = summarizeSet(EXERCISES.squat, mk2(6, [3, 3, 3.2, 3.8, 4.2, 4.4], [62, 62, 58, 50, 46, 44]));
assert.strictEqual(S1.fatigue.level, 2, S1.fatigue.text);
assert.strictEqual(summarizeSet(EXERCISES.squat, []).n, 0);
assert.strictEqual(summarizeSet(EXERCISES.bridge, [{ extreme: 178, rangeDeg: 50, reached: true, total: 3 }]).peak, 178);
const L0 = [{ agri: '12', rpe: '', borg: '', not: '' }, { agri: '2', rpe: '4', borg: '1', not: 'iyi' }];
assert.strictEqual(migrateLog(L0), 1); assert.strictEqual(L0[0].agri, ''); assert(L0[0].not.includes('"12"')); assert.strictEqual(L0[1].agri, '2'); assert.strictEqual(migrateLog(L0), 0);
// animasyonlar: her harekette, her anda uzuv boyları sabit, destek noktası sabit
const { DEMOS, demoPose, SEGL } = require('../src/core.js');
const D2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
for (const k of Object.keys(EXERCISES)) assert(DEMOS[k], 'animasyon eksik: ' + k);
for (const [k, d] of Object.entries(DEMOS)) { if (d.rig !== 'side') { assert(demoPose(k, 1.3)); continue; }
  for (let t = 0; t < 12; t += 0.37) { const p = demoPose(k, t).P;
    for (const [a, b, L] of [['hip', 'knee', SEGL.thigh], ['knee', 'ank', SEGL.shin], ['hip', 'sh', SEGL.torso], ['sh', 'el', SEGL.uarm], ['el', 'wr', SEGL.farm], ['knee2', 'ank2', SEGL.shin]]) assert(Math.abs(D2(p[a], p[b]) - L) < 1e-9, k + ' ' + a + '-' + b);
    assert(Math.abs(p[d.anchor][0] - d.at[0]) < 1e-9 && Math.abs(p[d.anchor][1] - d.at[1]) < 1e-9, k + ' destek kaydı');
    assert(Math.min(...Object.values(p).map(q => q[1])) > -0.06, k + ' zeminin altına indi t=' + t.toFixed(2)); } }
// yan/ön: z derinliği (13.12 kayıtlarındaki değerlerle)
{ const { viewDepth, viewKind, ViewMeter } = require('../src/core.js');
  const mk = (dz) => { const L = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0 })); L[11] = { x: 0.47, y: 0.3, z: 0 }; L[12] = { x: 0.53, y: 0.3, z: dz * 0.25 }; L[23] = { x: 0.48, y: 0.55, z: 0 }; L[24] = { x: 0.52, y: 0.55, z: dz * 0.25 }; return L; };
  assert.strictEqual(viewKind(mk(0.1), 0.56), 'ön'); assert.strictEqual(viewKind(mk(0.26), 1.77), 'ön'); assert.strictEqual(viewKind(mk(0.8), 0.56), 'yan'); assert.strictEqual(viewKind(mk(1.8), 0.56), 'yan');
  assert(viewAdvice(EXERCISES.squat, mk(0.1), 1.77).startsWith('Yan dön'), 'önden squat uyarı vermeli'); assert.strictEqual(viewAdvice(EXERCISES.squat, mk(1.5), 0.56), '');
  assert.strictEqual(viewAdvice(EXERCISES.lateral, mk(1.5), 0.56), 'Telefona önden dön.');
  const vm = new ViewMeter(9); for (let i = 0; i < 8; i++) vm.update('ön'); vm.update('yan'); assert.strictEqual(vm.kind(), 'ön'); for (let i = 0; i < 6; i++) vm.update('yan'); assert.strictEqual(vm.kind(), 'yan'); }
// 13.12 üç squat setinin açı serisi: 12 / 15 / 15 iniş
// kişisel veri depoda tutulmaz: dosya yalnız yerel test ortamında varsa çalışır
const KISISEL = process.env.EGZ_KISISEL_SERI || '';
if (!KISISEL || !require('fs').existsSync(KISISEL)) console.log('ATLANDI: kişisel açı serisi regresyonu (EGZ_KISISEL_SERI tanımlı değil; veri depoda tutulmaz)');
else if (require('fs').existsSync(KISISEL)) for (const [r, n] of require(KISISEL).map((r, i) => [r, [12, 15, 15, 15, 16][i]])) { const c = new RepCounter(/Omuz/.test(r.hareket || '') ? EXERCISES.press : EXERCISES.squat); for (const [tt, v] of r.aci_seri) c.update(v, tt); assert.strictEqual(c.reps.length, n, r.tarih + ' sayım ' + c.reps.length); }
// kalça-diz-ayak ölçümleri
{ const { legAbd, footPitch, legSpread } = require('../src/core.js');
  const B = () => Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.9 }));
  let L = B(); L[23] = { x: 0.48, y: 0.5 }; L[27] = { x: 0.48, y: 0.9 }; assert(legAbd(L, 0, 1) < 1); L[27] = { x: 0.48 - 0.4 * Math.tan(25 * Math.PI / 180), y: 0.9 }; assert(Math.abs(legAbd(L, 0, 1) - 25) < 0.5, 'abd');
  L = B(); L[29] = { x: 0.5, y: 0.9 }; L[31] = { x: 0.6, y: 0.9 }; assert(Math.abs(footPitch(L, 0, 1)) < 0.5); L[31] = { x: 0.6, y: 0.9 - 0.1 * Math.tan(20 * Math.PI / 180) }; assert(Math.abs(footPitch(L, 0, 1) - 20) < 0.5, 'pitch');
  L = B(); L[23] = L[24] = { x: 0.5, y: 0.5 }; L[27] = { x: 0.9, y: 0.5 }; L[28] = { x: 0.5 + 0.4 * Math.cos(30 * Math.PI / 180), y: 0.5 - 0.4 * Math.sin(30 * Math.PI / 180) }; assert(Math.abs(legSpread(L, 1) - 30) < 0.5, 'spread');
  for (const k of ['hipabd', 'kneeext', 'hamcurl', 'toeraise', 'calf1', 'splitsq', 'legpress', 'leglower', 'sideabd', 'tandem', 'wallsit', 'shortfoot']) assert(EXERCISES[k] && DEMOS[k], 'eksik ' + k);
  // oturarak diz açma: 90° → 165° salınımı 6 kez sayılmalı
  let s = []; for (let i = 0; i < 6 * 40; i++) { const ph = (i % 40) / 40; s.push([127.5 - 37.5 * Math.cos(ph * 2 * Math.PI), i / 10]); } assert.strictEqual(run(EXERCISES.kneeext, s).reps.length, 6, 'diz açma sayımı');
  s = []; for (let i = 0; i < 6 * 40; i++) { const ph = (i % 40) / 40; s.push([175 - 40 * (1 - Math.cos(ph * 2 * Math.PI)) / 2, i / 10]); } assert.strictEqual(run(EXERCISES.hamcurl, s).reps.length, 6, 'diz bükme sayımı'); }
// kişi seçimi ve aykırı değer kapısı
{ const { pickPose } = require('../src/core.js');
  const P = (cx, s) => { const L = Array.from({ length: 33 }, () => ({ x: cx, y: 0.5 })); L[11] = { x: cx - 0.05, y: 0.5 - s }; L[12] = { x: cx + 0.05, y: 0.5 - s }; L[23] = { x: cx - 0.04, y: 0.5 }; L[24] = { x: cx + 0.04, y: 0.5 }; return L; };
  let k = pickPose([P(0.2, 0.1), P(0.6, 0.25)], null); assert(Math.abs(k.c[0] - 0.6) < 0.01, 'en büyük kişi');
  k = pickPose([P(0.2, 0.25), P(0.62, 0.22)], k.c); assert(Math.abs(k.c[0] - 0.62) < 0.01, 'önceki kişiyi izle');
  k = pickPose([P(0.3, 0.08), P(0.7, 0.25)], [0.32, 0.45]); assert(Math.abs(k.c[0] - 0.7) < 0.01, 'arkadaki küçük kişiye geçme');
  // 3 karelik (0,6 sn) omuz press sıçraması 45→167→150→54 tekrar saymaz
  let s = []; for (let i = 0; i < 40; i++) s.push([50 + (i % 3), i * 0.22]); s.splice(20, 0, [167, 4.41], [150, 4.5], [160, 4.6]); s.sort((a, b) => a[1] - b[1]);
  assert.strictEqual(run(EXERCISES.press, s).reps.length, 0, 'press sıçraması'); }
// eliptik: 1,1 sn'lik diz salınımı (125°↔165°), 60 sn → ~54 devir, dakikada ~54
{ const { cadence } = require('../src/core.js'); let s = []; for (let i = 0; i < 600; i++) { const tt = i / 10; s.push([145 + 20 * Math.cos(tt / 1.1 * 2 * Math.PI), tt]); }
  const c = new RepCounter(EXERCISES.elliptical); for (const [v, tt] of s) { const r = c.update(v, tt); if (r) r.rel = tt; }
  assert(c.reps.length >= 50 && c.reps.length <= 55, 'eliptik devir ' + c.reps.length); const cd = cadence(c.reps, 60); assert(cd >= 50 && cd <= 58, 'kadans ' + cd); }
// Apple Sağlık eşleştirme
{ const { parseTrDate, parseHkDate, hrFromXml, hrFromCsv, matchHR } = require('../src/core.js');
  const t0 = parseHkDate('2026-12-13 14:05:20 +0300'); assert.strictEqual(new Date(t0).toISOString(), '2026-12-13T11:05:20.000Z');
  assert.strictEqual(parseHkDate('2026-12-13T14:05:20+03:00'), t0);
  const xml = '<HealthData><Record type="HKQuantityTypeIdentifierStepCount" startDate="2026-12-13 14:05:00 +0300" value="40"/>' + [0, 10, 20, 30, 40].map((s, i) => '<Record type="HKQuantityTypeIdentifierHeartRate" sourceName="Watch" unit="count/min" creationDate="x" startDate="2026-12-13 14:0' + (5 + Math.floor(s / 60)) + ':' + String(20 + s).padStart(2, '0') + ' +0300" endDate="y" value="' + (90 + i * 5) + '"/>').join('') + '</HealthData>';
  const S = hrFromXml(xml); assert.strictEqual(S.length, 5); assert.strictEqual(S[4][1], 110);
  assert.strictEqual(hrFromCsv('2026-12-13T14:05:20+03:00,96\nbaşlık,abc\n2026-12-13T14:05:30+03:00;101').length, 2);
  process.env.TZ; const end = new Date(t0 + 60000); const tr = end.toLocaleString('tr-TR', { timeZone: undefined });
  const E1 = { tarih: '', baslangic_ms: t0 - 5000, bitis_ms: t0 + 45000, nabiz_ort: '', nabiz_kaynak: '' }, E2 = { tarih: '', baslangic_ms: t0, bitis_ms: t0 + 45000, nabiz_ort: 88, nabiz_max: 99, nabiz_kaynak: 'saatten elle' };
  assert.strictEqual(matchHR([E1, E2], S), 2); assert.strictEqual(E1.nabiz_ort, 100); assert.strictEqual(E1.nabiz_max, 110); assert.strictEqual(E1.nabiz_kaynak, 'Apple Sağlık');
  assert.strictEqual(E2.nabiz_ort, 88); assert.strictEqual(E2.saglik_nabiz_max, 110);
  assert(isFinite(parseTrDate('13.12.2026 14:05:15'))); }
console.log('TÜM TESTLER GEÇTİ (yeni ölçümler, süre tutma, sıçrama kapısı dahil)');
console.log('TÜM TESTLER GEÇTİ (tempo düzeltmesi, hazır kapısı, sesli komut, nabız dahil)');
console.log('TÜM TESTLER GEÇTİ: açı, uyarlanır sayaç (6 squat, sığ tekrar, hedef/hız bayrakları, aykırı kare), köprü, gürültü, küçük genlik, taraf kilidi');

// ---- egz-v18: denetim bulguları (sesli komut olumsuzlama, BLE DataView, virgüllü değer, elle nabız, dosya adı sırası)
{ const C = require('../src/core.js');
  for (const x of ['hazır değilim', 'tamam değil', 'evet ağrım var', 'hayır', 'bekle', 'başlama']) assert.strictEqual(C.voiceIntent(x), null, 'başlatmamalı: ' + x);
  assert.strictEqual(C.voiceIntent('dur, ağrı var'), 'stop'); assert.strictEqual(C.voiceIntent('evet başla'), 'start');
  const dv = new DataView(new Uint8Array([9, 0x00, 72, 7]).buffer, 1, 2); assert.strictEqual(C.parseHR(dv), 72, 'DataView ofseti');
  assert.strictEqual(C.parseHR(new DataView(new Uint8Array([0x01, 0x2c, 0x01]).buffer)), 300); assert.strictEqual(C.parseHR([0x01, 0x2c]), null, 'kesik 16 bit'); assert.strictEqual(C.parseHR([0x00]), null);
  const L = [{ agri: '7,5' }, { rpe: '3' }, { borg: '12' }]; assert.strictEqual(C.migrateLog(L), 2); assert.strictEqual(L[0].agri, '7.5'); assert.strictEqual(L[1].rpe, '3'); assert.strictEqual(L[2].borg, ''); assert.strictEqual(C.migrateLog(L), 0);
  const E = { baslangic_ms: 1000, bitis_ms: 61000, nabiz_ort: 95, nabiz_max: 120 }; C.matchHR([E], [[2000, 100], [50000, 140]]);
  assert.strictEqual(E.nabiz_ort, 95, 'kaynaksız elle nabız korunmalı'); assert.strictEqual(E.saglik_nabiz_max, 140);
  for (const [f, k] of [['leg press 1.mp4', 'legpress'], ['Hip extension.mp4', 'leglower'], ['hamstring curl.mp4', 'hamcurl'], ['hamstring germe.mp4', 'stretch'], ['Bantli squat.mp4', 'squat'], ['omuz press.mp4', 'press'], ['constructor - x.mp4', null]]) assert.strictEqual(C.matchExercise(f), k, f);
  console.log('TÜM TESTLER GEÇTİ (v18: sesli komut olumsuzlama, BLE DataView, virgüllü değer, elle nabız, dosya adı sırası)'); }
