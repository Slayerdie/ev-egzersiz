// Çekirdek mantık: açı hesabı + uyarlanır tekrar sayacı + hareket tanımları (tarayıcıda ve Node'da çalışır)
const LM = { sh: [11, 12], el: [13, 14], wr: [15, 16], hip: [23, 24], knee: [25, 26], ank: [27, 28], heel: [29, 30] };

function sideVis(lm, s) { return [LM.sh, LM.hip, LM.knee, LM.ank, LM.el].reduce((t, k) => t + (lm[k[s]]?.visibility ?? 0), 0); }
function pickSide(lm) { return sideVis(lm, 0) >= sideVis(lm, 1) ? 0 : 1; }

// b noktasındaki açı (derece); aspect = genişlik/yükseklik
function angle(a, b, c, aspect = 1) {
  const v1 = [(a.x - b.x) * aspect, a.y - b.y], v2 = [(c.x - b.x) * aspect, c.y - b.y];
  const d = v1[0] * v2[0] + v1[1] * v2[1];
  const n = Math.hypot(...v1) * Math.hypot(...v2);
  if (!n) return NaN;
  return (Math.acos(Math.max(-1, Math.min(1, d / n))) * 180) / Math.PI;
}
function trunkTilt(hip, sh, aspect = 1) {
  return (Math.atan2(Math.abs(sh.x - hip.x) * aspect, hip.y - sh.y) * 180) / Math.PI;
}

// dir: 'down' = hedef açı başlangıçtan küçük (squat), 'up' = büyük (köprü).
// target: hedef açı (bilgi amaçlı, sayımı engellemez). minAmp: tekrar sayılması için en az hareket (derece).
// both: iki tarafın ortalaması (önden çekilen simetrik hareketler).
const EXERCISES = {
  squat: { ad: 'Bantlı squat / otur-kalk', vertex: 'knee', need: ['hip','knee','ank'], steps: ['Aşama 1: sandalyeden otur-kalk, kollar göğüste çapraz', 'Ayaklar kalça genişliğinde; kalçayı geriye vererek otur', 'Topuklardan iterek kalk, kalkarken nefes ver', 'Aşama 2: bant ayak altında, uçları omuzda'],
    links: [['ROS seviye 1: otur-kalk, köprü, bantlı çekiş (YouTube)', 'https://www.youtube.com/watch?v=94OadxOIWgc']],
    view: 'yan', dir: 'down', target: 110, minAmp: 20, minSec: 1.0,
    metric: (l, s, a) => angle(l[LM.hip[s]], l[LM.knee[s]], l[LM.ank[s]], a),
    cues: [['trunk', 55, 'Gövde çok öne eğildi, göğsü dik tut']] },
  hinge: { ad: 'Kalça menteşesi (çubuk/bant)', vertex: 'hip', need: ['sh','hip','knee'], steps: ['Dik dur, süpürge sapı sırtında: baş, sırt ve kuyruk sokumu değsin', 'Dizler hafif bükülü, kalçayı geriye iterek öne eğil', 'Sırt düz kalsın, çubuk sırttan ayrılmasın', 'Kalçayı sıkarak dikleş'],
    links: [['ROS seviye 2: bantlı kalça menteşesi, basamak (YouTube)', 'https://www.youtube.com/watch?v=08pMuPjGpUI']],
    view: 'yan', dir: 'down', target: 120, minAmp: 25, minSec: 1.2,
    metric: (l, s, a) => angle(l[LM.sh[s]], l[LM.hip[s]], l[LM.knee[s]], a),
    cues: [['trunk', 80, 'Çok eğildin, kalçayı geriye it, bu kadar inme']] },
  bridge: { ad: 'Köprü', vertex: 'hip', need: ['sh','hip','knee'], steps: ['Sırtüstü yat, dizler bükülü, ayaklar yerde', 'Kalçayı sıkıp kaldır: omuz, kalça ve diz düz çizgi olsun', 'Kısa bekle, yavaşça indir', 'Kalkarken nefes ver, beli zorlama'],
    links: [['ROS seviye 1: otur-kalk, köprü, bantlı çekiş (YouTube)', 'https://www.youtube.com/watch?v=94OadxOIWgc']],
    view: 'yan', dir: 'up', target: 165, minAmp: 25, minSec: 1.0,
    metric: (l, s, a) => angle(l[LM.sh[s]], l[LM.hip[s]], l[LM.knee[s]], a), cues: [] },
  row: { ad: 'Bantlı çekiş', vertex: 'el', need: ['sh','el','wr'], steps: ['Dik otur; bant ayaklara ya da sabit bir yere takılı', 'Dirsekleri gövdeye yakın tutarak geriye çek', 'Kürek kemiklerini yaklaştır, gövdeyi döndürme', 'Yavaşça geri bırak'],
    links: [['ROS seviye 1: otur-kalk, köprü, bantlı çekiş (YouTube)', 'https://www.youtube.com/watch?v=94OadxOIWgc']],
    view: 'yan', dir: 'down', target: 90, minAmp: 40, minSec: 1.0,
    metric: (l, s, a) => angle(l[LM.sh[s]], l[LM.el[s]], l[LM.wr[s]], a), cues: [] },
  press: { ad: 'Omuz press (bant/hafif dambıl)', vertex: 'el', need: ['sh','el','wr'], steps: ['Ayakta dur, yanında tutunacak destek olsun; bant ayak altında', 'Eller omuz hizasında başla', 'Kolları yukarı it, beli öne itme', 'Yavaşça indir; ağrı olursa bırak'],
    links: [['Destekli ayakta bantlı omuz press (patient.info)', 'https://patient.info/video/supported-standing-banded-overhead-press']],
    view: 'yan', dir: 'up', target: 160, minAmp: 40, minSec: 1.0,
    metric: (l, s, a) => angle(l[LM.sh[s]], l[LM.el[s]], l[LM.wr[s]], a), cues: [] },
  lateral: { ad: 'Yana kol kaldırma', vertex: 'sh', need: ['hip','sh','el'], steps: ['Bant ayak altında, uçları elde', 'Kolları yana, omuz hizasına kadar kaldır', 'Omuz hizasını geçme, yavaş indir', 'Kaburgada ağrı olursa bırak'],
    links: [],
    view: 'ön', dir: 'up', target: 80, minAmp: 35, minSec: 1.0, both: true,
    metric: (l, s, a) => angle(l[LM.hip[s]], l[LM.sh[s]], l[LM.el[s]], a),
    cues: [['over', 100, 'Omuz hizasını geçme']] },
};

// Değer: tek taraf (kilitli) ya da iki taraf ortalaması
function measure(ex, lm, side, aspect) {
  return ex.both ? (ex.metric(lm, 0, aspect) + ex.metric(lm, 1, aspect)) / 2 : ex.metric(lm, side, aspect);
}

// Taraf kilidi: ilk ~15 karede görünürlüğü yüksek taraf seçilir; sonra yalnız belirgin üstünlükte değişir.
class SideLock {
  constructor() { this.acc = [0, 0]; this.n = 0; this.side = null; }
  update(lm) {
    const a = sideVis(lm, 0), b = sideVis(lm, 1);
    if (this.side == null) { this.acc[0] += a; this.acc[1] += b; if (++this.n >= 15) this.side = this.acc[0] >= this.acc[1] ? 0 : 1; return a >= b ? 0 : 1; }
    const cur = this.side ? b : a, oth = this.side ? a : b;
    if (oth > cur + 1.5) this.side = 1 - this.side;
    return this.side;
  }
}

// Uyarlanır sayaç: kişinin kendi aralığını öğrenir. p: 0 başlangıç ucu, 1 hareket ucu.
// p>=0.7 sonra p<=0.3 ve genlik>=minAmp => 1 tekrar.
class RepCounter {
  constructor(ex) { this.ex = ex; this.reset(); }
  reset() { this.reps = []; this.state = 'rest'; this.buf = []; this.win = []; this.ema = null; this.lo = Infinity; this.hi = -Infinity;
    this.p = 0; this.t0 = 0; this.tPeak = 0; this.extreme = null; this.tRest = null; }
  update(v, t) {
    if (!isFinite(v)) return null;
    this.buf.push(v); if (this.buf.length > 3) this.buf.shift();
    const med = [...this.buf].sort((a, b) => a - b)[Math.floor(this.buf.length / 2)];   // tek kare sıçramalarını atar
    this.ema = this.ema == null ? med : this.ema * 0.6 + med * 0.4;
    const x = this.ema;
    this.win.push([t, x]); while (this.win.length && t - this.win[0][0] > 10) this.win.shift();   // aralık: son 10 sn
    this.lo = Infinity; this.hi = -Infinity; for (const [, y] of this.win) { if (y < this.lo) this.lo = y; if (y > this.hi) this.hi = y; }
    const amp = this.hi - this.lo;
    const up = this.ex.dir === 'up';
    this.p = amp < 1 ? 0 : (up ? (x - this.lo) / amp : (this.hi - x) / amp);
    if (this.state === 'rest') {
      // başlangıç duruşuna yakınken zamanı tut (tekrar süresi buradan ölçülür)
      const restEnd = up ? this.lo : this.hi;
      if (this.tRest == null || Math.abs(x - restEnd) <= this.ex.minAmp * 0.25) this.tRest = t;
      if (this.p >= 0.7 && amp >= this.ex.minAmp) { this.state = 'active'; this.tPeak = t; this.extreme = x; this.t0 = this.tRest; }
    } else {
      if (up ? x > this.extreme : x < this.extreme) { this.extreme = x; this.tPeak = t; }
      if (this.p <= 0.3) {
        this.state = 'rest';
        const rangeDeg = Math.abs(this.extreme - (up ? this.lo : this.hi));
        const reached = up ? this.extreme >= this.ex.target : this.extreme <= this.ex.target;
        const goUp = this.tPeak - this.t0, back = t - this.tPeak, total = t - this.t0;
        const rep = { n: this.reps.length + 1, t, tStart: this.t0, rangeDeg: Math.round(rangeDeg), extreme: Math.round(this.extreme), reached,
          up: goUp, down: back, total, fast: total < (this.ex.minRep || 2.0) * 0.6 };
        this.reps.push(rep); this.tRest = t; return rep;
      }
    }
    return null;
  }
}

// Kadraj kontrolü: hareket için gereken eklemler görünüyor ve kadrajın içinde mi?
const JOINT_AD = { sh: 'Omuz', el: 'Dirsek', wr: 'Bilek', hip: 'Kalça', knee: 'Diz', ank: 'Ayak bileği' };
function frameCheck(ex, lm, side) {
  const sides = ex.both ? [0, 1] : [side];
  return (ex.need || []).map((k) => {
    const ok = sides.every((s) => { const p = lm[LM[k][s]]; return p && (p.visibility ?? 1) >= 0.5 && p.x > 0.01 && p.x < 0.99 && p.y > 0.01 && p.y < 0.99; });
    return { k, ad: JOINT_AD[k], ok };
  });
}
function frameAdvice(checks, lm) {
  const miss = checks.filter((c) => !c.ok).map((c) => c.k);
  if (!miss.length) return '';
  const low = miss.some((k) => k === 'ank' || k === 'knee'), high = miss.some((k) => k === 'sh' || k === 'wr' || k === 'el');
  if (low && high) return 'Vücudun sığmıyor: biraz geri git ya da telefonu yatay çevir';
  if (low) return 'Ayakların görünmüyor: telefonu biraz aşağı eğ ya da geri git';
  return 'Üst vücudun görünmüyor: telefonu biraz yukarı eğ ya da geri git';
}

// Görünüm kontrolü: yan duruşta omuzlar üst üste biner (oran küçük), önden bakınca omuz genişliği gövde boyuna yakındır
function viewRatio(lm, aspect = 1) {
  const sw = Math.abs(lm[11].x - lm[12].x) * aspect;
  const mx = (lm[11].x + lm[12].x) / 2, my = (lm[11].y + lm[12].y) / 2, hx = (lm[23].x + lm[24].x) / 2, hy = (lm[23].y + lm[24].y) / 2;
  const tl = Math.hypot((mx - hx) * aspect, my - hy); return tl > 0 ? sw / tl : 0;
}
function viewAdvice(ex, lm, aspect = 1) {
  const r = viewRatio(lm, aspect);
  if (ex.view === 'yan' && r > 0.45) return 'Yan dön: telefon sağında ya da solunda olsun, omzun kameraya baksın';
  if (ex.view === 'ön' && r < 0.3) return 'Kameraya önden dön';
  return '';
}

// Set özeti: en uç açı, ortalama hareket, hedefe ulaşan, tekrar süreleri, yorgunluk
function summarizeSet(ex, reps) {
  const n = reps.length, up = ex.dir === 'up';
  if (!n) return { n: 0, peak: null, avgRange: 0, reached: 0, durations: [], fatigue: { level: 0, text: 'Tekrar yok' } };
  const peak = up ? Math.max(...reps.map(r => r.extreme)) : Math.min(...reps.map(r => r.extreme));
  const avgRange = Math.round(reps.reduce((a, r) => a + r.rangeDeg, 0) / n);
  const durations = reps.map(r => +(r.total || 0).toFixed(1));
  let fatigue = { level: 0, text: 'Değerlendirmek için en az 4 tekrar gerekir' };
  if (n >= 4) {
    const k = Math.max(2, Math.floor(n / 3)), avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;
    const d0 = avg(durations.slice(0, k)), d1 = avg(durations.slice(-k));
    const r0 = avg(reps.slice(0, k).map(r => r.rangeDeg)), r1 = avg(reps.slice(-k).map(r => r.rangeDeg));
    const slow = d1 > d0 * 1.25, shrink = r1 < r0 * 0.85;
    if (slow && shrink) fatigue = { level: 2, text: 'Belirgin yorulma: son tekrarlar hem yavaşladı hem kısaldı' };
    else if (shrink) fatigue = { level: 1, text: 'Hareket açıklığı son tekrarlarda azaldı' };
    else if (slow) fatigue = { level: 1, text: 'Son tekrarlarda biraz yavaşlama var' };
    else fatigue = { level: 0, text: 'Tempo ve açıklık set boyunca dengeli' };
  }
  return { n, peak: Math.round(peak), avgRange, reached: reps.filter(r => r.reached).length, durations, fatigue };
}

// Pozisyon hazır mı: gereken eklemler holdSec boyunca kesintisiz görünür olmalı
class ReadyGate {
  constructor(holdSec = 2) { this.hold = holdSec; this.since = null; }
  update(allOk, t) { if (!allOk) { this.since = null; return false; } if (this.since == null) this.since = t; return t - this.since >= this.hold; }
}
// Sesli komut: Türkçe metinden 'start' | 'stop' | null
function voiceIntent(text) {
  const n = String(text).toLowerCase().replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ö/g, 'o').replace(/ü/g, 'u');
  if (/\b(dur|bitir|bitti|bitti̇|stop|yeter)\b/.test(n)) return 'stop';
  if (/\b(basla|baslat|baslayalim|evet|tamam|hazirim|hazir)\b/.test(n)) return 'start';
  return null;
}
// Bluetooth Heart Rate Measurement (0x2A37) baytlarından nabız
function parseHR(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (!b.length) return null;
  return (b[0] & 1) ? (b[1] | (b[2] << 8)) : b[1];
}

// Eski kayıt düzeltmesi: 0–10 dışındaki ağrı/efor/Borg değerini nota taşı (13.12: bant üst sınırı 12 ağrıya yazılmıştı)
function migrateLog(list) {
  let changed = 0;
  for (const r of list) for (const [k, ad] of [['agri', 'Ağrı'], ['rpe', 'Efor'], ['borg', 'Borg']]) {
    if (r[k] === '' || r[k] == null) continue; const n = Number(r[k]);
    if (!(n >= 0 && n <= 10)) { r.not = ((r.not ? r.not + ' | ' : '') + ad + ' alanına yazılan "' + r[k] + '" geçersizdi (0–10), buraya taşındı').trim(); r[k] = ''; changed++; }
  }
  return changed;
}

// Örnek video dosya adından hareketi bul (ör. '04 Kuvvet A - Bantli squat.mp4' -> squat)
function matchExercise(name) {
  const n = name.toLowerCase().replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ç/g, 'c').replace(/ş/g, 's').replace(/ğ/g, 'g');
  if (/tek bacak/.test(n)) return null;
  const rules = [['squat', /squat|otur-?kalk/], ['hinge', /mentese|hinge|deadlift/], ['bridge', /kopru|bridge/], ['lateral', /yana kol|lateral/], ['press', /press/], ['row', /cekis|row/]];
  for (const [k, re] of rules) if (re.test(n)) return k;
  return null;
}

if (typeof module !== 'undefined') module.exports = { viewRatio, viewAdvice, summarizeSet, migrateLog, ReadyGate, voiceIntent, parseHR, frameCheck, frameAdvice, matchExercise, LM, pickSide, sideVis, angle, trunkTilt, EXERCISES, measure, SideLock, RepCounter };
