# Samsun City
Gerçek Samsun haritasında tarayıcıda açık dünya oyunu (27 x 22 km).

**Başka bir şehir kurmak için: [MOTOR.md](MOTOR.md)**

- Çalıştır: `npx vite build` ve `node arac/sunucu.mjs`, sonra http://localhost:4400
- Haritayı yeniden üret: `.indir` içine `osm.json`, `atakum.json`, `durak.json`, `sokak.json`, `ms.csv.gz`, `isletme.json`, `dem/glo30.tif`; sonra `node arac/veri-indir.mjs`, `node arac/isletme.mjs`, `node arac/atakum-indir.mjs`, `node arac/agac-indir.mjs`, `node arac/zemin.mjs`, `node arac/harita.mjs`. İndirme adresleri betiklerin başında
- Geliştirici modu karşılaştırma verisi: `node arac/gel-veri.mjs`

## Geliştirici modu (yalnız localhost)
F1 kuş bakışı (sürükle, tekerlekle yaklaş), F2 uydu, F3 ham OSM yolları, F4 ham bina izleri, F5 yükseklik ve eş yükselti, F6 enlem ve boylam, F7 uydu + oyun bindirme, F8 bulunduğun noktanın Google Street View'ı (ayrı pencerede, Google'ın sitesinde; görüntü oyuna alınmaz), F9 yolda 30 m ilerleyip aynısı. Panelde saydamlık, iki nokta arası ölçüm ve tahmini donatı var. F3 veya F4 açıkken kuş bakışında bir yola ya da binaya tıklayınca şerit ya da kat sayısı girilir; `veri/duzeltme.json` dosyasına yazılır, `node arac/harita.mjs` ile oyuna girer. Uydu görüntüsü (Esri World Imagery) yalnız doğrulama için ekrana akar, dosyaya yazılmaz.

Veriden gelen: yollar, sokak adları, bina yerleri ve tabanları, kıyı, iskeleler, tepeler, Atakum'daki ağaçlar, işletme adları. 150 m²'den büyük binaların çatı rengi Sentinel-2 görüntüsünden (10 m) okundu, seçilemeyenler tahmindir. Atakum'da 116 ana cadde parçasının genişliği ve görünen şerit sayısı uydu görüntüsünden gözle okundu, yerinde doğrulanmadı (`veri/uydu-okuma.json`). Tahmin olan: bina yükseklikleri (257 bina dışında), cephe biçimi, küçük binaların çatısı, renkler, kaldırım genişlikleri, yol genişliklerinin çoğu, iskele yüksekliği (1,2 m), tramvay direkleri. Şerit çizgisi yalnız şerit sayısı bilinen yola çizilir. Yeri bilinmeyen lamba, palmiye, şemsiye ve banklar oyunda gösterilmez.

## Kaynaklar
- Yollar, sahil, parklar, adlar ve binaların bir bölümü: © OpenStreetMap katkıcıları, ODbL
- Atakum: yol, tramvay, durak, plaj ve binaların çoğu OSM'den (Overpass); OSM'de olmayan binalar Microsoft izlerinden tamamlandı
- OSM'de binaları henüz çizilmemiş mahallelerde dolgu: Microsoft Global ML Building Footprints, ODbL
- Zemin rengi: Sentinel-2 L2A, 6 Haziran 2026, 10 m; değiştirilmiş Copernicus Sentinel verisi 2026
- Yükseklik: Copernicus DEM GLO-30, © DLR e.V. 2010-2014 ve © Airbus Defence and Space GmbH 2014-2018, Copernicus kapsamında Avrupa Birliği ve ESA tarafından sağlanır; binalar ayıklandı, kıyı OSM çizgisine oturtuldu
- Atakum ağaçları: Meta ve World Resources Institute, Global Canopy Height Map v1, CC BY 4.0
- Gökyüzü: "Kloofendal 48d Partly Cloudy (Pure Sky)", Poly Haven, CC0
- Kiremit, çimen, yaprak ve kabuk: Horn Rush projesinden (Poly Haven ve ambientCG, CC0)

- İşletme adları: OpenStreetMap ve Overture Maps Foundation places 2026-12-16 (Meta, Foursquare, AllThePlaces, Microsoft ve diğerleri; CDLA Permissive 2.0, Apache 2.0, CC0), https://docs.overturemaps.org/attribution/

## Modeller
Araçlar CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), sadeleştirildi ve yeniden boyandı:
- "Generic sedan 2010 - Low poly model", Daniel Zhabotinsky, https://sketchfab.com/3d-models/7fd6e15785fa4aa9bfd6e31eb7c97ba6
- "Modern Hatchback - Low Poly model", Daniel Zhabotinsky, https://sketchfab.com/3d-models/055ff8a21b8d4d279debca089e2fafcd
- "Generic SUV - Low poly model", Daniel Zhabotinsky, https://sketchfab.com/3d-models/2866efdfa943484391ef8313768e074d
- "Light Commercial Truck '07- Low poly model", Daniel Zhabotinsky, https://sketchfab.com/3d-models/3be03b6a43aa41898c9ca806b8787052
- "Renault Logan 2004", Denis Petrushin, https://sketchfab.com/3d-models/e4f9463f6e004b90bb977d12f6375b9c
- "1995 Fiat Punto GT", Karol Miklas, https://sketchfab.com/3d-models/48db6facb4b64e99b60f36b8c01185e1
- "Skoda Felicia", SimonStrikesBack, https://sketchfab.com/3d-models/1ff62fd01ecb4dd8bd01fd098b499c05
- "2015 Hyundai Tucson", razor24, https://sketchfab.com/3d-models/7674a3bd168a451daf73fc0a33d39589
- "2014 Fiat Ducato", razor24, https://sketchfab.com/3d-models/8a651ad182414bb0a8b6c6d8d5bd7c01

Tucson ve Ducato'nun marka armaları çıkarıldı. Minibüs, Ducato'ya yan cam eklenerek yapıldı. Belediye otobüsü arac/arac.html içinde kodla kuruldu. Plakalardaki Q, W, X harfleri Türk plakalarında kullanılmaz, gerçek plaka değildir.

İnsanlar: Microsoft Rocketbox Avatar Library, MIT lisansı, Copyright (c) Microsoft Corporation, https://github.com/microsoft/Microsoft-Rocketbox (sadeleştirildi, yürüyüş kareleri pişirildi)

## Yüzeyler
ambientCG, CC0: PaintedPlaster017, Concrete034, Asphalt025C, PavingStones128, Ground048. Pencere, balkon, vitrin ve yol çizgileri arac/yuzey.html içinde çizildi.
Kum: Poly Haven playground_sand, CC0.
Tramvay modeli birebir kopya değildir.
