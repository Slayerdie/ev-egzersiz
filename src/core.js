// Çekirdek mantık: açı hesabı + uyarlanır tekrar sayacı + hareket tanımları (tarayıcıda ve Node'da çalışır)
const LM = { sh: [11, 12], el: [13, 14], wr: [15, 16], hip: [23, 24], knee: [25, 26], ank: [27, 28], heel: [29, 30], toe: [31, 32] };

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
  calf: { ad: 'Topuk kaldırma (destekli)', vertex: 'ank', need: ['knee','ank','toe'], steps: ['Bir sandalye ya da tezgâha tutun', 'Ayak parmak uçlarında yüksel', 'Üstte 1 sn bekle', 'Topukları yavaşça indir'],
    links: [], view: 'yan', dir: 'up', targetRel: 12, minAmp: 8, minSec: 1.0,
    metric: (l, s, a) => angle(l[LM.knee[s]], l[LM.ank[s]], l[LM.toe[s]], a), cues: [] },
  hipext: { ad: 'Destekli kalça açma (geriye)', vertex: 'hip', need: ['sh','hip','knee'], steps: ['Sandalye arkasına iki elle tutun, dik dur', 'Bir bacağı dizi düz, geriye uzat', 'Beli çukurlaştırma, gövde dik kalsın', 'Yavaşça geri getir; diğer bacakla da yap'],
    links: [], view: 'yan', dir: 'up', targetRel: 15, minAmp: 10, minSec: 1.0,
    metric: (l, s, a) => Math.max(...[0, 1].map(k => thighBack(l, k, a))), cues: [] },
  pullapart: { ad: 'Göğüs önü bant açma', vertex: null, need: ['sh','el','wr'], both: true, steps: ['Bandı iki elle göğüs hizasında önde tut', 'Kolları yana açarak bandı ger', 'Kürek kemiklerini sıkıştır, omuzları kaldırma', 'Yavaşça geri getir'],
    links: [], view: 'ön', dir: 'up', targetRel: 90, minAmp: 50, minSec: 1.0, unit: '%',
    metric: (l, s, a) => wristSpread(l, a), cues: [] },
  birddog: { ad: 'Kuş-köpek (dizler üstünde)', vertex: 'hip', need: ['sh','hip','knee'], steps: ['Dört ayak: eller omuz, dizler kalça altında', 'Bir kolu öne, karşı bacağı geriye uzat', 'Gövdeyi döndürme, beli çukurlaştırma, nefes tutma', 'Yavaşça indir; diğer tarafla da yap'],
    links: [], view: 'yan', dir: 'up', targetRel: 55, minAmp: 35, minSec: 1.2,
    metric: (l, s, a) => Math.max(angle(l[LM.sh[0]], l[LM.hip[0]], l[LM.knee[0]], a), angle(l[LM.sh[1]], l[LM.hip[1]], l[LM.knee[1]], a)), cues: [] },
  balance: { ad: 'Tek ayak denge (süre)', kind: 'hold', holdSec: 20, need: ['hip','knee','ank'], both: true, steps: ['Mutlaka bir sandalye/tezgâh yanında dur, gerekirse parmak ucuyla tutun', 'Bir ayağını yerden birkaç cm kaldır', 'Gözler önde, nefes rahat', 'Süre tamam deyince ayağı indir; diğer ayakla tekrarla'],
    links: [], view: 'ön', held: (l) => Math.abs(l[27].y - l[28].y) > 0.035 && (l[27].visibility ?? 1) > 0.5 && (l[28].visibility ?? 1) > 0.5, cues: [] },
  breath: { ad: 'Diyafram nefesi (sesli)', kind: 'guided', plan: { type: 'breath', cycles: 6, inSec: 4, outSec: 6 }, steps: ['Sırtüstü yat ya da dik otur, bir el göğüste bir el karında', 'Burundan 4 sn nefes al, karın yükselsin', 'Ağızdan 6 sn yavaşça ver', 'Nefesi zorlama, baş dönmesi olursa dur'], links: [], cues: [] },
  stretch: { ad: 'Arka bacak germe (sesli)', kind: 'guided', plan: { type: 'stretch', sides: ['Sağ', 'Sol'], rounds: 2, holdSec: 20, restSec: 10 }, steps: ['Sırtüstü yat, bir bacağı bantla yukarı kaldır', 'Diz düz, hafif gerilme hissi yeterli; ağrı olmamalı', '20 sn tut, nefes rahat', 'Diğer bacakla tekrarla'], links: [], cues: [] },
};
function thighBack(l, k, a) {   // uyluğun dikeyden geriye açısı (gövdenin baktığı yönün tersine)
  const h = l[LM.hip[k]], kn = l[LM.knee[k]], s = l[LM.sh[k]]; if (!h || !kn || !s) return 0;
  const tx = (kn.x - h.x) * a, ty = kn.y - h.y, ang = Math.atan2(tx, ty) * 180 / Math.PI;      // + sağa
  const face = Math.sign((l[0] ? l[0].x : s.x) - s.x) || 1;                                    // burun yönü = ön
  return Math.max(0, -face * ang);
}
function wristSpread(l, a) {     // bilekler arası / omuz genişliği × 100
  const sw = Math.abs(l[11].x - l[12].x) * a || 1e-6; return Math.abs(l[15].x - l[16].x) * a / sw * 100;
}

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
    this.p = 0; this.t0 = 0; this.tPeak = 0; this.extreme = null; this.tRest = null; this.lastV = null; this.lastT = null; this.spikes = 0; }
  update(v, t) {
    if (!isFinite(v)) return null;
    // sıçrama kapısı: fiziksel olarak imkânsız hız (>320 birim/sn) tek karelik hatadır, yok say (13.12 iPhone kaydı: 168→52→171)
    if (this.lastV != null && this.lastT != null && t > this.lastT) { const sp = Math.abs(v - this.lastV) / (t - this.lastT); if (sp > 320 && Math.abs(v - this.lastV) > 35) { this.spikes = (this.spikes || 0) + 1; if (this.spikes < 3) return null; } }
    this.spikes = 0; this.lastV = v; this.lastT = t;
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
      if (this.p >= (this.ex.activeP || 0.6) && amp >= this.ex.minAmp) { this.state = 'active'; this.tPeak = t; this.extreme = x; this.t0 = this.tRest; }
    } else {
      if (up ? x > this.extreme : x < this.extreme) { this.extreme = x; this.tPeak = t; }
      if (this.p <= 0.3) {
        this.state = 'rest';
        const rangeDeg = Math.abs(this.extreme - (up ? this.lo : this.hi));
        const reached = this.ex.targetRel != null ? rangeDeg >= this.ex.targetRel : (up ? this.extreme >= this.ex.target : this.extreme <= this.ex.target);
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
const JOINT_AD = { sh: 'Omuz', el: 'Dirsek', wr: 'Bilek', hip: 'Kalça', knee: 'Diz', ank: 'Ayak bileği', toe: 'Ayak ucu' };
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
  if (low && high) return 'Geri git. Tüm vücudun görünmüyor.';
  if (low) return 'Ayakların görünmüyor. Biraz geri git.';
  return 'Başın ve omzun görünmüyor. Biraz geri git.';
}

// ---------- Örnek hareket animasyonları (kendi tasarımımız; telif yok, uygulamaya gömülü) ----------
const SEGL = { thigh: 0.24, shin: 0.24, foot: 0.07, torso: 0.30, neck: 0.13, uarm: 0.16, farm: 0.15 };
const dirv = (a) => [Math.sin(a * Math.PI / 180), Math.cos(a * Math.PI / 180)];   // 0 = yukarı, +90 = ileri (+x)
function sideRig(g, anchor, at) {
  const P = { hip: [0, 0] }, add = (from, len, a) => { const d = dirv(a); return [P[from][0] + len * d[0], P[from][1] + len * d[1]]; };
  P.knee = add('hip', SEGL.thigh, g.thigh); P.ank = add('knee', SEGL.shin, g.shin); P.toe = add('ank', SEGL.foot, g.foot);
  P.knee2 = add('hip', SEGL.thigh, g.thigh2 ?? g.thigh); P.ank2 = add('knee2', SEGL.shin, g.shin2 ?? g.shin); P.toe2 = add('ank2', SEGL.foot, g.foot2 ?? g.foot);
  P.sh = add('hip', SEGL.torso, g.torso); P.head = add('sh', SEGL.neck, g.torso + (g.neck || 0));
  P.el = add('sh', SEGL.uarm, g.uarm); P.wr = add('el', SEGL.farm, g.farm); P.el2 = add('sh', SEGL.uarm, g.uarm2 ?? g.uarm); P.wr2 = add('el2', SEGL.farm, g.farm2 ?? g.farm);
  const dx = at[0] - P[anchor][0], dy = at[1] - P[anchor][1]; for (const k in P) P[k] = [P[k][0] + dx, P[k][1] + dy]; return P;
}
function frontRig(g) {
  const P = {}, s = [-1, 1];
  s.forEach((d, i) => { const k = i ? 'R' : 'L', lift = i === 0 ? (g.lift || 0) : 0;
    P['hip' + k] = [d * 0.07, 0.48]; P['knee' + k] = [d * 0.075, 0.24 + 0.08 * lift]; P['ank' + k] = [d * 0.075, 0.0 + 0.12 * lift];
    P['sh' + k] = [d * 0.11, 0.78];
    if (g.mode === 'abd') { const a = (g.abd || 0) * Math.PI / 180; P['el' + k] = [d * (0.11 + 0.16 * Math.sin(a)), 0.78 - 0.16 * Math.cos(a)]; P['wr' + k] = [d * (0.11 + 0.31 * Math.sin(a)), 0.78 - 0.31 * Math.cos(a)]; }
    else if (g.mode === 'apart') { const t = g.spread || 0; P['el' + k] = [d * (0.07 + 0.2 * t), 0.74]; P['wr' + k] = [d * (0.04 + 0.36 * t), 0.74]; }
    else { P['el' + k] = [d * 0.14, 0.62]; P['wr' + k] = [d * 0.15, 0.47]; } });
  P.head = [0, 0.9]; return P;
}
const DEMOS = {
  squat: { rig: 'side', anchor: 'toe', at: [0.12, 0], prop: 'chair', tempo: [2, 0.4, 1.5, 0.8], lab: ['Otur · 2 sn', 'Kalk · nefes ver'],
    A: { thigh: 180, shin: 180, foot: 90, torso: 0, uarm: 90, farm: 90 }, B: { thigh: 105, shin: 205, foot: 90, torso: 40, uarm: 90, farm: 90 } },
  hinge: { rig: 'side', anchor: 'toe', at: [0.12, 0], prop: 'stick', tempo: [2, 0.4, 1.6, 0.8], lab: ['Kalçayı geri it · 2 sn', 'Kalçayı sıkarak dikleş'],
    A: { thigh: 180, shin: 180, foot: 90, torso: 0, uarm: 180, farm: 180 }, B: { thigh: 165, shin: 190, foot: 90, torso: 58, uarm: 180, farm: 180 } },
  bridge: { rig: 'side', anchor: 'ank', at: [0.25, 0.02], tempo: [1.8, 1.0, 1.8, 0.8], lab: ['Kalçayı kaldır · nefes ver', 'Yavaşça indir'],
    A: { thigh: 45, shin: 160, foot: 90, torso: -95, uarm: 92, farm: 92 }, B: { thigh: 70, shin: 175, foot: 90, torso: -110, uarm: 95, farm: 95 } },
  row: { rig: 'side', anchor: 'hip', at: [0, 0.03], prop: 'bandRow', tempo: [1.6, 0.6, 2, 0.6], lab: ['Dirsekleri geri çek', 'Yavaşça bırak'],
    A: { thigh: 90, shin: 90, foot: 0, torso: -8, uarm: 100, farm: 95 }, B: { thigh: 90, shin: 90, foot: 0, torso: -8, uarm: 205, farm: 95 } },
  press: { rig: 'side', anchor: 'toe', at: [0.12, 0], tempo: [1.6, 0.4, 2, 0.6], lab: ['Yukarı it · nefes ver', 'Yavaşça indir'],
    A: { thigh: 180, shin: 180, foot: 90, torso: 0, uarm: 165, farm: 15 }, B: { thigh: 180, shin: 180, foot: 90, torso: 0, uarm: 8, farm: 4 } },
  lateral: { rig: 'front', tempo: [1.6, 0.4, 2, 0.6], lab: ['Kolları omuz hizasına kaldır', 'Yavaşça indir'], A: { mode: 'abd', abd: 12 }, B: { mode: 'abd', abd: 85 } },
  calf: { rig: 'side', anchor: 'toe', at: [0.12, 0], prop: 'chair', tempo: [1.2, 1.0, 1.8, 0.6], lab: ['Parmak ucunda yüksel', 'Topukları yavaşça indir'],
    A: { thigh: 180, shin: 180, foot: 90, torso: 0, uarm: 120, farm: 95 }, B: { thigh: 180, shin: 180, foot: 120, torso: 0, uarm: 120, farm: 95 } },
  hipext: { rig: 'side', anchor: 'toe', at: [0.12, 0], prop: 'chair', tempo: [1.5, 0.6, 1.8, 0.6], lab: ['Bacağı geriye uzat', 'Yavaşça geri getir'],
    A: { thigh: 180, shin: 180, foot: 90, thigh2: 180, shin2: 180, torso: 0, uarm: 125, farm: 95 }, B: { thigh: 180, shin: 180, foot: 90, thigh2: 203, shin2: 203, torso: 4, uarm: 125, farm: 95 } },
  pullapart: { rig: 'front', prop: 'bandApart', tempo: [1.4, 0.5, 1.8, 0.6], lab: ['Bandı yana aç', 'Yavaşça geri getir'], A: { mode: 'apart', spread: 0 }, B: { mode: 'apart', spread: 1 } },
  birddog: { rig: 'side', anchor: 'knee', at: [0, 0.03], tempo: [1.8, 1.2, 1.8, 0.8], lab: ['Kol öne, karşı bacak geriye', 'Yavaşça indir'],
    A: { thigh: 180, shin: 270, foot: 270, torso: 82, uarm: 180, farm: 180, thigh2: 180, shin2: 270, foot2: 270 },
    B: { thigh: 180, shin: 270, foot: 270, torso: 82, uarm: 180, farm: 180, uarm2: 90, farm2: 90, thigh2: 270, shin2: 270, foot2: 270 } },
  balance: { rig: 'front', prop: 'chairFront', tempo: [1.0, 6, 1.0, 2], lab: ['Ayağı hafifçe kaldır · tut', 'İndir, dinlen'], A: { mode: 'down', lift: 0 }, B: { mode: 'down', lift: 1 } },
  stretch: { rig: 'side', anchor: 'hip', at: [0, 0.05], prop: 'bandStretch', tempo: [3, 4, 2, 1], lab: ['Bacağı yukarı · hafif gerilme', 'Bırak, nefes'],
    A: { thigh: 45, shin: 45, foot: 30, thigh2: 90, shin2: 90, foot2: 0, torso: -90, uarm: 50, farm: 35 }, B: { thigh: 25, shin: 25, foot: 10, thigh2: 90, shin2: 90, foot2: 0, torso: -90, uarm: 35, farm: 25 } },
  breath: { rig: 'breath', tempo: [4, 0, 6, 0], lab: ['Burundan al · 4 sn', 'Ağızdan ver · 6 sn'] },
};
// t sn → {P, rig, k (0=başlangıç,1=bitiş), lab}
function demoPose(key, t) {
  const d = DEMOS[key]; if (!d) return null; const [a, h1, b, h0] = d.tempo, T = a + h1 + b + h0, x = ((t % T) + T) % T;
  let k, lab; if (x < a) { k = x / a; lab = d.lab[0]; } else if (x < a + h1) { k = 1; lab = d.lab[0]; } else if (x < a + h1 + b) { k = 1 - (x - a - h1) / b; lab = d.lab[1]; } else { k = 0; lab = d.lab[1]; }
  const e = k * k * (3 - 2 * k);
  if (d.rig === 'breath') return { rig: 'breath', k: e, lab };
  const g = {}; for (const key2 of new Set([...Object.keys(d.A), ...Object.keys(d.B)])) { const va = d.A[key2] ?? d.A[key2.replace('2', '')], vb = d.B[key2] ?? d.B[key2.replace('2', '')]; g[key2] = typeof va === 'number' ? va + (vb - va) * e : va; }
  return { rig: d.rig, P: d.rig === 'side' ? sideRig(g, d.anchor, d.at) : frontRig(g), k: e, lab, prop: d.prop };
}

// Görünüm kontrolü: yan duruşta omuzlar üst üste biner (oran küçük), önden bakınca omuz genişliği gövde boyuna yakındır
function viewRatio(lm, aspect = 1) {
  const sw = Math.abs(lm[11].x - lm[12].x) * aspect;
  const mx = (lm[11].x + lm[12].x) / 2, my = (lm[11].y + lm[12].y) / 2, hx = (lm[23].x + lm[24].x) / 2, hy = (lm[23].y + lm[24].y) / 2;
  const tl = Math.hypot((mx - hx) * aspect, my - hy); return tl > 0 ? sw / tl : 0;
}
// Yan/ön ayrımı: omuz ve kalçaların kameraya uzaklık (z) farkı / gövde boyu.
// Gerçek denemelerde ölçüldü: önden ~0,1 (en çok 0,26), yandan ~1,7 (en az 0,7). Omuz genişliği oranı ise ikisinde de ~0,5 çıktığı için tek başına ayırt etmiyordu.
function viewDepth(lm, aspect = 1) {
  if (lm[11].z == null || lm[23].z == null) return null;
  const mx = (lm[11].x + lm[12].x) / 2, my = (lm[11].y + lm[12].y) / 2, hx = (lm[23].x + lm[24].x) / 2, hy = (lm[23].y + lm[24].y) / 2;
  const tl = Math.hypot((mx - hx) * aspect, my - hy); if (!(tl > 0)) return null;
  return (Math.abs(lm[11].z - lm[12].z) + Math.abs(lm[23].z - lm[24].z)) / 2 / tl;
}
function viewKind(lm, aspect = 1) {
  const d = viewDepth(lm, aspect);
  if (d != null && isFinite(d)) return d >= 0.45 ? 'yan' : 'ön';
  return viewRatio(lm, aspect) > 0.45 ? 'ön' : 'yan';
}
const VIEW_MSG = { yan: 'Yan dön. Omzun telefona baksın.', 'ön': 'Telefona önden dön.' };
function viewAdvice(ex, lm, aspect = 1) {
  if (!ex.view) return '';
  return viewKind(lm, aspect) === ex.view ? '' : VIEW_MSG[ex.view];
}
// Son ~1,5 sn'nin çoğunluğu (tek karelik hatalar yön uyarısını tetiklemesin)
class ViewMeter {
  constructor(n = 9) { this.n = n; this.q = []; }
  reset() { this.q = []; }
  update(kind) { this.q.push(kind); if (this.q.length > this.n) this.q.shift(); return this.kind(); }
  kind() { if (this.q.length < Math.ceil(this.n / 2)) return null; const y = this.q.filter(k => k === 'yan').length; return y * 2 > this.q.length ? 'yan' : 'ön'; }
}

// Süre tutma (denge): tutulan süre, en uzun kesintisiz, kesinti sayısı
class HoldTimer {
  constructor(ex) { this.ex = ex; this.reset(); }
  reset() { this.total = 0; this.cur = 0; this.best = 0; this.breaks = 0; this.lastT = null; this.held = false; this.segs = []; }
  update(held, t) {
    const dt = this.lastT == null ? 0 : Math.min(0.5, Math.max(0, t - this.lastT)); this.lastT = t;
    if (held) { this.total += dt; this.cur += dt; if (this.cur > this.best) this.best = this.cur; }
    else if (this.held && this.cur >= 1) { this.breaks++; this.segs.push(+this.cur.toFixed(1)); this.cur = 0; }
    else if (!held) this.cur = 0;
    this.held = held; return this.total;
  }
  finish() { if (this.cur >= 1) this.segs.push(+this.cur.toFixed(1)); this.cur = 0; return { total: +this.total.toFixed(1), best: +this.best.toFixed(1), breaks: this.breaks, segs: this.segs }; }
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
  const rules = [['squat', /squat|otur-?kalk/], ['hinge', /mentese|hinge|deadlift/], ['bridge', /kopru|bridge/], ['lateral', /yana kol|lateral/], ['press', /press/], ['row', /cekis|row/], ['calf', /topuk|calf/], ['hipext', /kalca ac|hip ?ext|geriye bacak/], ['pullapart', /pull.?apart|bant ac|gogus onu/], ['birddog', /kus|bird/], ['balance', /denge|balance/], ['breath', /nefes|breath/], ['stretch', /germe|stretch|hamstring/]];
  for (const [k, re] of rules) if (re.test(n)) return k;
  return null;
}

if (typeof module !== 'undefined') module.exports = { viewDepth, viewKind, ViewMeter, VIEW_MSG, DEMOS, demoPose, sideRig, SEGL, HoldTimer, thighBack, wristSpread, viewRatio, viewAdvice, summarizeSet, migrateLog, ReadyGate, voiceIntent, parseHR, frameCheck, frameAdvice, matchExercise, LM, pickSide, sideVis, angle, trunkTilt, EXERCISES, measure, SideLock, RepCounter };
