/**
 * Kategori sayfalarının giriş metni, meta açıklaması ve SSS içeriği.
 * Metinler kategorideki gerçek ürünleri anlatır; kategoriye ürün eklenip
 * çıkarıldıkça buradaki örnek ürün adları da güncel tutulmalıdır.
 */
export interface CategorySeo {
  metaDesc: string;
  introTitle: string;
  sections: { title?: string; paragraphs: string[] }[];
  faqs: { q: string; a: string }[];
}

const RETURN_FAQ = {
  q: "İade ve değişim koşulları nelerdir?",
  a: "Ürünü teslim aldığınız tarihten itibaren 14 gün içinde hiçbir gerekçe göstermeden cayma hakkınızı kullanabilirsiniz. Ürünü inceleyip denemeniz iade hakkınızı ortadan kaldırmaz; iade kargo bedeli bize aittir.",
};

const SHIPPING_FAQ = {
  q: "Kargo ücreti ve teslim süresi nedir?",
  a: "Tüm siparişlerde kargo ücretsizdir. Ürünler ödeme onayından sonra 1-3 iş günü içinde korumalı koliyle kargoya verilir; İstanbul içi 1-3, diğer iller 2-5 iş gününde teslim edilir.",
};

export const CATEGORY_SEO: Record<string, CategorySeo> = {
  "yapay-agac": {
    metaDesc:
      "Doğal gövdeli yapay zeytin ağacı, ficus benjamin, starliçe, monstera, palmiye, bambu ve bonsai. Saksılı, bakım istemeyen yapay ağaçlar; ücretsiz kargo.",
    introTitle: "Yapay Ağaç Modelleri: Salon, Ofis ve Mağaza İçin Bakımsız Yeşillik",
    sections: [
      {
        paragraphs: [
          "Yapay ağaç koleksiyonumuz; zeytin, ficus benjamin, söğüt, bambu, araokarya, starliçe (strelitzia ve heliconia), monstera, areka ve sikas palmiye ile kıvrımlı gövdeli çam bonsai modellerinden oluşur. Modellerin önemli bir kısmında doğal ağaç ya da gerçek bambu gövde kullanılır; yapraklar ise canlı bitkiye yakın renk ve damar dokusuyla hazırlanır. Ağaçların çoğu görseldeki saksısı ve taban dolgusuyla, yerine konduğu anda kullanıma hazır olarak gönderilir.",
          "Yapay ağaç; ışık almayan köşeler, klimalı ofisler, sık seyahat edilen evler ve sulama-budama yapacak personeli olmayan işletmeler için en pratik çözümdür. Güneş, su veya gübre istemez, yaprak dökmez, böcek yapmaz ve alerjen polen üretmez. Bu yüzden salon ve antrelerin yanında otel lobileri, klinik bekleme alanları, restoran girişleri ve mağaza vitrinlerinde de yıl boyu aynı görünümü korur.",
        ],
      },
      {
        title: "Mekana Göre Doğru Boy ve Model Seçimi",
        paragraphs: [
          "Standart 260-280 cm tavan yüksekliğindeki ev ve ofislerde 150-185 cm arasındaki ağaçlar en dengeli görüntüyü verir. Tavanı yüksek lobi, mağaza ve restoranlarda 180 cm ve üzeri modeller ya da yan yana konumlanan iki farklı boy tercih edilebilir. Konsol yanı, TV ünitesi kenarı veya dar koridorlar için 110-145 cm bonsai ve sikas modelleri yer kaplamadan yeşil bir odak oluşturur.",
          "Modern ve minimal mekanlarda ince yapraklı starliçe, monstera ve heliconia; klasik ve sıcak dekorasyonlarda zeytin, ficus benjamin ve söğüt; Japon esintili ve sade ofislerde ise kıvrımlı gövdeli çam ve ardıç bonsai öne çıkar. Ağacın boyunu ve saksı rengini, bulunduğu duvarın ve zeminin tonuna göre seçmek bütünlüklü bir görünüm sağlar.",
        ],
      },
      {
        title: "Kullanım ve Temizlik",
        paragraphs: [
          "Kargoda zarar görmemesi için toplanarak paketlenen dallar, kutudan çıkardıktan sonra elle açılıp şekillendirilir. Yapraklarda zamanla biriken toz, ayda bir hafif nemli mikrofiber bezle ya da fönün soğuk havasıyla temizlenir. Ürünler iç mekan kullanımı içindir; doğrudan güneş ve yağmur alan dış alanlarda renk açılması görülebilir.",
        ],
      },
    ],
    faqs: [
      {
        q: "Yapay ağaçların gövdesi gerçek ahşap mı?",
        a: "Ürün adında “doğal gövdeli” veya “doğal ahşap gövdeli” yazan modellerde gövde doğal ağaçtır; bambu modellerinde gerçek bambu kamışı kullanılır. Diğer modellerde gövde, doğal görünümlü dayanıklı malzemedendir; ürün sayfasında belirtilir.",
      },
      {
        q: "Mekanım için hangi boy yapay ağacı seçmeliyim?",
        a: "260-280 cm tavan yüksekliği için 150-185 cm modeller dengeli görünür. Dar köşe ve konsol yanları için 110-145 cm, yüksek tavanlı lobi ve mağazalar için 180 cm ve üzeri modelleri öneririz. Emin olamazsanız mekanın fotoğrafını WhatsApp'tan gönderin, birlikte seçelim.",
      },
      {
        q: "Yapay ağaçların temizliği ve bakımı nasıl yapılır?",
        a: "Sulama, ilaçlama veya gübre gerekmez. Yapraklardaki tozu ayda bir hafif nemli mikrofiber bezle ya da fönün soğuk havasıyla almanız yeterlidir.",
      },
      {
        q: "Ürünler görseldeki saksısıyla birlikte mi gönderiliyor?",
        a: "Ürün adında saksı belirtilen modeller görseldeki saksısı ve taban dolgusuyla birlikte gönderilir. Saksısız ağaçlar ayrı bir kategoride listelenir.",
      },
      {
        q: "Otel, ofis ve kafe projeleri için kurumsal fatura kesiliyor mu?",
        a: "Evet, bireysel veya kurumsal e-fatura düzenlenir. Çok adetli proje alımları için WhatsApp hattımızdan teklif alabilirsiniz.",
      },
      SHIPPING_FAQ,
    ],
  },

  "yapay-cicek": {
    metaDesc:
      "Islak dokulu yapay lale, tek dal orkide, bahar dalı (sakura), salkım (wisteria), lavanta ve dekoratif yapay çiçek demetleri. Solmayan çiçekler, ücretsiz kargo.",
    introTitle: "Yapay Çiçek Dalları, Demetleri ve Saksılı Çiçekler",
    sections: [
      {
        paragraphs: [
          "Yapay çiçek kategorimizde vazoya, uzun cam şişelere ve masa aranjmanlarına uygun dal ve demet çiçekler bulunur: gerçek dokulu (ıslak dokulu) beyaz lale ve 8'li lale buketi; beyaz, sarı, turuncu, gri ve pembe tek dal orkide; beyaz, kırmızı, lila ve pembe bahar dalı (kiraz çiçeği / sakura); beyaz, kırmızı ve mor sarkık salkım (wisteria) dalları; lavanta demeti ve kırmızı-turuncu tonlarda dekoratif çiçek demetleri. Bunların yanında kütük saksılı ve saksılı küçük çiçekli bitkiler de yer alır.",
          "Yapay çiçekler solmaz, su istemez ve polen yaymaz. Bu nedenle mutfak tezgahı, yemek masası, banyo ve antre gibi canlı çiçeğin kısa ömürlü olduğu alanlarda; ayrıca kafe masaları, resepsiyon bankoları, otel odaları ve mağaza vitrinlerinde aylarca aynı tazelikte görünür.",
        ],
      },
      {
        title: "Aranjman İpuçları",
        paragraphs: [
          "Tek dal orkide ve lale, ince boyunlu vazolarda sade ve şık durur; aynı renkten 3-5 dalı bir arada kullanmak daha dolgun bir görünüm sağlar. Bahar dalları ve salkımlar uzun silindir vazolarda yüksekliği ile öne çıkar; dallar içindeki tel sayesinde istediğiniz açıyla şekillendirilebilir. Renkli çiçek demetlerini yeşil yaprak demetleriyle birlikte kullanmak, aranjmana doğal bir derinlik katar.",
          "Daha büyük, ağaç formunda çiçekli modeller (sakura ağacı, begonvil, wisteria ağacı) Yapay Ağaçlar kategorisinde; vitrin ve organizasyonlar için 165-180 cm dev ayaklı çiçekler ise Dev Çiçekler kategorisinde listelenir.",
        ],
      },
    ],
    faqs: [
      {
        q: "Islak dokulu (gerçek dokulu) lale nedir?",
        a: "Yaprak ve taç yaprakları, dokunulduğunda canlı çiçeğe benzer yumuşak ve hafif nemli his veren özel kaplamalı malzemeden üretilen yapay laledir. Yakından bakıldığında da gerçeğe çok yakın görünür.",
      },
      {
        q: "Yapay çiçekler solar ya da renk atar mı?",
        a: "İç mekanda, doğrudan güneş almayan yerlerde uzun süre rengini korur. Sürekli doğrudan güneş alan cam kenarlarında zamanla hafif renk açılması görülebilir.",
      },
      {
        q: "Çiçekler vazoyla birlikte mi geliyor?",
        a: "Dal ve demet çiçekler vazosuz gönderilir. Ürün adında saksı belirtilen modeller saksısıyla birlikte gelir.",
      },
      {
        q: "Dalları şekillendirebilir miyim?",
        a: "Evet. Bahar dalı, salkım ve demetlerin içinde esnek tel bulunur; dalları istediğiniz açıyla bükerek aranjmanınıza göre şekillendirebilirsiniz.",
      },
      SHIPPING_FAQ,
    ],
  },

  "dev-cicekler": {
    metaDesc:
      "165-180 cm dev ayaklı dekoratif şakayık, lotus, gül-kamelya, manolya ve gelincik çiçekleri. Vitrin, düğün, organizasyon ve sahne dekoru için; ücretsiz kargo.",
    introTitle: "Dev Ayaklı Dekoratif Çiçekler: Vitrin ve Organizasyon İçin",
    sections: [
      {
        paragraphs: [
          "Dev çiçek koleksiyonumuz, 165-180 cm boyunda, kendi ayağı üzerinde duran büyük dekoratif çiçeklerden oluşur: pudra pembe katmanlı şakayık (peony), altın uçlu krem-beyaz şakayık ve lotus, bordo-mürdüm lotus ve şakayık, mercan ve gül kurusu lotus, somon-pembe gül ve kamelya, pembe göbekli krem manolya ve altın damarlı kırmızı gelincik modelleri.",
          "Bu çiçekler bir mekanda tek başına güçlü bir odak noktası oluşturur. Mağaza ve butik vitrinleri, düğün-nişan sahneleri, kına ve doğum günü organizasyonları, otel lobileri, güzellik salonları, fotoğraf stüdyoları ve etkinlik girişleri en çok kullanıldığı alanlardır.",
        ],
      },
      {
        title: "Kurulum ve Yerleşim",
        paragraphs: [
          "Her çiçeğin altında dengeli bir taban kaidesi bulunur; duvara sabitlemeden düz zeminde ayakta durur. Kıvrımlı gövde sayesinde çiçek başının bakış yönü hafifçe ayarlanabilir. Vitrinlerde farklı boylardaki 2-3 çiçeği üçgen düzende yerleştirmek, organizasyonlarda ise sahne veya karşılama alanının iki yanına simetrik konumlandırmak en etkili görünümü verir.",
          "Organizasyon firmaları için dev çiçekler tekrar tekrar kullanılabilen bir dekor yatırımıdır; taşıma sırasında çiçek başını korumak için ürünü geldiği koliyle saklamanızı öneririz.",
        ],
      },
    ],
    faqs: [
      {
        q: "Dev ayaklı çiçekler kendi başına ayakta durabiliyor mu?",
        a: "Evet, her ürünün altında dengeli bir taban kaidesi bulunur; duvara sabitlemeye gerek kalmadan düz zeminde durur.",
      },
      {
        q: "Çiçeğin yönü ve duruşu ayarlanabilir mi?",
        a: "Kıvrımlı gövde yapısı sayesinde çiçek başının bakış açısını ve duruşunu mekanınıza göre hafifçe yönlendirebilirsiniz.",
      },
      {
        q: "Organizasyon ve vitrin için toplu sipariş verebilir miyiz?",
        a: "Evet, organizasyon ve vitrin firmaları için çok adetli alımlarda kurumsal faturalı satış ve toplu alım teklifi sunuyoruz. WhatsApp hattımızdan bilgi alabilirsiniz.",
      },
      SHIPPING_FAQ,
    ],
  },

  saksi: {
    metaDesc:
      "Yapay ağaç ve büyük bitkiler için 26 model dekoratif saksı: konik, küre, kademeli, oval, kare ve metal şeritli; beyaz, siyah, antrasit, terracotta.",
    introTitle: "Dekoratif Saksı Modelleri",
    sections: [
      {
        paragraphs: [
          "Saksılar kategorisinde, yapay ağaç ve büyük yapay bitkilerin altında kullanılmak üzere 26 farklı dekoratif saksı modeli bulunur. Klasik konik, hasır desenli, bombeli yuvarlak, ince çizgili kademeli, dilimli kademeli, uzun dilimli, dalgalı uzun, oval yatay ve dikey çizgili, küre çizgili ve küre beton, kare uzun ve kare alçak, eğik ağızlı, kadeh formlu, elmas desenli, halkalı ve vazo formlu modellerin yanı sıra altın veya gümüş şeritli metal kenarlı saksılar da yer alır.",
          "Modellerin çoğu birden fazla renkte sunulur: beyaz, siyah, antrasit, gri, açık gri, krem, bej, vizon, kahve ve kiremit (terracotta). Renk seçeneklerini ürün sayfasındaki varyant seçiminden görebilirsiniz.",
        ],
      },
      {
        title: "Saksı Seçerken Nelere Dikkat Edilmeli?",
        paragraphs: [
          "Saksı yüksekliği, ağacın toplam boyunun yaklaşık beşte biri ile üçte biri arasında olduğunda en dengeli görünüm elde edilir. Örneğin 180 cm bir ağaç için 35-60 cm yüksekliğinde bir saksı uygundur. Uzun ve dar saksılar (uzun dilimli, dalgalı uzun, kare uzun) ince gövdeli ağaçlarla; geniş kase, küre ve kare alçak saksılar ise yayvan yapraklı bitki ve bonsai modelleriyle uyum sağlar.",
          "Minimal ve modern mekanlarda düz yüzeyli beyaz, siyah ve antrasit saksılar; sıcak ve doğal dekorasyonlarda terracotta, bej ve hasır desenli modeller; otel ve butik gibi şık alanlarda ise metal şeritli ve elmas desenli saksılar öne çıkar. Mevcut yapay ağacınızın saksısını değiştirmek isterseniz, ağacın mevcut saksı ölçüsünü bize iletin; uygun modeli birlikte belirleyelim.",
        ],
      },
    ],
    faqs: [
      {
        q: "Saksıların içine bitki dahil mi?",
        a: "Hayır, bu kategorideki ürünler boş dekoratif saksıdır. Saksısıyla birlikte gelen bitki ve ağaçlar Yapay Ağaçlar ve Yeşil Bitkiler kategorilerinde listelenir.",
      },
      {
        q: "Saksı ölçülerini nereden öğrenebilirim?",
        a: "Ölçüler ürün sayfasında yer alır; belirtilmeyen modeller için WhatsApp hattımızdan yükseklik ve ağız çapı bilgisini hemen iletiyoruz.",
      },
      {
        q: "Mevcut yapay ağacım için hangi saksıyı seçmeliyim?",
        a: "Saksı yüksekliğinin ağaç boyunun yaklaşık beşte biri ile üçte biri arasında olması dengeli görünür. Ağacınızın fotoğrafını ve mevcut saksı ölçüsünü gönderirseniz size uygun modeli öneririz.",
      },
      {
        q: "Saksılar dış mekanda kullanılabilir mi?",
        a: "Saksılar iç mekan dekorasyonu için tasarlanmıştır. Kapalı balkon ve kış bahçesi gibi doğrudan yağmur almayan alanlarda da kullanılabilir.",
      },
      RETURN_FAQ,
    ],
  },

  "yesil-bitkiler": {
    metaDesc:
      "Yapay yaprak demetleri, eğrelti otu, kalatea, muz yaprağı, sarmaşık dalları, kütük saksılı mini bitkiler ve şimşir duvar paneli. Ücretsiz kargo.",
    introTitle: "Yapay Yeşil Bitkiler, Yaprak Demetleri ve Mini Saksılı Bitkiler",
    sections: [
      {
        paragraphs: [
          "Yeşil bitkiler kategorisi, aranjmanlara hacim katan yaprak demetleri ve masa üstüne uygun küçük saksılı bitkilerden oluşur. Alacalı, benekli ve yoğun yeşil yaprak demetleri; eğrelti otu (füjer) demetleri; çizgili ve desenli kalatea (calathea) yaprakları; tropikal muz, alokasya, areka ve palmiye yaprağı dalları; sarkık sarmaşık dalları ile çim ve saz demetleri bu grupta yer alır.",
          "Doğal kütük saksılı dracaena, kroton, sikas, eğrelti otu ve mini mandalina modelleri; kompakt saksılı bambu ve sarkık sarmaşık bitkisi ise raf, çalışma masası, mutfak ve banyo gibi küçük alanlara yeşil bir dokunuş getirir. Dekoratif şimşir ve çim duvar paneli (40x60 cm) ile duvarlarda ve bölme panolarında yeşil yüzeyler oluşturabilirsiniz.",
        ],
      },
      {
        title: "Nasıl Kullanılır?",
        paragraphs: [
          "Yaprak demetleri tek başına cam vazolarda sade bir yeşillik sunar ya da çiçek demetlerinin arkasına yerleştirilerek aranjmanı doldurur. Uzun tropikal yapraklar (muz, palmiye, areka) yüksek yer vazolarında; eğrelti otu ve kalatea demetleri orta boy vazo ve sepetlerde iyi durur. Sarmaşık dalları kitaplık, raf kenarı ve askılı saksılarda sarkıtılarak kullanılır.",
        ],
      },
    ],
    faqs: [
      {
        q: "Yaprak demetleri vazoyla mı geliyor?",
        a: "Hayır, yaprak ve dal demetleri vazosuz gönderilir. Ürün adında saksı veya kütük saksı belirtilen modeller saksısıyla birlikte gelir.",
      },
      {
        q: "Şimşir duvar paneli nasıl monte edilir?",
        a: "40x60 cm paneller kenarlarındaki geçmeli bağlantılarla birleştirilir; vida, kablo bağı veya dekoratif çivi ile duvara, ahşap ya da tel bölmelere sabitlenebilir.",
      },
      {
        q: "Yeşil yapay bitkiler güneşte solar mı?",
        a: "İç mekanda uzun süre rengini korur. Doğrudan ve sürekli güneş alan yerlerde zamanla renk açılması olabilir; UV dayanımlı olarak belirtilen modeller bu konuda daha dayanıklıdır.",
      },
      SHIPPING_FAQ,
    ],
  },

  "kaktus-sukulent": {
    metaDesc:
      "Yapay sütun kaktüs, top kaktüs, opuntia, agav ve echeveria sukulent modelleri. Saksılı, gerçek dokulu ve bakım istemeyen kaktüsler; ücretsiz kargo.",
    introTitle: "Yapay Kaktüs ve Sukulent Modelleri",
    sections: [
      {
        paragraphs: [
          "Kaktüs ve sukulent kategorisinde; siyah saksıda uzun boy sütun (cereus) kaktüs, kollu kaktüs, yuvarlak top (echinocactus) kaktüs, çok gövdeli ve doğal görünümlü saksılı kaktüsler, kulaklı opuntia kaktüs, gerçek dokulu agav (agave) bitkisi ve rozeti ile echeveria sukulent modelleri bulunur. Saksısız kaktüs gövdeleri ve sukulent dalları ise kendi saksınızda ya da teraryum aranjmanlarında kullanılmak içindir.",
          "Kaktüs ve sukulentler, modern-minimal, bohem ve Akdeniz tarzı dekorasyonların vazgeçilmezidir. Canlı kaktüslerin aksine fazla sulama, yetersiz ışık veya soğuk nedeniyle çürümez; dikenli yapıları olmadığı için çocuklu ve evcil hayvanlı evlerde de rahatça kullanılır.",
        ],
      },
      {
        title: "Kullanım Önerileri",
        paragraphs: [
          "Uzun boy sütun kaktüsler salon köşelerinde, ofis girişlerinde ve mağaza vitrinlerinde dikey bir vurgu oluşturur. Top kaktüs ve agav modelleri sehpa ve konsol üzerinde; echeveria ve küçük sukulentler ise çalışma masası, raf ve pencere önlerinde kullanılabilir. Farklı boydaki kaktüsleri aynı tonlu saksılarda gruplamak bütünlüklü bir görünüm verir.",
        ],
      },
    ],
    faqs: [
      {
        q: "Yapay kaktüslerin dikeni batar mı?",
        a: "Hayır. Dikenler görsel amaçlı ve yumuşak dokuludur; çocuklu ve evcil hayvanlı evlerde güvenle kullanılabilir.",
      },
      {
        q: "Kaktüsler saksısıyla mı geliyor?",
        a: "Ürün adında saksı belirtilen modeller saksısıyla gelir. “Gövde”, “dal” ve “rozet” olarak listelenen ürünler saksısızdır.",
      },
      {
        q: "Güneş alan cam kenarına koyabilir miyim?",
        a: "Koyabilirsiniz; ancak sürekli doğrudan güneş alan yerlerde zamanla hafif renk açılması görülebilir.",
      },
      SHIPPING_FAQ,
    ],
  },

  "saksisiz-agac": {
    metaDesc:
      "Kendi saksınızla kullanabileceğiniz saksısız yapay ağaçlar: söğüt, fuşya çiçekli, bahar dalı ve yeşil yapraklı modeller. Ücretsiz kargo.",
    introTitle: "Saksısız Yapay Ağaçlar: Kendi Saksınızla Kullanın",
    sections: [
      {
        paragraphs: [
          "Saksısız yapay ağaçlar, dekorasyonunuza uygun saksıyı kendiniz seçmek istediğinizde ya da elinizdeki bir saksıyı değerlendirmek istediğinizde idealdir. Bu kategoride ahşap tabanlı sarkık yapraklı söğüt, tek ve çift gövdeli fuşya çiçekli ağaçlar, iki katlı fuşya çiçekli model, kırmızı ve pembe bahar dalı ağaçları, kıvrık gövdeli yeşil ağaç ve kırmızı meyveli yeşil ağaç modelleri yer alır.",
          "Saksılı modellere göre daha ekonomik olan bu ağaçlar, aynı zamanda mevcut bir yapay ağacın görünümünü yenilemek, mekandaki diğer saksılarla aynı seriyi yakalamak veya peyzaj tasarımlarında büyük ortak saksılara birden fazla ağaç yerleştirmek için tercih edilir.",
        ],
      },
      {
        title: "Saksıya Yerleştirme",
        paragraphs: [
          "Ağacı saksının ortasına yerleştirdikten sonra boşluğu kum, alçı, köpük blok veya ağır dolgu malzemesiyle sabitleyebilirsiniz. Üst yüzeyi dekoratif çakıl taşı, dolomit taşı veya yapay yosunla kapatmak doğal ve bitmiş bir görünüm sağlar. Ağaç boyunun yaklaşık beşte biri ile üçte biri yükseklikteki saksılar dengeli durur; uygun modelleri Saksılar kategorisinde bulabilirsiniz.",
        ],
      },
    ],
    faqs: [
      {
        q: "Saksısız ağaç nasıl ayakta duruyor?",
        a: "Ağaçlar gövde altında taban veya sabitleme ayağıyla gönderilir; kalıcı kullanım için bir saksıya yerleştirip kum ya da ağır dolgu malzemesiyle sabitlemenizi öneririz.",
      },
      {
        q: "Bu ağaçlara uygun saksıyı nereden bulabilirim?",
        a: "Saksılar kategorimizde 26 farklı dekoratif saksı modeli bulunur. Ağacın boyunu iletirseniz size uygun ölçüde saksıyı önerebiliriz.",
      },
      SHIPPING_FAQ,
      RETURN_FAQ,
    ],
  },

  "gelin-taci": {
    metaDesc:
      "El yapımı incili gelin tacı, altın filigranlı hale taç, porselen çiçekli taç ve gelin saç tarağı modelleri. Düğün, nikah ve nişan için; ücretsiz kargo.",
    introTitle: "El Yapımı Gelin Tacı ve Saç Aksesuarları",
    sections: [
      {
        paragraphs: [
          "Gelin tacı koleksiyonumuz; altın filigran ve inci detaylı hale taçlar, altın defne yapraklı ve altın çiçekli incili taçlar, porselen çiçekli altın yapraklı model, beyaz yapraklı çift sıra taç, şeffaf çiçekli ve şeffaf yapraklı el yapımı taçlar ile incili altın çiçekli gelin saç tarağından oluşur.",
          "Hale (halo) formundaki taçlar başın çevresini saran zarif bir çerçeve oluşturur ve topuz ya da açık saçla kullanılabilir. Çift bantlı ve çift sıra modeller daha belirgin bir duruş isteyen gelinler için; saç tarağı ise yarım toplu ve yandan toplanan saç modellerinde sade bir aksesuar olarak tercih edilir.",
        ],
      },
      {
        title: "Seçim İpuçları",
        paragraphs: [
          "Altın tonlu taçlar fildişi ve krem gelinliklerle; beyaz yapraklı ve şeffaf modeller ise saf beyaz gelinliklerle daha uyumlu görünür. Gelinlikte yoğun işleme varsa sade bir taç, sade gelinliklerde ise filigranlı ve incili gösterişli modeller dengeli bir görünüm sağlar. Tacı, kuaför provanızdan önce teslim alacak şekilde sipariş vermenizi öneririz.",
        ],
      },
    ],
    faqs: [
      {
        q: "Gelin taçları el yapımı mı?",
        a: "Ürün adında “el yapımı” yazan modeller el işçiliğiyle hazırlanır. Her ürünün malzeme ve detay bilgisi ürün sayfasında yer alır.",
      },
      {
        q: "Taç saça nasıl sabitlenir?",
        a: "Hale taçlar ve bantlı modeller saç arasından geçirilen tokalarla; saç tarağı ise doğrudan saça takılarak sabitlenir. Kuaförünüz modeli saç tasarımına göre konumlandırabilir.",
      },
      {
        q: "Düğün tarihime yetişir mi?",
        a: "Siparişler 1-3 iş günü içinde kargoya verilir; İstanbul içi 1-3, diğer iller 2-5 iş gününde teslim edilir. Kuaför provasından önce elinizde olması için en az 1-2 hafta önceden sipariş vermenizi öneririz.",
      },
      RETURN_FAQ,
    ],
  },
};
