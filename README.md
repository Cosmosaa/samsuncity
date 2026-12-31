# Samsun City
Gerçek Samsun haritasında tarayıcıda açık dünya oyunu (27 x 22 km).

- Çalıştır: `npx vite build` ve `node arac/sunucu.mjs`, sonra http://localhost:4400
- Haritayı yeniden üret: `node arac/indir.mjs` (yükseklik, uydu), `.indir/osm.json` ve `.indir/ms.csv.gz`, sonra `node arac/harita.mjs`

Gerçek olan: yollar, sokak adları, bina yerleri ve tabanları, kıyı, tepeler. Tahmin olan: bina yükseklikleri (265 bina dışında), renkler, dükkânlar, ağaçların çoğu.

## Kaynaklar
- Yollar, sahil, parklar, adlar ve binaların bir bölümü: © OpenStreetMap katkıcıları, ODbL
- Atakum: yol, tramvay, durak, plaj ve binaların çoğu OSM'den (Overpass); OSM'de olmayan binalar Microsoft izlerinden tamamlandı
- OSM'de binaları henüz çizilmemiş mahallelerde dolgu: Microsoft Global ML Building Footprints, ODbL
- Zemin: Sentinel-2 cloudless 2016, s2maps.eu, EOX IT Services GmbH, CC BY 4.0 (değiştirilmiş Copernicus Sentinel verisi)
- Yükseklik: Mapzen/AWS Terrain Tiles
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
Tahmin olanlar: palmiye, şemsiye, lamba yerleri, kat sayıları, cephe renkleri; tramvay modeli birebir kopya değildir.
