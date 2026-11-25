/* WIAN wishlist ("like" hearts) + account links.
   - Adds a heart to every product card (.pcard and .product-card), on any page.
   - Saved in this browser (localStorage "wian-wishlist") so it works with no account.
   - When the customer is signed in (accounts switched on in cloud-config.js), the list and
     "My car" are synced to their WIAN account so they see the same list on every device.
   Loaded by garage.js, which is on every page. Exposes window.wianWishlist. */
(function () {
  if (window.wianWishlist) return;
  var KEY = "wian-wishlist", GONE = "wian-wishlist-removed", CAR = "wian-my-car", MAX = 200;

  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function clean(s, n) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, n || 140); }

  function list() { var l = read(KEY, []); return Array.isArray(l) ? l : []; }
  function removed() { var r = read(GONE, {}); return r && typeof r === "object" ? r : {}; }
  function has(k) { return list().some(function (i) { return i.k === k; }); }

  /* ---------- read a product from its card ---------- */
  var PAGE_BRAND = { "/products/kn/": "K&N", "/products/bmc/": "BMC" };
  function fromCard(card) {
    var t = function (sel) { var e = card.querySelector(sel); return e ? clean(e.textContent) : ""; };
    var img = card.querySelector("img"); var src = img ? img.getAttribute("src") || "" : "";
    if (!/^\/?assets\/[\w\/.-]+\.(webp|png|jpe?g|svg)$/i.test(src)) src = "";
    else if (src.charAt(0) !== "/") src = "/" + src;
    var it;
    if (card.classList.contains("pcard")) {
      var mk = t(".pmake").split(" · ");
      it = { brand: mk[0] || "", group: mk[1] || "", title: t("h3"), part: t(".pline b"), price: t(".pprice") };
    } else {
      var part = t("h3");
      var kick = t(".product-kicker, .product-type"), veh = t(".vehicle-summary");
      it = { brand: PAGE_BRAND[location.pathname] || "", group: kick, title: veh ? (kick ? kick.charAt(0) + kick.slice(1).toLowerCase() + " for " : "") + veh : part, part: part, price: t(".price-note") };
    }
    if (!it.title && !it.part) return null;
    it.img = src; it.url = location.pathname;
    it.k = clean(location.pathname + "|" + (it.part || it.title) + "|" + it.brand, 200);
    return it;
  }

  /* ---------- change the list ---------- */
  function setLiked(item, on) {
    var l = list().filter(function (i) { return i.k !== item.k; });
    var gone = removed();
    if (on) { item.added = Date.now(); l.unshift(item); delete gone[item.k]; }
    else { gone[item.k] = Date.now(); }
    write(KEY, l.slice(0, MAX)); write(GONE, trimGone(gone));
    changed();
  }
  function remove(k) { var it = list().filter(function (i) { return i.k === k; })[0]; if (it) setLiked(it, false); }
  function clear() { var g = removed(); list().forEach(function (i) { g[i.k] = Date.now(); }); write(KEY, []); write(GONE, trimGone(g)); changed(); }
  function trimGone(g) { var ks = Object.keys(g).sort(function (a, b) { return g[b] - g[a]; }).slice(0, MAX); var o = {}; ks.forEach(function (k) { o[k] = g[k]; }); return o; }

  var subs = [];
  function changed() { paintHearts(); renderLinks(); subs.forEach(function (f) { try { f(list()); } catch (e) {} }); queuePush(); }

  /* ---------- hearts ---------- */
  var css = ".wl-heart{position:absolute;top:10px;right:10px;z-index:3;width:40px;height:40px;border-radius:50%;border:1px solid #dde1e6;background:rgba(255,255,255,.96);display:grid;place-items:center;cursor:pointer;padding:0;box-shadow:0 4px 12px rgba(16,24,40,.12)}"
    + ".wl-heart svg{width:20px;height:20px;fill:none;stroke:#17191d;stroke-width:2}.wl-heart[aria-pressed=true] svg{fill:#e50914;stroke:#e50914}"
    + ".wl-heart:focus-visible{outline:2px solid #e50914;outline-offset:2px}.wl-heart:hover{border-color:#e50914}"
    + ".pcard,.product-card{position:relative}.pcard h3,.pcard .pmake{padding-right:44px}"
    + ".wl-links{margin-left:auto;display:flex;gap:8px;align-items:center}.wl-links a{color:#fff;text-decoration:none;font-weight:800;border:1px solid #5b5f66;border-radius:999px;padding:5px 12px;white-space:nowrap}"
    + ".wl-links a:hover{border-color:#fff}.wl-links .wl-n{background:#e50914;border-radius:999px;padding:0 7px;margin-left:4px;font-size:12px}"
    + ".wl-toast{position:fixed;left:50%;bottom:calc(84px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:90;background:#17191d;color:#fff;font:700 14px Calibri,'Segoe UI',Arial,sans-serif;padding:10px 16px;border-radius:999px;box-shadow:0 10px 26px rgba(0,0,0,.3);max-width:calc(100% - 32px)}"
    + ".wl-toast a{color:#ff6b72;margin-left:8px}@media print{.wl-heart,.wl-links{display:none}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.4C1.4 7.6 3.6 4 7.2 4c2 0 3.6 1.1 4.8 2.8C13.2 5.1 14.8 4 16.8 4c3.6 0 5.8 3.6 4.5 7.1-1.8 4.8-9.3 9.4-9.3 9.4z"/></svg>';
  function decorate(card) {
    if (card.querySelector(":scope > .wl-heart")) return;
    var it = fromCard(card); if (!it) return;
    var b = document.createElement("button");
    b.type = "button"; b.className = "wl-heart"; b.dataset.k = it.k; b.innerHTML = HEART;
    setBtn(b, has(it.k));
    card.insertBefore(b, card.firstChild);
  }
  function setBtn(b, on) { b.setAttribute("aria-pressed", on ? "true" : "false"); b.setAttribute("aria-label", on ? "Remove from wishlist" : "Save to wishlist"); b.title = on ? "Saved to your wishlist" : "Save to wishlist"; }
  function paintHearts() { var ks = {}; list().forEach(function (i) { ks[i.k] = 1; }); document.querySelectorAll(".wl-heart").forEach(function (b) { setBtn(b, !!ks[b.dataset.k]); }); }
  function scan(root) { (root.querySelectorAll ? root : document).querySelectorAll(".pcard, .product-card").forEach(decorate); if (root.matches && root.matches(".pcard, .product-card")) decorate(root); }

  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".wl-heart"); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var card = b.parentNode, it = fromCard(card); if (!it) return;
    var on = b.getAttribute("aria-pressed") !== "true";
    setLiked(it, on);
    toast(on ? 'Saved to your wishlist <a href="/account/">View</a>' : "Removed from your wishlist");
  }, true);

  var tt;
  function toast(html) {
    var t = document.querySelector(".wl-toast") || document.body.appendChild(document.createElement("div"));
    t.className = "wl-toast"; t.setAttribute("role", "status"); t.innerHTML = html;
    clearTimeout(tt); tt = setTimeout(function () { t.remove(); }, 2600);
  }

  /* ---------- wishlist / account links in the "My car" bar ---------- */
  function renderLinks() {
    var host = document.querySelector(".wg-bar .wg-in"); if (!host) return;
    var box = host.querySelector(".wl-links");
    if (!box) { box = document.createElement("span"); box.className = "wl-links"; host.appendChild(box); }
    var n = list().length, u = cloudUser;
    box.innerHTML = '<a href="/account/#wishlist" aria-label="Wishlist, ' + n + ' saved">♥ Wishlist' + (n ? '<span class="wl-n">' + n + "</span>" : "") + "</a>"
      + (cloudOn ? '<a href="/account/">' + (u ? "My account" : "Sign in") + "</a>" : "");
  }

  /* ---------- account sync (only when accounts are switched on) ---------- */
  var cloudOn = false, cloudUser = null, pushT = null, syncing = false;
  function cfgOk() { var c = window.WIAN_FIREBASE; return !!(c && c.apiKey && c.projectId && c.authDomain); }
  function loadScript(src) { return new Promise(function (ok, bad) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = bad; document.head.appendChild(s); }); }
  var cloudP = null;
  function cloud() {
    if (!cloudP) cloudP = (window.WIAN_FIREBASE ? Promise.resolve() : loadScript("/assets/js/cloud-config.js?v=1"))
      .then(function () { if (!cfgOk()) throw new Error("off"); cloudOn = true; renderLinks(); return window.WianCloud ? 0 : loadScript("/assets/js/vendor/wian-cloud.js?v=1"); })
      .then(function () { return window.WianCloud.init(window.WIAN_FIREBASE); })
      .then(function () { return window.WianCloud; });
    return cloudP;
  }

  function merge(remote) {
    var a = list(), g = removed(), rg = (remote && remote.removed) || {}, byK = {};
    Object.keys(rg).forEach(function (k) { if (!g[k] || rg[k] > g[k]) g[k] = rg[k]; });
    a.concat((remote && remote.wishlist) || []).forEach(function (i) {
      if (!i || !i.k) return;
      if (g[i.k] && g[i.k] >= (i.added || 0)) return;
      if (!byK[i.k] || (i.added || 0) > (byK[i.k].added || 0)) byK[i.k] = i;
    });
    var out = Object.keys(byK).map(function (k) { return byK[k]; }).sort(function (x, y) { return (y.added || 0) - (x.added || 0); }).slice(0, MAX);
    write(KEY, out); write(GONE, trimGone(g));
    var car = read(CAR, null);
    if (!car && remote && remote.car && remote.car.make) write(CAR, remote.car);
  }
  function payload() { return { wishlist: list(), removed: removed(), car: read(CAR, null) }; }
  function syncNow(C) {
    if (syncing) return Promise.resolve(); syncing = true;
    return C.load().then(function (remote) { merge(remote); return C.save(payload()); })
      .then(function () { syncing = false; paintHearts(); renderLinks(); if (window.wianMyCar && window.wianMyCar.refresh) window.wianMyCar.refresh(); subs.forEach(function (f) { try { f(list()); } catch (e) {} }); })
      .catch(function () { syncing = false; });
  }
  function queuePush() {
    if (!cloudUser || !window.WianCloud) return;
    clearTimeout(pushT); pushT = setTimeout(function () { window.WianCloud.save(payload()).catch(function () {}); }, 800);
  }
  function startCloud() {
    return cloud().then(function (C) {
      C.onUser(function (u) { cloudUser = u; renderLinks(); if (u) syncNow(C); });
      return C.ready().then(function (u) { cloudUser = u; renderLinks(); if (u) return syncNow(C); });
    }).catch(function () { cloudOn = false; renderLinks(); });
  }

  window.wianWishlist = {
    list: list, remove: remove, push: queuePush, clear: clear, has: has, renderLinks: renderLinks,
    onChange: function (f) { subs.push(f); },
    cloud: function () { return cloud(); },
    startCloud: startCloud, syncNow: function () { return window.WianCloud ? syncNow(window.WianCloud) : Promise.resolve(); },
    isCloudOn: function () { return cloudOn; }
  };

  function boot() {
    scan(document); renderLinks();
    new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) scan(n); }); }); })
      .observe(document.body, { childList: true, subtree: true });
    // Only fetch the accounts code for signed-in customers or on the account page: keeps normal pages light.
    var signedIn = false; try { signedIn = localStorage.getItem("wian-cloud") === "1"; } catch (e) {}
    if (signedIn || location.pathname === "/account/") startCloud();
    else loadScript("/assets/js/cloud-config.js?v=1").then(function () { cloudOn = cfgOk(); renderLinks(); }).catch(function () {});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
