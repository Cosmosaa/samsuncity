# Şehir motoru

Bu klasör yalnız Samsun değil, her şehir için çalışan bir motordur. Şehre bağlı bilgiler **kartlarda** (JSON) durur, kod ortaktır.

## Yeni şehir, sırayla
```
node arac/yeni-sehir.mjs ordu "Ordu" 40.984,37.879 40.96,37.84,41.0,37.92 E:/askergame/ordu-city
cd E:/askergame/ordu-city
npm install
curl ...                         # uydu zemini: komutu .indir/s2/OKU.txt içinde hazır yazar
node arac/zemin.mjs              # uydu renklerini haritaya hazırlar
node arac/veri-indir.mjs         # işletmeler (OSM + Overture) ve Microsoft bina izleri
npm run fabrika -- ordu --indir  # yol, bina, deniz, tramvay verisi iner; harita üretilir; oyun derlenir
node arac/isletme.mjs            # işletme adlarını ayıklar (ad uydurmaz)
npm run fabrika -- ordu          # adlar tabelalara girer
node arac/sunucu.mjs 4400        # http://localhost:4400
```
Sayılar: merkez `enlem,boylam`; kutu `güney,batı,kuzey,doğu`. Yükseklik verisi ilk komutta iner. İlk komut bu klasöre dokunmaz.

İsteğe bağlı:
- Gerçek ağaçlar: `node arac/agac-indir.mjs` (karonun indirme komutunu kendisi yazar, yaklaşık 500 MB), sonra fabrika yeniden.
- Geliştirici modunda F3 ve F4 katmanları: `node arac/gel-veri.mjs`.

Küçük bir alanla başla (3 x 3 km), sonra kutuyu büyüt.

## Kendiliğinden olanlar
- Yollar, kaldırım, bordür, kavşak, geçit, tramvay, deniz, kum, park, ağaç, tepeler
- Binalar: gerçek taban izi; 15 çeşit cephe, balkon, çatı, giriş kapısı, dükkân vitrini ve içi
- Gerçek işletme adları ve zincir marka logoları
- Gökyüzü, güneş, gölge, sis; trafik ve yayalar; sürüş ve çarpma

## Kartlar
| Dosya | Ne belirler |
|---|---|
| `veri/sehir.json` | Merkez, kutu, başlangıç yeri, ışınlanma yerleri, araç ve yaya sayısı, sahil yolu ve refüjlü cadde adı |
| `ilce/varsayilan.json` | Bütün ilçelerin ortak görünümü ve `hava` (gökyüzü, güneş, sis, parlaklık) |
| `ilce/<ilçe>.json` | O ilçenin sınırı, sıva renkleri, cephe çeşitlerinin oranı, dükkânlı cadde kuralları |
| `veri/simge/<ilçe>.json` | Simge yapılar (AVM, kütüphane, hastane). Kod yazılmaz; katman tarifi yazılır, biçimi `src/simge.js` başında |
| `veri/cephe/<ilçe>.json` | Fotoğrafa bakılarak tek tek düzeltilen binalar |
| `veri/dukkan-cephe.json` | Fotoğrafa bakılarak düzeltilen dükkânlar |
| `veri/uydu-okuma.json` | Uydudan gözle okunan şerit, kaplama ve sahil bilgisi |

Bulvar kesiti (`veri/uydu-okuma.json` > `sahil.bulvar`, çizen `src/bulvar.js`): yeni bir sahil bölümü için listeye bir kayıt eklenir. `yol` ve `bisiklet` OSM hat numarası, `x` aralık; palmiye ve lamba `[x0, x1, yoldan uzaklık, aralık]`. Park bandı, bisiklet yolu, beton set ve trafiğin şeridi kendiliğinden kurulur. `arac/harita.mjs` yeniden çalıştırılır. Tek tek direk, bariyer, büfe ve çam `oge`, geniş yapraklı ağaç `agac` listesine yazılır. Karşılaştırma karesi: `arac/sokak-bak.mjs`.

Kendi kesiti olan bölüm (`serit` alanı varsa): `serit: [[x0, x1, d0, d1, doku, yükseklik]]` (doku: arnavut, parke, tugla, kuru, camalti, mavi, griyol; d yoldan denize metre, kara tarafı eksi). `bordur`, `demir` (sarı park demiri), `tas` (taş baba), `palmiye`, `palmKisa`, `bisUzak` (bisiklet yolunun ölçülen uzaklığı), `agac: [x, d, boy, tür]` ya da `[[X,Z], boy, tür]` (tür 300 karaçam, 400 fıstık çamı, 500 alçak sahil çamı, 600 çınar). Hesapla konan kaldırım bu bölümde kalkar. `tabelasiz`: adı ön yapının tabelasında yazan işletmeler.

Ön yapılar `oge` listesindedir: `["lokanta", [A, B], derinlik, yükseklik, ayar]` içi görünen camlı salon kurar (`src/salon.js`; çatı, tente, tabela, saksı, masa). Bina ön yüzü için `onyuz.kat` türlerine `panjur` ve yarım balkon (`yarim`), ayrıca `alinlik` (beşik çatı) ve `tabela` eklendi.

Karşılaştırma: sokak görünümüyle aynı noktadan oyunu `arac/sokak-bak.mjs` çeker; `arac/bulvar-test.mjs <bölüm no>` bölümü sınar.

Üç boyutlu ön yüz (`veri/cephe/<ilçe>.json` > `onyuz`, çizen `src/onyuz.js`): kat kat `bant` (boydan cam), `balkon`, `dikme` (ahşap) ve `tente`. Biçimi dosyanın başında.

`cephe` oranı `[tür, pay, en az metre, en çok metre]`. Türler `src/doku.js` ve `arac/yuzey.html` içinde; 12 tuğla, 13 ahşap, 14 mozaik.

`veri/sehir.json` içindeki isteğe bağlı alanlar:
- `sahilYolu`, `refujluYol`: cadde adı kalıbı. Boşsa o caddeye özel düzen kurulmaz.
- `refujDoguSinir`, `refujCitsiz`, `sahilCitsiz`: boylam sınırı ya da çit konmayan aralık.
- `parkeMeydan`: `[enlem, boylam, yarıçap m]`, asfalt yerine parke döşenen meydan.
- `agacKutu`, `gelKutu`: ağaç ve karşılaştırma verisinin alanı; boşsa bütün kutu.
- `uyduBilgi`: F2'deki uydu görüntüsünün okunan çekim tarihi. Okunmadıysa boş bırak.

## Görüntü üreten araçlar
Gökyüzü dışındakiler `npx vite --port 4401` açıkken ve test tarayıcısıyla çalışır.

| Araç | Üretir |
|---|---|
| `arac/gok.mjs <polyhaven adı> <kısa ad>` | Yeni gökyüzü; karttaki `hava.gok` alanına kısa ad yazılır |
| `arac/yuzey.mjs` | Bina cepheleri, yol ve zemin dokuları |
| `arac/oda.mjs` | Dükkân içleri |
| `arac/logo-indir.mjs`, `arac/logo.mjs` | Zincir marka logoları |
| `arac/yerel-logo.mjs`, `arac/yerel-logo-bas.mjs` | Yerel işletmelerin kendi sitesindeki logolar |
| `arac/arac.mjs`, `arac/pisir.mjs` | Araç ve insan modelleri |

## Testler
Test tarayıcısı `../yayla-kupasi/.arac/cek.mjs` dosyasıdır; testler 4400 kapısındaki oyunu açar. Aynı anda tek tarayıcı aç. `temas`, `denet`, `tram`, `carpma`, `bellek`, `tabela-denet`; ilk üçünü `--test` kendisi yapar. Test noktalarının çoğu Atakum'dadır; yeni şehirde koordinatları değiştirilmelidir.

## Bilinmesi gerekenler
- Kural: ad, şerit sayısı, kat sayısı gibi bilgiler uydurulmaz. Bilinmeyen tahmin edilir ve tahmin olduğu geliştirici modunda gösterilir.
- Sonuç, OpenStreetMap'te o şehrin ne kadar çizildiğine bağlıdır. Cephe çeşidi ve yüksekliklerin çoğu temsilîdir.
- Gerçeğe benzerliği asıl artıran elle yapılan iştir: 5-6 simge yapı ve ana caddenin fotoğraftan düzeltilmesi.
- Kutu birden çok yükseklik karosuna girerse (tam derece sınırı) `glo30.tif` elle birleştirilir; betik uyarır.
- `arac/isletme.mjs` ad eleme kalıpları Samsun kayıtlarına bakılarak yazıldı; yeni şehirde `veri/rapor/isletme.json` gözden geçirilmeli.
- Tramvay aracı Samsun'unkine benzetildi.
- Kaynak ve lisans yazıları (`README.md`, `veri/KAYNAKLAR.md`) yeni şehirle birlikte gider, silinmemeli.

Deniz `src/deniz.js` içindedir: saydam sığ su, kıyıya yürüyen dalga, araç ve yaya izi, sıçrama ve gürültüden üretilen deniz sesi. Yeni şehirde ayar istemez, derinliği haritanın yükseklik ızgarasından okur. Sınamak için `arac/klip.mjs suda,sudayan bak`.
