# Samsun City
Gerçek Samsun haritasında tarayıcıda açık dünya oyunu (27 x 22 km).

- Çalıştır: `npx vite build` ve `node arac/sunucu.mjs`, sonra http://localhost:4400
- Haritayı yeniden üret: `node arac/indir.mjs` (yükseklik, uydu), `.indir/osm.json` ve `.indir/ms.csv.gz`, sonra `node arac/harita.mjs`

Gerçek olan: yollar, sokak adları, bina yerleri ve tabanları, kıyı, tepeler. Tahmin olan: bina yükseklikleri (265 bina dışında), renkler, dükkânlar, ağaçların çoğu.

## Kaynaklar
- Yollar, sahil, parklar, adlar ve binaların bir bölümü: © OpenStreetMap katkıcıları, ODbL
- Diğer binalar: Microsoft Global ML Building Footprints, ODbL
- Zemin: Sentinel-2 cloudless 2016, s2maps.eu, EOX IT Services GmbH, CC BY 4.0 (değiştirilmiş Copernicus Sentinel verisi)
- Yükseklik: Mapzen/AWS Terrain Tiles
- Kiremit, çimen, gök, yaprak ve kabuk: Horn Rush projesinden (Poly Haven ve ambientCG, CC0)
