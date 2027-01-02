# Atakum veri kaynakları

Son inceleme: 31 Aralık 2026. "Oyunda" sütunu, verinin oyun dosyalarına girip girmediğini söyler.

| Kaynak | Tarih | Çözünürlük | Lisans | Oyunda |
|---|---|---|---|---|
| Sentinel-2 L2A (Copernicus) | 6 Haziran 2026, bulut % 0 | 10 m | Copernicus açık lisansı, atıf gerekir | Evet: uzak zemin rengi, çatı rengi |
| Sentinel-2 Cloudless 2016 (EOX) | 2016 | 10 m | CC BY 4.0 | Hayır. Yalnız "2016'dan beri ne değişti" karşılaştırmasında kullanılır |
| OpenStreetMap | Aralık 2026 | vektör | ODbL | Evet: yol, bina, kıyı, park, dükkân |
| Microsoft bina izleri | 23 Şubat 2026 sürümü (görüntüsü daha eski) | vektör | ODbL | Evet: OSM'de olmayan binalar |
| Overture Maps mekânları | 2026-12-16 sürümü | nokta | CDLA Permissive 2.0 (zincir şubeleri AllThePlaces, CC0; bir bölümü Foursquare, Apache 2.0) | Evet: tabela adları |
| OpenStreetMap işletmeleri | 31 Aralık 2026 | nokta | ODbL | Evet: tabela adları |
| Copernicus GLO-30 | 2011-2015 | 30 m | Copernicus DEM lisansı, atıf gerekir | Evet: arazi |
| Meta/WRI ağaç örtüsü | 2009-2020 arası görüntüler | 1 m | CC BY 4.0 | Evet: ağaç yeri ve boyu |
| Esri World Imagery (Vantor) | 29 Mayıs 2025 | 0,34 m, konum payı 5 m | Esri Master License | Hayır. Geliştirici modunda canlı açılır, kaydedilmez. Gözle okunan bilgiler `uydu-okuma.json` içinde |
| TKGM 10 cm gerçek ortofoto | Proje 2020'de başladı, Samsun pilot il; Samsun uçuş tarihi doğrulanamadı | 10 cm | Kurum servisi, açık lisans bulunamadı; fiyat listesiyle satılıyor | Hayır |
| TKGM 30 cm ortofoto WMS | Pafta bazında değişir | 30 cm | Kurum içi kullanım rehberi var, açık lisans bulunamadı | Hayır |
| HGM ortofoto ve WMS | Doğrulanamadı | Doğrulanamadı | Ürün olarak listeli; açık kullanım koşulu bulunamadı | Hayır |
| Samsun Büyükşehir CBS | - | - | Giriş ekranının arkasında; açık veri ya da WMS bulunamadı | Hayır |
| Araç modelleri: Logan, Punto, Felicia, Tucson, Ducato ve dört genel araç (Sketchfab, yazarları README'de) | Aralık 2026'da indirildi | 3B model | CC BY 4.0 | Evet: sadeleştirildi, yeniden boyandı |

## Doğrulanmamış olanlar

- Trafikteki araç türlerinin oranı ve renkleri tahmindir; otobüs genel bir 12 m alçak tabanlı araçtır, Samsun filosundaki belirli bir modelin kopyası değildir.
- `uydu-okuma.json`: kaplama rengi, şerit, genişlik, ağaç sırası, pergola ve sahne örtüsü uydu görüntüsünden gözle okundu; yerinde ölçülmedi.
- Pergola (3 m), sahne örtüsü (7 m), iskele tablası (1,2 m) ve sahil büfesi (3,4 m) yükseklikleri tahmindir.
- `yeni-yapi-adaylari.json`: 2016 ile 2026 arasında yeşilden yapılaşmaya dönmüş, haritada binası olmayan yerler. Oyunda çizilmez.
- İşletmeler: ad ve yer gerçektir, ama kaynaklarda kapanış bilgisi neredeyse yoktur; bugün açık oldukları tek tek doğrulanmadı. A101, ŞOK, Ekomini, Vodafone, Gratis ve QNB markanın kendi şube listesiyle karşılaştırıldı. 2022 öncesinden kalan OSM kayıtları ikinci kaynakta yoksa atıldı. Sayılar: `rapor/isletme.json`.
- Tabela rengi yalnız bilinen zincirlerde markanın rengidir; diğerlerinde ve bütün vitrin içlerinde temsilîdir.
- Zincirlerin tabelasında gerçek logo vardır (`public/varlik/logo.webp`). Kaynak sayfası ve lisansı tek tek `logo.json` içindedir: dosyaların çoğu kamu malı ya da CC, dokuzu Wikipedia'da "adil kullanım" ile duran dosyalardır (Koçtaş, Mudo, Starbucks, Turkcell, Yapı Kredi, PTT, TEB, Petrol Ofisi, Doğtaş); bunlar için markadan izin alınmadı. Logolar ve adlar marka sahiplerinindir, oyunun bu markalarla bir bağı yoktur.
- Logosu bulunamayan zincirler (CarrefourSA, Tekzen, ING, Shell) marka renginde yazıyla gösterilir. Tabela zemini ve çıkma kutu tabela biçimi göz kararıdır, şubenin fotoğrafından alınmadı.
- Yerel işletme logoları (`public/varlik/logo-yerel.webp`): Overture ve OSM kaydındaki site adresinin yalnız ana sayfası 31 Aralık 2026'da bir kez açılarak alındı (robots.txt'ye uyuldu; Instagram, Facebook ve Google taranmadı). Her logonun sitesi `yerel-logo.json` içindedir. Logolar işletmelerindir, kullanım izni alınmadı. Hepsine gözle bakıldı; el değiştirmiş site ya da başka firmanın logosu çıkanlar `yerel-logo-ret.json` ile elendi. Tabela zemini logonun kendi zemini, saydamsa beyaz ya da koyu gridir; gerçek tabela farklı olabilir.
- Sitesi olmayan yerel dükkânlar adıyla ve temsilî renkle durur. `logo-yerel/` klasörüne konan görseller arac/logo.mjs ile işlenir.
- Balkon korkuluğu türü, klima ve yağmur borusu yerleri temsilîdir.
- Kat sayısı bilinmeyen binaların yüksekliği çevre yoğunluğundan tahmin edilir.

## Fotoğraflar (yalnız bakılarak kullanıldı, oyuna konmadı)

- Wikimedia Commons, CC BY-SA 4.0: "Atakum.jpg" (Atatürk Bulvarı üst geçidi, 3 Haziran 2022), "Atakum İnci Beach (1).jpg" (SAMSUNSPOR yazısı, 3 Haziran 2022), "Samsun Feb 2020 10 58 01 553000.jpeg" (yürüyüş yolu), "Samsun Tramway.jpg", "Yenimahalle Street in Atakum.jpg" (2019).
- Fotoğraftan gelen: taş duvar, çift kollu lambalar, bank ve kova, SAMSUNSPOR yazısı, bulvar refüjü, palmiyeler, parke bina önleri, sıva ve süs renkleri, 4-6 kat aralığı.
- Tahmin kalan: tek tek binaların katı, cephesi, balkonu, bacası ve çatı katı; lamba, bank ve ağaç aralıkları; duvarın fotoğrafı olmayan bölümleri; park etmiş araçlar.

## Fotoğraftan işlenen binalar (31 Aralık 2026)
- `veri/cephe.json`: Elina by Dedeman (eski Janti Boutique, 2023'te yenilendi), Diyarbakır Ocakbaşı ve çevresindeki sekiz bina. Otel sitelerindeki dış cephe fotoğraflarına yalnız bakıldı; fotoğraf dosyaları oyunda yok. Kat, renk ve biçim fotoğraftan, metre ölçüleri göz kararı.
- Çobanlı İskelesi: yeri OSM 942831445; şemsiye, direk ve korkuluk Ağustos 2026 haber fotoğrafına göre, sayıları yaklaşık.
- Temsilî olanlar: apartman giriş kapısının yeri, çatıdaki güneş enerjisi ve çanak antenler, tente ve masalar, vitrin içleri. İşletme adı, türü ve yeri gerçek veridir.
- Camiler: taban izi ve adı gerçek; kubbe, minare ve son cemaat yeri klasik plana göre temsilî.
- Kafe masa takımı ve klima dış ünitesi: Poly Haven, CC0 (`outdoor_table_chair_set_01`, `exterior_aircon_unit`), `arac/varlik.mjs` ile sadeleştirildi. Yerleri temsilî.
- Ön bahçe duvarı, çit ve bina çevresindeki parke: yol ile bina arasında gerçekten boşluk olan yerlere kurallarla kurulur; hangi binada olduğu doğrulanmadı.
- İncelenen projeler: streets.gl (MIT), osm2streets (Apache-2.0), threejs-game-skills (MIT), awesome-gamedev-agent-skills (Apache-2.0). Kodları kopyalanmadı; yöntemlerinden yararlanıldı.
- Yaya üst geçitleri: yeri, boyu ve haritada bulunan merdivenleri OSM (ODbL). Tabla yüksekliği (yol üstü 5,4 m, tramvay üstü 6 m), genişlik ve korkuluk biçimi tahmin; haritada merdiveni olmayan uçlardaki merdivenler temsilî. Üstlerine yürüyerek çıkılamaz.

## İlçe fabrikası
- `ilce/<ilçe>.json`: ilçenin sınırı, renkleri ve kuralları. `npm run fabrika -- <ilçe>` haritayı üretir, denetler, oyunu derler; `--indir` OSM verisini yeniler, `--test` oyun testlerini de yapar.
- `veri/rapor/<ilçe>.json`: son kontrolün sonucu ve sorunlu yerler. Atakum'un doğu sınırı şimdilik düz bir boylam çizgisidir (36,302), resmî ilçe sınırı değildir.

## Vitrin içleri ve kaplamalar
- Dükkân içleri: Poly Haven 360° fotoğrafları, CC0 (`oda_0`, `oda_1`, `oda_2`, `oda_5`: `comfy_cafe`, `decor_shop`, `phone_shop` ve bir bekleme salonu). Kuaför, lokanta, market, giyim, eczane ve pastane içi (`oda_3`, `oda_4`, `oda_6`-`oda_9`) `arac/oda.html` ile modellendi. Camdaki logolu bandın ve tentenin yeri de temsilîdir. Temsilîdir: o işletmenin gerçek içi değildir, türüne göre seçilir.
- Bina kaplamaları 2048 piksel, `arac/yuzey.html` ile üretilir. Otopark çizgilerinin düzeni temsilî, otoparkın yeri OSM'dendir.

## Refüj, palmiye ve zemin
- Palmiye türü (yelpaze yapraklı Washingtonia) ve boyu Atatürk Bulvarı ile Samsun parklarının fotoğraflarından; model bu projede yapıldı. Tek tek yerleri yaklaşık.
- Refüj çiti ve bordürü: biçimi Commons "Atakum.jpg" fotoğrafından. Bulvar boyunca nerelerde devam ettiği doğrulanmadı; ana yol ile yan yol arasındaki refüjlere kuralla konur, palmiyeli bölümde fotoğrafta görülmediği için yoktur.
- Kaplamalar: palmiye kabuğu `palm_tree_bark` ve otlu çakıl `grass_path_2` (Poly Haven, CC0), çim `Grass004` (ambientCG, CC0). Boş arsadaki ot ve çakıl temsilîdir.

## İnternetten okunan güncel cepheler (1 Ocak 2027)
- `dukkan-cephe.json`: 23 işletme adının tabela, yazı, doğrama ve tente rengi. Kaynak, işletmenin kendi sitesindeki dış cephe fotoğrafı (Burger King için Commons); her kaydın `kaynak` alanında yazar. Fotoğraflara yalnız bakıldı, oyunda yoktur. Çekim tarihleri sitelerde yazmıyor. Renkler göz kararıdır.
- `cephe/atakum.json`: Hak-iş Oyuncak, Niva Otel, Venn, Wossa, Taşocak Sahil ve Sundent binaları aynı fotoğraflardan işlendi; kat sayılabildiyse yazıldı, metre ölçüleri tahmindir.
- Market camındaki ikişerli haftalık broşürler: Commons, "Esenyurttaki bir A101 şubesinin gece görünümü.jpg", 4 Ekim 2026. Broşürlerin içi simgeseldir; öteki marketlere de uygulanması varsayımdır.
- Camla kapatılmış balkonlar: Panoramax sokak fotoğrafları (MetehanOzyurek, CC BY-SA 4.0, Temmuz-Eylül 2025). Hangi balkonun kapalı olduğu ve oran (0,45) temsilîdir.
- Panoramax'ta bulunan fotoğraflar Atakum'un çarşı caddelerini kapsamıyor (çevre yolu ve doğu sınırı); KartaView sorgusu yanıt vermedi.

## İç mekânlar: ofis, otel lobisi, spor salonu, banka (oda_10–oda_13)
- Dördü de `arac/oda.html` içinde kodla modellendi; dışarıdan görsel alınmadı.
- İç mekân, işletmenin **adına ve türüne** göre seçilir. O işletmenin gerçek içi değildir, temsilidir (doğrulanmadı).
- Adından ne iş yaptığı anlaşılmayan işletmelere ofis konur (varsayım).

## Gökyüzü, zemin, yeni cepheler ve simge yapılar (1 Ocak 2027)
- Gökyüzü ve ortam ışığı: `kloofendal_48d_partly_cloudy_puresky`, Poly Haven, CC0. Samsun'da çekilmedi; güneşin yönü ve yüksekliği oyuna göre ayarlandı.
- Kum: `playground_sand`, Poly Haven, CC0 (`dense_sand` yerine; ayak izli, kuru plaj kumuna daha yakın).
- Tuğla, ahşap kaplama ve mozaik cepheler `arac/yuzey.html` içinde çizildi. Hangi binanın hangi cepheyi aldığı temsilîdir.
- `simge/atakum.json`: Mustafa Demir Şehir Kütüphanesi, CityMall AVM, Medical Park Samsun Hastanesi. Taban izi OpenStreetMap'ten. Katlar ve renkler haber fotoğraflarına (gazetevatan.com, gazetebirlik.com, habergazetesi.com.tr, halktv.com.tr, medikalakademi.com.tr) bakılarak girildi; fotoğraflar oyunda yoktur. Kütüphanenin 30 m'si dışında yükseklikler göz kararıdır.
- Kütüphane yazısının cephedeki yeri ve Medical Park'ın ön cephesinin yönü doğrulanmadı. CityMall'un bugün açık olup olmadığı doğrulanmadı; cephesindeki mağaza adları okunamadığı için yazılmadı.
- Ondokuz Mayıs Üniversitesi hastanesi yapılmadı: bina izi OpenStreetMap'te yok, Microsoft izi kuleleri ayırmıyor.
- Sokaktaki yaya sayısı (130) ve yürüdükleri yerler temsilîdir.

## Çobanlı İskelesi

- Gövde ve uç tabla OpenStreetMap 942831445'ten. OSM'de olmayan yan platformun, yelkenlerin ve kafenin yeri Esri uydu görüntüsüne bakılarak okundu (16.07.2025, 0,34 m; görüntü oyuna konmadı).
- Korkuluk, lamba, şemsiye, yelken, kafe, ay-yıldız takı, siyah çerçeve, bayrak dairesi ve SAMSUN harflerinin görünümü kullanıcının verdiği sekiz fotoğrafa bakılarak modellendi. Yalnız harf fotoğrafının tarihi yazılı (1 Kasım 2022). Fotoğraflar oyuna ve depoya konmadı.
- Tahmin: tabla (1,2 m), direk, yelken ve kafe yükseklikleri; lamba ve şemsiye aralığı; masa sayısı; harflerin meydandaki tam yeri ve boyu; kafenin yelken altında kalan batı kenarı; meydana inen 7 m'lik rampa; yan platformdaki alçak zeminin kotu.
- Şemsiyeler mevsimlik olabilir: fotoğrafların bir kısmında yok. Kafe ve harflerin bugün yerinde olduğu doğrulanmadı.
- Fotoğraflar aynı günden değil: tak, şemsiye ve balıkçılar ayrı karelerden birleştirildi. Balıkçıların sayısı ve yeri temsilîdir. Bir karede gövdenin ortasında görünen beyaz çerçeve konmadı.

## İskelenin doğusundaki plaj

- Kafenin, teras tentelerinin ve kıyının yeri uydudan okundu (29.05.2025, 0,34 m). O kare sezon dışı: şemsiyeler görünmüyor.
- Hasır şemsiye, şezlong, koyu çatı, bej tente, zakkum ve kaya dolgu kullanıcının verdiği hava fotoğrafından (tarihi bilinmiyor). Kafenin adı okunmadığı için yazılmadı.
- Tahmin: şemsiye sayısı ve aralığı, alanın doğu ve batı sınırı, bütün yükseklikler, kayaların tek tek yeri.

## Adnan Menderes Bulvarı, 9. Sokak ile iskele meydanı arası

- Yol kesiti, palmiyeler, pergola, ekran, taksi durağı, levhalar ve on binanın cephesi kullanıcının kaydettiği sokak görünümü yürüyüşüne bakılarak yapıldı (Google Street View, Eylül 2025 ve Temmuz 2026 çekimleri). Görüntüler oyuna ve depoya konmadı.
- Yol ve bisiklet yolunun hattı OpenStreetMap'ten (1077746509, 333770792). Bina izleri harita verisinden.
- Gözle okundu, ölçülmedi: şerit genişlikleri, palmiye ve lamba aralığı, pergola ile ekranın boyu, kat yükseklikleri, cephe bölmeleri. Ekran, taksi durağı ve martının yeri iki kareden kesiştirildi; martı, park cebindeki araçlarla çakışmaması için 2,6 m denize kaydırıldı.
- Temsilî: park eden araçlar, çalıların tek tek yeri, çimin aşınmış yerleri, binaların yan ve arka cepheleri, dükkânların iç düzeni.
- Pergola afişindeki kulüp arması ve siyasetçi adı, ekrandaki reklam ve reklam panosunun içeriği konmadı.
- Kamera direği, kırmızı bariyerler, baz istasyonu, yeşil büfe, çamlar ve park ağaçları aynı kayda bakılarak kondu; yerleri gözle. Yapılmadı: deniz tarafındaki şantiye perdesi (geçici olabilir).

## Adnan Menderes Bulvarı, iskele meydanından 3002. Sokak ağzına (2 Ocak 2027)
Google Street View (Temmuz 2026) karelerine bakılarak elle modellendi; karşılaştırma kareleri yalnız yerel çalışma klasöründedir, oyuna ya da depoya konmadı. Yerler pikselden hesaplandı: yakında yaklaşık 1 m, 25 m ötesinde birkaç metre belirsiz. Kemerli binanın boyu ve derinliği, lokanta salonlarının derinliği ve iç düzeni tahmindir. Gerçekte inşaat halindeki kemerli yapının çevresi bitmiş döşeme olarak çizildi. İşletme adları hafif değiştirildi (Kasımın Yeri, Granada, Hat's, alanım akademi).
