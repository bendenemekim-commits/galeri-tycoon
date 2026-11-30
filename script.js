(function () {
  'use strict';

  var KEY = 'galeriTycoonV1';
  var START_MONEY = 500000;
  var XP_PER_LEVEL = 500;
  var RANKS = ['Çırak', 'Kalfa', 'Usta', 'Galeri Sahibi', 'Tycoon'];

  var CATALOG = [
    { id: 1,  icon: '🚗', brand: 'Vetra',  model: 'Corso',     year: 2016, km: 142000, cond: 'İyi',        base: 420000 },
    { id: 2,  icon: '🚗', brand: 'Aksoy',  model: 'Lider',     year: 2019, km: 87000,  cond: 'Çok İyi',    base: 685000 },
    { id: 3,  icon: '🚙', brand: 'Norden', model: 'X5',        year: 2018, km: 120000, cond: 'İyi',        base: 890000 },
    { id: 4,  icon: '🚗', brand: 'Boran',  model: 'Şahin',     year: 2014, km: 198000, cond: 'Orta',       base: 265000 },
    { id: 5,  icon: '🏎️', brand: 'Zirve',  model: 'GT',        year: 2020, km: 45000,  cond: 'Mükemmel',   base: 1450000 },
    { id: 6,  icon: '🚘', brand: 'Lumen',  model: 'E1',        year: 2022, km: 28000,  cond: 'Mükemmel',   base: 1120000 },
    { id: 7,  icon: '🛻', brand: 'Atlas',  model: 'Pickup',    year: 2017, km: 165000, cond: 'İyi',        base: 610000 },
    { id: 8,  icon: '🚙', brand: 'Demir',  model: 'Kasırga',   year: 2015, km: 175000, cond: 'Orta',       base: 340000 },
    { id: 9,  icon: '🚘', brand: 'Yıldız', model: 'Prestij',   year: 2021, km: 36000,  cond: 'Çok İyi',    base: 1780000 },
    { id: 10, icon: '🚗', brand: 'Kaplan', model: 'Rüzgar',    year: 2013, km: 210000, cond: 'Hasar Kayıtlı', base: 180000 },
    { id: 11, icon: '🚗', brand: 'Vetra',  model: 'Arda',      year: 2020, km: 62000,  cond: 'İyi',        base: 560000 },
    { id: 12, icon: '🚙', brand: 'Norden', model: 'Vento',     year: 2019, km: 94000,  cond: 'Çok İyi',    base: 730000 }
  ];

  var state;
  var tutStep = 0;
  var toastTimer = null;

  var TUT = [
    { i: '🏁', t: 'Galeri Tycoon\'a Hoş Geldin!', p: '500.000 ₺ sermayen ve 3 araçlık küçük bir galerin var. Amacın ucuza alıp kârla satmak.' },
    { i: '🛒', t: 'Araç Pazarı', p: 'Pazardan fiyat, yıl, kilometre ve kondisyona bakarak araç satın al. Paran ve galeri kapasiten yetmelidir.' },
    { i: '🏢', t: 'Galerim', p: 'Aldığın araçlar galerinde durur. Satış butonuyla aracı sat, kârını cebe indir.' },
    { i: '⭐', t: 'Seviye Atla', p: 'Her satış sana deneyim puanı kazandırır. Seviye atladıkça galeri kapasiten artar. İlerlemen otomatik kaydedilir.' }
  ];

  function rnd(a, b) { return a + Math.random() * (b - a); }

  function roll(c) {
    var price = Math.round(c.base * rnd(0.92, 1.08) / 1000) * 1000;
    var sell = Math.round(price * rnd(1.05, 1.18) / 1000) * 1000;
    return { price: price, sell: sell };
  }

  function newState() {
    return {
      money: START_MONEY, xp: 0, sales: 0, profit: 0, seen: false,
      cars: CATALOG.map(function (c) {
        var r = roll(c);
        return { id: c.id, price: r.price, sell: r.sell, paid: 0, owned: false };
      })
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var s = JSON.parse(raw);
        if (s && typeof s.money === 'number' && Array.isArray(s.cars) && s.cars.length === CATALOG.length) {
          return s;
        }
      }
    } catch (e) {}
    return newState();
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  function fmt(n) { return Math.round(n).toLocaleString('tr-TR') + ' ₺'; }
  function fmtKm(n) { return n.toLocaleString('tr-TR') + ' km'; }
  function level() { return Math.floor(state.xp / XP_PER_LEVEL) + 1; }
  function capacity() { return 2 + level(); }
  function ownedCars() { return state.cars.filter(function (c) { return c.owned; }); }
  function info(id) { return CATALOG[id - 1]; }
  function rank() { return RANKS[Math.min(level() - 1, RANKS.length - 1)]; }

  function condClass(c) {
    if (c === 'Mükemmel' || c === 'Çok İyi') return 'b-m';
    if (c === 'İyi') return 'b-i';
    if (c === 'Orta') return 'b-o';
    return 'b-h';
  }

  function toast(msg, isErr) {
    var t = document.getElementById('toast');
    t.textContent = msg;
    t.className = 'toast show' + (isErr ? ' err' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = 'toast'; }, 2400);
  }

  function addXp(n) {
    var before = level();
    state.xp += n;
    if (level() > before) {
      toast('🎉 Seviye ' + level() + '! Kapasite: ' + capacity() + ' araç', false);
    }
  }

  function carCard(s, mode) {
    var c = info(s.id);
    var html = '<div class="card"><div class="car-top"><div class="car-icon">' + c.icon + '</div><div>' +
      '<div class="car-name">' + c.brand + ' ' + c.model + '</div>' +
      '<div class="car-meta">' + c.year + ' • ' + fmtKm(c.km) + '</div>' +
      '<span class="badge ' + condClass(c.cond) + '">' + c.cond + '</span></div></div>';
    if (mode === 'market') {
      html += '<div class="price-row"><span>Fiyat</span><b class="gold-t">' + fmt(s.price) + '</b></div>' +
        '<button class="btn gold" data-action="buy" data-id="' + s.id + '">Satın Al</button>';
    } else {
      var profit = s.sell - s.paid;
      html += '<div class="price-row"><span>Alış fiyatı</span><b>' + fmt(s.paid) + '</b></div>' +
        '<div class="price-row"><span>Satış teklifi</span><b class="gold-t">' + fmt(s.sell) + '</b></div>' +
        '<div class="price-row"><span>Tahmini kâr</span><b class="' + (profit >= 0 ? 'green' : 'red') + '">' +
        (profit >= 0 ? '+' : '') + fmt(profit) + '</b></div>' +
        '<button class="btn gold" data-action="sell" data-id="' + s.id + '">Aracı Sat</button>';
    }
    return html + '</div>';
  }

  function renderHome() {
    var xpIn = state.xp % XP_PER_LEVEL;
    document.getElementById('view-home').innerHTML =
      '<h1>Ana Sayfa</h1><div class="sub">Galeriniz bugün de açık, patron!</div>' +
      '<div class="card hero"><div class="label">Kasadaki Para</div><div class="big">' + fmt(state.money) + '</div>' +
      '<div class="label">Seviye ' + level() + ' • ' + rank() + '</div>' +
      '<div class="bar"><div style="width:' + (xpIn / XP_PER_LEVEL * 100) + '%"></div></div></div>' +
      '<div class="grid">' +
      '<div class="stat"><div class="label">Galeri Kapasitesi</div><div class="val">' + ownedCars().length + ' / ' + capacity() + ' araç</div></div>' +
      '<div class="stat"><div class="label">Seviye</div><div class="val">' + level() + '</div></div>' +
      '<div class="stat"><div class="label">Toplam Satış</div><div class="val">' + state.sales + ' araç</div></div>' +
      '<div class="stat"><div class="label">Toplam Kâr</div><div class="val ' + (state.profit >= 0 ? 'green' : 'red') + '">' + fmt(state.profit) + '</div></div>' +
      '</div>' +
      '<button class="btn gold" data-action="go" data-view="market">🛒 Araç Pazarına Git</button>' +
      '<button class="btn dark" data-action="go" data-view="garage">🏢 Galerime Git</button>';
  }

  function renderMarket() {
    var list = state.cars.filter(function (c) { return !c.owned; });
    var html = '<h1>Araç Pazarı</h1><div class="sub">Bütçene uygun fırsatları yakala. Boş yer: ' +
      Math.max(0, capacity() - ownedCars().length) + '</div>';
    if (!list.length) {
      html += '<div class="empty"><div class="e">🏁</div>Pazarda satılık araç kalmadı.</div>';
    } else {
      list.forEach(function (s) { html += carCard(s, 'market'); });
    }
    document.getElementById('view-market').innerHTML = html;
  }

  function renderGarage() {
    var list = ownedCars();
    var html = '<h1>Galerim</h1><div class="sub">Stok: ' + list.length + ' / ' + capacity() + ' araç</div>';
    if (!list.length) {
      html += '<div class="empty"><div class="e">🏢</div>Galerin boş. Pazardan araç satın al.</div>' +
        '<button class="btn gold" data-action="go" data-view="market">🛒 Araç Pazarına Git</button>';
    } else {
      list.forEach(function (s) { html += carCard(s, 'garage'); });
    }
    document.getElementById('view-garage').innerHTML = html;
  }

  function renderProfile() {
    var xpIn = state.xp % XP_PER_LEVEL;
    document.getElementById('view-profile').innerHTML =
      '<h1>Profil</h1><div class="sub">Rütbe: ' + rank() + '</div>' +
      '<div class="card hero"><div class="label">Oyuncu Seviyesi</div><div class="big">' + level() + '</div>' +
      '<div class="label">Deneyim: ' + xpIn + ' / ' + XP_PER_LEVEL + ' puan</div>' +
      '<div class="bar"><div style="width:' + (xpIn / XP_PER_LEVEL * 100) + '%"></div></div></div>' +
      '<div class="grid">' +
      '<div class="stat"><div class="label">Toplam Deneyim Puanı</div><div class="val gold-t">' + state.xp + '</div></div>' +
      '<div class="stat"><div class="label">Toplam Araç Satışı</div><div class="val">' + state.sales + '</div></div>' +
      '<div class="stat"><div class="label">Toplam Kâr</div><div class="val ' + (state.profit >= 0 ? 'green' : 'red') + '">' + fmt(state.profit) + '</div></div>' +
      '<div class="stat"><div class="label">Galeri Kapasitesi</div><div class="val">' + capacity() + ' araç</div></div>' +
      '</div>' +
      '<button class="btn dark" data-action="tutorial">📖 Rehberi Tekrar Göster</button>' +
      '<button class="btn danger" data-action="reset">🗑️ Oyunu Sıfırla</button>';
  }

  function renderAll() {
    document.getElementById('topMoney').textContent = fmt(state.money);
    renderHome(); renderMarket(); renderGarage(); renderProfile();
  }

  function showView(name) {
    var views = document.querySelectorAll('.view');
    for (var i = 0; i < views.length; i++) {
      views[i].classList.toggle('active', views[i].id === 'view-' + name);
    }
    var btns = document.querySelectorAll('.nav-btn');
    for (var j = 0; j < btns.length; j++) {
      btns[j].classList.toggle('active', btns[j].getAttribute('data-view') === name);
    }
    window.scrollTo(0, 0);
  }

  function getCar(id) {
    for (var i = 0; i < state.cars.length; i++) {
      if (state.cars[i].id === id) return state.cars[i];
    }
    return null;
  }

  function buy(id) {
    var s = getCar(id);
    if (!s || s.owned) { toast('Bu araç zaten galerinde!', true); return; }
    if (ownedCars().length >= capacity()) { toast('Galeri kapasitesi dolu! Önce bir araç sat.', true); return; }
    if (state.money < s.price) { toast('Yetersiz bakiye! Eksik: ' + fmt(s.price - state.money), true); return; }
    state.money -= s.price;
    s.paid = s.price;
    s.owned = true;
    addXp(20);
    save(); renderAll();
    toast('✅ ' + info(id).brand + ' ' + info(id).model + ' satın alındı');
  }

  function sell(id) {
    var s = getCar(id);
    if (!s || !s.owned) { toast('Bu araç galerinde yok.', true); return; }
    var profit = s.sell - s.paid;
    state.money += s.sell;
    state.sales += 1;
    state.profit += profit;
    var name = info(id).brand + ' ' + info(id).model;
    var r = roll(info(id));
    s.owned = false; s.paid = 0; s.price = r.price; s.sell = r.sell;
    addXp(100 + Math.max(0, Math.floor(profit / 1000)));
    save(); renderAll();
    toast('💰 ' + name + ' satıldı! Kâr: ' + fmt(profit));
  }

  function showTutorial() {
    tutStep = 0;
    document.getElementById('modal').classList.remove('hidden');
    renderTut();
  }

  function renderTut() {
    var t = TUT[tutStep];
    document.getElementById('tutIcon').textContent = t.i;
    document.getElementById('tutTitle').textContent = t.t;
    document.getElementById('tutText').textContent = t.p;
    document.getElementById('tutNext').textContent = (tutStep === TUT.length - 1) ? 'Oyuna Başla' : 'İleri';
    var d = '';
    for (var i = 0; i < TUT.length; i++) d += '<i class="' + (i === tutStep ? 'on' : '') + '"></i>';
    document.getElementById('tutDots').innerHTML = d;
  }

  function closeTutorial() {
    document.getElementById('modal').classList.add('hidden');
    state.seen = true;
    save();
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-action]');
    if (!el) return;
    var a = el.getAttribute('data-action');
    var id = parseInt(el.getAttribute('data-id'), 10);
    if (a === 'go') showView(el.getAttribute('data-view'));
    else if (a === 'buy') buy(id);
    else if (a === 'sell') sell(id);
    else if (a === 'tutorial') showTutorial();
    else if (a === 'tnext') {
      if (tutStep < TUT.length - 1) { tutStep++; renderTut(); } else { closeTutorial(); }
    }
    else if (a === 'tskip') closeTutorial();
    else if (a === 'reset') {
      if (window.confirm('Tüm ilerleme silinecek. Emin misin?')) {
        state = newState();
        save(); renderAll(); showView('home'); showTutorial();
        toast('Oyun sıfırlandı');
      }
    }
  });

  state = load();
  renderAll();
  if (!state.seen) showTutorial();
})();
