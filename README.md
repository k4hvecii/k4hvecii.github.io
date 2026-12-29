# k4hveci.info

K4hveci kişisel sitesi. GitHub Pages üzerinde, bağımlılıksız HTML, CSS ve JavaScript.

## Nasıl çalışır

- Profil, sistemler, stack ve aktivite [k4hvecii/k4hvecii](https://github.com/k4hvecii/k4hvecii) reposundaki `data/*.json` dosyalarından okunur. Site kodunda bu bilgiler kopyalanmaz.
- Kupadaki her kahve pikseli son 28 gündeki bir GitHub katkısıdır. Kupa 47 pikselde dolar.
- Repo kartları GitHub API'den gelir. Açıklaması olmayan repolarda README özetlenir.
- Kupa, ikonlar ve başlık fontu `assets/js/pixels.js` içinde çizilir. Yeni bir sistem ikonu için `ICONS` listesine sistemin `id` değeriyle 12x12 çizim ekle.
- Kahve renkleri yalnızca veride kullanılır; geri kalan her şey logonun siyah beyazıdır.

## Yerel çalıştırma

    python -m http.server 8000

## Doğrulama ve görseller

    node scripts/validate.mjs
    python scripts/render-icons.py

CSS veya JS değiştiğinde `index.html` ve `service-worker.js` içindeki sürümü birlikte artır.
