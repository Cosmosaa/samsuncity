# Samsun City
Gerçek Samsun haritasında tarayıcıda açık dünya oyunu (27 x 22 km).

- Çalıştır: `npx vite build` ve `node arac/sunucu.mjs`, sonra http://localhost:4400
- Haritayı yeniden üret: `.indir` içine `osm.json`, `atakum.json`, `durak.json`, `sokak.json`, `ms.csv.gz`, `isletme.json`, `dem/glo30.tif`; sonra `node arac/atakum-indir.mjs`, `node arac/agac-indir.mjs`, `node arac/zemin.mjs`, `node arac/harita.mjs`. İndirme adresleri betiklerin başında
- Geliştirici modu karşılaştırma verisi: `node arac/gel-veri.mjs`

## Geliştirici modu (yalnız localhost)
F1 kuş bakışı (sürükle, tekerlekle yaklaş), F2 uydu, F3 ham OSM yolları, F4 ham bina izleri, F5 yükseklik ve eş yükselti, F6 enlem ve boylam, F7 uydu + oyun bindirme. Panelde saydamlık, iki nokta arası ölçüm ve tahmini donatı var. F3 veya F4 açıkken kuş bakışında bir yola ya da binaya tıklayınca şerit ya da kat sayısı girilir; `veri/duzeltme.json` dosyasına yazılır, `node arac/harita.mjs` ile oyuna girer. Uydu görüntüsü (Esri World Imagery) yalnız doğrulama için ekrana akar, dosyaya yazılmaz.

Veriden gelen: yollar, sokak adları, bina yerleri ve tabanları, kıyı, iskeleler, tepeler, Atakum'daki ağaçlar, işletme adları. 150 m²'den büyük binaların çatı rengi Sentinel-2 görüntüsünden (10 m) okundu, seçilemeyenler tahmindir. Atakum'da 116 ana cadde parçasının genişliği ve görünen şerit sayısı uydu görüntüsünden gözle okundu, yerinde doğrulanmadı (`veri/uydu-okuma.json`). Tahmin olan: bina yükseklikleri (257 bina dışında), cephe biçimi, küçük binaların çatısı, renkler, kaldırım genişlikleri, yol genişliklerinin çoğu, iskele yüksekliği (1,2 m), tramvay direkleri. Şerit çizgisi yalnız şerit sayısı bilinen yola çizilir. Yeri bilinmeyen lamba, palmiye, şemsiye ve banklar oyunda gösterilmez.

## Kaynaklar
- Yollar, sahil, parklar, adlar ve binaların bir bölümü: © OpenStreetMap katkıcıları, ODbL
- Atakum: yol, tramvay, durak, plaj ve binaların çoğu OSM'den (Overpass); OSM'de olmayan binalar Microsoft izlerinden tamamlandı
- OSM'de binaları henüz çizilmemiş mahallelerde dolgu: Microsoft Global ML Building Footprints, ODbL
- Zemin rengi: Sentinel-2 L2A, 6 Haziran 2026, 10 m; değiştirilmiş Copernicus Sentinel verisi 2026
- Yükseklik: Copernicus DEM GLO-30, © DLR e.V. 2010-2014 ve © Airbus Defence and Space GmbH 2014-2018, Copernicus kapsamında Avrupa Birliği ve ESA tarafından sağlanır; binalar ayıklandı, kıyı OSM çizgisine oturtuldu
- Atakum ağaçları: Meta ve World Resources Institute, Global Canopy Height Map v1, CC BY 4.0
- Kiremit, çimen, gök, yaprak ve kabuk: Horn Rush projesinden (Poly Haven ve ambientCG, CC0)

- İşletme adları: OpenStreetMap ve Overture Maps Foundation places 2026-12-16 (Meta, Foursquare, AllThePlaces, Microsoft ve diğerleri; CDLA Permissive 2.0, Apache 2.0, CC0), https://docs.overturemaps.org/attribution/

## Modeller
Araçlar CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), sadeleştirildi ve yeniden boyandı:
- "Generic sedan 2010 - Low poly model", Daniel Zhabotinsky, https://sketchfab.com/3d-models/7fd6e15785fa4aa9bfd6e31eb7c97ba6
- "Modern Hatchback - Low Poly model", Daniel Zhabotinsky, https://sketchfab.com/3d-models/055ff8a21b8d4d279debca089e2fafcd
- "Generic SUV - Low poly model", Daniel Zhabotinsky, https://sketchfab.com/3d-models/2866efdfa943484391ef8313768e074d
- "'07 Generic Coupe - Low poly model", Daniel Zhabotinsky, https://sketchfab.com/3d-models/22abe5284d4c4b55920b8462eb24a8c1
- "Generic sedan 1983 - Low poly model", Daniel Zhabotinsky, https://sketchfab.com/3d-models/eea2763894544966b76463b0923266c0
- "Generic Town Bus", own.guest, https://sketchfab.com/3d-models/14fe03d792914d51b6c6250b393c44fd
- "City Compact '95 - Low poly model", Daniel Zhabotinsky, https://sketchfab.com/3d-models/122a22d210234596ad23623588d0d166
- "80s Generic midsize sedan - Low poly model", Daniel Zhabotinsky, https://sketchfab.com/3d-models/e2678da920cc4be68dbc193727919ffb
- "Light Commercial Truck '07- Low poly model", Daniel Zhabotinsky, https://sketchfab.com/3d-models/3be03b6a43aa41898c9ca806b8787052

İnsanlar: Microsoft Rocketbox Avatar Library, MIT lisansı, Copyright (c) Microsoft Corporation, https://github.com/microsoft/Microsoft-Rocketbox (sadeleştirildi, yürüyüş kareleri pişirildi)

## Yüzeyler
ambientCG, CC0: PaintedPlaster017, Concrete034, Asphalt025C, PavingStones128, Ground048. Pencere, balkon, vitrin ve yol çizgileri arac/yuzey.html içinde çizildi.
Kum: Poly Haven coast_sand_01, CC0.
Tramvay modeli birebir kopya değildir.
