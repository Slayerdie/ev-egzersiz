# Ev Egzersiz Asistanı

Telefonda/tarayıcıda çalışan, kamerayla tekrar sayan kişisel egzersiz yardımcısı. **Tedavi değildir**; hareket, yük ve sıklık kararı hekime aittir.

## Amaç
Ev egzersiz programındaki hareketlerde tekrar saymak, tempo ve kaba duruş uyarısı vermek, set sonu efor (RPE), nefes darlığı (Borg) ve ağrıyı kaydetmek.

## Kapsam
- Hareketler: bantlı squat / otur-kalk, kalça menteşesi, köprü, bantlı çekiş, omuz press, yana kol kaldırma.
- Canlı kamera (ön/arka, destekleyen telefonda geniş açı/zoom, 5 sn geri sayım, kadraj göstergesi: gereken eklemler ✓/✗ ve 'geri git / yatay çevir' uyarısı) veya yüklenen video (kare kare analiz, saniyede 15 kare).
- Uyarlanır sayaç: kişinin kendi hareket aralığını son 10 saniyeden öğrenir; hedef açı yalnız bilgi olarak gösterilir.
- Her hareket için adım adım tarif, kaynak video bağlantısı (ROS, patient.info) ve kullanıcının kendi eklediği örnek video (IndexedDB, yalnız cihazda; dosya adından otomatik eşleşir).
- Kayıtlar yalnız cihazda (localStorage); CSV/JSON indirme. Ana ekrana eklenebilir (PWA).

## Sınırlar
- Tek kamera bel fleksiyonunu ölçemez; gövde eğimi kaba bir uyarıdır. Nefes tutma ölçülmez.
- Kamera yönü önemlidir: dirsek/diz açısı için **yan görünüm** gerekir; önden çekilen çekiş videolarında sayım güvenilmez çıktı.
- İlk açılışta model (yaklaşık 5,8 MB) ve kütüphane için internet gerekir; sonra önbellekten çalışır.

- Hazırlık aşaması: kamera açılınca sayım başlamaz; sesli rehber pozisyonu yönlendirir ("biraz geri git"…), eklemler 2 sn kesintisiz görününce "Pozisyon tamam, başlayayım mı?" der.
- Başlatma: sesli "başla" (Chrome konuşma tanıma), ekrandaki Başla düğmesi ya da sesli komut kapalıyken 3 sn sabit durunca kendiliğinden; bitirme: sesli "dur/bitir" ya da Seti bitir.
- Sesli sayma ve uyarılar (cihazın konuşma sentezi, Türkçe).
- Set videosu: iskelet, sayaç, süre ve nabız ekranla birlikte kaydedilir (IndexedDB, yalnız cihazda); kayıt tablosunda "İzle", tekrar işaretlerine atlama (hızlı/sığ olanlar renkli), indirme, silme.
- Nabız: Bluetooth Heart Rate (standart 0x180D) yayınlayan saat/göğüs bandı; set ortalama/en yüksek nabız; isteğe bağlı üst sınır (hekimin verdiği) aşılırsa sesli uyarı. Android Chrome gerekir; iPhone desteklemez.
- Set kaydında 0–10 alanları doğrulanır; eski kayıtlarda 0–10 dışı değer (ör. bant üst sınırı 12'nin ağrıya yazılması) açılışta bir kez nota taşınır. Bant/ağırlık alanında hazır seçenek (Sarı bant · USR Superloop X-Light · 3,3–12 kg) ve son seçimin hatırlanması.
- Apple Watch: saat standart BLE nabız yayını yapmaz; iPhone'a yayın uygulaması (HeartCast, HR Broadcast vb.) gerekir ve uygulama Android Chrome'da açılmalıdır (iPhone tarayıcılarında Web Bluetooth yok).

- iPhone: Safari'de 7 günlük kullanılmama kuralına karşı "Ana Ekrana Ekle" uyarısı (ana ekrandan açılınca gizlenir), kalıcı depolama isteği; Bluetooth yokken nabız düğmesi Apple Watch rehberini açar (saatte antrenman + nabız bölgesi uyarısı); set kaydına saatten elle nabız ort./maks. (30–230 doğrulama, kaynak etiketi).
- Sesli komut yedeği: "başlayayım mı?" sorusuna 12 sn cevap yoksa 3 sn sonra kendiliğinden başlar; konuşma hizmeti/mikrofon reddedilirse sesli komut kapanır.

- Tam ekran antrenman görünümü: parlayan iskelet, yarı saydam gövde, eklemde yay + açı rozeti, üstte "Seti bitir" ve set etiketi, durum hapı (HAZIRLIK / POZİSYON TAMAM / SAYIYOR m:ss), altta büyük sayaç; ön kamerada ayna görünüm.
- Set özeti: tekrar oynatma (set videosu), tekrar sayısı ve süre, en uç açı ve ortalama hareket, hedefe ulaşan, yorgunluk (ilk ve son tekrarların süre ve açıklık karşılaştırması), açı–zaman grafiği, tekrar süresi çubukları; hızlı kayıt alanları (RPE, Borg, ağrı, nabız, not); "Kaydet · sonraki set" / "Kaydet · bitir" / "Kaydetmeden kapat". Sesli: özet ekranında "başla" = sonraki set, "bitir" = bitir.
- El ile dokunmadan kontrol (✋ El): elini omuz hizasının üstüne kaldır; omzun üstündeki alan sanal dokunmatik yüzey gibi tüm ekrana yayılır; imleci düğmede 1,2 sn tut = bas. Hazırlık ve özet ekranında çalışır, set sırasında kapalıdır (yanlış basmayı önlemek için).

## Maliyet ve güvenlik
- 0 TL: statik sayfa (GitHub Pages). Sunucu, hesap, ücretli API yok.
- Sesli komut açıksa konuşma tanıma için ses Chrome'un (Google) hizmetine gider; görüntü ve sağlık verisi gitmez. Kapatılabilir.
- Görüntü cihazdan çıkmaz; poz modeli tarayıcıda çalışır (MediaPipe Pose Landmarker lite, cdn.jsdelivr.net ve storage.googleapis.com'dan yüklenir).
- Depoda sağlık verisi ve üçüncü taraf video yoktur; yalnız kod. Örnek videolar kullanıcının cihazında kalır.

## Test kanıtı (13.12.2026)
- `node test/test.js`: açı, uyarlanır sayaç, sığ/hızlı tekrar, aykırı kare, gürültü, taraf kilidi — geçti.
- Gerçek modelle (MediaPipe lite) 5 videoda: köprü 4/4, squat 1/1, yana kaldırma 1/1 doğru; önden çekilmiş 2 çekiş videosu 2/4 ve 3/4 (geçersiz kamera yönü).
- Chromium uçtan uca (sayfa + model + video yükleme + set kaydı): köprü 4/4, squat 1/1, yana kaldırma 1/1; sayfa hatası yok.

- Örnek video (13.12.2026, Chromium 390×844): 4 dosya toplu eklendi ve doğru eşleşti, sayfa yenilemesinden sonra korunuyor, videosuz harekette kutu gizli, köprü sayımı 4/4 (regresyon yok).

- Kamera modu (13.12.2026, Chromium sahte kamera, localhost): 5 sn geri sayım, kadraj göstergesi, canlı sayım (döngüdeki köprü videosunda ~2 turda 8 tekrar, 6 kare/sn), set bitirme; sayfa hatası yok.

- Tempo hatası (kullanıcının telefon kaydı 13.12: 11 tekrarın 5'i 'hızlı'): süre tekrarın bir kısmından ölçülüyordu, ilk/derinleşen tekrarda ~0 çıkıyordu; artık tekrarın tamamından ölçülüyor (birim testi eklendi).
- Tam akış (13.12.2026, Chromium sahte kamera): hazırlık → pozisyon tamam → sesli 'başla' (taklit) → sayım (5 tekrar, hiçbiri hızlı değil, ort. 4 sn) → 'dur' → video 0,4 MB → kayıt (ağrı 12 reddedildi) → oynatıcı (süre 32 sn, 5 işaret, atlama) → nabız ort/maks kaydı; sesli komut kapalıyken 3 sn sonra kendiliğinden başlama; sayfa hatası yok. Video modu regresyonu: köprü 4/4.

- iPhone arayüzü (Chromium + iPhone tarayıcı kimliği; WebKit motoru bu ortamda kurulamadı): ana ekran uyarısı, Apple Watch rehberi, elle nabız kaydı ve doğrulaması; sesli komut yedeği (12 sn → 3 sn → set başladı).

- Tam ekran + özet + el kontrolü (13.12.2026, Chromium sahte kamera, 390×844): el ile Başla → 5 tekrar → 'dur' → özet (31 sn, uç 179°, ort. 55°, yorgunluk dengeli, video) → el ile 'Kaydet · sonraki set' → kayıt (5 tekrar, RPE 4, yorgunluk, açı serisi, video) → SET 2 hazırlığı → Vazgeç; sayfa hatası yok. El kontrolü testte sahte el pozuyla yapıldı.

- Donma dayanıklılığı (iPhone'da set başında ekran dondu, 13.12): döngüde hata yakalama (hata ekranda yazar, döngü kırılmaz), görüntü durursa bekçi yeniden oynatır, kayıt konuşmadan 0,6 sn sonra başlar, iPhone'da kayıt 10 kare/sn ve 600 kbps. Test: set sırasında görüntü durduruldu + bir karede hata fırlatıldı → hata yazısı göründü, bekçi 1 kez tetiklendi, sayım sürdü (0:24, 3 tekrar).
- Yan duruş kontrolü: yan görünüm isteyen harekette önden durulursa hazırlıkta 'Yan dön' (birim testi).

## Doğrulanmayanlar
Gerçek kişiyle el kontrolünün hassasiyeti, gerçek telefonda sesli komut ve konuşma, Bluetooth nabız (gerçek saatle), telefonda video kaydı boyutu, iOS Safari/WebKit motorunda kamera, konuşma, sesli komut ve video kaydı, hareket başına eşiklerin kullanıcının kendi videolarıyla ayarı.

## Geliştirme
`python3 build.py` (src → index.html), `node test/test.js`.

## Sürüm egz-v10 (13.12.2026)
- **Gömülü örnek animasyonlar:** 13 hareketin hepsi için kendi çizdiğimiz parlayan figür (telif yok). Uygulamanın içinde olduğu için silinmez; kullanıcı videosu isteğe bağlı.
- **Yeni hareketler:** topuk kaldırma, destekli kalça açma, göğüs önü bant açma, kuş-köpek (tekrar sayımlı); tek ayak denge (süre tutma: toplam, en uzun, kesinti); diyafram nefesi ve arka bacak germe (kamerasız sesli rehber).
- **Sayım düzeltmeleri (13.12 iPhone kaydına göre):** etkin eşik %70 → %60 (kaçan 2 sığ tekrar artık sayılıyor), tek karelik açı sıçramaları yok sayılıyor, gereken eklemler kadrajda değilken sayılmıyor (telefona yürürken sahte tekrar). Gerçek açı serisiyle tekrar oynatma: 12 iniş → 12 sayım.
- **Yedek yükle (JSON):** Safari'de kalan kayıtları ana ekran uygulamasına aktarmak için; aynı tarih+hareket tekrar eklenmez.
- Test kanıtı: birim testleri (geometri: her karede uzuv boyu sabit, destek noktası sabit, zemin altına inmiyor), Chromium uçtan uca: köprü kamera akışı, iPhone akışı, denge akışı, sesli rehber + kayıt, yedek yükleme; sayfa hatası yok.

## Sürüm egz-v11 (13.12.2026)
- **Yan/ön algısı:** omuz ve kalçaların derinlik (z) farkı / gövde boyu; 1,5 sn çoğunluk oyu. Gerçek denemelerde önden ~0,1, yandan ~1,7 ölçüldü; eski omuz genişliği oranı iki durumda da ~0,5 çıktığı için ayırt etmiyordu.
- Yön ölçülmeden "pozisyon tamam" denmez; yön yanlışken Başla / "başla" önce uyarır, ikinci denemede başlar; set sırasında 10 sn'de bir uyarır; özet ve kayıtta görünüm bilgisi.
- **Ses:** en iyi Türkçe ses seçimi (gelişmiş ses öncelikli), hız seçimi (varsayılan 0,92), "Sesi dene", söylenen cümle ekranda, eski uyarılar birikmez, kısa net cümleler.
- Kişisel kayıtlar depoda tutulmaz; gerçek kayıtlarla regresyon testi yalnız yerelde çalışır.

## Sürüm egz-v12 (13.12.2026)
- **12 yeni kalça · diz · ayak hareketi** (mevcutlar korundu; kaynak: Otago, ROS, Too Fit To Fracture, kullanıcının referans videoları): ayakta yana bacak açma, oturarak diz açma, ayakta diz bükme, parmak ucu kaldırma, tek ayak topuk kaldırma, destekli bölünmüş çömelme, sırtüstü banda karşı bacak itme, sırtüstü bantla bacak indirme, yan yatarak kalça açma, duvara yaslanma (süre, diz açısı aralığı), tandem duruş (süre), kısa ayak (sesli zamanlayıcı).
- Liste gruplu: Kalça · diz · ayak / Üst vücut ve gövde / Denge · nefes · germe · ayak.
- Animasyonlar: destek nesnesi sabit tezgâh (hareketli sandalyeye tutunma yok), duvar, oturma sandalyesi, ayak kemeri çizimi; yeni ölçümler: bacak abdüksiyon açısı, ayak ucu açısı, bacaklar arası açı, yana eğilme uyarısı.

## Sürüm egz-v13 (13.12.2026)
- **Sağlam sayım:** iki katmanlı aykırı değer kapısı (hız + Hampel, 0,7 sn'ye kadar süren sıçramalar), 0,45 sn'den kısa "tekrar" sayılmaz. Gerçek denemelerin açı serileriyle yeniden sayım: omuz press 20 → 16 (4 sahte tekrar iskelet titremesindendi), squat setleri 12/15/15/15.
- **Kişi seçimi:** kadrajda birden çok kişi varsa kameraya yakın olan (gövdesi en büyüğün %70'i) ve öncekine en yakın kişi izlenir (deneme videosunda arka plandaki ikinci kişi karelerin %84'ünde vardı).
- **Form denetimi:** squat'ta gövde 60°'den fazla öne eğilirse uyarı (kemik erimesinde kaçınılacak hareket); omuz press'te kol baş üstüne çıkmadan bitirilen tekrar "hedefe ulaşmadı" sayılır ve sesli uyarılır. Kayıtta tekrar başına form notu ve set başına form uyarısı sayısı.
- **Yatay/dikey ekran:** seans kontrolleri tek bir rayda; dikeyde altta, yatayda sağda; öğeler üst üste binmez (iPhone boyutlarında ekran görüntüsü + kesişim denetimi).
- **Ana ekran sadeleşti:** seçim + Kamerayı aç; ses, kamera, nabız ve kayıtlı video analizi "Ayarlar" altında; elle set ekleme katlanır bölümde; kısa uyarı ve ipucu metinleri.

## Sürüm egz-v14 (13.12.2026)
- Kullanıcının gönderdiği pilates referans videolarından 3 yeni hareket (toplam 28): sandalyeye dokun-kalk (diz üstü bant, eller göğüs önünde, öne eğilme denetimi), sırtüstü bantla diz açma (uyluk sabit), sırtüstü bantlı bisiklet. Referanslardaki köpük rulo üzerinde yatma eklenmedi (mat üzerinde yapılır).
- Squat animasyonunda eller göğüs önünde birleşik; ayakta diz bükmede mini bant seçeneği.

## Sürüm egz-v15 (13.12.2026)
- **Seans içi örnek penceresi:** kamera açılınca köşede küçük örnek; o hareket için telefona eklenmiş video varsa video, yoksa gömülü animasyon. ✕ ile gizlenir; Ayarlar → "Seansta örnek göster". Dikey ve yatayda diğer öğelerle çakışmaz.
- **Toplu örnek video yükleme:** dosya adı hareket anahtarıyla başlarsa ("hamcurl - Ayakta diz bukme.mp4") doğru harekete eşleşir. Videolar depoya konmaz; yalnız kullanıcının telefonunda (IndexedDB) saklanır.


## Sürüm egz-v16 (13.12.2026)
- **Eliptik bisiklet:** yandan diz açısı salınımı devir olarak sayılır; ekranda süre ve dakikada devir (son 30 sn), her dakika sesli bilgi, hedef 10 dk; her devir sesli sayılmaz. Gövde öne/kola yaslanırsa uyarı. Kayıtta süre (dk) ve ortalama devir/dk.

## Sürüm egz-v17 (13.12.2026)
- **Apple Sağlık nabız eşleştirme:** "❤ Sağlık nabzını ekle" ile Sağlık dışa aktarımındaki export.xml (akış halinde, 60 MB+ denendi) ya da Kestirme çıktısı CSV (tarih,değer) okunur; setlerin zaman aralığındaki nabız ortalama/maksimumu sete yazılır. Yeni setlerde başlangıç-bitiş zamanı kaydedilir (tam eşleşme); eskilerde kayıt anı ve set süresinden yaklaşık. Elle girilmiş nabız korunur, Sağlık değeri ayrı alana yazılır. Veri telefondan çıkmaz.

## Sürüm egz-v18 (16.12.2026)
Kod denetimi (9 parça, bulgular tek tek kodda doğrulandı) sonrası hata ve güvenlik düzeltmeleri; sayım eşikleri ve hareket tanımları değişmedi.
- **Bağlantısız açılış:** poz kütüphanesi gerektiğinde yüklenir. İnternet yoksa uygulama yine açılır (hareket listesi, kamerasız hareketler, elle kayıt, yedek, CSV); kamera açılınca anlaşılır uyarı. Önceden modül hiç çalışmıyordu (liste boş).
- **Geri sayımda Vazgeç:** set artık başlamaz (önceden kamera kapansa da set moduna giriyordu). Set sürerken kamera çevirme engellendi (önceden o ana kadar sayılan tekrarlar kaydedilmeden sıfırlanıyordu).
- **Nabız sınırı:** kalıcı kırmızı uyarı bandı (ekran okuyucu için uyarı rolü, titreşim); sayım metni üzerine yazamaz, nabız sınırın altına inince kalkar. Bluetooth paketi ofsetli gelse de doğru okunur.
- **Kayıt güvenliği:** kayıt listesi bozuksa ham hali `egzersiz_log_v1_bozuk` anahtarına yedeklenir ve yeni kayıt eskisini silmez; yer dolunca açık mesaj (video yetim kalmaz); eski kayıt düzeltmesinden önce `_g17` yedeği.
- **Yedek yükleme:** içe aktarılan dosyadaki metin HTML olarak çalıştırılamaz (tekrar düğmeleri DOM ile kurulur).
- **CSV:** bütün kayıt türlerinin sütunları, tırnaklı hücreler, `= + - @` ile başlayan metin formül olarak açılmaz.
- **Veri:** "7,5" gibi virgüllü değer geçerli sayılır; kaynağı boş elle girilmiş nabız Apple Sağlık verisiyle ezilmez.
- **Sesli komut:** "hazır değilim", "tamam değil", "evet ağrım var", "hayır", "bekle" seti başlatmaz; uygulama konuşurken duyulan ses komut sayılmaz.
- **Ağrı ≥ 4 ile seans kapanınca** gerekçe ekranda yazılır.
- **Dosya adı eşleştirme:** "leg press", "hip extension", "hamstring curl" doğru harekete gider.
- **Kararlılık:** örnek pencere ve görüntü bekçisi döngüleri birikmez; set özeti/indirme bağlantıları bellekte kalmaz; depolama işlemi iptal olursa takılmaz; service worker yalnız tam yanıtı önbelleğe yazar, çevrimdışı sayfa açılışında index'e döner.
- **Erişilebilirlik ve kurulum:** tekrar sayısı ve mesajlar ekran okuyucuya duyurulur, hareket listesine etiket, 44 px dokunma hedefleri; 180/512 px ve maskable simge, manifest açıklaması.
- **Gizlilik:** kod ve testteki kişi adları kaldırıldı; kişisel açı serisi testi yalnız `EGZ_KISISEL_SERI` tanımlıysa çalışır, yoksa "ATLANDI" yazar.
- Test kanıtı: `node test/test.js` (yeni v18 testleri dahil) geçti. Chromium (390×844 ve 844×390, sahte kamera, poz modeli taklidi): bozuk kayıt yedeği, kötü niyetli yedekte script çalışmadı (0), CSV karışık kayıt + formül koruması, geri sayımda Vazgeç → `idle` (v17'de aynı akış `set`), set sırasında kamera çevirme engeli, nabız bandı göründü/kalktı, bağlantısız açılışta 29 hareket listelendi (v17: 0); sayfa hatası 0.
- Doğrulanmayanlar: gerçek iPhone/Android cihazda, gerçek poz modeliyle sayım; gerçek Bluetooth nabız cihazı; ekran okuyucu ile kullanım.
