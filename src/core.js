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
    cues: [['trunk', 60, 'Gövde çok öne eğildi, göğsü dik tut']],
    // 13.12 kaydı: 15–20 sn arası gövde 82° öne eğildi, diz yalnız ~135° büküldü (kemik erimesinde kaçınılacak hareket). Normal tekrarlarda eğim 24–57°; eşik 60°.
    form: { aux: (l, s, a) => trunkTilt(l[LM.hip[s]], l[LM.sh[s]], a), bad: (r) => r.auxMax > 60, msg: 'Öne eğildin. Göğsün dik, kalçanı geriye gönder.' } },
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
    metric: (l, s, a) => angle(l[LM.sh[s]], l[LM.el[s]], l[LM.wr[s]], a), cues: [],
    // 13.12 kaydı: kol baş üstüne çıkmadan önde açılıp bükülüyordu (press değil, curl'e benzer). Kol en açık anında bilek omuzdan gövde boyunun en az %30'u yukarıda olmalı.
    form: { aux: (l, s, a) => { const sh = l[LM.sh[s]], wr = l[LM.wr[s]], hp = l[LM.hip[s]]; const tl = Math.hypot((sh.x - hp.x) * a, sh.y - hp.y) || 1; return (sh.y - wr.y) / tl; },
      bad: (r) => !(r.auxAtPeak > 0.3), msg: 'Kolu baş üstüne it. Önde değil, yukarıda bitir.', noReach: true } },
  lateral: { ad: 'Yana kol kaldırma', vertex: 'sh', need: ['hip','sh','el'], steps: ['Bant ayak altında, uçları elde', 'Kolları yana, omuz hizasına kadar kaldır', 'Omuz hizasını geçme, yavaş indir', 'Kaburgada ağrı olursa bırak'],
    links: [],
    view: 'ön', dir: 'up', target: 80, minAmp: 35, minSec: 1.0, both: true,
    metric: (l, s, a) => angle(l[LM.hip[s]], l[LM.sh[s]], l[LM.el[s]], a),
    cues: [['over', 100, 'Omuz hizasını geçme']] },
  calf: { ad: 'Topuk kaldırma (destekli)', vertex: 'ank', need: ['knee','ank','toe'], steps: ['Mutfak tezgâhına ya da duvara tutun (tekerlekli/hareketli sandalyeye değil)', 'Ayak parmak uçlarında yüksel', 'Üstte 1 sn bekle', 'Topukları yavaşça indir'],
    links: [], view: 'yan', dir: 'up', targetRel: 12, minAmp: 8, minSec: 1.0,
    metric: (l, s, a) => angle(l[LM.knee[s]], l[LM.ank[s]], l[LM.toe[s]], a), cues: [] },
  hipext: { ad: 'Destekli kalça açma (geriye)', vertex: 'hip', need: ['sh','hip','knee'], steps: ['Tezgâha ya da duvara dayalı sandalye arkasına iki elle tutun, dik dur', 'Bir bacağı dizi düz, geriye uzat', 'Beli çukurlaştırma, gövde dik kalsın', 'Yavaşça geri getir; diğer bacakla da yap'],
    links: [], view: 'yan', dir: 'up', targetRel: 15, minAmp: 10, minSec: 1.0,
    metric: (l, s, a) => Math.max(...[0, 1].map(k => thighBack(l, k, a))), cues: [] },
  pullapart: { ad: 'Göğüs önü bant açma', vertex: null, need: ['sh','el','wr'], both: true, steps: ['Bandı iki elle göğüs hizasında önde tut', 'Kolları yana açarak bandı ger', 'Kürek kemiklerini sıkıştır, omuzları kaldırma', 'Yavaşça geri getir'],
    links: [], view: 'ön', dir: 'up', targetRel: 90, minAmp: 50, minSec: 1.0, unit: '%',
    metric: (l, s, a) => wristSpread(l, a), cues: [] },
  birddog: { ad: 'Kuş-köpek (dizler üstünde)', vertex: 'hip', need: ['sh','hip','knee'], steps: ['Dört ayak: eller omuz, dizler kalça altında', 'Bir kolu öne, karşı bacağı geriye uzat', 'Gövdeyi döndürme, beli çukurlaştırma, nefes tutma', 'Yavaşça indir; diğer tarafla da yap'],
    links: [], view: 'yan', dir: 'up', targetRel: 55, minAmp: 35, minSec: 1.2,
    metric: (l, s, a) => Math.max(angle(l[LM.sh[0]], l[LM.hip[0]], l[LM.knee[0]], a), angle(l[LM.sh[1]], l[LM.hip[1]], l[LM.knee[1]], a)), cues: [] },
  balance: { ad: 'Tek ayak denge (süre)', kind: 'hold', holdSec: 20, holdHint: 'Bir ayağını birkaç cm kaldır (destek yanında olsun)', holdDone: 'Süre tamam. Ayağını indir. Diğer ayakla devam et ya da dur de.', need: ['hip','knee','ank'], both: true, steps: ['Mutlaka bir sandalye/tezgâh yanında dur, gerekirse parmak ucuyla tutun', 'Bir ayağını yerden birkaç cm kaldır', 'Gözler önde, nefes rahat', 'Süre tamam deyince ayağı indir; diğer ayakla tekrarla'],
    links: [], view: 'ön', held: (l) => Math.abs(l[27].y - l[28].y) > 0.035 && (l[27].visibility ?? 1) > 0.5 && (l[28].visibility ?? 1) > 0.5, cues: [] },
  breath: { ad: 'Diyafram nefesi (sesli)', kind: 'guided', plan: { type: 'breath', cycles: 6, inSec: 4, outSec: 6 }, steps: ['Sırtüstü yat ya da dik otur, bir el göğüste bir el karında', 'Burundan 4 sn nefes al, karın yükselsin', 'Ağızdan 6 sn yavaşça ver', 'Nefesi zorlama, baş dönmesi olursa dur'], links: [], cues: [] },
  stretch: { ad: 'Arka bacak germe (sesli)', kind: 'guided', plan: { type: 'stretch', sides: ['Sağ', 'Sol'], rounds: 2, holdSec: 20, restSec: 10 }, steps: ['Sırtüstü yat, bir bacağı bantla yukarı kaldır', 'Diz düz, hafif gerilme hissi yeterli; ağrı olmamalı', '20 sn tut, nefes rahat', 'Diğer bacakla tekrarla'], links: [], cues: [] },
  // ---- Kalça · diz · ayak ek hareketleri (13.12.2026 araştırma raporu: Otago, ROS, TFTF; kullanıcının referans videoları V1/V2) ----
  hipabd: { ad: 'Ayakta yana bacak açma (tezgâh destekli)', grp: 'kdz', vertex: null, need: ['hip','knee','ank'], both: true, steps: ['Tezgâhın yanında dur, bir elinle tutun; bant ayak bileklerinin hemen üstünde', 'Dizin düz, ayak ucu önde, bacağı yana aç (2–3 sn)', 'Gövdeyi yana eğme, kalça kalkmasın', 'Yavaşça indir (4–5 sn); nefes tutma, diğer bacakla da yap'],
    links: [], view: 'ön', dir: 'up', target: 20, minAmp: 10, minSec: 1.2, unit: '°',
    metric: (l, s, a) => Math.max(legAbd(l, 0, a), legAbd(l, 1, a)), cues: [['lean', 10, 'Gövdeni dik tut, yana eğilme']] },
  kneeext: { ad: 'Oturarak diz açma (bantlı)', grp: 'kdz', vertex: 'knee', need: ['hip','knee','ank'], steps: ['Sırtı dayalı sandalyeye otur; bant sandalyenin ön ayağı ile ayak bileği arasında', 'Dizi düzleştirerek bacağı öne uzat (2–3 sn)', 'Üstte 1 sn tut, ayak ucu sana baksın', 'Yavaşça indir (4–5 sn); öne eğilme'],
    links: [], view: 'yan', dir: 'up', target: 160, minAmp: 30, minSec: 1.5,
    metric: (l, s, a) => Math.max(angle(l[23], l[25], l[27], a), angle(l[24], l[26], l[28], a)), cues: [] },
  hamcurl: { ad: 'Ayakta diz bükme (tezgâh destekli)', grp: 'kdz', vertex: 'knee', need: ['hip','knee','ank'], steps: ['Yüzün tezgâha dönük, iki elinle tutun; bant iki ayak bileğinde (mini bant) ya da önde alçak sabit noktadan ayak bileğine', 'Dizini bükerek topuğu kalçana doğru getir (2–3 sn)', 'Uyluk dik kalsın, bel çukurlaşmasın', 'Yavaşça bırak (4–5 sn); diğer bacakla da yap'],
    links: [], view: 'yan', dir: 'down', target: 100, minAmp: 35, minSec: 1.5,
    metric: (l, s, a) => Math.min(angle(l[23], l[25], l[27], a), angle(l[24], l[26], l[28], a)), cues: [] },
  toeraise: { ad: 'Parmak ucu kaldırma (topukta dur)', grp: 'kdz', vertex: null, need: ['knee','ank','toe'], steps: ['Tezgâhın yanında dur, bir elinle tutun', 'Topuklarının üstünde kalıp ayak uçlarını kaldır', 'Üstte 3 sn tut; öne eğilme, kalçayı geri itme', 'Yavaşça indir; 10 tekrar ile başla, 20\'ye çık'],
    links: [], view: 'yan', dir: 'up', targetRel: 10, minAmp: 6, minSec: 1.0, unit: '°',
    metric: (l, s, a) => (footPitch(l, 0, a) + footPitch(l, 1, a)) / 2, cues: [] },
  calf1: { ad: 'Tek ayak topuk kaldırma (ileri seviye)', grp: 'kdz', vertex: 'ank', need: ['knee','ank','toe'], steps: ['İki elinle tezgâha tutun, bir ayağını 5–10 cm kaldır', 'Destek ayağının ucunda yüksel (2 sn), ağırlık 1. ve 2. parmakta', 'Üstte 1 sn tut; bilek dışa yuvarlanmasın', 'Yavaşça in (3 sn); diğer ayakla da yap'],
    links: [], view: 'yan', dir: 'up', targetRel: 12, minAmp: 8, minSec: 1.2,
    metric: (l, s, a) => { const k = l[27].y > l[28].y ? 0 : 1; return angle(l[LM.knee[k]], l[LM.ank[k]], l[LM.toe[k]], a); }, cues: [] },
  splitsq: { ad: 'Destekli bölünmüş çömelme (yerinde)', grp: 'kdz', vertex: 'knee', need: ['hip','knee','ank'], steps: ['Tezgâhın yanında bir ayak önde, bir ayak geride dur; adım atmadan yerinde çalış', 'Gövde dik, iki dizini bükerek biraz in (3 sn)', 'Ön diz ayak ucunu geçmesin; derine inme', 'Ön topuktan iterek kalk (2 sn); diğer bacak önde de yap'],
    links: [], view: 'yan', dir: 'down', target: 130, minAmp: 25, minSec: 1.8,
    metric: (l, s, a) => Math.min(angle(l[23], l[25], l[27], a), angle(l[24], l[26], l[28], a)), cues: [] },
  legpress: { ad: 'Sırtüstü banda karşı bacak itme', grp: 'kdz', vertex: 'knee', need: ['hip','knee','ank'], steps: ['Sırtüstü yat, başın yerde; bandı tek ayağının altına geçir, uçları elinde', 'Diz göğse yakın (kalça ve diz ~90°) başla', 'Nefes vererek bacağı çapraz yukarı it, dizi düzleştir', 'Yavaşça geri getir; bel yerden kalkmasın'],
    links: [], view: 'yan', dir: 'up', target: 155, minAmp: 40, minSec: 1.5,
    metric: (l, s, a) => Math.max(angle(l[23], l[25], l[27], a), angle(l[24], l[26], l[28], a)), cues: [] },
  leglower: { ad: 'Sırtüstü bantla bacak indirme-kaldırma', grp: 'kdz', vertex: 'hip', need: ['sh','hip','knee'], steps: ['Sırtüstü yat, bir dizin bükük ayak yerde; bant düz bacağın ayağında', 'Düz bacak tavana bakarken başla', 'Bacağı yavaşça yere doğru indir; bel yerden kalkmasın', 'Banda karşı geri kaldır; başını kaldırma'],
    links: [], view: 'yan', dir: 'up', targetRel: 35, minAmp: 25, minSec: 1.8,
    metric: (l, s, a) => { const k = angle(l[23], l[25], l[27], a) > angle(l[24], l[26], l[28], a) ? 0 : 1; return angle(l[LM.sh[k]], l[LM.hip[k]], l[LM.knee[k]], a); }, cues: [] },
  sideabd: { ad: 'Yan yatarak kalça açma', grp: 'kdz', vertex: null, need: ['hip','knee','ank'], both: true, steps: ['Yan yat (önce sağ tarafına; sol kaburga için hekim onayı), başın yastıkta, alttaki dizin bükük', 'Telefon karşında dursun, tüm vücudun görünsün', 'Üstteki düz bacağı ~30° kaldır, ayak ucu önde', 'Yavaşça indir; gövdeyi arkaya devirme'],
    links: [], view: null, dir: 'up', target: 22, minAmp: 12, minSec: 1.5, unit: '°',
    metric: (l, s, a) => legSpread(l, a), cues: [] },
  tandem: { ad: 'Tandem (topuk-parmak) duruş', grp: 'den', kind: 'hold', holdSec: 10, holdHint: 'Bir ayağını diğerinin tam önüne koy (tezgâh yanında)', holdDone: 'Süre tamam. Ayak değiştir ya da dur de.', need: ['hip','knee','ank'], both: true, steps: ['Tezgâhın kenarında dur, elin hazırda', 'Bir ayağını diğerinin tam önüne koy (topuk parmağa değsin)', 'Gövde dik, karşıya bak, 10 sn tut', 'Ayak değiştir; desteksiz deneme yok'],
    links: [], view: 'ön', held: (l, a = 1) => { const sw = Math.abs(l[11].x - l[12].x) * a || 1e-6; return Math.abs(l[27].x - l[28].x) * a < 0.35 * sw && (l[27].visibility ?? 1) > 0.5 && (l[28].visibility ?? 1) > 0.5; }, cues: [] },
  wallsit: { ad: 'Duvara yaslanma (sığ, süre)', grp: 'kdz', kind: 'hold', holdSec: 20, holdHint: 'Sırtını duvarda kaydırıp hafifçe in (diz 110–150°)', holdDone: 'Süre tamam. Duvardan iterek yavaşça kalk.', vertex: 'knee', need: ['hip','knee','ank'], steps: ['Sırtın duvarda, ayaklar duvardan bir ayak boyu önde', 'Sırtını duvarda kaydırarak hafifçe in (dizler ~130–140°), derine inme', 'Nefes tutmadan, sesli sayarak tut', 'Duvardan iterek yavaşça kalk'],
    links: [], view: 'yan', metric: (l, s, a) => Math.min(angle(l[23], l[25], l[27], a), angle(l[24], l[26], l[28], a)),
    held: (l, a = 1) => { const k = Math.min(angle(l[23], l[25], l[27], a), angle(l[24], l[26], l[28], a)); return k >= 110 && k <= 150; }, cues: [] },
  // ---- Eliptik bisiklet (Dynamic E-16, 13.12): yandan diz açısı salınımı = devir; süre ve dakikada devir izlenir ----
  elliptical: { ad: 'Eliptik bisiklet (süre ve devir)', grp: 'kdz', cardio: true, goalMin: 10, vertex: 'knee', need: ['hip','knee','ank'], steps: ['Telefonu bisikletin yanına, 2–3 m uzağa koy; tüm vücudun görünsün', 'Önce kollara tutun, sonra pedallara çık; direnci en düşükte başla', 'Gövde dik, rahat tempo: konuşabileceğin kadar nefes (zorluk 11–13/20)', 'Bitirirken yavaşla, makine durunca kollara tutunarak in'],
    links: [], view: 'yan', dir: 'down', targetRel: 20, minAmp: 15, minSec: 0.6, minRep: 0.5,
    metric: (l, s, a) => angle(l[LM.hip[s]], l[LM.knee[s]], l[LM.ank[s]], a), cues: [['trunk', 35, 'Gövdeni dik tut, kollara yaslanma']] },
  shortfoot: { ad: 'Kısa ayak (ayak kemeri, sesli)', grp: 'den', kind: 'guided', plan: { type: 'timer', sides: ['Sağ', 'Sol'], rounds: 5, holdSec: 5, restSec: 4, say: 'ayak. Başparmak tabanını topuğa doğru çek, kemeri yükselt. Parmakları kıvırma.' }, steps: ['Otur, ayakların yerde', 'Parmakları kıvırmadan başparmak tabanını topuğa doğru çek; ayak kemeri yükselsin', '5 sn tut, bırak', 'Her ayakla 5 kez'], links: [], cues: [] },
  // ---- @hbpilates referansları (13.12, kullanıcının gönderdiği videolar): Chair Sit + mini band, Knee Extension, Up/Down Bicycle ----
  chairsit: { ad: 'Sandalyeye dokun-kalk (diz üstü bant)', grp: 'kdz', vertex: 'knee', need: ['hip','knee','ank'], steps: ['Bandı dizlerinin hemen üstüne geçir; sandalye arkası duvara dayalı olsun', 'Eller göğüs önünde birleşik, dizleri banda karşı hafifçe dışa it', 'Kalçanı geriye gönderip sandalyeye yalnız dokun (3 sn), oturup gevşeme', 'Topuklardan iterek kalk (2 sn); dizler içe kapanmasın, göğüs dik'],
    links: [], view: 'yan', dir: 'down', target: 110, minAmp: 30, minSec: 1.8,
    metric: (l, s, a) => angle(l[LM.hip[s]], l[LM.knee[s]], l[LM.ank[s]], a), cues: [['trunk', 60, 'Göğsünü dik tut, öne kapanma']],
    form: { aux: (l, s, a) => trunkTilt(l[LM.hip[s]], l[LM.sh[s]], a), bad: (r) => r.auxMax > 60, msg: 'Öne eğildin. Göğsün dik, kalçanı geriye gönder.' } },
  supknee: { ad: 'Sırtüstü bantla diz açma (uyluk sabit)', grp: 'kdz', vertex: 'knee', need: ['hip','knee','ank'], steps: ['Sırtüstü yat (mat üzerinde), başın yerde; bandı bir ayağının altına geçir', 'Uyluğu tavana doğru dik tut, diz 90° bükük başla', 'Uyluğu kıpırdatmadan dizi düzleştirerek ayağı yukarı it', 'Yavaşça bük; bel yerden kalkmasın, nefes tutma'],
    links: [], view: 'yan', dir: 'up', target: 155, minAmp: 40, minSec: 1.5,
    metric: (l, s, a) => Math.max(angle(l[23], l[25], l[27], a), angle(l[24], l[26], l[28], a)), cues: [] },
  bicycle: { ad: 'Sırtüstü bantlı bisiklet', grp: 'kdz', vertex: 'knee', need: ['hip','knee','ank'], steps: ['Sırtüstü yat (mat üzerinde), bant çalışan ayağın altında, diğer ayak yerde', 'Dizi göğsüne çek', 'Bacağı yukarı uzat, sonra düz bacağı banda karşı aşağı indir', 'Dizi bükerek başa dön; yavaş ve kontrollü, başını kaldırma'],
    links: [], view: 'yan', dir: 'up', target: 150, minAmp: 45, minSec: 2.0,
    metric: (l, s, a) => Math.max(angle(l[23], l[25], l[27], a), angle(l[24], l[26], l[28], a)), cues: [] },
};
// bacağın dikeyden yana açısı (önden): kalça→ayak bileği
function legAbd(l, k, a) { const h = l[LM.hip[k]], an = l[LM.ank[k]]; if (!h || !an) return 0; return Math.abs(Math.atan2((an.x - h.x) * a, an.y - h.y) * 180 / Math.PI); }
// ayak ucunun yataydan yukarı açısı (yandan): topuk→ayak ucu
function footPitch(l, k, a) { const he = l[LM.heel[k]], t = l[LM.toe[k]]; if (!he || !t) return 0; return Math.atan2(he.y - t.y, Math.abs(t.x - he.x) * a + 1e-6) * 180 / Math.PI; }
// iki bacak arası açı (yan yatış): kalça ortasında ayak bilekleri arası
function legSpread(l, a) { const hm = { x: (l[23].x + l[24].x) / 2, y: (l[23].y + l[24].y) / 2 }; return angle(l[27], hm, l[28], a); }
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
    this.p = 0; this.t0 = 0; this.tPeak = 0; this.extreme = null; this.tRest = null; this.lastV = null; this.lastT = null; this.spikes = 0; this.spikeT0 = null; this.raw = []; this.rejected = 0; this.auxMax = null; }
  update(v, t, aux) {
    if (!isFinite(v)) return null;
    // Aykırı değer kapısı (iki katman, 0,7 sn'ye kadar süren sıçramaları atar):
    //  1) hız: fiziksel olarak imkânsız sıçrama (>320°/sn ve >35°) — 13.12 kayıtları: 168→52→171, omuz press'te 45→167→150→54
    //  2) Hampel: son 5 kabul edilen değerin ortancasından 4,5 MAD (en az 70°) uzaktaysa
    let bad = false;
    if (this.lastV != null && this.lastT != null && t > this.lastT) { const sp = Math.abs(v - this.lastV) / (t - this.lastT); if (sp > 320 && Math.abs(v - this.lastV) > 35) bad = true; }
    if (!bad && this.raw.length >= 5) { const s = [...this.raw].sort((a, b) => a - b), m = s[2], mad = [...this.raw].map(y => Math.abs(y - m)).sort((a, b) => a - b)[2];
      if (Math.abs(v - m) > Math.max(70, 4.5 * 1.4826 * mad) && Math.abs(v - this.lastV) > 35) bad = true; }
    if (bad) { if (this.spikeT0 == null) this.spikeT0 = t; if (t - this.spikeT0 < 0.7) { this.spikes++; return null; } }
    this.spikeT0 = null; this.spikes = 0; this.lastV = v; this.lastT = t; this.raw.push(v); if (this.raw.length > 5) this.raw.shift();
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
      if (this.p >= (this.ex.activeP || 0.6) && amp >= this.ex.minAmp) { this.state = 'active'; this.tPeak = t; this.extreme = x; this.t0 = this.tRest; this.auxMax = aux ?? null; this.auxAtPeak = aux ?? null; }
    } else {
      if (up ? x > this.extreme : x < this.extreme) { this.extreme = x; this.tPeak = t; this.auxAtPeak = aux ?? this.auxAtPeak; }
      if (aux != null && (this.auxMax == null || aux > this.auxMax)) this.auxMax = aux;
      if (this.p <= 0.3) {
        this.state = 'rest';
        // geçerlilik: bu hareketlerde 0,45 sn'den kısa tam tekrar fiziksel değildir (iskelet titremesi) — sayılmaz
        if (t - this.t0 < 0.45) { this.rejected++; this.tRest = t; return null; }
        const rangeDeg = Math.abs(this.extreme - (up ? this.lo : this.hi));
        const reached = this.ex.targetRel != null ? rangeDeg >= this.ex.targetRel : (up ? this.extreme >= this.ex.target : this.extreme <= this.ex.target);
        const goUp = this.tPeak - this.t0, back = t - this.tPeak, total = t - this.t0;
        const rep = { n: this.reps.length + 1, t, tStart: this.t0, rangeDeg: Math.round(rangeDeg), extreme: Math.round(this.extreme), reached,
          up: goUp, down: back, total, fast: total < (this.ex.minRep || 2.0) * 0.6, auxMax: this.auxMax, auxAtPeak: this.auxAtPeak };
        this.reps.push(rep); this.tRest = t; return rep;
      }
    }
    return null;
  }
}

function pickPose(list, prev) {
  if (!list || !list.length) return { lm: null, c: prev || null };
  const info = list.map((l) => { const cx = (l[23].x + l[24].x + l[11].x + l[12].x) / 4, cy = (l[23].y + l[24].y + l[11].y + l[12].y) / 4;
    const size = Math.hypot((l[11].x + l[12].x - l[23].x - l[24].x) / 2, (l[11].y + l[12].y - l[23].y - l[24].y) / 2); return { l, c: [cx, cy], size }; });
  // Önce kameraya yakın (gövdesi en az en büyüğün %70'i olan) kişiler; aralarından öncekine en yakını.
  // 13.12 kaydında arka planda ikinci kişi 751 karenin 631'inde görüldü; yalnız uzaklığa bakmak öne eğilince yanlış kişiye geçiyordu.
  const mx = Math.max(...info.map(i => i.size)), cand = info.filter(i => i.size >= 0.7 * mx);
  let best = cand.reduce((a, b) => (b.size > a.size ? b : a));
  if (prev && cand.length > 1) best = cand.reduce((a, b) => (Math.hypot(b.c[0] - prev[0], b.c[1] - prev[1]) < Math.hypot(a.c[0] - prev[0], a.c[1] - prev[1]) ? b : a));
  return { lm: best.l, c: best.c };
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
  s.forEach((d, i) => { const k = i ? 'R' : 'L', lift = i === 0 ? (g.lift || 0) : 0, tq = g.tandem || 0;
    P['hip' + k] = [d * 0.07, 0.48]; P['knee' + k] = [d * (0.075 - 0.05 * tq), 0.24 + 0.08 * lift]; P['ank' + k] = [d * (0.075 - 0.07 * tq), 0.0 + 0.12 * lift];
    if (i === 0 && g.abd) { const r = g.abd * Math.PI / 180, L = 0.48 + 0.02; P.kneeL = [-0.07 - 0.24 * Math.sin(r), 0.48 - 0.24 * Math.cos(r)]; P.ankL = [-0.07 - L * Math.sin(r), 0.48 - L * Math.cos(r)]; }
    P['sh' + k] = [d * 0.11, 0.78];
    if (g.mode === 'abd') { const a = (g.abd || 0) * Math.PI / 180; P['el' + k] = [d * (0.11 + 0.16 * Math.sin(a)), 0.78 - 0.16 * Math.cos(a)]; P['wr' + k] = [d * (0.11 + 0.31 * Math.sin(a)), 0.78 - 0.31 * Math.cos(a)]; }
    else if (g.mode === 'apart') { const t = g.spread || 0; P['el' + k] = [d * (0.07 + 0.2 * t), 0.74]; P['wr' + k] = [d * (0.04 + 0.36 * t), 0.74]; }
    else if (g.mode === 'hold' && i === 1) { P.elR = [0.2, 0.66]; P.wrR = [0.31, 0.6]; }
    else { P['el' + k] = [d * 0.14, 0.62]; P['wr' + k] = [d * 0.15, 0.47]; } });
  P.head = [0, 0.9]; return P;
}
const DEMOS = {
  squat: { rig: 'side', anchor: 'toe', at: [0.12, 0], prop: 'chair', tempo: [2, 0.4, 1.5, 0.8], lab: ['Otur · 2 sn', 'Kalk · nefes ver'],
    A: { thigh: 180, shin: 180, foot: 90, torso: 0, uarm: 160, farm: 25 }, B: { thigh: 105, shin: 205, foot: 90, torso: 40, uarm: 150, farm: 35 } },
  hinge: { rig: 'side', anchor: 'toe', at: [0.12, 0], prop: 'stick', tempo: [2, 0.4, 1.6, 0.8], lab: ['Kalçayı geri it · 2 sn', 'Kalçayı sıkarak dikleş'],
    A: { thigh: 180, shin: 180, foot: 90, torso: 0, uarm: 180, farm: 180 }, B: { thigh: 165, shin: 190, foot: 90, torso: 58, uarm: 180, farm: 180 } },
  bridge: { rig: 'side', anchor: 'ank', at: [0.25, 0.02], tempo: [1.8, 1.0, 1.8, 0.8], lab: ['Kalçayı kaldır · nefes ver', 'Yavaşça indir'],
    A: { thigh: 45, shin: 160, foot: 90, torso: -95, uarm: 92, farm: 92 }, B: { thigh: 70, shin: 175, foot: 90, torso: -110, uarm: 95, farm: 95 } },
  row: { rig: 'side', anchor: 'hip', at: [0, 0.03], prop: 'bandRow', tempo: [1.6, 0.6, 2, 0.6], lab: ['Dirsekleri geri çek', 'Yavaşça bırak'],
    A: { thigh: 90, shin: 90, foot: 0, torso: -8, uarm: 100, farm: 95 }, B: { thigh: 90, shin: 90, foot: 0, torso: -8, uarm: 205, farm: 95 } },
  press: { rig: 'side', anchor: 'toe', at: [0.12, 0], tempo: [1.6, 0.4, 2, 0.6], lab: ['Yukarı it · nefes ver', 'Yavaşça indir'],
    A: { thigh: 180, shin: 180, foot: 90, torso: 0, uarm: 165, farm: 15 }, B: { thigh: 180, shin: 180, foot: 90, torso: 0, uarm: 8, farm: 4 } },
  lateral: { rig: 'front', tempo: [1.6, 0.4, 2, 0.6], lab: ['Kolları omuz hizasına kaldır', 'Yavaşça indir'], A: { mode: 'abd', abd: 12 }, B: { mode: 'abd', abd: 85 } },
  calf: { rig: 'side', anchor: 'toe', at: [0.12, 0], prop: 'counter', tempo: [1.2, 1.0, 1.8, 0.6], lab: ['Parmak ucunda yüksel', 'Topukları yavaşça indir'],
    A: { thigh: 180, shin: 180, foot: 90, torso: 0, uarm: 120, farm: 95 }, B: { thigh: 180, shin: 180, foot: 120, torso: 0, uarm: 120, farm: 95 } },
  hipext: { rig: 'side', anchor: 'toe', at: [0.12, 0], prop: 'counter', tempo: [1.5, 0.6, 1.8, 0.6], lab: ['Bacağı geriye uzat', 'Yavaşça geri getir'],
    A: { thigh: 180, shin: 180, foot: 90, thigh2: 180, shin2: 180, torso: 0, uarm: 125, farm: 95 }, B: { thigh: 180, shin: 180, foot: 90, thigh2: 203, shin2: 203, torso: 4, uarm: 125, farm: 95 } },
  pullapart: { rig: 'front', prop: 'bandApart', tempo: [1.4, 0.5, 1.8, 0.6], lab: ['Bandı yana aç', 'Yavaşça geri getir'], A: { mode: 'apart', spread: 0 }, B: { mode: 'apart', spread: 1 } },
  birddog: { rig: 'side', anchor: 'knee', at: [0, 0.03], tempo: [1.8, 1.2, 1.8, 0.8], lab: ['Kol öne, karşı bacak geriye', 'Yavaşça indir'],
    A: { thigh: 180, shin: 270, foot: 270, torso: 82, uarm: 180, farm: 180, thigh2: 180, shin2: 270, foot2: 270 },
    B: { thigh: 180, shin: 270, foot: 270, torso: 82, uarm: 180, farm: 180, uarm2: 90, farm2: 90, thigh2: 270, shin2: 270, foot2: 270 } },
  balance: { rig: 'front', prop: 'counterFront', tempo: [1.0, 6, 1.0, 2], lab: ['Ayağı hafifçe kaldır · tut', 'İndir, dinlen'], A: { mode: 'hold', lift: 0 }, B: { mode: 'hold', lift: 1 } },
  stretch: { rig: 'side', anchor: 'hip', at: [0, 0.05], prop: 'bandStretch', tempo: [3, 4, 2, 1], lab: ['Bacağı yukarı · hafif gerilme', 'Bırak, nefes'],
    A: { thigh: 45, shin: 45, foot: 30, thigh2: 90, shin2: 90, foot2: 0, torso: -90, uarm: 50, farm: 35 }, B: { thigh: 25, shin: 25, foot: 10, thigh2: 90, shin2: 90, foot2: 0, torso: -90, uarm: 35, farm: 25 } },
  breath: { rig: 'breath', tempo: [4, 0, 6, 0], lab: ['Burundan al · 4 sn', 'Ağızdan ver · 6 sn'] },
  hipabd: { rig: 'front', prop: 'counterFront', tempo: [2.5, 0.5, 4.5, 0.8], lab: ['Bacağı yana aç · 2–3 sn', 'Yavaşça indir · 4–5 sn'], A: { mode: 'hold', abd: 0.001 }, B: { mode: 'hold', abd: 25 } },
  kneeext: { rig: 'side', anchor: 'hip', at: [-0.05, 0.27], prop: 'chairSit', tempo: [2.5, 1, 4.5, 0.8], lab: ['Dizi uzat · 2–3 sn, tut', 'Yavaşça indir · 4–5 sn'],
    A: { thigh: 90, shin: 180, foot: 90, thigh2: 90, shin2: 180, foot2: 90, torso: -10, uarm: 175, farm: 120 }, B: { thigh: 90, shin: 95, foot: 10, thigh2: 90, shin2: 180, foot2: 90, torso: -10, uarm: 175, farm: 120 } },
  hamcurl: { rig: 'side', anchor: 'toe2', at: [0.08, 0], prop: 'counter', tempo: [2.5, 0.4, 4.5, 0.8], lab: ['Dizini bük · 2–3 sn', 'Yavaşça bırak · 4–5 sn'],
    A: { thigh: 180, shin: 180, foot: 90, thigh2: 180, shin2: 180, foot2: 90, torso: 0, uarm: 120, farm: 95 }, B: { thigh: 178, shin: 262, foot: 200, thigh2: 180, shin2: 180, foot2: 90, torso: 0, uarm: 120, farm: 95 } },
  toeraise: { rig: 'side', anchor: 'ank', at: [0.06, 0.03], prop: 'counter', tempo: [2, 3, 2, 0.8], lab: ['Ayak uçlarını kaldır · 3 sn tut', 'Yavaşça indir'],
    A: { thigh: 180, shin: 180, foot: 90, torso: 0, uarm: 120, farm: 95 }, B: { thigh: 178, shin: 182, foot: 68, torso: 0, uarm: 120, farm: 95 } },
  calf1: { rig: 'side', anchor: 'toe', at: [0.12, 0], prop: 'counter', tempo: [2, 1, 3, 0.8], lab: ['Tek ayakta yüksel · 2 sn', 'Yavaşça in · 3 sn'],
    A: { thigh: 180, shin: 180, foot: 90, thigh2: 170, shin2: 215, foot2: 120, torso: 0, uarm: 120, farm: 95 }, B: { thigh: 180, shin: 180, foot: 125, thigh2: 170, shin2: 215, foot2: 120, torso: 0, uarm: 120, farm: 95 } },
  splitsq: { rig: 'side', anchor: 'toe', at: [0.22, 0], tempo: [3, 0.5, 2, 0.8], lab: ['Dik in · 3 sn', 'Ön topuktan it, kalk'],
    A: { thigh: 172, shin: 186, foot: 90, thigh2: 200, shin2: 205, foot2: 140, torso: 0, uarm: 180, farm: 180 }, B: { thigh: 135, shin: 192, foot: 90, thigh2: 188, shin2: 245, foot2: 150, torso: 0, uarm: 180, farm: 180 } },
  legpress: { rig: 'side', anchor: 'hip', at: [0, 0.05], prop: 'bandStretch', tempo: [2, 0.6, 3, 0.8], lab: ['Nefes ver · bacağı it', 'Yavaşça geri getir'],
    A: { thigh: 10, shin: 100, foot: 10, thigh2: 45, shin2: 160, foot2: 90, torso: -90, uarm: 30, farm: 15 }, B: { thigh: 50, shin: 50, foot: 30, thigh2: 45, shin2: 160, foot2: 90, torso: -90, uarm: 45, farm: 40 } },
  leglower: { rig: 'side', anchor: 'hip', at: [0, 0.05], prop: 'bandStretch', tempo: [3, 0.5, 2.5, 0.8], lab: ['Bacağı yavaşça indir', 'Banda karşı kaldır'],
    A: { thigh: 0, shin: 0, foot: -80, thigh2: 45, shin2: 160, foot2: 90, torso: -90, uarm: 20, farm: 5 }, B: { thigh: 50, shin: 50, foot: -30, thigh2: 45, shin2: 160, foot2: 90, torso: -90, uarm: 45, farm: 40 } },
  sideabd: { rig: 'side', anchor: 'hip', at: [0, 0.07], tempo: [2, 0.6, 3.5, 0.8], lab: ['Üst bacağı kaldır · 2 sn', 'Yavaşça indir · 3–4 sn'],
    A: { thigh: 90, shin: 90, foot: 0, thigh2: 100, shin2: 265, foot2: 265, torso: -90, uarm: 100, farm: 100 }, B: { thigh: 62, shin: 62, foot: -28, thigh2: 100, shin2: 265, foot2: 265, torso: -90, uarm: 100, farm: 100 } },
  tandem: { rig: 'front', prop: 'counterFront', tempo: [1.5, 8, 1.5, 2], lab: ['Ayak ayak önüne · 10 sn tut', 'Ayak değiştir'], A: { mode: 'hold', tandem: 0 }, B: { mode: 'hold', tandem: 1 } },
  wallsit: { rig: 'side', anchor: 'toe', at: [0.22, 0], prop: 'wall', tempo: [3, 6, 3, 1], lab: ['Duvarda kay · say ve nefes al', 'Yavaşça kalk'],
    A: { thigh: 152, shin: 188, foot: 90, torso: 0, uarm: 180, farm: 180 }, B: { thigh: 135, shin: 190, foot: 90, torso: 0, uarm: 180, farm: 180 } },
  chairsit: { rig: 'side', anchor: 'toe', at: [0.12, 0], prop: 'chairBand', tempo: [3, 0.4, 2, 0.8], lab: ['Kalçayı geriye gönder · dokun', 'Topuklardan it · kalk'],
    A: { thigh: 180, shin: 180, foot: 90, torso: 0, uarm: 160, farm: 25 }, B: { thigh: 108, shin: 200, foot: 90, torso: 40, uarm: 150, farm: 35 } },
  supknee: { rig: 'side', anchor: 'hip', at: [0, 0.05], prop: 'bandStretch', tempo: [2, 0.8, 3, 0.8], lab: ['Uyluk sabit · dizi aç', 'Yavaşça bük'],
    A: { thigh: 8, shin: 100, foot: 10, thigh2: 45, shin2: 160, foot2: 90, torso: -90, uarm: 30, farm: 15 }, B: { thigh: 8, shin: 12, foot: -60, thigh2: 45, shin2: 160, foot2: 90, torso: -90, uarm: 35, farm: 25 } },
  bicycle: { rig: 'side', anchor: 'hip', at: [0, 0.05], prop: 'bandStretch', tempo: [2.5, 0.6, 2.5, 0.8], lab: ['Uzat ve indir', 'Dizi göğse çek'],
    A: { thigh: -25, shin: 70, foot: 0, thigh2: 45, shin2: 160, foot2: 90, torso: -90, uarm: 20, farm: 5 }, B: { thigh: 55, shin: 55, foot: -25, thigh2: 45, shin2: 160, foot2: 90, torso: -90, uarm: 45, farm: 40 } },
  elliptical: { rig: 'side', anchor: 'hip', at: [-0.02, 0.64], prop: 'elliptical', tempo: [0.55, 0, 0.55, 0], lab: ['Rahat tempo · gövde dik', 'Kollar it-çek'],
    A: { thigh: 160, shin: 188, foot: 95, thigh2: 196, shin2: 205, foot2: 85, torso: 4, uarm: 150, farm: 55, uarm2: 175, farm2: 80 }, B: { thigh: 196, shin: 205, foot: 85, thigh2: 160, shin2: 188, foot2: 95, torso: 4, uarm: 175, farm: 80, uarm2: 150, farm2: 55 } },
  shortfoot: { rig: 'foot', tempo: [2, 5, 1.5, 1.5], lab: ['Kemeri yükselt · 5 sn', 'Bırak'] },
};
// t sn → {P, rig, k (0=başlangıç,1=bitiş), lab}
function demoPose(key, t) {
  const d = DEMOS[key]; if (!d) return null; const [a, h1, b, h0] = d.tempo, T = a + h1 + b + h0, x = ((t % T) + T) % T;
  let k, lab; if (x < a) { k = x / a; lab = d.lab[0]; } else if (x < a + h1) { k = 1; lab = d.lab[0]; } else if (x < a + h1 + b) { k = 1 - (x - a - h1) / b; lab = d.lab[1]; } else { k = 0; lab = d.lab[1]; }
  const e = k * k * (3 - 2 * k);
  if (d.rig === 'breath' || d.rig === 'foot') return { rig: d.rig, k: e, lab };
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

// ---------- Apple Sağlık nabız eşleştirme ----------
// "13.12.2026 14:05:15" (tr-TR yerel) → epoch ms
function parseTrDate(s) { const m = String(s || '').match(/(\d{1,2})\.(\d{1,2})\.(\d{4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?/); return m ? new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5], +(m[6] || 0)).getTime() : NaN; }
// "2026-12-13 14:05:20 +0300" (Sağlık dışa aktarım) ya da ISO 8601 (Kestirme) → epoch ms
function parseHkDate(s) { s = String(s || '').trim(); const m = s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?\s*(Z|[+-]\d{2}:?\d{2})?$/);
  if (!m) { const t = Date.parse(s); return isNaN(t) ? NaN : t; }
  const base = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)); if (!m[7]) return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)).getTime();
  if (m[7] === 'Z') return base; const sg = m[7][0] === '-' ? -1 : 1, hh = +m[7].slice(1, 3), mm = +m[7].slice(-2); return base - sg * (hh * 60 + mm) * 60000; }
// Sağlık export.xml parçasından nabız kayıtları: [[ms, bpm], ...]
function hrFromXml(text) { const out = [], re = /<Record\b[^>]*type="HKQuantityTypeIdentifierHeartRate"[^>]*>/g; let m;
  while ((m = re.exec(text))) { const r = m[0], sd = r.match(/startDate="([^"]+)"/), v = r.match(/\svalue="([\d.]+)"/); if (sd && v) { const t = parseHkDate(sd[1]); if (isFinite(t)) out.push([t, +v[1]]); } } return out; }
// Kestirme çıktısı: her satır "tarih,değer" (ya da ; / sekme)
function hrFromCsv(text) { const out = []; for (const line of String(text).split(/\r?\n/)) { const p = line.split(/[,;\t]/); if (p.length < 2) continue; const v = parseFloat(p[p.length - 1].replace(/[^\d.]/g, '')), t = parseHkDate(p.slice(0, -1).join(',')); if (isFinite(t) && v > 25 && v < 250) out.push([t, v]); } return out; }
// Setin zaman penceresi: yeni kayıtlarda başlangıç/bitiş var; eskilerde kayıt anı ve set süresinden yaklaşık
function setWindow(e) { if (e.baslangic_ms && e.bitis_ms) return [e.baslangic_ms, e.bitis_ms, 'tam'];
  const end = parseTrDate(e.tarih); if (!isFinite(end)) return null; const dur = (e.aci_seri && e.aci_seri.length ? e.aci_seri[e.aci_seri.length - 1][0] : 0) || (e.sure_dk || 0) * 60 || 90;
  return [end - (dur + 180) * 1000, end, 'yaklaşık']; }
// Nabız örneklerini setlere eşleştir; elle girilmiş değer varsa ayrı alana yazar
function matchHR(entries, samples) { let n = 0; const S = [...samples].sort((a, b) => a[0] - b[0]);
  for (const e of entries) { const w = setWindow(e); if (!w) continue; const v = S.filter(([t]) => t >= w[0] && t <= w[1] + 30000).map(x => x[1]); if (!v.length) continue;
    // elle girilmiş nabız korunur: kaynak boş eski kayıtlar da elle sayılır (yalnız 'Apple Sağlık' kaynaklı değer güncellenir)
    const ort = Math.round(v.reduce((a, b) => a + b, 0) / v.length), mx = Math.round(Math.max(...v)), manual = (e.nabiz_ort || e.nabiz_max) && !/Sağlık/.test(e.nabiz_kaynak || '');
    if (manual) Object.assign(e, { saglik_nabiz_ort: ort, saglik_nabiz_max: mx }); else Object.assign(e, { nabiz_ort: ort, nabiz_max: mx, nabiz_kaynak: 'Apple Sağlık' });
    Object.assign(e, { saglik_ornek: v.length, saglik_eslesme: w[2] }); n++; } return n; }

// Kardiyo: son 30 sn'deki devirden dakikada devir
function cadence(reps, now, win = 30) { const r = reps.filter(x => now - (x.rel ?? x.t) <= win); if (r.length < 2) return 0; const span = Math.max(5, Math.min(win, now - (r[0].rel ?? r[0].t))); return Math.round(r.length / span * 60); }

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
  // olumsuz ya da belirsiz cümle seti başlatmaz: "hazır değilim", "tamam değil", "evet ağrım var", "hayır", "bekle"
  if (/\b(degil|degilim|hayir|yok|bekle|agri|agrim|agriyor)\b/.test(n)) return null;
  if (/\b(basla|baslat|baslayalim|evet|tamam|hazirim|hazir)\b/.test(n)) return 'start';
  return null;
}
// Bluetooth Heart Rate Measurement (0x2A37) baytlarından nabız
function parseHR(bytes) {
  // Web Bluetooth değeri DataView'dır: ofset ve uzunluğu koruyarak bayta çevir
  const b = bytes instanceof Uint8Array ? bytes : (typeof DataView !== 'undefined' && bytes instanceof DataView) ? new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength) : new Uint8Array(bytes);
  if (b.length < 2) return null; if ((b[0] & 1) && b.length < 3) return null;
  return (b[0] & 1) ? (b[1] | (b[2] << 8)) : b[1];
}

// Eski kayıt düzeltmesi: 0–10 dışındaki ağrı/efor/Borg değerini nota taşı (13.12: bant üst sınırı 12 ağrıya yazılmıştı)
function migrateLog(list) {
  let changed = 0;
  for (const r of list) for (const [k, ad] of [['agri', 'Ağrı'], ['rpe', 'Efor'], ['borg', 'Borg']]) {
    if (r[k] === '' || r[k] == null) continue; const n = Number(String(r[k]).trim().replace(',', '.'));
    if (n >= 0 && n <= 10) { if (typeof r[k] === 'string' && r[k].includes(',')) { r[k] = String(n); changed++; } continue; }  // "7,5" geçerli: noktalıya çevrilir
    r.not = ((r.not ? r.not + ' | ' : '') + ad + ' alanına yazılan "' + r[k] + '" geçersizdi (0–10), buraya taşındı').trim(); r[k] = ''; changed++;
  }
  return changed;
}

// Örnek video dosya adından hareketi bul (ör. '04 Kuvvet A - Bantli squat.mp4' -> squat)
function matchExercise(name) {
  const n = name.toLowerCase().replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ç/g, 'c').replace(/ş/g, 's').replace(/ğ/g, 'g');
  // örnek video paketi: dosya adı hareket anahtarıyla başlar ("hamcurl - Ayakta diz bukme.mp4")
  const km = n.match(/^\s*([a-z0-9]+)\s*[-_ ]/); if (km && typeof EXERCISES !== 'undefined' && Object.prototype.hasOwnProperty.call(EXERCISES, km[1])) return km[1];
  if (/tek bacak/.test(n)) return null;
  // özgül kurallar genel olanlardan önce: 'leg press' omuz press'ine, 'hip extension' kalça açmaya, 'hamstring curl' germeye düşmesin
  const rules = [['legpress', /bacak itme|leg ?press/], ['leglower', /bacak indirme|hip extension/], ['hamcurl', /hamstring curl|leg ?curl|diz bukme/], ['squat', /squat|otur-?kalk/], ['hinge', /mentese|hinge|deadlift/], ['bridge', /kopru|bridge/], ['lateral', /yana kol|lateral/], ['press', /press/], ['row', /cekis|row/], ['calf', /topuk|calf/], ['hipext', /kalca ac|hip ?ext|geriye bacak/], ['pullapart', /pull.?apart|bant ac|gogus onu/], ['birddog', /kus|bird/], ['balance', /denge|balance/], ['breath', /nefes|breath/], ['stretch', /germe|stretch|hamstring/], ['wallsit', /duvar|wall/], ['tandem', /tandem/], ['chairsit', /chair sit|dokun-kalk/], ['supknee', /knee extension|diz acma/], ['elliptical', /eliptik|elliptical/], ['bicycle', /bicycle|bisiklet/]];
  for (const [k, re] of rules) if (re.test(n)) return k;
  return null;
}

if (typeof module !== 'undefined') module.exports = { parseTrDate, parseHkDate, hrFromXml, hrFromCsv, setWindow, matchHR, cadence, pickPose, legAbd, footPitch, legSpread, viewDepth, viewKind, ViewMeter, VIEW_MSG, DEMOS, demoPose, sideRig, SEGL, HoldTimer, thighBack, wristSpread, viewRatio, viewAdvice, summarizeSet, migrateLog, ReadyGate, voiceIntent, parseHR, frameCheck, frameAdvice, matchExercise, LM, pickSide, sideVis, angle, trunkTilt, EXERCISES, measure, SideLock, RepCounter };
