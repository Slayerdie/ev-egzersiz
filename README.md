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

## Maliyet ve güvenlik
- 0 TL: statik sayfa (GitHub Pages). Sunucu, hesap, ücretli API yok.
- Görüntü cihazdan çıkmaz; poz modeli tarayıcıda çalışır (MediaPipe Pose Landmarker lite, cdn.jsdelivr.net ve storage.googleapis.com'dan yüklenir).
- Depoda sağlık verisi ve üçüncü taraf video yoktur; yalnız kod. Örnek videolar kullanıcının cihazında kalır.

## Test kanıtı (13.12.2026)
- `node test/test.js`: açı, uyarlanır sayaç, sığ/hızlı tekrar, aykırı kare, gürültü, taraf kilidi — geçti.
- Gerçek modelle (MediaPipe lite) 5 videoda: köprü 4/4, squat 1/1, yana kaldırma 1/1 doğru; önden çekilmiş 2 çekiş videosu 2/4 ve 3/4 (geçersiz kamera yönü).
- Chromium uçtan uca (sayfa + model + video yükleme + set kaydı): köprü 4/4, squat 1/1, yana kaldırma 1/1; sayfa hatası yok.

- Örnek video (13.12.2026, Chromium 390×844): 4 dosya toplu eklendi ve doğru eşleşti, sayfa yenilemesinden sonra korunuyor, videosuz harekette kutu gizli, köprü sayımı 4/4 (regresyon yok).

- Kamera modu (13.12.2026, Chromium sahte kamera, localhost): 5 sn geri sayım, kadraj göstergesi, canlı sayım (döngüdeki köprü videosunda ~2 turda 8 tekrar, 6 kare/sn), set bitirme; sayfa hatası yok.

## Doğrulanmayanlar
Gerçek telefon kamerası, iOS Safari, hareket başına eşiklerin kullanıcının kendi videolarıyla ayarı.

## Geliştirme
`python3 build.py` (src → index.html), `node test/test.js`.
