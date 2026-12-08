/* =====================================================================
   Rare Beauty clone - functionality
   Design (HTML / style.css / utility.css) is NOT changed.
   New UI pieces (bag drawer, search, shade quiz, sort menu) bring their
   own styles below, all prefixed with "rb-" so nothing existing is touched.
   Every feature checks that its elements exist, so this one file works
   on every page.
   ===================================================================== */
(function () {
  "use strict";

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  const money = n => "$" + Number(n).toFixed(2);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const FREE_SHIPPING = 50; // free shipping threshold for the bag progress bar
  const BRAND = "#802549";

  /* ------------------------------------------------------------------
     Styles for the NEW elements only
     ------------------------------------------------------------------ */
  const css = `
  .rb-overlay{position:fixed;inset:0;background:rgba(0,0,0,.35);opacity:0;visibility:hidden;transition:opacity .3s ease,visibility .3s ease;z-index:10000}
  .rb-overlay.rb-open{opacity:1;visibility:visible}
  .rb-drawer{position:fixed;top:0;right:0;height:100vh;width:420px;max-width:100vw;background:#FDFBF8;z-index:10001;transform:translateX(100%);transition:transform .35s ease;display:flex;flex-direction:column;font-family:"Inter",sans-serif;color:#000914}
  .rb-drawer.rb-open{transform:translateX(0)}
  .rb-dhead{display:flex;justify-content:space-between;align-items:center;padding:22px 24px;border-bottom:1px solid #eadfd8}
  .rb-dhead h3{font-family:"Cormorant Garamond",serif;font-weight:500;font-size:1.7rem;color:${BRAND}}
  .rb-x{background:none;border:none;font-size:26px;line-height:1;color:${BRAND};cursor:pointer}
  .rb-ship{padding:14px 24px;font-size:12px;letter-spacing:.5px;color:${BRAND}}
  .rb-bar{height:4px;background:#eadfd8;margin-top:8px;border-radius:4px;overflow:hidden}
  .rb-bar span{display:block;height:100%;width:0;background:${BRAND};transition:width .4s ease}
  .rb-items{flex:1;overflow-y:auto;padding:0 24px}
  .rb-empty{text-align:center;padding:60px 0;font-family:"Cormorant Garamond",serif;font-size:1.4rem;color:${BRAND}}
  .rb-empty button{display:block;margin:18px auto 0}
  .rb-item{display:flex;gap:14px;padding:16px 0;border-bottom:1px solid #eadfd8}
  .rb-item img{width:80px;height:108px;object-fit:cover;background:#f4ece6}
  .rb-info{flex:1;display:flex;flex-direction:column;gap:4px}
  .rb-name{font-family:"Cormorant Garamond",serif;font-size:1.1rem;font-weight:500;line-height:1.1}
  .rb-var{font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#555}
  .rb-row{display:flex;justify-content:space-between;align-items:center;margin-top:auto}
  .rb-qty{display:flex;align-items:center;border:1px solid ${BRAND}}
  .rb-qty button{background:none;border:none;width:28px;height:28px;color:${BRAND};cursor:pointer;font-size:15px}
  .rb-qty span{min-width:22px;text-align:center;font-size:12px}
  .rb-rm{background:none;border:none;border-bottom:1px solid #999;color:#666;font-size:10px;letter-spacing:1px;cursor:pointer;padding:0}
  .rb-price{font-size:13px}
  .rb-foot{padding:18px 24px 24px;border-top:1px solid #eadfd8}
  .rb-sub{display:flex;justify-content:space-between;font-size:13px;letter-spacing:1px;margin-bottom:6px}
  .rb-note{font-size:11px;color:#666;margin-bottom:14px}
  .rb-btn{width:100%;background:${BRAND};color:#fff;border:1px solid ${BRAND};padding:14px;font-family:"Inter",sans-serif;font-size:11px;letter-spacing:5px;cursor:pointer;transition:.3s}
  .rb-btn:hover{background:#fff;color:${BRAND}}
  .rb-btn.rb-ghost{background:transparent;color:${BRAND};width:auto;padding:12px 28px}
  .rb-btn.rb-ghost:hover{background:${BRAND};color:#fff}
  .rb-count{position:absolute;top:-6px;right:-8px;min-width:16px;height:16px;padding:0 4px;border-radius:8px;background:${BRAND};color:#fff;font:600 9px/16px "Inter",sans-serif;text-align:center;pointer-events:none}
  .rb-count[hidden]{display:none}
  .rb-search{position:fixed;left:0;right:0;background:#FDFBF8;z-index:9998;padding:28px 64px 36px;box-shadow:0 12px 24px rgba(0,0,0,.08);opacity:0;visibility:hidden;transform:translateY(-10px);transition:all .3s ease;max-height:75vh;overflow-y:auto;font-family:"Inter",sans-serif}
  .rb-search.rb-open{opacity:1;visibility:visible;transform:translateY(0)}
  .rb-sbox{display:flex;align-items:center;gap:12px;border-bottom:1px solid ${BRAND};padding-bottom:8px}
  .rb-sbox input{flex:1;border:none;background:transparent;font-family:"Cormorant Garamond",serif;font-size:2rem;color:${BRAND};outline:none}
  .rb-sbox input::placeholder{color:#c9a9b6}
  .rb-sres{margin-top:22px;display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:22px}
  .rb-sres a{text-decoration:none;color:#000914;cursor:pointer}
  .rb-sres img{width:100%;aspect-ratio:3/4;object-fit:cover;background:#f4ece6}
  .rb-sres .rb-sname{font-family:"Cormorant Garamond",serif;font-size:1.1rem;margin-top:6px}
  .rb-sres .rb-stype{font-size:10px;letter-spacing:2px;color:${BRAND};text-transform:uppercase}
  .rb-chips{display:flex;flex-wrap:wrap;gap:9px;margin-top:18px}
  .rb-chip{border:1px solid ${BRAND};color:${BRAND};background:transparent;font-size:11px;padding:8px 12px;cursor:pointer;text-decoration:none;transition:.3s}
  .rb-chip:hover{background:${BRAND};color:#fff}
  .rb-slabel{font-size:11px;letter-spacing:3px;color:${BRAND};margin-top:22px}
  .rb-menu{position:absolute;top:calc(100% + 6px);right:0;background:#FDFBF8;border:1px solid #6f0936;min-width:220px;z-index:50;display:none;font-family:"Inter",sans-serif}
  .rb-menu.rb-open{display:block}
  .rb-menu button,.rb-menu label{display:flex;align-items:center;gap:8px;width:100%;text-align:left;background:none;border:none;padding:11px 14px;font-size:12px;color:#6f0936;cursor:pointer}
  .rb-menu button:hover,.rb-menu label:hover{background:#f4ece6}
  .rb-menu .rb-active{font-weight:600}
  .rb-modal{position:fixed;inset:0;z-index:10003;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.35);opacity:0;visibility:hidden;transition:.3s}
  .rb-modal.rb-open{opacity:1;visibility:visible}
  .rb-mbox{background:#FDFBF8;width:min(620px,92vw);padding:40px 44px;position:relative;font-family:"Inter",sans-serif;text-align:center}
  .rb-mbox .rb-x{position:absolute;top:14px;right:18px}
  .rb-step{font-size:10px;letter-spacing:3px;color:${BRAND}}
  .rb-q{font-family:"Cormorant Garamond",serif;font-size:2rem;font-weight:500;margin:10px 0 24px;color:#000914}
  .rb-opts{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  .rb-opt{border:1px solid ${BRAND};background:transparent;color:${BRAND};padding:14px;font-size:11px;letter-spacing:2px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px;transition:.3s}
  .rb-opt:hover,.rb-opt.rb-sel{background:${BRAND};color:#fff}
  .rb-dot{width:18px;height:18px;border-radius:50%;display:inline-block;border:1px solid rgba(0,0,0,.1)}
  .rb-mnav{display:flex;justify-content:space-between;margin-top:22px}
  .rb-link{background:none;border:none;border-bottom:1px solid ${BRAND};color:${BRAND};font-size:11px;letter-spacing:3px;cursor:pointer;padding:0}
  .rb-result-dot{width:90px;height:90px;border-radius:50%;margin:8px auto 14px}
  .rb-msg{font-size:11px;margin-top:8px;letter-spacing:.5px}
  .rb-toast{position:fixed;left:50%;bottom:28px;transform:translate(-50%,20px);background:${BRAND};color:#fff;padding:12px 22px;font:12px "Inter",sans-serif;letter-spacing:1px;opacity:0;transition:.3s;z-index:10005;pointer-events:none}
  .rb-toast.rb-open{opacity:1;transform:translate(-50%,0)}
  body.rb-lock{overflow:hidden}
  .rb-tabs{display:flex;justify-content:center;gap:28px;margin-bottom:18px}
  .rb-tab{background:none;border:none;border-bottom:1px solid transparent;color:#999;font:11px "Inter",sans-serif;letter-spacing:3px;padding:4px 0;cursor:pointer}
  .rb-tab.rb-on{color:${BRAND};border-bottom-color:${BRAND}}
  .rb-form{display:flex;flex-direction:column;gap:12px;text-align:left}
  .rb-form input,.rb-form select{width:100%;border:none;border-bottom:1px solid ${BRAND};background:transparent;padding:10px 2px;font:14px "Inter",sans-serif;color:#000914;outline:none;border-radius:0}
  .rb-form input:focus,.rb-form select:focus{border-bottom-width:2px}
  .rb-two{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .rb-err{color:#c0392b;font-size:12px;min-height:16px;text-align:left}
  .rb-orders{max-height:300px;overflow-y:auto;text-align:left;margin-top:8px}
  .rb-order{display:grid;grid-template-columns:1fr auto;gap:4px;padding:12px 0;border-bottom:1px solid #eadfd8;font-size:13px}
  `;
  const styleTag = document.createElement("style");
  styleTag.textContent = css;
  document.head.appendChild(styleTag);

  /* small toast message */
  const toast = document.createElement("div");
  toast.className = "rb-toast";
  document.body.appendChild(toast);
  let toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("rb-open");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("rb-open"), 2200);
  }

  /* ------------------------------------------------------------------
     1. Navigation: make buttons / labels go to the right page
     ------------------------------------------------------------------ */
  function go(selector, url) {
    $$(selector).forEach(el => {
      el.style.cursor = "pointer";
      el.addEventListener("click", () => { window.location.href = url; });
    });
  }
  go(".nav-logo h1", "index.html");
  go(".shop-now", "shop.html");
  go(".parchase", "shop.html");
  go(".border-btn", "shop.html");
  go(".match-me-btn", "shade-finder.html#match");
  go(".learn-more", "rare-impact.html");
  go(".section-5 .eye", "eye.html");
  go(".section-5 .face", "face.html");
  go(".section-5 .bestseller", "shop.html");

  const footerLinks = {
    "face": "face.html", "eye": "eye.html", "lip": "lip.html", "tools": "tools.html",
    "online only": "online.html", "rare impact": "rare-impact.html",
    "shade match live chat": "shade-finder.html", "about us": "rare-impact.html"
  };
  $$("footer .list li").forEach(li => {
    const url = footerLinks[li.textContent.trim().toLowerCase()];
    if (url) {
      li.style.cursor = "pointer";
      li.addEventListener("click", () => { window.location.href = url; });
    }
  });

  /* Highlight the current category pill on shop pages (same colours as its hover) */
  const page = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  $$(".over-all .nul").forEach(a => {
    if ((a.getAttribute("href") || "").toLowerCase() === page) {
      a.parentElement.style.backgroundColor = "#6f0936";
      a.style.color = "#fdfbf8";
    }
  });

  /* ------------------------------------------------------------------
     2. Shop mega menu (index page) - opens on hover of SHOP
     ------------------------------------------------------------------ */
  const shopLink = $("#shop-link");
  const megaMenu = $(".all-product");
  if (shopLink && megaMenu) {
    let closeTimer;
    const openMenu = () => {
      clearTimeout(closeTimer);
      megaMenu.style.opacity = "1";
      megaMenu.style.visibility = "visible";
      megaMenu.style.transform = "translateY(0)";
    };
    const closeMenu = (now) => {
      clearTimeout(closeTimer);
      closeTimer = setTimeout(() => {
        megaMenu.style.opacity = "";
        megaMenu.style.visibility = "";
        megaMenu.style.transform = "";
      }, now === true ? 0 : 200);
    };
    shopLink.addEventListener("mouseenter", openMenu);
    shopLink.addEventListener("mouseleave", closeMenu);
    megaMenu.addEventListener("mouseenter", openMenu);
    megaMenu.addEventListener("mouseleave", closeMenu);
    window.addEventListener("scroll", () => { if (megaMenu.style.opacity === "1") closeMenu(true); }, { passive: true });

    const menuLinks = { "shop all": "shop.html", "bestsellers": "shop.html", "face": "face.html", "fragrance": "fragrance.html", "new": "shop.html" };
    $$(".hover-img", megaMenu).forEach(item => {
      const label = ($(".hover-text", item) || {}).textContent || "";
      const url = menuLinks[label.trim().toLowerCase()] || "shop.html";
      item.style.cursor = "pointer";
      item.addEventListener("click", () => { window.location.href = url; });
    });
  }

  /* ------------------------------------------------------------------
     3. Bestsellers slider (index page) - now stops at the last product
     ------------------------------------------------------------------ */
  const prev = $(".slider .prev");
  const next = $(".slider .next");
  const sliderTrack = $(".slider .main-product");
  if (prev && next && sliderTrack) {
    const step = 300;
    let current = 0;
    const maxSlide = () => {
      const cards = sliderTrack.children.length;
      const visible = Math.max(1, Math.floor((sliderTrack.parentElement.clientWidth - 141) / step));
      return Math.max(0, cards - visible);
    };
    const update = () => {
      current = Math.min(Math.max(current, 0), maxSlide());
      sliderTrack.style.transform = `translateX(-${current * step}px)`;
      // like the original site: hide the arrow you can't use
      const atStart = current === 0;
      const atEnd = current >= maxSlide();
      prev.style.opacity = atStart ? "0" : "1";
      prev.style.pointerEvents = atStart ? "none" : "auto";
      next.style.opacity = atEnd ? "0" : "1";
      next.style.pointerEvents = atEnd ? "none" : "auto";
    };
    next.addEventListener("click", () => { current++; update(); });
    prev.addEventListener("click", () => { current--; update(); });
    window.addEventListener("resize", update);
    update();
  }

  /* ------------------------------------------------------------------
     4. Shade swatches - every product now has its own working arrows,
        clicking a swatch shows the matching photo and updates the shade name
     ------------------------------------------------------------------ */
  function shadeNameFromSwatch(src) {
    let file = decodeURIComponent(src.split("/").pop() || "");
    file = file.replace(/\.[a-z]+$/i, "").replace(/\s*\(\d+\)\s*/g, "").replace(/^swatch-/, "");
    file = file.replace(/^(los|pb|bg|b|f)-/, "");
    return file.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  }

  $$(".product").forEach(product => {
    const swatches = $$(".move-color", product);
    const images = $$(".image", product);
    const label = $(".text", product);
    const track = $(".shade-track", product);
    const arrowPrev = $(".color-prev", product);
    const arrowNext = $(".color-next", product);

    if (track && arrowPrev && arrowNext) {
      let pos = 0;
      const move = delta => {
        pos += delta;
        const maxMove = Math.min(0, track.parentElement.clientWidth - track.scrollWidth);
        pos = Math.min(0, Math.max(pos, maxMove));
        track.style.transform = `translateX(${pos}px)`;
      };
      arrowNext.addEventListener("click", () => move(-83));
      arrowPrev.addEventListener("click", () => move(83));
    }

    swatches.forEach((sw, index) => {
      sw.title = shadeNameFromSwatch(sw.getAttribute("src"));
      sw.addEventListener("click", () => {
        const name = shadeNameFromSwatch(sw.getAttribute("src"));
        const num = (name.match(/^\d+/) || [])[0];
        const token = num ? `SHADE-${num}_` : name.toUpperCase().replace(/\s+/g, "-");
        let target = images.findIndex(img => decodeURIComponent(img.getAttribute("src")).toUpperCase().includes(token));
        if (target === -1) target = Math.min(index, images.length - 1);

        images.forEach(img => { img.style.display = "none"; });
        if (images[target]) images[target].style.display = "block";
        if (label) label.textContent = name;

        swatches.forEach(s => { s.style.boxShadow = ""; });
        sw.style.boxShadow = `0 0 0 2px #fff, 0 0 0 3px ${BRAND}`;
      });
    });

    /* Fragrance size buttons (10 mL / 50 mL) */
    const sizes = $$(".bottal", product);
    sizes.forEach(btn => {
      btn.style.cursor = "pointer";
      btn.addEventListener("click", () => {
        sizes.forEach(b => { b.style.backgroundColor = ""; b.style.color = ""; b.dataset.rbSel = ""; });
        btn.style.backgroundColor = "#7f2549";
        btn.style.color = "#fff";
        btn.dataset.rbSel = "1";
      });
    });
  });

  /* ------------------------------------------------------------------
     5. Bag / cart (saved in localStorage, works on every page)
     ------------------------------------------------------------------ */
  const CART_KEY = "rb-cart";
  const loadCart = () => { try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch (e) { return []; } };
  const saveCart = c => { try { localStorage.setItem(CART_KEY, JSON.stringify(c)); } catch (e) {} };
  let cart = loadCart();

  const overlay = document.createElement("div");
  overlay.className = "rb-overlay";
  const drawer = document.createElement("aside");
  drawer.className = "rb-drawer";
  drawer.setAttribute("aria-label", "Shopping bag");
  drawer.innerHTML = `
    <div class="rb-dhead"><h3>Your Bag (<span class="rb-dcount">0</span>)</h3><button class="rb-x" aria-label="Close bag">&times;</button></div>
    <div class="rb-ship"><p class="rb-shiptext"></p><div class="rb-bar"><span></span></div></div>
    <div class="rb-items"></div>
    <div class="rb-foot">
      <div class="rb-sub"><span>SUBTOTAL</span><span class="rb-subtotal">$0.00</span></div>
      <p class="rb-note">Taxes and shipping calculated at checkout.</p>
      <button class="rb-btn rb-checkout">CHECKOUT</button>
    </div>`;
  document.body.append(overlay, drawer);

  const bagIcon = $(".bag");
  let badge;
  if (bagIcon) {
    bagIcon.style.position = "relative";
    bagIcon.style.cursor = "pointer";
    badge = document.createElement("span");
    badge.className = "rb-count";
    bagIcon.appendChild(badge);
    bagIcon.addEventListener("click", e => { e.preventDefault(); openDrawer(); });
  }

  function openDrawer() {
    closeSearch();
    drawer.classList.add("rb-open");
    overlay.classList.add("rb-open");
    document.body.classList.add("rb-lock");
  }
  function closeDrawer() {
    drawer.classList.remove("rb-open");
    overlay.classList.remove("rb-open");
    document.body.classList.remove("rb-lock");
  }
  $(".rb-x", drawer).addEventListener("click", closeDrawer);
  overlay.addEventListener("click", () => { closeDrawer(); closeModal(); });
  /* ------------------------------------------------------------------
     5b. Database connection (PHP + MySQL)
         Works when the site is opened through XAMPP (http://localhost/...).
         Opened as a plain file, the bag keeps working from localStorage.
     ------------------------------------------------------------------ */
  const API = /^https?:$/.test(location.protocol) ? "api/" : null;
  let dbMode = false;      // true once PHP + MySQL answer
  let user = null;         // signed-in row from the users table
  let serverItems = [];    // this user's cart_items from the database
  // the bestseller foundation card uses another shade photo of the same product
  const KEY_ALIAS = { "SU26-ECOMM-TTM-MATTE-FOUNDATION-SHADE-1": "SU26-ECOMM-TTM-MATTE-FOUNDATION-SHADE-9" };

  function imageKey(path) { // same rule as image_key() in api/config.php
    let b = decodeURIComponent(String(path || "")).replace(/\\/g, "/").split("/").pop();
    b = b.replace(/\.[a-z0-9]+$/i, "").replace(/\s*\(\d+\)\s*/g, "").replace(/_\d+x$/i, "");
    b = b.toUpperCase();
    return KEY_ALIAS[b] || b;
  }

  async function api(path, data) {
    const opt = data === undefined
      ? { credentials: "same-origin" }
      : { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) };
    const res = await fetch(API + path, opt);
    let json;
    try { json = await res.json(); } catch (e) { throw new Error("The server did not answer. Is Apache running in XAMPP?"); }
    if (!json.ok) { const err = new Error(json.error || "Something went wrong."); err.login = !!json.login; throw err; }
    return json;
  }

  const useServerCart = () => dbMode && !!user;
  function bagItems() {
    return useServerCart()
      ? serverItems.map(i => ({ id: i.cart_item_id, name: i.name, price: +i.price, img: i.image_url, variant: "", qty: +i.quantity }))
      : cart;
  }
  const priceText = n => "$" + (Number(n) % 1 ? Number(n).toFixed(2) : Number(n));

  /* put the database name, price and stock on every product card */
  function syncProducts() {
    return api("products.php").then(r => {
      const byKey = {};
      r.products.forEach(p => { byKey[p.key] = p; });
      $$(".product").forEach(card => {
        const img = $(".image", card);
        const p = img && byKey[imageKey(img.getAttribute("src"))];
        if (!p) return;
        card.dataset.productId = p.product_id;
        card.dataset.stock = p.stock_quantity;
        card.dataset.rbPrice = p.price;
        card.dataset.rbName = p.name.toLowerCase();
        const name = $(".browny", card);
        if (name) name.textContent = p.name;
        const btn = $(".dollor", card);
        if (btn) {
          btn.textContent = p.stock_quantity > 0 ? `ADD TO BAG . ${priceText(p.price)}` : "SOLD OUT";
          btn.disabled = p.stock_quantity < 1;
        }
      });
      pageProducts.forEach(pp => { pp.name = (($(".browny", pp.el) || {}).textContent || "").trim(); });
    });
  }

  function loadServerCart() {
    return api("cart.php").then(r => { serverItems = r.items; renderCart(); });
  }

  /* after sign in, move the guest bag (localStorage) into the database */
  function mergeGuestBag() {
    const items = cart.filter(i => i.product_id).map(i => ({ product_id: i.product_id, quantity: i.qty }));
    const done = () => { cart = []; saveCart(cart); };
    if (!items.length) { done(); return loadServerCart(); }
    return api("cart.php?action=merge", { items }).then(r => { serverItems = r.items; done(); renderCart(); });
  }

  $(".rb-checkout", drawer).addEventListener("click", () => {
    if (!bagItems().length) return showToast("Your bag is empty");
    if (!dbMode) {
      return showToast(API ? "Database not connected. Start Apache and MySQL in XAMPP." : "Checkout needs the database: open the site through XAMPP (http://localhost)");
    }
    closeDrawer();
    if (!user) return openAccount("Sign in to check out. Your bag is saved.", true);
    openCheckout();
  });

  function renderCart() {
    const items = bagItems();
    const count = items.reduce((n, i) => n + i.qty, 0);
    const total = items.reduce((n, i) => n + i.qty * i.price, 0);
    if (badge) { badge.textContent = count; badge.hidden = count === 0; }
    $(".rb-dcount", drawer).textContent = count;
    $(".rb-subtotal", drawer).textContent = money(total);

    const left = FREE_SHIPPING - total;
    $(".rb-shiptext", drawer).textContent = left > 0
      ? `You're ${money(left)} away from free standard shipping`
      : "You've unlocked free standard shipping!";
    $(".rb-bar span", drawer).style.width = Math.min(100, (total / FREE_SHIPPING) * 100) + "%";

    const box = $(".rb-items", drawer);
    if (!items.length) {
      box.innerHTML = `<div class="rb-empty">Your bag is empty<button class="rb-btn rb-ghost rb-shopnow">SHOP NOW</button></div>`;
      $(".rb-shopnow", box).addEventListener("click", () => { window.location.href = "shop.html"; });
      return;
    }
    box.innerHTML = items.map((item, i) => `
      <div class="rb-item">
        <img src="${esc(item.img)}" alt="">
        <div class="rb-info">
          <div class="rb-name">${esc(item.name)}</div>
          ${item.variant ? `<div class="rb-var">${esc(item.variant)}</div>` : ""}
          <div class="rb-row">
            <div class="rb-qty"><button data-a="dec" data-i="${i}" aria-label="Decrease">&minus;</button><span>${item.qty}</span><button data-a="inc" data-i="${i}" aria-label="Increase">+</button></div>
            <span class="rb-price">${money(item.price * item.qty)}</span>
          </div>
          <div><button class="rb-rm" data-a="rm" data-i="${i}">REMOVE</button></div>
        </div>
      </div>`).join("");
  }
  $(".rb-items", drawer).addEventListener("click", e => {
    const b = e.target.closest("button[data-a]");
    if (!b) return;
    const i = +b.dataset.i;
    if (useServerCart()) {
      const item = bagItems()[i];
      const qty = b.dataset.a === "inc" ? item.qty + 1 : b.dataset.a === "dec" ? item.qty - 1 : 0;
      api("cart.php?action=update", { cart_item_id: item.id, quantity: qty })
        .then(r => { serverItems = r.items; renderCart(); })
        .catch(err => showToast(err.message));
      return;
    }
    if (b.dataset.a === "inc") cart[i].qty++;
    if (b.dataset.a === "dec") cart[i].qty--;
    if (b.dataset.a === "rm" || cart[i].qty <= 0) cart.splice(i, 1);
    saveCart(cart);
    renderCart();
  });

  function addToBag(item) {
    if (useServerCart() && item.product_id) {
      api("cart.php?action=add", { product_id: item.product_id, quantity: 1 })
        .then(r => { serverItems = r.items; renderCart(); openDrawer(); })
        .catch(err => showToast(err.message));
      return;
    }
    const key = item.name + "|" + (item.variant || "");
    const found = cart.find(c => c.key === key);
    if (found) found.qty++;
    else cart.push({ ...item, key, qty: 1 });
    saveCart(cart);
    renderCart();
    openDrawer();
  }

  function productData(product, button) {
    const name = (($(".browny", product) || {}).textContent || "Rare Beauty product").trim();
    const price = parseFloat(((button.textContent || "").match(/\$\s*(\d+(?:\.\d+)?)/) || [0, 0])[1]);
    const imgs = $$(".image", product);
    const shown = imgs.find(img => getComputedStyle(img).display !== "none") || imgs[0];
    const parts = [];
    const shade = $(".text", product);
    if (shade && shade.textContent.trim()) parts.push(shade.textContent.trim());
    const sizes = $$(".bottal", product);
    if (sizes.length) {
      let sel = sizes.find(b => b.dataset.rbSel === "1");
      if (!sel) { sel = sizes[0]; sel.click(); }
      parts.push(sel.textContent.trim());
    }
    return {
      name, price,
      img: shown ? shown.getAttribute("src") : "",
      variant: parts.join(" · "),
      product_id: +product.dataset.productId || null
    };
  }

  $$(".product .dollor").forEach(btn => {
    btn.addEventListener("click", () => {
      const product = btn.closest(".product");
      addToBag(productData(product, btn));
      const original = btn.textContent;
      btn.textContent = "ADDED TO BAG ✓";
      btn.disabled = true;
      setTimeout(() => { btn.textContent = original; btn.disabled = false; }, 1400);
    });
  });

  renderCart();
  // keep the guest bag in sync if it is changed in another tab
  window.addEventListener("storage", e => { if (e.key === CART_KEY) { cart = loadCart(); renderCart(); } });

  /* ------------------------------------------------------------------
     5c. Account (sign in / create account / my orders) and Checkout
     ------------------------------------------------------------------ */
  const acct = document.createElement("div");
  acct.className = "rb-modal";
  acct.innerHTML = `<div class="rb-mbox" role="dialog" aria-label="Account"><button class="rb-x" aria-label="Close">&times;</button><div class="rb-abody"></div></div>`;
  document.body.appendChild(acct);
  const abody = $(".rb-abody", acct);
  let afterLogin = null;

  function showAcct() { acct.classList.add("rb-open"); document.body.classList.add("rb-lock"); }
  function closeAcct() {
    acct.classList.remove("rb-open");
    if (!drawer.classList.contains("rb-open")) document.body.classList.remove("rb-lock");
  }
  $(".rb-x", acct).addEventListener("click", closeAcct);
  acct.addEventListener("click", e => { if (e.target === acct) closeAcct(); });

  const statusLabel = s => String(s || "").replace(/_/g, " ").toUpperCase();

  function openAccount(note, thenCheckout) {
    if (!dbMode) {
      return showToast(API ? "Database not connected. Start Apache and MySQL in XAMPP." : "Accounts need the database: open the site through XAMPP (http://localhost)");
    }
    afterLogin = thenCheckout ? openCheckout : null;
    if (user) return renderProfile();
    renderAuth("login", note);
    showAcct();
  }

  function renderAuth(view, note) {
    const login = view === "login";
    abody.innerHTML = `
      <div class="rb-tabs">
        <button class="rb-tab ${login ? "rb-on" : ""}" data-v="login">SIGN IN</button>
        <button class="rb-tab ${!login ? "rb-on" : ""}" data-v="register">CREATE ACCOUNT</button>
      </div>
      ${note ? `<p class="rb-note" style="text-align:center">${esc(note)}</p>` : ""}
      <form class="rb-form" novalidate>
        ${login ? "" : `<input name="full_name" placeholder="Full name" autocomplete="name">`}
        <input name="email" type="email" placeholder="Email" autocomplete="email">
        ${login ? "" : `<input name="phone" placeholder="Mobile # (optional)" autocomplete="tel">`}
        <input name="password" type="password" placeholder="Password${login ? "" : " (at least 6 characters)"}" autocomplete="${login ? "current-password" : "new-password"}">
        <p class="rb-err"></p>
        <button class="rb-btn" type="submit">${login ? "SIGN IN" : "CREATE ACCOUNT"}</button>
      </form>`;
    $$(".rb-tab", abody).forEach(t => t.addEventListener("click", () => renderAuth(t.dataset.v, note)));
    const form = $("form", abody);
    form.addEventListener("submit", e => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      const btn = $("button[type=submit]", form);
      btn.disabled = true;
      api(`auth.php?action=${login ? "login" : "register"}`, data)
        .then(r => {
          user = r.user;
          return mergeGuestBag().then(() => {
            showToast(`Welcome, ${user.full_name.split(" ")[0]}!`);
            if (afterLogin) { const next = afterLogin; afterLogin = null; closeAcct(); next(); }
            else renderProfile();
          });
        })
        .catch(err => { $(".rb-err", form).textContent = err.message; })
        .finally(() => { btn.disabled = false; });
    });
    setTimeout(() => { const f = $("input", form); if (f) f.focus(); }, 50);
  }

  function renderProfile() {
    abody.innerHTML = `
      <div class="rb-step">MY ACCOUNT</div>
      <div class="rb-q" style="margin-bottom:4px">${esc(user.full_name)}</div>
      <p class="rb-note" style="text-align:center">${esc(user.email)}</p>
      <div class="rb-slabel" style="text-align:left">MY ORDERS</div>
      <div class="rb-orders"><p class="rb-note">Loading…</p></div>
      <div class="rb-mnav"><button class="rb-link rb-logout">SIGN OUT</button><span></span></div>`;
    showAcct();
    $(".rb-logout", abody).addEventListener("click", () => {
      api("auth.php?action=logout", {}).then(() => {
        user = null; serverItems = []; renderCart(); closeAcct(); showToast("You're signed out");
      });
    });
    api("orders.php").then(r => {
      const box = $(".rb-orders", abody);
      if (!box) return;
      box.innerHTML = r.orders.length ? r.orders.map(o => `
        <div class="rb-order">
          <div><strong>#${o.order_id}</strong><br><span class="rb-var">${esc(String(o.order_date).slice(0, 10))} · ${o.items} item${o.items === 1 ? "" : "s"}</span></div>
          <div style="text-align:right">${money(o.total_amount)}<br><span class="rb-var">${statusLabel(o.status)}</span></div>
          <div class="rb-var" style="grid-column:1/-1">Payment: ${esc(statusLabel(o.method))} (${statusLabel(o.payment_status)}) · Shipment: ${statusLabel(o.shipment_status || "not created")}${o.tracking_number ? " · " + esc(o.tracking_number) : ""}</div>
        </div>`).join("") : `<p class="rb-note">No orders yet.</p>`;
    }).catch(err => { const box = $(".rb-orders", abody); if (box) box.innerHTML = `<p class="rb-err">${esc(err.message)}</p>`; });
  }

  function openCheckout() {
    const items = bagItems();
    const total = items.reduce((n, i) => n + i.qty * i.price, 0);
    abody.innerHTML = `
      <div class="rb-step">CHECKOUT</div>
      <div class="rb-q" style="margin-bottom:6px">Shipping details</div>
      <p class="rb-note" style="text-align:center">${items.reduce((n, i) => n + i.qty, 0)} items · ${money(total)}</p>
      <form class="rb-form" novalidate>
        <input name="phone" placeholder="Mobile #" value="${esc(user.phone || "")}" autocomplete="tel">
        <input name="street" placeholder="House / street" autocomplete="street-address">
        <div class="rb-two"><input name="city" placeholder="City" autocomplete="address-level2"><input name="state" placeholder="Province" autocomplete="address-level1"></div>
        <div class="rb-two"><input name="postal_code" placeholder="Postal code" autocomplete="postal-code"><input name="country" placeholder="Country" value="Pakistan" autocomplete="country-name"></div>
        <select name="method">
          <option value="cod">Cash on delivery</option>
          <option value="card">Card</option>
          <option value="easypaisa">EasyPaisa</option>
          <option value="jazzcash">JazzCash</option>
          <option value="bank_transfer">Bank transfer</option>
        </select>
        <p class="rb-note">No payment is taken in this project: the payment is saved as pending.</p>
        <p class="rb-err"></p>
        <button class="rb-btn" type="submit">PLACE ORDER · ${money(total)}</button>
      </form>`;
    showAcct();
    const form = $("form", abody);
    api("orders.php?action=addresses").then(r => {
      const a = r.addresses[0];
      if (!a) return;
      ["street", "city", "state", "postal_code", "country"].forEach(k => { form[k].value = a[k] || form[k].value; });
    }).catch(() => {});
    form.addEventListener("submit", e => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      const btn = $("button[type=submit]", form);
      btn.disabled = true;
      api("checkout.php", data)
        .then(r => {
          serverItems = [];
          renderCart();
          syncProducts().catch(() => {});
          abody.innerHTML = `
            <div class="rb-step">THANK YOU</div>
            <div class="rb-q">Order #${r.order_id} is placed</div>
            <p style="font-size:13px;margin-bottom:22px">Total ${money(r.total)} · ${r.method === "cod" ? "Pay on delivery" : "Payment pending"}.<br>You can track it in My Account.</p>
            <button class="rb-btn rb-ghost rb-myacct">MY ORDERS</button>`;
          $(".rb-myacct", abody).addEventListener("click", renderProfile);
        })
        .catch(err => {
          $(".rb-err", form).textContent = err.message;
          if (err.login) { user = null; renderAuth("login", "Please sign in again."); }
        })
        .finally(() => { if (btn.isConnected) btn.disabled = false; });
    });
  }

  const accountIcon = $(".account");
  if (accountIcon) {
    accountIcon.addEventListener("click", e => { e.preventDefault(); openAccount(); });
  }

  /* start: is PHP + MySQL there? */
  if (API) {
    api("auth.php?action=me")
      .then(r => {
        dbMode = true;
        user = r.user;
        syncProducts().catch(err => console.warn(err));
        if (user) return mergeGuestBag();
      })
      .catch(err => { dbMode = false; console.warn("Rare Beauty: database not connected -", err.message); });
  }

  /* ------------------------------------------------------------------
     6. Search
     ------------------------------------------------------------------ */
  const categories = [
    { name: "Shop All", url: "shop.html" }, { name: "Face", url: "face.html" },
    { name: "Eye", url: "eye.html" }, { name: "Lip", url: "lip.html" },
    { name: "Body", url: "body.html" }, { name: "Fragrance", url: "fragrance.html" },
    { name: "Tools", url: "tools.html" }, { name: "Online Only", url: "online.html" },
    { name: "Shade Finder", url: "shade-finder.html" }, { name: "Rare Impact", url: "rare-impact.html" }
  ];
  const pageProducts = $$(".product").map(p => {
    const img = $(".image", p);
    return {
      el: p,
      name: (($(".browny", p) || {}).textContent || "").trim(),
      img: img ? img.getAttribute("src") : ""
    };
  }).filter(p => p.name);

  const searchPanel = document.createElement("div");
  searchPanel.className = "rb-search";
  searchPanel.innerHTML = `
    <div class="rb-sbox"><input type="text" placeholder="What are you looking for?" aria-label="Search"><button class="rb-x" aria-label="Close search">&times;</button></div>
    <div class="rb-slabel">POPULAR CATEGORIES</div>
    <div class="rb-chips"></div>
    <div class="rb-slabel rb-plabel"></div>
    <div class="rb-sres"></div>`;
  document.body.appendChild(searchPanel);
  const sInput = $("input", searchPanel);

  function renderSearch() {
    const q = sInput.value.trim().toLowerCase();
    const cats = categories.filter(c => !q || c.name.toLowerCase().includes(q));
    $(".rb-chips", searchPanel).innerHTML = cats.map(c => `<a class="rb-chip" href="${c.url}">${esc(c.name)}</a>`).join("");
    const seen = new Set();
    const prods = pageProducts.filter(p => {
      if (seen.has(p.name) || (q && !p.name.toLowerCase().includes(q))) return false;
      seen.add(p.name);
      return true;
    });
    $(".rb-plabel", searchPanel).textContent = prods.length ? (q ? `PRODUCTS (${prods.length})` : "PRODUCTS ON THIS PAGE") : (q ? `NO PRODUCTS FOUND FOR "${q.toUpperCase()}"` : "");
    $(".rb-sres", searchPanel).innerHTML = prods.map((p, i) => `
      <a data-i="${pageProducts.indexOf(p)}"><img src="${esc(p.img)}" alt=""><div class="rb-sname">${esc(p.name)}</div></a>`).join("");
  }
  $(".rb-sres", searchPanel).addEventListener("click", e => {
    const a = e.target.closest("a[data-i]");
    if (!a) return;
    const p = pageProducts[+a.dataset.i];
    closeSearch();
    const slider = p.el.closest(".slider");
    (slider || p.el).scrollIntoView({ behavior: "smooth", block: "center" });
  });
  sInput.addEventListener("input", renderSearch);
  sInput.addEventListener("keydown", e => {
    if (e.key !== "Enter") return;
    const first = $(".rb-sres a, .rb-chips a", searchPanel);
    if (first) first.click();
  });
  $(".rb-x", searchPanel).addEventListener("click", closeSearch);

  function openSearch() {
    const header = $("header");
    searchPanel.style.top = (header ? header.offsetHeight : 0) + "px";
    renderSearch();
    searchPanel.classList.add("rb-open");
    setTimeout(() => sInput.focus(), 50);
  }
  function closeSearch() { searchPanel.classList.remove("rb-open"); }
  $$(".search, .search-img").forEach(el => {
    el.style.cursor = "pointer";
    el.addEventListener("click", () => searchPanel.classList.contains("rb-open") ? closeSearch() : openSearch());
  });
  document.addEventListener("click", e => {
    if (searchPanel.classList.contains("rb-open") && !searchPanel.contains(e.target) && !e.target.closest(".search-icon")) closeSearch();
  });

  /* ------------------------------------------------------------------
     7. Shop / category pages: Sort + Filters
     ------------------------------------------------------------------ */
  const grid = $(".main-product.min");
  const sortBtn = $(".sort-btn");
  const filterBtn = $(".filter-btn");
  if (grid && (sortBtn || filterBtn)) {
    const cards = Array.from(grid.children).filter(c => c.classList.contains("product"));
    cards.forEach((c, i) => {
      c.dataset.rbOrder = i;
      const b = $(".dollor", c);
      c.dataset.rbPrice = b ? parseFloat((b.textContent.match(/\$\s*(\d+(?:\.\d+)?)/) || [0, 0])[1]) : 0;
      c.dataset.rbName = (($(".browny", c) || {}).textContent || "").trim().toLowerCase();
    });
    const btnPart = (sortBtn || filterBtn).parentElement;
    btnPart.style.position = "relative";

    const makeMenu = html => {
      const m = document.createElement("div");
      m.className = "rb-menu";
      m.innerHTML = html;
      btnPart.appendChild(m);
      return m;
    };

    if (sortBtn) {
      const sorts = [["featured", "Featured"], ["low", "Price: Low to High"], ["high", "Price: High to Low"], ["az", "Name: A to Z"], ["za", "Name: Z to A"]];
      const sortMenu = makeMenu(sorts.map(([k, t]) => `<button data-sort="${k}">${t}</button>`).join(""));
      sortBtn.addEventListener("click", e => { e.stopPropagation(); filterMenu && filterMenu.classList.remove("rb-open"); sortMenu.classList.toggle("rb-open"); });
      sortMenu.addEventListener("click", e => {
        const b = e.target.closest("button[data-sort]");
        if (!b) return;
        const k = b.dataset.sort;
        const sorted = cards.slice().sort((a, c) => {
          if (k === "low") return a.dataset.rbPrice - c.dataset.rbPrice;
          if (k === "high") return c.dataset.rbPrice - a.dataset.rbPrice;
          if (k === "az") return a.dataset.rbName.localeCompare(c.dataset.rbName);
          if (k === "za") return c.dataset.rbName.localeCompare(a.dataset.rbName);
          return a.dataset.rbOrder - c.dataset.rbOrder;
        });
        sorted.forEach(c => grid.appendChild(c));
        $$("button", sortMenu).forEach(x => x.classList.toggle("rb-active", x === b));
        sortMenu.classList.remove("rb-open");
      });
    }

    var filterMenu;
    if (filterBtn) {
      const ranges = [["0-30", "Under $30"], ["30-60", "$30 – $60"], ["60-9999", "Over $60"]];
      filterMenu = makeMenu(ranges.map(([k, t]) => `<label><input type="checkbox" value="${k}"> ${t}</label>`).join("") + `<button class="rb-clear">Clear filters</button>`);
      filterMenu.style.right = "auto";
      filterMenu.style.left = "0";
      filterBtn.addEventListener("click", e => { e.stopPropagation(); $$(".rb-menu", btnPart).forEach(m => m !== filterMenu && m.classList.remove("rb-open")); filterMenu.classList.toggle("rb-open"); });
      const applyFilter = () => {
        const active = $$("input:checked", filterMenu).map(i => i.value.split("-").map(Number));
        let shown = 0;
        cards.forEach(c => {
          const p = +c.dataset.rbPrice;
          const ok = !active.length || active.some(([lo, hi]) => p >= lo && p < hi);
          c.style.display = ok ? "" : "none";
          if (ok) shown++;
        });
        if (active.length) showToast(`${shown} product${shown === 1 ? "" : "s"} found`);
      };
      filterMenu.addEventListener("change", applyFilter);
      $(".rb-clear", filterMenu).addEventListener("click", () => { $$("input", filterMenu).forEach(i => { i.checked = false; }); applyFilter(); });
      filterMenu.addEventListener("click", e => e.stopPropagation());
    }
    document.addEventListener("click", () => $$(".rb-menu", btnPart).forEach(m => m.classList.remove("rb-open")));
  }

  /* ------------------------------------------------------------------
     8. Community photo animation (index page) - clean play / pause
     ------------------------------------------------------------------ */
  const playBtn = $(".play-photo");
  const animation = $(".animation");
  if (playBtn && animation) {
    const text = $(".beauty-container-text");
    const imgs = $(".beauty-container-imgs");
    let started = false;
    let playing = false;
    playBtn.addEventListener("click", () => {
      if (!started) {
        animation.style.animation = "slider 40s linear forwards";
        started = true;
        playing = true;
      } else {
        playing = !playing;
        animation.style.animationPlayState = playing ? "running" : "paused";
      }
      playBtn.textContent = playing ? "Pause photo animation" : "Play photo animation";
    });
    animation.addEventListener("animationend", () => {
      animation.style.animation = "none";
      if (text) text.style.order = "1";
      if (imgs) imgs.style.order = "2";
      started = false;
      playing = false;
      playBtn.textContent = "Play photo animation";
    });
  }

  /* ------------------------------------------------------------------
     9. Newsletter (email + mobile) with validation
     ------------------------------------------------------------------ */
  $$(".join-us").forEach(btn => {
    btn.addEventListener("click", e => {
      e.preventDefault();
      const wrap = btn.closest(".parent-mail");
      const input = wrap && $("input", wrap);
      if (!input) return;
      let msg = $(".rb-msg", wrap.parentElement);
      if (!msg) {
        msg = document.createElement("p");
        msg.className = "rb-msg";
        wrap.insertAdjacentElement("afterend", msg);
      }
      const v = input.value.trim();
      const isPhone = input.id === "mobile";
      const ok = isPhone ? /^\+?[\d\s()-]{10,16}$/.test(v) : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
      if (!v) {
        msg.textContent = isPhone ? "Please enter your mobile number." : "Please enter your email address.";
        msg.style.color = "#c0392b";
      } else if (!ok) {
        msg.textContent = isPhone ? "Please enter a valid mobile number." : "Please enter a valid email address.";
        msg.style.color = "#c0392b";
      } else {
        msg.textContent = isPhone ? "Thanks! You're signed up for texts." : "Thanks for joining! Check your inbox for updates.";
        msg.style.color = "";
        input.value = "";
        input.blur();
      }
    });
  });
  $$(".parent-mail input").forEach(inp => inp.addEventListener("keydown", e => {
    if (e.key === "Enter") { const b = $(".join-us", inp.closest(".parent-mail")); if (b) b.click(); }
  }));

  /* ------------------------------------------------------------------
     10. Foundation Shade Finder quiz (MATCH ME) - 4 simple steps
     ------------------------------------------------------------------ */
  const depths = [
    { label: "FAIR", base: 1, color: "#f3dcc8" }, { label: "LIGHT", base: 7, color: "#ebcaa9" },
    { label: "LIGHT MEDIUM", base: 15, color: "#d9ab83" }, { label: "MEDIUM", base: 23, color: "#c08b60" },
    { label: "MEDIUM DEEP", base: 33, color: "#93613d" }, { label: "DEEP", base: 43, color: "#5e3a23" }
  ];
  const steps = [
    { q: "What is your skin depth?", key: "depth", opts: depths.map(d => ({ t: d.label, dot: d.color })) },
    { q: "What is your undertone?", key: "tone", opts: [{ t: "COOL" }, { t: "NEUTRAL" }, { t: "WARM" }, { t: "OLIVE" }] },
    { q: "How does your skin react to the sun?", key: "sun", opts: [{ t: "BURNS EASILY" }, { t: "BURNS, THEN TANS" }, { t: "TANS EASILY" }, { t: "RARELY BURNS" }] },
    { q: "What is your skin type?", key: "type", opts: [{ t: "DRY" }, { t: "NORMAL" }, { t: "OILY" }, { t: "COMBINATION" }] }
  ];
  const modal = document.createElement("div");
  modal.className = "rb-modal";
  modal.innerHTML = `<div class="rb-mbox" role="dialog" aria-label="Shade finder"><button class="rb-x" aria-label="Close">&times;</button><div class="rb-mbody"></div></div>`;
  document.body.appendChild(modal);
  let answers = {};
  let stepIndex = 0;

  function renderStep() {
    const body = $(".rb-mbody", modal);
    if (stepIndex < steps.length) {
      const s = steps[stepIndex];
      body.innerHTML = `
        <div class="rb-step">STEP ${stepIndex + 1} OF ${steps.length}</div>
        <div class="rb-q">${s.q}</div>
        <div class="rb-opts">${s.opts.map((o, i) => `<button class="rb-opt ${answers[s.key] === i ? "rb-sel" : ""}" data-i="${i}">${o.dot ? `<span class="rb-dot" style="background:${o.dot}"></span>` : ""}${o.t}</button>`).join("")}</div>
        <div class="rb-mnav">${stepIndex > 0 ? `<button class="rb-link rb-back">BACK</button>` : "<span></span>"}<span></span></div>`;
      $$(".rb-opt", body).forEach(b => b.addEventListener("click", () => {
        answers[s.key] = +b.dataset.i;
        stepIndex++;
        renderStep();
      }));
      const back = $(".rb-back", body);
      if (back) back.addEventListener("click", () => { stepIndex--; renderStep(); });
      return;
    }
    const d = depths[answers.depth];
    const tone = steps[1].opts[answers.tone].t;
    const num = d.base + answers.tone * 2 + (answers.sun > 1 ? 1 : 0);
    const shade = `${num} ${d.label} ${tone}`.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
    const tip = ["Prep with a hydrating moisturizer for a smooth, comfortable finish.", "Apply a thin layer and build where you need more coverage.", "Set your T-zone lightly to keep shine in check all day.", "Set only where you get shiny and keep the rest soft."][answers.type];
    body.innerHTML = `
      <div class="rb-step">YOUR PERFECT MATCH</div>
      <div class="rb-q">True to Myself Natural Matte Longwear Foundation</div>
      <div class="rb-result-dot" style="background:${d.color}"></div>
      <div class="rb-q" style="margin:0 0 8px;font-size:1.6rem;color:${BRAND}">${shade}</div>
      <p style="font-size:13px;margin-bottom:22px">${tip}</p>
      <button class="rb-btn rb-addshade">ADD TO BAG · $78</button>
      <div class="rb-mnav"><button class="rb-link rb-restart">START OVER</button><span></span></div>`;
    $(".rb-addshade", body).addEventListener("click", () => {
      closeModal();
      addToBag({ name: "True to Myself Natural Matte Longwear Foundation", price: 78, img: "img/SU26-ECOMM-TTM-MATTE-FOUNDATION-SHADE-1_540x.jpg", variant: shade });
    });
    $(".rb-restart", body).addEventListener("click", () => { answers = {}; stepIndex = 0; renderStep(); });
  }
  function openModal() {
    answers = {};
    stepIndex = 0;
    renderStep();
    modal.classList.add("rb-open");
    document.body.classList.add("rb-lock");
  }
  function closeModal() {
    modal.classList.remove("rb-open");
    if (!drawer.classList.contains("rb-open")) document.body.classList.remove("rb-lock");
  }
  $(".rb-x", modal).addEventListener("click", closeModal);
  modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
  $$(".shade-me").forEach(b => b.addEventListener("click", openModal));
  if (location.hash === "#match" && $(".shade-me")) setTimeout(openModal, 300);

  /* ------------------------------------------------------------------
     11. Escape key closes whatever is open
     ------------------------------------------------------------------ */
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    closeDrawer();
    closeSearch();
    closeModal();
    closeAcct();
  });
})();
