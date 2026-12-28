// 網站內容全部放在 content/*.json，由後台 (/admin) 編輯；這支程式負責讀取並顯示。
(function () {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const md = (s) => (window.marked ? marked.parse(String(s || ''), { breaks: true }) : `<p>${esc(s).replace(/\n/g, '<br>')}</p>`);
  // 後台存的圖片路徑可能是 "/images/uploads/x.jpg"，改成相對路徑，放在任何網址底下都能顯示
  const img = (p) => (!p ? '' : /^(https?:)?\/\//.test(p) ? p : p.replace(/^\//, ''));
  // 直接雙擊 index.html 時瀏覽器不允許讀取 json，改用 content/local-data.js 裡的備份
  const localData = (name) => (window.LOCAL_CONTENT || {})[name] || {};
  const loadJSON = (name) => (location.protocol === 'file:'
    ? Promise.resolve(localData(name))
    : fetch(`content/${name}.json`, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : localData(name))).catch(() => localData(name)));
  const formatDate = (d) => {
    if (!d) return '';
    const t = new Date(d);
    return isNaN(t) ? esc(d) : `${t.getFullYear()}.${String(t.getMonth() + 1).padStart(2, '0')}.${String(t.getDate()).padStart(2, '0')}`;
  };

  /* ---------- 說明小卡片（頌缽、大地靈氣、塔羅共用）：立體卡＋發亮的金色圓珠＋跟著滑鼠的光澤 ---------- */
  const benefitCard = (b) => `<div class="benefit reveal"><span class="benefit-shine" aria-hidden="true"></span>`
    + `<h3><span class="orb" aria-hidden="true"></span>${esc(b.title)}</h3><p>${esc(b.text)}</p></div>`;
  // 電腦用滑鼠移動時，卡片跟著微微傾斜（像拿在手上轉動）；手機觸控不傾斜
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const card = e.target.closest && e.target.closest('.benefit');
      if (!card) return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.transition = 'transform .12s ease-out, box-shadow .45s';
      card.style.transform = `translateY(-5px) rotateX(${((0.5 - y) * 10).toFixed(2)}deg) rotateY(${((x - 0.5) * 12).toFixed(2)}deg)`;
      card.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
      card.style.boxShadow = `inset 0 1px 0 rgba(255,255,255,.95), ${((0.5 - x) * 14).toFixed(1)}px ${(14 + (0.5 - y) * 6).toFixed(1)}px 30px -14px rgba(90,65,38,.38)`;
    });
    document.addEventListener('pointerout', (e) => {
      const card = e.target.closest && e.target.closest('.benefit');
      if (!card || card.contains(e.relatedTarget)) return;
      card.style.transition = ''; card.style.transform = ''; card.style.boxShadow = '';
    });
  }

  /* ---------- 網站基本資料 ---------- */
  function renderSite(site) {
    $$('[data-site]').forEach((el) => {
      const v = site[el.dataset.site];
      if (v) el.innerHTML = esc(v).replace(/\n/g, '<br>');
    });
    $$('[data-site-md]').forEach((el) => { el.innerHTML = md(site[el.dataset.siteMd]); });
    $$('[data-site-img]').forEach((el) => {
      const v = site[el.dataset.siteImg];
      if (v) { el.src = img(v); el.hidden = false; }
    });
    $$('[data-site-list]').forEach((el) => {
      el.innerHTML = (site[el.dataset.siteList] || []).map((t) => `<li>${esc(t)}</li>`).join('');
    });
    // 老師照片的外框形狀（後台可選）：拱門、圓形、橢圓、圓角方形、柔和花瓣
    const shape = ['arch', 'circle', 'oval', 'rounded', 'blob'].includes(site.teacherPhotoShape) ? site.teacherPhotoShape : 'arch';
    const photoBox = $('.about-photo');
    if (photoBox) photoBox.classList.add(`shape-${shape}`);
    $$('[data-site-benefits]').forEach((el) => {
      el.innerHTML = (site[el.dataset.siteBenefits] || []).map(benefitCard).join('');
    });
    if (site.heroImage) {
      const hero = $('.hero');
      hero.classList.add('has-image');
      document.body.classList.add('hero-image');
      // 轉成完整網址，否則 CSS 會以 css/ 資料夾為基準去找圖片
      hero.style.setProperty('--hero-img', `url("${new URL(img(site.heroImage), location.href).href}")`);
    }
    if (site.reikiBg) $('#reiki').style.setProperty('--reiki-bg', `url("${new URL(img(site.reikiBg), location.href).href}")`);
    // 只替換「｜」前面的網站名稱，後面給 Google 看的關鍵字說明保留
    if (site.siteName) document.title = site.siteName + document.title.slice(document.title.indexOf('｜') >= 0 ? document.title.indexOf('｜') : document.title.length);
    // Logo：後台有上傳就換掉導覽列與瀏覽器分頁的小圖示
    if (site.logo) {
      $('.brand-mark').src = img(site.logo);
      $$('link[rel="icon"], link[rel="apple-touch-icon"]').forEach((l) => { l.href = img(site.logo); l.removeAttribute('type'); });
    }

    const icons = { phone: '電話', line: 'LINE', email: 'Mail', facebook: 'FB', instagram: 'IG', address: '地址', other: '…' };
    $('#contact-list').innerHTML = (site.contacts || []).map((c) => {
      const href = c.url || (c.type === 'phone' ? `tel:${c.value}` : c.type === 'email' ? `mailto:${c.value}` : '');
      const inner = `<span class="contact-icon">${icons[c.type] || '…'}</span><span><small>${esc(c.label)}</small>${esc(c.value)}</span>`;
      return `<li>${href ? `<a href="${esc(href)}" target="_blank" rel="noopener">${inner}</a>` : `<a>${inner}</a>`}</li>`;
    }).join('');

    // QR Code：有上傳圖片就用圖片；臉書／LINE 只填了連結的話，自動產生
    const qrTitles = { facebook: '掃描前往粉絲專頁', line: '掃描加入 LINE 官方帳號' };
    $('#qr-list').innerHTML = (site.contacts || []).map((c) => {
      let code = '';
      if (c.qr) code = `<img src="${esc(img(c.qr))}" alt="${esc(c.label)} QR Code" onerror="this.closest('.qr-card').remove()">`;
      else if (c.url && qrTitles[c.type] && window.qrcode) {
        const q = qrcode(0, 'M');
        q.addData(c.url);
        q.make();
        code = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
      }
      if (!code) return '';
      const title = qrTitles[c.type] || c.label;
      return `<figure class="qr-card"><div class="qr-code">${code}</div><figcaption>${esc(title)}</figcaption></figure>`;
    }).join('');
  }

  /* ---------- 靈魂藍圖 ---------- */
  // 預覽模式：在自己電腦上，或網址加上 ?preview=1 時（例如給夥伴看的連結）
  // 這時就算後台把靈魂藍圖設成「不顯示」，也會顯示出來，並附上風格切換按鈕
  const isPreview = location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname)
    || new URLSearchParams(location.search).has('preview');

  function renderSoul(d) {
    const on = (d.show !== false || isPreview) && !!d.title;
    $('#soul').hidden = !on;
    $('#nav-soul').hidden = !on;
    if (!on) return;
    $('#soul-title').textContent = d.title;
    $('#soul-sub').textContent = d.subtitle || '';
    $('#soul-intro').innerHTML = md(d.intro);
    const pic = $('#soul-img');
    if (!d.image) pic.closest('figure').hidden = true;

    // 風格：site 統一風格（預設，和頌缽、大地靈氣同色系）／warm 溫暖淡雅／dreamy 夢幻星空／mystic 神秘高雅／fresh 清新自然
    // 深色風格會改用夜空版的配圖（有設定 imageDark 時）
    const THEMES = { site: '統一風格', warm: '溫暖淡雅', dreamy: '夢幻星空', mystic: '神秘高雅', fresh: '清新自然' };
    const section = $('#soul');
    const applyTheme = (t) => {
      if (!THEMES[t]) t = 'site';
      Object.keys(THEMES).forEach((k) => section.classList.toggle(`theme-${k}`, k === t && k !== 'warm'));
      const dark = t === 'dreamy' || t === 'mystic';
      if (d.image) pic.src = img(dark && d.imageDark ? d.imageDark : d.image);
      $$('.soul-switch button', section).forEach((b) => b.classList.toggle('is-active', b.dataset.theme === t));
    };
    // 只有預覽模式才顯示切換按鈕方便比較；一般訪客照後台設定的風格顯示
    if (isPreview && !$('.soul-switch', section)) {
      const bar = document.createElement('div');
      bar.className = 'soul-switch';
      bar.innerHTML = '<span>預覽風格（一般訪客看不到這排按鈕）：</span>'
        + Object.entries(THEMES).map(([k, v]) => `<button type="button" data-theme="${k}">${v}</button>`).join('');
      bar.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) applyTheme(b.dataset.theme); });
      $('.container', section).prepend(bar);
    }
    applyTheme(d.theme);
    // 每一列都加上 reveal，捲到時會一列接一列浮現
    $('#soul-aspects').innerHTML = (d.aspects || []).map((a) => `<li class="reveal"><strong>${esc(a.title)}</strong><span>${esc(a.text)}</span></li>`).join('');
    $('#soul-suitable').innerHTML = (d.suitable || []).map((t) => `<li class="reveal">${esc(t)}</li>`).join('');
    $('#soul-steps').innerHTML = (d.steps || []).map((s) => `<li class="reveal"><strong>${esc(s.title)}</strong><span>${esc(s.text)}</span></li>`).join('');
    // 不另放預約按鈕（網站已有預約聯絡）；只醒目提示可以一起預約哪些解讀
    const combo = $('#soul-combo');
    combo.hidden = !d.combo;
    combo.innerHTML = d.combo ? `<span class="soul-combo-icon" aria-hidden="true">✦</span><div>${md(d.combo)}</div>` : '';
    $('#soul-note').textContent = d.note || '';
  }

  /* ---------- 塔羅 ---------- */
  // 後台「塔羅」：關閉或沒有標題時整個區塊和選單項目一起隱藏
  function renderTarot(d = {}) {
    const on = d.show !== false && !!d.title;
    $('#tarot').hidden = !on;
    $('#nav-tarot').hidden = !on;
    if (!on) return;
    $('#tarot-title').textContent = d.title;
    $('#tarot-lead').textContent = d.lead || '';
    const pic = $('#tarot-img');
    pic.closest('figure').hidden = !d.image;
    if (d.image) pic.src = img(d.image);
    $('#tarot-intro').innerHTML = md(d.intro);
    $('#tarot-benefits').innerHTML = (d.benefits || []).map(benefitCard).join('');
    renderOfferCards($('#tarot-offers'), d.offers);
  }

  /* ---------- 服務小卡（頌缽、大地靈氣、靈魂藍圖、塔羅共用） ---------- */
  // 每張卡：標題、說明、按鈕；按鈕的目標可以是課程分類（跳到課程區並篩選），或 #區塊（直接跳過去）
  function renderOfferCards(el, list = []) {
    if (!el) return;
    const items = (list || []).filter((o) => o && o.title)
      // 目標區塊被隱藏時（例如塔羅關閉），那張卡也不顯示
      .filter((o) => { const t = o.target || o.category || ''; return !t.startsWith('#') || ($(t) && !$(t).hidden); });
    el.innerHTML = items.map((o) => {
      const target = o.target || o.category || 'all';
      const href = target.startsWith('#') ? target : '#courses';
      return `<div class="offer reveal">
        <h3>${esc(o.title)}</h3>
        <div class="offer-text">${md(o.text)}</div>
        ${o.button ? `<a class="offer-btn" href="${esc(href)}" data-offer-target="${esc(target)}">${esc(o.button)} →</a>` : ''}
      </div>`;
    }).join('');
  }
  function renderOffers(d = {}) {
    renderOfferCards($('#bowl-offers'), d.bowl);
    renderOfferCards($('#reiki-offers'), d.reiki);
    if (!$('#soul').hidden) renderOfferCards($('#soul-offers'), d.soul);
  }
  // 按鈕是課程分類時：跳到課程區，同時套用該分類的篩選
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-offer-target]');
    if (!a || a.dataset.offerTarget.startsWith('#')) return;
    const chip = $(`[data-filter-group="courses"] [data-filter="${a.dataset.offerTarget}"]`)
      || $('[data-filter-group="courses"] [data-filter="all"]');
    if (chip) chip.click();
  });

  /* ---------- 最新活動 ---------- */
  // 沒有活動（或全部設為不顯示）時，整個區塊和導覽列連結一起隱藏，不留空白
  function renderEvents(data, site = {}) {
    const items = (data.items || []).filter((ev) => ev.show !== false && (ev.title || ev.image));
    const section = $('#events');
    section.hidden = items.length === 0;
    $('#nav-events').hidden = items.length === 0;
    if (!items.length) return;
    const list = $('#event-list');
    list.classList.toggle('is-single', items.length === 1);
    list.innerHTML = items.map((ev) => {
      const meta = [['日期', ev.date], ['時間', ev.time], ['地點', ev.location]]
        .filter(([, v]) => v).map(([k, v]) => `<li data-label="${k}">${esc(v)}</li>`).join('');
      return `<article class="event-card reveal">
        ${ev.image ? `<div class="event-poster"><img src="${esc(img(ev.image))}" alt="${esc(ev.title)}" loading="lazy"></div>` : ''}
        <div class="event-body">
          ${ev.tag ? `<span class="badge">${esc(ev.tag)}</span>` : ''}
          <h3>${esc(ev.title)}</h3>
          ${meta ? `<ul class="course-meta">${meta}</ul>` : ''}
          ${ev.description ? `<div class="course-desc">${md(ev.description)}</div>` : ''}
          ${ev.link ? signupButtons(ev, site, ev.linkText && ev.linkText !== '私訊報名' ? ev.linkText : '線上報名') : ''}
        </div>
      </article>`;
    }).join('');
  }

  /* ---------- 購物商城（銀行匯款） ---------- */
  const money = (n) => `NT$ ${Number(n || 0).toLocaleString('en-US')}`;
  const CART_KEY = 'bowl-shop-cart';
  const readCart = () => { try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch (e) { return []; } };
  const writeCart = (c) => { try { localStorage.setItem(CART_KEY, JSON.stringify(c)); } catch (e) { /* 無痕模式等情況存不了，不影響本次購物 */ } };

  function renderShop(data, settings, site) {
    const products = (data.items || []).filter((p) => p.show !== false && p.name);
    $('#shop').hidden = products.length === 0;
    $('#nav-shop').hidden = products.length === 0;
    if (!products.length) return;
    if (settings.intro) $('#shop-intro').textContent = settings.intro;

    const byId = new Map(products.map((p, i) => [String(i), p]));
    const unitPrice = (p) => Number(p.salePrice || p.price || 0);
    let cart = readCart().filter((c) => byId.has(c.id) && byId.get(c.id).name === c.name && Number(byId.get(c.id).price) > 0);

    // 沒填售價（或填 0）的商品不能直接下單，改成「價格請洽詢」並導向私訊
    const askUrl = settings.messengerUrl || 'https://m.me/rekibowl988';
    const noPrice = (p) => !(Number(p.price) > 0);
    const priceTag = (p) => (noPrice(p) ? '<span class="price-now">價格請洽詢</span>'
      : p.salePrice ? `<span class="price-now">${money(p.salePrice)}</span><s>${money(p.price)}</s>` : `<span class="price-now">${money(p.price)}</span>`);

    $('#product-grid').innerHTML = products.map((p, i) => {
      const soldOut = p.status === '售完';
      const buyBtn = noPrice(p) && !soldOut
        ? `<a class="btn btn-primary btn-small" href="${esc(askUrl)}" target="_blank" rel="noopener">私訊詢問</a>`
        : `<button class="btn btn-primary btn-small" data-add="${i}" ${soldOut ? 'disabled' : ''}>${soldOut ? '已售完' : '加入購物車'}</button>`;
      return `<article class="product-card reveal" data-id="${i}">
        <button class="product-img" data-view="${i}" aria-label="查看 ${esc(p.name)}">
          ${p.image ? `<img src="${esc(img(p.image))}" alt="${esc(p.name)}" loading="lazy">` : ''}
          ${p.status && p.status !== '現貨' ? `<span class="badge ${soldOut ? 'ended' : ''}">${esc(p.status)}</span>` : ''}
        </button>
        <div class="product-body">
          <h3>${esc(p.name)}</h3>
          ${p.summary ? `<p class="product-summary">${esc(p.summary)}</p>` : ''}
          <div class="product-price">${priceTag(p)}</div>
          <div class="product-actions">
            <button class="btn btn-ghost btn-small" data-view="${i}">商品介紹</button>
            ${buyBtn}
          </div>
        </div>
      </article>`;
    }).join('');

    const updateFab = () => {
      const count = cart.reduce((s, c) => s + c.qty, 0);
      $('#cart-count').textContent = count;
      $('#cart-fab').hidden = count === 0;
      writeCart(cart);
    };
    const add = (id) => {
      const p = byId.get(id);
      const line = cart.find((c) => c.id === id);
      if (line) line.qty += 1; else cart.push({ id, name: p.name, qty: 1 });
      updateFab();
      const fab = $('#cart-fab');
      fab.classList.remove('bump'); void fab.offsetWidth; fab.classList.add('bump');
    };

    // 商品介紹（可放多張相片）
    const view = (id) => {
      const p = byId.get(id);
      const pics = [p.image, ...(p.images || [])].filter(Boolean);
      openModal(`
        ${pics.length ? `<div class="product-gallery">${pics.map((src) => `<img src="${esc(img(src))}" alt="">`).join('')}</div>` : ''}
        ${p.status ? `<span class="post-date">${esc(p.status)}</span>` : ''}
        <h2>${esc(p.name)}</h2>
        <div class="product-price">${priceTag(p)}</div>
        <div class="prose">${md(p.description || p.summary)}</div>
        ${p.status === '售完' ? '' : noPrice(p)
          ? `<p><a class="btn btn-primary" href="${esc(askUrl)}" target="_blank" rel="noopener">私訊詢問</a></p>`
          : `<p><button class="btn btn-primary" data-add-modal="${id}">加入購物車</button></p>`}`);
    };
    $('#product-grid').addEventListener('click', (e) => {
      const a = e.target.closest('[data-add]');
      if (a && !a.disabled) return add(a.dataset.add);
      const v = e.target.closest('[data-view]');
      if (v) view(v.dataset.view);
    });
    $('#post-modal').addEventListener('click', (e) => {
      const a = e.target.closest('[data-add-modal]');
      if (!a) return;
      add(a.dataset.addModal);
      a.textContent = '已加入購物車 ✓';
    });

    // 購物車／結帳
    const modal = $('#cart-modal');
    const body = $('#cart-body');
    const shippingFor = (subtotal, method) => {
      if (method === 'pickup') return 0;
      const fee = Number(settings.shippingFee || 0);
      const free = Number(settings.freeShippingOver || 0);
      return free && subtotal >= free ? 0 : fee;
    };
    const totals = (method) => {
      const subtotal = cart.reduce((s, c) => s + unitPrice(byId.get(c.id)) * c.qty, 0);
      const shipping = shippingFor(subtotal, method);
      return { subtotal, shipping, total: subtotal + shipping };
    };
    const pickupOn = settings.allowPickup !== false;

    const showCart = () => {
      if (!cart.length) {
        body.innerHTML = `<h2>購物車</h2><p class="empty">購物車是空的。</p>`;
        return;
      }
      const t = totals('delivery');
      body.innerHTML = `
        <h2>購物車</h2>
        <ul class="cart-lines">${cart.map((c) => {
          const p = byId.get(c.id);
          return `<li data-id="${c.id}">
            ${p.image ? `<img src="${esc(img(p.image))}" alt="">` : '<span class="cart-thumb"></span>'}
            <div class="cart-name">${esc(p.name)}<small>${money(unitPrice(p))}</small></div>
            <div class="qty"><button data-dec aria-label="減少">−</button><span>${c.qty}</span><button data-inc aria-label="增加">＋</button></div>
            <div class="cart-sub">${money(unitPrice(p) * c.qty)}</div>
            <button class="cart-del" data-del aria-label="移除">×</button>
          </li>`;
        }).join('')}</ul>
        <div class="cart-total"><span>商品小計</span><strong>${money(t.subtotal)}</strong></div>
        ${settings.shippingFee ? `<p class="cart-hint">宅配運費 ${money(settings.shippingFee)}${settings.freeShippingOver ? `，滿 ${money(settings.freeShippingOver)} 免運` : ''}${pickupOn ? '；面交自取免運費' : ''}</p>` : ''}
        <p><button class="btn btn-primary btn-block" data-checkout>前往結帳</button></p>`;
    };

    const showForm = () => {
      body.innerHTML = `
        <h2>填寫訂購資料</h2>
        <form class="order-form" novalidate>
          <label>姓名<input name="name" autocomplete="name" required></label>
          <label>手機<input name="phone" type="tel" autocomplete="tel" required placeholder="0912345678"></label>
          <fieldset><legend>取貨方式</legend>
            <label class="radio"><input type="radio" name="method" value="delivery" checked> 宅配</label>
            ${pickupOn ? `<label class="radio"><input type="radio" name="method" value="pickup"> 面交自取${settings.pickupNote ? `（${esc(settings.pickupNote)}）` : ''}</label>` : ''}
          </fieldset>
          <label class="addr">收件地址<input name="address" autocomplete="street-address"></label>
          <label>備註（可不填）<textarea name="note" rows="2"></textarea></label>
          <div class="cart-total" id="form-total"></div>
          <p class="form-error" id="form-error" hidden></p>
          <p class="form-btns"><button type="button" class="btn btn-ghost" data-back>回購物車</button><button class="btn btn-primary">送出訂單</button></p>
        </form>`;
      const form = $('.order-form', body);
      const refresh = () => {
        const method = form.method.value;
        $('.addr', form).hidden = method === 'pickup';
        const t = totals(method);
        $('#form-total').innerHTML = `<span>小計 ${money(t.subtotal)}＋運費 ${money(t.shipping)}</span><strong>合計 ${money(t.total)}</strong>`;
      };
      form.addEventListener('change', refresh);
      form.addEventListener('input', () => { $('#form-error').hidden = true; });
      refresh();
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(form));
        const errs = [];
        if (!f.name.trim()) errs.push('請填寫姓名');
        if (!/^0\d{8,9}$/.test(f.phone.replace(/[\s-]/g, ''))) errs.push('請填寫正確的手機號碼');
        if (f.method === 'delivery' && !f.address.trim()) errs.push('請填寫收件地址');
        if (errs.length) { $('#form-error').textContent = errs.join('、'); $('#form-error').hidden = false; return; }
        showDone(f);
      });
    };

    const showDone = (f) => {
      const t = totals(f.method);
      const now = new Date();
      const no = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
      const lines = cart.map((c) => { const p = byId.get(c.id); return `・${p.name} × ${c.qty}　${money(unitPrice(p) * c.qty)}`; });
      const text = [
        `【網站訂單】編號 ${no}`,
        `姓名：${f.name}`, `手機：${f.phone}`,
        `取貨：${f.method === 'pickup' ? '面交自取' : `宅配　${f.address}`}`,
        '— 訂購商品 —', ...lines,
        `運費：${money(t.shipping)}`, `合計：${money(t.total)}`,
        f.note ? `備註：${f.note}` : '',
        '匯款帳號末五碼：（匯款後請填寫）',
      ].filter(Boolean).join('\n');
      const bank = [['銀行', [settings.bankName, settings.bankCode && `(${settings.bankCode})`].filter(Boolean).join(' ')], ['分行', settings.bankBranch], ['戶名', settings.accountName], ['帳號', settings.accountNumber]]
        .filter(([, v]) => v);
      const lineUrl = settings.lineUrl || ((site.contacts || []).find((c) => c.type === 'line') || {}).url;
      const fbUrl = settings.messengerUrl || 'https://m.me/rekibowl988';
      body.innerHTML = `
        <h2>訂單已建立</h2>
        <p class="done-lead">請在 ${esc(settings.payDays || '3')} 天內匯款 <strong>${money(t.total)}</strong>，並把下方訂單內容和<strong>匯款帳號末五碼</strong>傳給老師，確認收款後就會出貨。</p>
        <div class="bank-box">
          <h3>匯款資訊</h3>
          ${bank.length ? `<dl>${bank.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}<dt>金額</dt><dd><strong>${money(t.total)}</strong></dd></dl>`
            : '<p>匯款帳號請私訊老師索取。</p>'}
        </div>
        <h3 class="order-h">訂單內容</h3>
        <pre class="order-text" id="order-text">${esc(text)}</pre>
        <div class="order-actions">
          <button class="btn btn-primary" data-copy>複製訂單內容</button>
          ${lineUrl ? `<a class="btn btn-ghost" href="${esc(lineUrl)}" target="_blank" rel="noopener">開啟 LINE 傳給老師</a>` : ''}
          <a class="btn btn-ghost" href="${esc(fbUrl)}" target="_blank" rel="noopener">開啟 Messenger 傳給老師</a>
          ${settings.email ? `<a class="btn btn-ghost" href="mailto:${esc(settings.email)}?subject=${encodeURIComponent(`網站訂單 ${no}`)}&body=${encodeURIComponent(text)}">用 Email 寄給老師</a>` : ''}
        </div>
        <p class="cart-hint">先按「複製訂單內容」，再開啟 LINE 或 Messenger 貼上傳送即可。${settings.orderNote ? esc(settings.orderNote) : ''}</p>`;
      cart = [];
      updateFab();
    };

    body.addEventListener('click', (e) => {
      const li = e.target.closest('.cart-lines li');
      if (li) {
        const line = cart.find((c) => c.id === li.dataset.id);
        if (e.target.closest('[data-inc]')) line.qty += 1;
        else if (e.target.closest('[data-dec]')) line.qty = Math.max(1, line.qty - 1);
        else if (e.target.closest('[data-del]')) cart = cart.filter((c) => c !== line);
        else return;
        updateFab();
        return showCart();
      }
      if (e.target.closest('[data-checkout]')) return showForm();
      if (e.target.closest('[data-back]')) return showCart();
      if (e.target.closest('[data-copy]')) {
        const text = $('#order-text').textContent;
        const done = () => { e.target.textContent = '已複製 ✓'; };
        if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, () => selectText());
        else selectText();
      }
    });
    const selectText = () => {
      const r = document.createRange(); r.selectNodeContents($('#order-text'));
      const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    };
    $('#cart-fab').addEventListener('click', () => { showCart(); modal.showModal(); modal.scrollTop = 0; });
    updateFab();
  }

  /* ---------- 課程 ---------- */
  // 有早鳥價時：早鳥價放大、原價加刪除線；沒有就只顯示原價
  const priceHTML = (c) => {
    if (!c.earlyPrice) return `<span class="course-price">${c.price ? esc(c.price) : ''}</span>`;
    return `<div class="course-price has-early">
      <span class="price-early"><small>早鳥價</small>${esc(c.earlyPrice)}</span>
      ${c.price ? `<span class="price-original"><small>原價</small><s>${esc(c.price)}</s></span>` : ''}
      ${c.earlyDeadline ? `<span class="price-deadline">早鳥優惠至 ${esc(c.earlyDeadline)}</span>` : ''}
    </div>`;
  };

  // 報名按鈕：預設放「LINE 報名」和「Messenger 報名」讓學員自己選
  // 「報名連結」若填的是其他網址（例如 Google 表單），就只顯示那一顆按鈕
  const signupButtons = (c, site, customLabel = '線上報名') => {
    const line = ((site.contacts || []).find((x) => x.type === 'line') || {}).url;
    const link = String(c.link || '').trim();
    const messenger = /m\.me\//.test(link) ? link : 'https://m.me/rekibowl988';
    // 只有真正的網址（http 開頭）才算其他報名連結；填了一般文字就顯示 LINE、Messenger
    const custom = /^https?:\/\//.test(link) && !/m\.me\//.test(link) && link !== line ? link : '';
    if (custom) return `<div class="signup-btns"><a class="btn btn-primary btn-small" href="${esc(custom)}" target="_blank" rel="noopener">${esc(customLabel)}</a></div>`;
    return `<div class="signup-btns">
      ${line ? `<a class="btn btn-small btn-line" href="${esc(line)}" target="_blank" rel="noopener">LINE 報名</a>` : ''}
      <a class="btn btn-small btn-messenger" href="${esc(messenger)}" target="_blank" rel="noopener">Messenger 報名</a>
    </div>`;
  };

  function renderCourses(data, site = {}) {
    // 照後台排好的順序顯示；只有「已結束」的課程自動排到最後面
    const ended = (c) => (c.status === '已結束' ? 1 : 0);
    const items = (data.items || []).filter((c) => c.show !== false)
      .map((c, i) => ({ ...c, _i: i }))
      .sort((a, b) => ended(a) - ended(b) || a._i - b._i);
    const list = $('#course-list');
    const badgeClass = (c) => (c.status === '已額滿' ? 'full' : c.status === '已結束' ? 'ended' : c.status === '隨時可預約' ? 'open' : '');
    // 後台選「不顯示」時，課程上不出現任何狀態標籤
    const statusText = (c) => (c.status && c.status !== '不顯示' ? c.status : '');
    const metaHTML = (c) => [['時長', c.duration]]
      .filter(([, v]) => v).map(([k, v]) => `<li data-label="${k}">${esc(v)}</li>`).join('');
    // 上課場次：同一課程不同日期／時間／地點都放在 sessions；舊資料（單一日期、時間、地點）也照樣顯示
    const sessionsOf = (c) => ((c.sessions || []).filter((s) => s && (s.date || s.time || s.location)).length
      ? c.sessions.filter((s) => s && (s.date || s.time || s.location))
      : (c.date || c.time || c.location ? [{ date: c.date, time: c.time, location: c.location }] : []));
    const sessionsHTML = (c, max = Infinity) => {
      const all = sessionsOf(c);
      if (!all.length) return '';
      const shown = all.slice(0, max);
      const rows = shown.map((s) => `
        <li class="session${s.status === '已結束' ? ' is-ended' : s.status === '已額滿' ? ' is-full' : ''}">
          ${s.date ? `<span class="s-date">${esc(s.date)}</span>` : ''}
          ${s.time ? `<span class="s-time">${esc(s.time)}</span>` : ''}
          ${s.location ? `<span class="s-loc">${esc(s.location)}</span>` : ''}
          ${s.status ? `<em class="s-tag">${esc(s.status)}</em>` : ''}
        </li>`).join('');
      const more = all.length > shown.length ? `<li class="session-more">還有 ${all.length - shown.length} 個場次，點開看全部</li>` : '';
      return `<ul class="course-sessions${all.length > 1 ? ' is-multi' : ''}">${rows}${more}</ul>`;
    };
    // 課程卡片只放基本資訊；詳細介紹、費用和報名按鈕都放在點開後的視窗裡
    list.innerHTML = items.map((c, i) => `
      <article class="course reveal${c.status === '已結束' ? ' is-ended' : ''}" data-cat="${esc(c.category)}" data-i="${i}">
        <div class="course-media">${c.image ? `<img src="${esc(img(c.image))}" alt="${esc(c.title)}" loading="lazy">` : ''}
          ${statusText(c) ? `<span class="badge ${badgeClass(c)}">${esc(statusText(c))}</span>` : ''}</div>
        <div class="course-body">
          <span class="course-cat">${esc(c.category)}</span>
          <h3>${esc(c.title)}</h3>
          ${sessionsOf(c).length > 1 ? `<p class="sessions-label">${sessionsOf(c).length} 個場次可選</p>` : ''}
          ${sessionsHTML(c, 3)}
          <ul class="course-meta">${metaHTML(c)}</ul>
          ${c.summary ? `<p class="course-summary">${esc(c.summary)}</p>` : ''}
          <button type="button" class="btn btn-ghost btn-small course-more">查看課程介紹與費用</button>
        </div>
      </article>`).join('');
    list.addEventListener('click', (e) => {
      const card = e.target.closest('.course');
      if (!card) return;
      const c = items[+card.dataset.i];
      const canSignup = c.status !== '已結束' && c.status !== '已額滿';
      const hasPrice = c.price || c.earlyPrice;
      openModal(`
        ${c.image ? `<img class="post-hero" src="${esc(img(c.image))}" alt="">` : ''}
        <span class="post-date">${esc(c.category)}${statusText(c) ? `　${esc(statusText(c))}` : ''}</span>
        <h2>${esc(c.title)}</h2>
        ${sessionsOf(c).length ? `<div class="course-when"><h3>${sessionsOf(c).length > 1 ? `上課場次（共 ${sessionsOf(c).length} 場）` : '上課時間與地點'}</h3>${sessionsHTML(c)}</div>` : ''}
        <ul class="course-meta">${metaHTML(c)}</ul>
        <div class="prose">${md(c.description || c.summary)}</div>
        <div class="course-fee">
          <h3>課程費用</h3>
          ${hasPrice ? priceHTML(c) : '<p>費用請私訊詢問</p>'}
        </div>
        ${c.note ? `<div class="course-note"><h3>備註</h3><div class="prose">${md(c.note)}</div></div>` : ''}
        ${canSignup ? signupButtons(c, site) : `<p class="course-closed">${esc(c.status)}</p>`}`);
    });
    // 有塔羅課程時，才顯示「塔羅」篩選按鈕和選單項目
    const hasTarot = items.some((c) => c.category === '塔羅');
    $('#chip-course-tarot').hidden = !hasTarot;
    $('#nav-course-tarot').hidden = !hasTarot;
    setupFilter('[data-filter-group="courses"]', $$('.course', list), (el) => el.dataset.cat, $('#course-empty'));
  }

  const byDateDesc = (a, b) => String(b.date || '').localeCompare(String(a.date || ''));
  const openModal = (html) => {
    const modal = $('#post-modal');
    $('#post-modal-body').innerHTML = html;
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
  };

  /* ---------- 全部文章列表（老師隨筆、學員分享共用） ---------- */
  // 首頁只放最新幾篇，其他的都在這個可搜尋的列表裡；點文章看全文，可以再回到列表
  let archive = null;
  let openStoriesHub = null; // 學員分享載入後才有；選單「轉化故事」用它打開故事視窗
  const archiveResults = () => {
    const q = archive.q.trim().toLowerCase();
    // 分組時，「全部學員」「全部個案」這類按鈕會一次篩出整組的分類
    const groupCats = (archive.groups || []).find((g) => g.key === archive.cat);
    const shown = archive.items.map((item, i) => ({ item, i })).filter(({ item }) =>
      (archive.cat === 'all' || item.category === archive.cat || (groupCats && groupCats.cats.some(([k]) => k === item.category)))
      && (!q || [item.title, item.summary, item.body, item.student, item.course, item.quote].join(' ').toLowerCase().includes(q)));
    $('#archive-count').textContent = `共 ${shown.length} 篇`;
    $('#archive-results').innerHTML = shown.length ? shown.map(({ item, i }) => {
      const pic = archive.thumb ? archive.thumb(item) : (item.cover || item.photo);
      const sub = [formatDate(item.date), item.course].filter(Boolean).join('　');
      const tag = archive.tag ? archive.tag(item) : null; // 例如「學員課後」「一對一體驗」小標籤
      return `<li><button type="button" class="archive-item" data-archive-item="${i}">
        ${pic ? `<img src="${esc(img(pic))}" alt="" loading="lazy">` : ''}
        <span class="archive-text"><small>${esc(sub)}${tag ? `<b class="archive-tag ${esc(tag.cls)}">${esc(tag.text)}</b>` : ''}</small><strong>${esc(item.title)}</strong><em>${esc(item.summary)}</em></span>
      </button></li>`;
    }).join('') : '<li class="empty">找不到符合的文章。</li>';
  };
  const showArchive = () => {
    openModal(`
      <h2>${esc(archive.title)}</h2>
      ${archive.intro ? `<p class="archive-intro">${esc(archive.intro)}</p>` : ''}
      <div class="archive-tools">
        <input type="search" class="archive-search" placeholder="${esc(archive.placeholder || '搜尋文章…')}" aria-label="搜尋" value="${esc(archive.q)}">
        <span class="archive-count" id="archive-count"></span>
      </div>
      ${archive.groups ? archiveGroupsHTML() : archive.cats ? `<div class="filters archive-chips">${[['all', '全部'], ...archive.cats].map(([v, label]) =>
        `<button type="button" class="chip${archive.cat === v ? ' is-active' : ''}" data-archive-cat="${esc(v)}">${esc(label)}</button>`).join('')}</div>` : ''}
      <ul class="archive-list" id="archive-results"></ul>`);
    archiveResults();
  };
  // 分組的分類按鈕：「全部」＋每一組一個框（組名、說明、整組按鈕、各分類按鈕）；沒有分享的組不顯示
  const archiveGroupsHTML = () => {
    const chip = (v, label) => `<button type="button" class="chip${archive.cat === v ? ' is-active' : ''}" data-archive-cat="${esc(v)}">${label}</button>`;
    return `<div class="filters archive-chips">${chip('all', '全部')}</div>${archive.groups.filter((g) => g.cats.length).map((g) => `
      <div class="archive-group ${esc(g.cls || '')}">
        <h3>${g.icon || ''}${esc(g.title)}${g.note ? `<small>${esc(g.note)}</small>` : ''}</h3>
        <div class="filters archive-chips">${g.cats.length > 1 ? chip(g.key, esc(g.allLabel)) : ''}${g.cats.map(([k, label]) => chip(k, label)).join('')}</div>
      </div>`).join('')}`;
  };
  const openArchive = (cfg) => { archive = { q: '', cat: 'all', ...cfg }; showArchive(); };
  // 關掉文章視窗時，裡面的影片一起停掉（不然會在背景繼續播放聲音）
  $('#post-modal').addEventListener('close', (e) => {
    if (e.currentTarget.open) return; // 已經又打開別篇了，不要清掉新的影片
    $$('#post-modal-body iframe, #post-modal-body video').forEach((v) => v.remove());
  });
  $('#post-modal-body').addEventListener('input', (e) => {
    if (!e.target.classList.contains('archive-search')) return;
    archive.q = e.target.value;
    archiveResults();
  });
  $('#post-modal-body').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-archive-cat]');
    if (chip) {
      archive.cat = chip.dataset.archiveCat;
      $$('[data-archive-cat]').forEach((c) => c.classList.toggle('is-active', c === chip));
      archiveResults();
      return;
    }
    const row = e.target.closest('[data-archive-item]');
    if (row) {
      openModal(archive.detail(archive.items[+row.dataset.archiveItem], '<button type="button" class="archive-back" data-archive-back>← 回文章列表</button>'));
      return;
    }
    if (e.target.closest('[data-archive-back]')) showArchive();
  });

  /* ---------- 學員分享 ---------- */
  // 頌缽、大地靈氣的心得：各放最新 5 篇，在介紹區塊裡自動輪播
  // 個案療癒的心得：放在「療癒分享」區塊，最多 5 篇；沒有時整個區塊隱藏
  const FB_PAGE = 'https://www.facebook.com/rekibowl988';
  // 沒有放相片的分享，用該主題的預設圖，卡片才不會有一大塊空白
  const STORY_DEFAULT_PHOTO = {
    頌缽: '/images/uploads/bowl-candle.jpg',
    大地靈氣: '/images/uploads/reiki-art.jpg',
    靈魂藍圖: '/images/uploads/soul-blueprint.svg',
    塔羅: '/images/uploads/tarot-cards.svg',
    個案: '/images/uploads/bowl-plants.jpg',
  };
  // 分享可以附影片（YouTube／臉書網址，或直接上傳的短片）
  const storyHasVideo = (s) => !!(s.video || s.videoFile);
  const storyPhoto = (s) => {
    if (s.photo) return `<img src="${esc(img(s.photo))}" alt="" loading="lazy" onerror="this.parentElement.remove()">`;
    if (youtubeId(s.video)) return `<img src="https://img.youtube.com/vi/${youtubeId(s.video)}/hqdefault.jpg" alt="" loading="lazy">`;
    if (s.videoFile && !s.video) return `<video src="${esc(img(s.videoFile))}#t=0.5" muted playsinline preload="metadata"></video>`;
    return `<img src="${esc(img(STORY_DEFAULT_PHOTO[s.category] || STORY_DEFAULT_PHOTO['個案']))}" alt="" loading="lazy" onerror="this.parentElement.remove()">`;
  };
  const storyCard = (s, i, extra = '') => `
    <button class="story-card ${extra}" data-i="${i}">
      <div class="story-photo">${storyPhoto(s)}${storyHasVideo(s) ? '<span class="play-badge" aria-hidden="true"></span><span class="story-video-tag">影片</span>' : ''}</div>
      <span class="story-course">${esc(s.course)}</span>
      <blockquote>${esc(s.quote || s.title)}</blockquote>
      <p>${esc(s.summary)}</p>
      <span class="story-who">— ${esc(s.student || '學員')}</span>
    </button>`;

  const storyDetail = (s, back = '') => `
    ${storyHasVideo(s)
      ? `<div class="story-video lb-video${isVertical(s) ? ' is-vertical' : s.videoFile && !s.video ? ' is-file' : ''}">${videoPlayer({ ...s, image: s.photo })}</div>`
      : s.photo ? `<img class="post-hero" src="${esc(img(s.photo))}" alt="">` : ''}
    ${back}
    <span class="post-date">${esc(s.course)}${s.date ? `　${formatDate(s.date)}` : ''}</span>
    <h2>${esc(s.title)}</h2>
    <div class="prose">${md(s.body || s.summary)}</div>
    <p class="story-who">— ${esc(s.student || '學員')}</p>
    ${s.link ? `<p><a class="btn btn-ghost btn-small" href="${esc(s.link)}" target="_blank" rel="noopener">閱讀完整原文</a></p>` : ''}`;

  function renderStories(data) {
    // 靈魂藍圖區塊還沒開放時，它的分享也不列入
    const all = (data.items || []).slice().sort(byDateDesc)
      .filter((s) => (s.category !== '靈魂藍圖' || !$('#soul').hidden) && (s.category !== '塔羅' || !$('#tarot').hidden));
    const CAT_LABELS = { 頌缽: '頌缽', 大地靈氣: '大地靈氣', 靈魂藍圖: '靈魂藍圖', 塔羅: '塔羅', 個案: '一對一個案體驗', 寵物: '毛孩的故事' };
    // 三組：上過課的「學員課後分享」、直接來找老師的「一對一個案體驗」、不分學員或個案的「毛孩的故事」
    const STUDENT_CATS = ['頌缽', '大地靈氣', '靈魂藍圖', '塔羅'];
    const exists = (k) => all.some((s) => s.category === k);
    const countOf = (k) => all.filter((s) => s.category === k).length;
    const pawIcon = `<span class="paw" aria-hidden="true"><svg viewBox="0 0 32 32"><ellipse cx="16" cy="21.5" rx="7.2" ry="6.2"/><ellipse cx="7.2" cy="13.6" rx="3" ry="3.8" transform="rotate(-18 7.2 13.6)"/><ellipse cx="12.6" cy="8" rx="3" ry="4"/><ellipse cx="19.4" cy="8" rx="3" ry="4"/><ellipse cx="24.8" cy="13.6" rx="3" ry="3.8" transform="rotate(18 24.8 13.6)"/></svg></span>`;
    // 「轉化故事」視窗：只顯示學員分享，可切換分類、搜尋；選單和「看全部 N 篇分享」都打開這個
    const openStories = (cat) => openArchive({
      title: '轉化故事', items: all, detail: storyDetail,
      intro: '學員、個案與毛孩們親身經歷的改變與感受，點一篇就能看完整分享。', placeholder: '搜尋故事…',
      thumb: (s) => s.photo || (youtubeId(s.video) ? `https://img.youtube.com/vi/${youtubeId(s.video)}/hqdefault.jpg` : STORY_DEFAULT_PHOTO[s.category] || STORY_DEFAULT_PHOTO['個案']),
      tag: (s) => (s.category === '寵物' ? { text: '毛孩的故事', cls: 'is-pet' }
        : s.category === '個案' ? { text: '一對一體驗', cls: 'is-client' } : { text: '學員課後', cls: 'is-student' }),
      cat: cat && (cat === 'g-student' || exists(cat)) ? cat : 'all',
      groups: [
        { key: 'g-student', title: '學員課後分享', note: '上過老師課程的學員', allLabel: '全部學員',
          cats: STUDENT_CATS.filter(exists).map((k) => [k, esc(CAT_LABELS[k])]) },
        // 只有一個分類的組：按鈕直接寫「看全部 N 篇」
        { key: '個案', title: '一對一個案體驗', note: '沒上課、直接來找老師的個案', cls: 'is-client',
          cats: exists('個案') ? [['個案', `看全部 ${countOf('個案')} 篇`]] : [] },
        { key: '寵物', title: '毛孩的故事', note: '學員或個案與毛孩之間的故事', cls: 'is-pet', icon: pawIcon,
          cats: exists('寵物') ? [['寵物', `${pawIcon}看全部 ${countOf('寵物')} 篇`]] : [] },
      ],
    });
    openStoriesHub = openStories;
    const allButton = (cat, shown) => {
      const total = all.filter((s) => s.category === cat).length;
      return total > shown ? `<button type="button" class="more-link" data-all-stories="${esc(cat)}">看全部 ${total} 篇分享 →</button>` : '';
    };
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-all-stories]');
      if (b) openStories(b.dataset.allStories);
    });

    $$('[data-story-slider]').forEach((box) => {
      const items = all.filter((s) => s.category === box.dataset.storySlider).slice(0, 5);
      box.hidden = items.length === 0;
      const navLink = $(`.nav-links a[href="#${box.id}"]`);
      // 所在的區塊被隱藏時（例如靈魂藍圖還沒開放），選單項目也一起隱藏
      if (navLink) navLink.hidden = items.length === 0 || box.closest('section').hidden;
      if (!items.length) return;
      box.innerHTML = `
        <div class="slider-head"><span class="eyebrow">Student Stories</span><h3>學員課後分享</h3></div>
        <div class="slides">${items.map((s, i) => storyCard(s, i, i === 0 ? 'is-active' : '')).join('')}</div>
        <div class="slider-foot">
          ${items.length > 1 ? `<div class="slider-dots">${items.map((_, i) => `<button class="${i === 0 ? 'is-active' : ''}" data-go="${i}" aria-label="第 ${i + 1} 篇"></button>`).join('')}</div>` : '<span></span>'}
          <div class="slider-links">
            ${allButton(box.dataset.storySlider, items.length)}
            <a class="more-link" href="${FB_PAGE}" target="_blank" rel="noopener">到粉絲專頁看更多分享 →</a>
          </div>
        </div>`;
      bindStoryModal(box, items);
      if (items.length > 1) startSlider(box, items.length);
    });

    // 療癒分享區塊：個案療癒＋毛孩療癒（寵物）；有毛孩分享時才出現分類標籤
    const people = all.filter((s) => s.category === '個案');
    const pets = all.filter((s) => s.category === '寵物');
    const hasAny = people.length + pets.length > 0;
    $('#stories').hidden = !hasAny;
    // 選單「轉化故事」裡的個案、毛孩項目：有分享才出現
    $('#nav-story-case').hidden = people.length === 0;
    $('#nav-story-pet').hidden = pets.length === 0;
    // 個案、毛孩都沒有分享時，分隔線也一起隱藏
    $('#nav-story-sep').hidden = !hasAny;
    if (!hasAny) return;
    const grid = $('#story-grid');
    let shown = [];
    let firstPaint = true;
    const healing = all.filter((s) => s.category === '個案' || s.category === '寵物');
    const showTab = (cat) => {
      const list = cat === '寵物' ? pets : cat === '個案' ? people : healing;
      shown = list.slice(0, 6);
      // 第一次跟著捲動淡入；之後切換標籤直接顯示
      grid.innerHTML = shown.map((s, i) => storyCard(s, i, firstPaint ? 'reveal' : 'reveal is-visible')).join('');
      firstPaint = false;
      // 「看全部」：打開可搜尋的列表，只列個案＋毛孩的分享，也能再切換分類
      $('#story-all').innerHTML = list.length > shown.length
        ? `<button type="button" class="more-link" data-all-healing="${esc(cat)}">看全部 ${list.length} 篇分享 →</button>` : '';
      $$('#story-tabs [data-story-tab]').forEach((b) => b.classList.toggle('is-active', b.dataset.storyTab === cat));
    };
    grid.addEventListener('click', (e) => {
      const card = e.target.closest('.story-card');
      if (card) openModal(storyDetail(shown[+card.dataset.i]));
    });
    const tabs = $('#story-tabs');
    tabs.hidden = !(pets.length && people.length);
    $('#stories-sub').textContent = pets.length ? (people.length ? '一對一個案體驗與毛孩的故事' : '毛孩的故事') : '一對一個案體驗';
    if (!tabs.hidden) {
      // 毛孩標籤用自己畫的腳掌圖示（比表情符號大、可以做動態）
      tabs.innerHTML = [['all', '全部'], ['個案', '一對一個案體驗'], ['寵物', `${pawIcon}毛孩的故事`]]
        .map(([v, label]) => `<button type="button" class="chip" data-story-tab="${v}">${label}</button>`).join('');
      tabs.addEventListener('click', (e) => { const b = e.target.closest('[data-story-tab]'); if (b) showTab(b.dataset.storyTab); });
    }
    showTab(tabs.hidden ? (pets.length ? '寵物' : '個案') : 'all');
    // 「看全部」：打開同一個「轉化故事」視窗，停在目前選的分類（全部時就顯示全部故事）
    $('#story-all').addEventListener('click', (e) => {
      const b = e.target.closest('[data-all-healing]');
      if (!b) return;
      openStories(b.dataset.allHealing);
    });
  }

  // 自動輪播：6 秒換一篇；滑鼠移上去或手指按住時暫停；手機可左右滑動
  function startSlider(box, count) {
    const cards = $$('.story-card', box);
    const dots = $$('.slider-dots button', box);
    let cur = 0, timer = null, paused = false;
    const go = (n) => {
      cur = (n + count) % count;
      cards.forEach((c, i) => c.classList.toggle('is-active', i === cur));
      dots.forEach((d, i) => d.classList.toggle('is-active', i === cur));
    };
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tick = () => { if (!paused && !document.hidden) go(cur + 1); };
    if (!reduce) timer = setInterval(tick, 6000);
    box.addEventListener('mouseenter', () => { paused = true; });
    box.addEventListener('mouseleave', () => { paused = false; });
    dots.forEach((d) => d.addEventListener('click', () => go(+d.dataset.go)));
    let x0 = null;
    box.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; paused = true; }, { passive: true });
    box.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1));
      paused = false; x0 = null;
    });
    return timer;
  }

  function bindStoryModal(root, items) {
    root.addEventListener('click', (e) => {
      const card = e.target.closest('.story-card');
      if (!card) return;
      openModal(storyDetail(items[+card.dataset.i]));
    });
  }

  /* ---------- 老師隨筆 ---------- */
  const postDetail = (p, back = '') => `
    ${p.cover ? `<img class="post-hero" src="${esc(img(p.cover))}" alt="">` : ''}
    ${back}
    <span class="post-date">${formatDate(p.date)}</span>
    <h2>${esc(p.title)}</h2>
    <div class="prose">${md(p.body || p.summary)}</div>`;

  function renderPosts(data) {
    // 首頁只放最新 3 篇，全部文章放在「看全部文章」列表
    const all = (data.items || []).slice().sort(byDateDesc);
    const items = all.slice(0, 3);
    const allBtn = $('#post-all');
    allBtn.hidden = all.length <= items.length;
    allBtn.textContent = `看全部 ${all.length} 篇文章`;
    allBtn.addEventListener('click', () => openArchive({ title: '老師隨筆', items: all, detail: postDetail }));
    const grid = $('#post-grid');
    $('#post-empty').hidden = items.length > 0;
    grid.innerHTML = items.map((p, i) => `
      <button class="post-card reveal" data-i="${i}">
        <div class="post-cover">${p.cover ? `<img src="${esc(img(p.cover))}" alt="" loading="lazy">` : ''}</div>
        <div class="post-info"><span class="post-date">${formatDate(p.date)}</span>
          <h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p></div>
      </button>`).join('');
    grid.addEventListener('click', (e) => {
      const card = e.target.closest('.post-card');
      if (!card) return;
      openModal(postDetail(items[+card.dataset.i]));
    });
  }

  /* ---------- 相簿 ---------- */
  // 影片：支援 YouTube、臉書連結，或直接上傳的 mp4
  const youtubeId = (url) => {
    const m = String(url || '').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/);
    return m ? m[1] : '';
  };
  const isVideo = (g) => g.type === 'video' || !!(g.video || g.videoFile);
  // 臉書 Reels、YouTube Shorts 是直式影片，要用直的播放框，否則會被裁切放大
  const isVertical = (g) => /facebook\.com\/reel|instagram\.com\/reel|youtube\.com\/shorts/.test(g.video || '');
  const videoSource = (g) => (/facebook\.com|fb\.watch/.test(g.video || '') ? '臉書影片' : youtubeId(g.video) ? 'YouTube' : '影片');
  const videoCover = (g) => (g.image ? img(g.image) : youtubeId(g.video) ? `https://img.youtube.com/vi/${youtubeId(g.video)}/hqdefault.jpg` : '');
  const videoPlayer = (g) => {
    const yt = youtubeId(g.video);
    if (yt) return `<iframe src="https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0" title="${esc(g.caption || '影片')}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    if (/facebook\.com|fb\.watch/.test(g.video || '')) {
      // 臉書的播放器需要明確的寬高，直式影片給 9:16、一般影片給 16:9
      const [w, h] = isVertical(g) ? [360, 640] : [960, 540];
      return `<iframe src="https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(g.video)}&show_text=false&autoplay=true&width=${w}&height=${h}" title="${esc(g.caption || '影片')}" allow="autoplay; encrypted-media; picture-in-picture; web-share" allowfullscreen></iframe>`;
    }
    if (g.videoFile) return `<video src="${esc(img(g.videoFile))}" controls autoplay playsinline ${g.image ? `poster="${esc(img(g.image))}"` : ''}></video>`;
    if (g.video) return `<p class="lb-fallback"><a class="btn btn-primary" href="${esc(g.video)}" target="_blank" rel="noopener">開啟影片</a></p>`;
    return '';
  };

  function renderGallery(data) {
    // 新格式：相簿（名稱＋一次上傳的多個檔案＋影片連結）；舊格式 items 也照樣顯示
    const isVideoFile = (p) => /\.(mp4|webm|mov|m4v)$/i.test(p || '');
    const fromAlbums = (data.albums || []).flatMap((a) => [
      ...(a.media || []).filter(Boolean).map((p) => (isVideoFile(p) ? { type: 'video', videoFile: p, album: a.name } : { image: p, album: a.name })),
      ...(a.videos || []).filter(Boolean).map((url) => ({ type: 'video', video: url, album: a.name })),
    ]);
    const items = [...fromAlbums, ...(data.items || [])].filter((g) => (isVideo(g) ? (g.video || g.videoFile) : g.image));
    const grid = $('#gallery-grid');
    grid.innerHTML = items.map((g, i) => {
      const video = isVideo(g);
      const cover = video ? videoCover(g) : img(g.image);
      return `<figure class="reveal${video ? ' is-video' : ''}" data-i="${i}" data-album="${esc(g.album || '')}">
        ${cover ? `<img src="${esc(cover)}" alt="${esc(g.caption)}" loading="lazy">`
          : g.videoFile ? `<video src="${esc(img(g.videoFile))}#t=0.5" muted playsinline preload="metadata"></video>`
          : `<div class="video-blank${isVertical(g) ? ' is-vertical' : ''}"><span>${videoSource(g)}</span></div>`}
        ${video ? '<span class="play-badge" aria-hidden="true"></span>' : ''}
        ${g.caption ? `<figcaption>${esc(g.caption)}</figcaption>` : ''}
      </figure>`;
    }).join('');
    $('#gallery-empty').hidden = items.length > 0;

    const albums = [...new Set(items.map((g) => g.album).filter(Boolean))];
    if (albums.length > 1) {
      $('#gallery-filters').innerHTML = `<button class="chip is-active" data-filter="all">全部</button>` +
        albums.map((a) => `<button class="chip" data-filter="${esc(a)}">${esc(a)}</button>`).join('');
      setupFilter('#gallery-filters', $$('figure', grid), (el) => el.dataset.album);
    }

    // 看大圖（只在目前篩選後可見的相片間切換）
    const lb = $('#lightbox');
    let visible = [], cur = 0;
    const media = $('#lb-media');
    const show = () => {
      const g = items[visible[cur]];
      // 換下一張或關閉時，整個內容重建，正在播的影片就會停掉
      media.innerHTML = isVideo(g)
        ? `<div class="lb-video${isVertical(g) ? ' is-vertical' : g.videoFile && !g.video ? ' is-file' : ''}">${videoPlayer(g)}</div>`
        : `<img src="${esc(img(g.image))}" alt="${esc(g.caption || '')}">`;
      $('#lb-cap').textContent = g.caption || '';
    };
    lb.addEventListener('close', () => { media.innerHTML = ''; });
    grid.addEventListener('click', (e) => {
      const fig = e.target.closest('figure');
      if (!fig) return;
      visible = $$('figure', grid).filter((f) => !f.hidden).map((f) => +f.dataset.i);
      cur = visible.indexOf(+fig.dataset.i);
      show();
      lb.showModal();
    });
    const step = (d) => { cur = (cur + d + visible.length) % visible.length; show(); };
    $('.lb-prev', lb).addEventListener('click', () => step(-1));
    $('.lb-next', lb).addEventListener('click', () => step(1));
    lb.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
  }

  function setupFilter(groupSel, els, getCat, emptyEl) {
    const group = $(groupSel);
    group.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-filter]');
      if (!btn) return;
      $$('.chip', group).forEach((c) => c.classList.toggle('is-active', c === btn));
      const f = btn.dataset.filter;
      let count = 0;
      els.forEach((el) => {
        const ok = f === 'all' || getCat(el) === f;
        el.hidden = !ok;
        if (ok) { count++; el.classList.add('is-visible'); }
      });
      if (emptyEl) emptyEl.hidden = count > 0;
    });
    if (emptyEl) emptyEl.hidden = els.length > 0;
  }

  /* ---------- 互動：導覽列、彈窗、淡入 ---------- */
  function setupUI() {
    const nav = $('#nav');
    const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    const toggle = $('.nav-toggle');
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open);
    });
    const isMobileMenu = () => window.matchMedia('(max-width: 1180px)').matches;
    $$('.nav-links a').forEach((a) => a.addEventListener('click', (e) => {
      // 手機版：點「身心旅程」「轉化故事」「課程介紹」「關於老師」只展開／收合子選單，不跳頁
      if (a.classList.contains('nav-drop-top') && isMobileMenu()) {
        e.preventDefault();
        const drop = a.parentElement;
        const open = !drop.classList.contains('is-open');
        $$('.nav-drop').forEach((d) => d.classList.toggle('is-open', d === drop && open));
        return;
      }
      nav.classList.remove('is-open');
      $$('.nav-drop').forEach((d) => d.classList.remove('is-open'));
      a.blur(); // 收起桌機版的下拉選單
      // 轉化故事：不跳到頁面中間，直接打開只有學員分享的「故事視窗」（筆電、桌機、手機都一樣清楚）
      if (a.dataset.stories && openStoriesHub) {
        e.preventDefault();
        openStoriesHub(a.dataset.stories);
        return;
      }
      // 下拉選單的分類：跳到該區塊並套用同名的分類篩選
      if (a.dataset.jump) {
        const chip = $(`[data-filter-group="${a.dataset.jump}"] [data-filter="${a.dataset.cat}"]`);
        if (chip) chip.click();
      }
    }));

    $$('dialog').forEach((d) => {
      $('.modal-close', d).addEventListener('click', () => d.close());
      d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    });
    $('#year').textContent = new Date().getFullYear();
  }

  function observeReveal() {
    const els = $$('.reveal:not(.is-visible)');
    // 同一排的卡片一張接一張淡入（最多延遲 0.45 秒）
    els.forEach((el) => {
      const sibs = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
      if (sibs.length > 1) el.style.transitionDelay = `${Math.min(sibs.indexOf(el) * 0.09, 0.45)}s`;
    });
    if (!('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('is-visible')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach((el) => io.observe(el));

    // 粗體重點字：進到畫面中間時，螢光筆依序畫過去（同一段裡的字一個接一個）
    const marks = $$('.prose strong');
    if (!('IntersectionObserver' in window)) { marks.forEach((m) => m.classList.add('is-lit')); return; }
    const io2 = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const siblings = $$('strong', en.target.closest('.prose'));
        en.target.style.transitionDelay = `${0.3 + siblings.indexOf(en.target) * 0.35}s`;
        en.target.classList.add('is-lit');
        io2.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -25% 0px' });
    marks.forEach((m) => io2.observe(m));
  }

  /* ---------- 小動態：飄起的光點、捲動進度條 ---------- */
  function setupMotion() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // 光點：首頁 16 顆、大地靈氣區塊 10 顆，大小、速度、位置都隨機
    [['.hero', 16], ['#reiki', 22], ['#soul', 14], ['#tarot', 16]].forEach(([sel, n]) => {
      const host = $(sel);
      if (!host || host.hidden) return;
      const box = document.createElement('div');
      box.className = 'motes';
      box.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < n; i++) {
        const m = document.createElement('i');
        const size = sel === '.hero' ? 3 + Math.random() * 7 : 6 + Math.random() * 9;
        m.style.cssText = `left:${Math.random() * 100}%;width:${size}px;height:${size}px;`
          + `animation-duration:${14 + Math.random() * 16}s;animation-delay:${-Math.random() * 30}s;`
          + `--drift:${(Math.random() * 80 - 40).toFixed(0)}px`;
        box.appendChild(m);
      }
      host.prepend(box);
    });
    // 大地靈氣背景：電腦版捲動時圖片緩緩移動，黑貓會慢慢移到主標後面
    // 起點避開海報上方 40% 印好的文字，終點是圖片底部
    const reiki = $('#reiki');
    const wide = window.matchMedia('(min-width: 861px)');
    const panReiki = () => {
      if (!reiki) return;
      if (!wide.matches) { reiki.style.backgroundPositionY = ''; return; }
      const rect = reiki.getBoundingClientRect();
      const imgH = rect.width * 1.9; // 背景寬度是區塊的 190%，圖片是正方形
      const end = Math.min(0, rect.height - imgH);
      const start = Math.max(end, -0.4 * imgH);
      const p = Math.min(1, Math.max(0, (innerHeight - rect.top) / (innerHeight + rect.height)));
      reiki.style.backgroundPositionY = `${Math.round(start + (end - start) * p)}px`;
    };
    // 進度條
    const bar = document.createElement('div');
    bar.className = 'scroll-progress';
    document.body.appendChild(bar);
    let ticking = false;
    const update = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
      panReiki();
      ticking = false;
    };
    addEventListener('resize', update, { passive: true });
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  /* ---------- 節日祝福：有圖片才顯示；填了自動下架日期，過了那天就不顯示 ---------- */
  function renderGreeting(d) {
    const sec = $('#greeting');
    if (!sec) return;
    const parseDay = (s) => {
      const m = String(s || '').match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
      return m ? new Date(+m[1], +m[2] - 1, +m[3], 23, 59, 59) : null;
    };
    const until = parseDay(d.until);
    const on = !!d.image && !(until && new Date() > until);
    sec.hidden = !on;
    if (!on) { $('#greeting-frame').innerHTML = ''; return; }
    const alt = d.alt || '節日祝福';
    const pic = `<img src="${esc(img(d.image))}" alt="${esc(alt)}" loading="eager">`;
    $('#greeting-frame').innerHTML = d.link ? `<a href="${esc(d.link)}" target="_blank" rel="noopener">${pic}</a>` : pic;
  }

  setupUI();
  Promise.all(['site', 'events', 'courses', 'shop', 'shop-settings', 'stories', 'posts', 'gallery', 'soul', 'tarot', 'offers', 'greeting'].map(loadJSON)).then(([site, events, courses, shop, shopSettings, stories, posts, gallery, soul, tarot, offers, greeting]) => {
    // 每個區塊各自執行：某一區出錯（例如檔案只更新了一半）時，其他區塊照常顯示，不會整頁空白
    const safe = (name, fn) => { try { fn(); } catch (err) { console.error(`[${name}] 顯示失敗：`, err); } };
    safe('greeting', () => renderGreeting(greeting || {}));
    safe('site', () => renderSite(site));
    safe('soul', () => renderSoul(soul));
    safe('tarot', () => renderTarot(tarot));
    safe('offers', () => renderOffers(offers));
    safe('motion', () => setupMotion()); // 放在靈魂藍圖顯示之後，才知道要不要在那個區塊加光點
    safe('events', () => renderEvents(events, site));
    safe('shop', () => renderShop(shop, shopSettings, site));
    safe('courses', () => renderCourses(courses, site));
    safe('stories', () => renderStories(stories));
    safe('posts', () => renderPosts(posts));
    safe('gallery', () => renderGallery(gallery));
    observeReveal();
    // 內容是後來才載入的，版面撐開後要重新捲到網址指定的區塊（LINE 圖文選單連結用）
    const target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (target) {
      let touched = false;
      ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach((evt) => addEventListener(evt, () => { touched = true; }, { once: true, passive: true }));
      const jump = () => { if (!touched) target.scrollIntoView({ behavior: 'instant', block: 'start' }); };
      [0, 400, 1200, 2500, 4500].forEach((t) => setTimeout(jump, t));
    }
    // LINE 卡片連結：直接打開指定分類
    //   ?course=bowl／reiki／case／tarot／all  → 課程介紹，自動選好分類
    //   ?story=all／student／bowl／reiki／soul／tarot／case／pet → 打開「轉化故事」視窗的那個分類
    safe('link', () => {
      const p = new URLSearchParams(location.search);
      const CAT = { bowl: '頌缽', reiki: '大地靈氣', soul: '靈魂藍圖', tarot: '塔羅', case: '個案', pet: '寵物', all: 'all', student: 'g-student' };
      const course = CAT[p.get('course')] || p.get('course');
      if (course) {
        const chip = $(`[data-filter-group="courses"] [data-filter="${CSS.escape(course)}"]`);
        if (chip && !chip.hidden) chip.click();
        let touched = false;
        ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach((evt) => addEventListener(evt, () => { touched = true; }, { once: true, passive: true }));
        const jump = () => { if (!touched) $('#courses').scrollIntoView({ behavior: 'instant', block: 'start' }); };
        [0, 400, 1200, 2500].forEach((t) => setTimeout(jump, t));
      }
      const story = CAT[p.get('story')] || p.get('story');
      if (story && openStoriesHub) openStoriesHub(story);
    });
  });
})();
