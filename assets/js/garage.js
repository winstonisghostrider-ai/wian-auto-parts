/* WIAN "My car" garage + WhatsApp chat button (site-wide).
   - The visitor saves their car once (make, model, year, engine/fuel, optional registration).
   - It is kept only in this browser (localStorage) and added to every WhatsApp enquiry,
     so WIAN can check fitment straight away. Nothing is sent anywhere else.
   - On catalogue pages a "Show parts for my car" shortcut searches the list for the model. */
(function () {
  "use strict";
  var KEY = "wian-my-car";
  var MAKES = {
    "Maruti Suzuki": ["Alto", "Alto K10", "Wagon R", "Celerio", "S-Presso", "Swift", "Dzire", "Baleno", "Ignis", "Ritz", "Ciaz", "Ertiga", "XL6", "Brezza", "Fronx", "Grand Vitara", "Jimny", "Eeco", "Invicto"],
    "Hyundai": ["Santro", "Eon", "i10", "Grand i10", "Grand i10 Nios", "Xcent", "Aura", "i20", "Elite i20", "Verna", "Venue", "Exter", "Creta", "Alcazar", "Tucson"],
    "Tata": ["Nano", "Indica", "Indigo", "Bolt", "Zest", "Tiago", "Tigor", "Altroz", "Punch", "Nexon", "Harrier", "Safari", "Hexa", "Sumo"],
    "Mahindra": ["KUV100", "TUV300", "XUV300", "XUV 3XO", "Bolero", "Bolero Neo", "Thar", "Scorpio", "Scorpio-N", "Marazzo", "XUV500", "XUV700"],
    "Honda": ["Brio", "Amaze", "Jazz", "City", "WR-V", "BR-V", "Mobilio", "Elevate", "Civic"],
    "Toyota": ["Etios", "Etios Liva", "Glanza", "Urban Cruiser", "Urban Cruiser Hyryder", "Yaris", "Corolla Altis", "Innova", "Innova Crysta", "Innova Hycross", "Fortuner", "Camry"],
    "Kia": ["Sonet", "Seltos", "Carens", "Carnival"],
    "Skoda": ["Fabia", "Rapid", "Slavia", "Kushaq", "Kylaq", "Laura", "Octavia", "Superb", "Yeti", "Kodiaq"],
    "Volkswagen": ["Polo", "Ameo", "Vento", "Virtus", "Taigun", "T-Roc", "Jetta", "Passat", "Tiguan"],
    "Renault": ["Kwid", "Triber", "Kiger", "Duster", "Lodgy", "Scala", "Pulse"],
    "Nissan": ["Micra", "Sunny", "Terrano", "Kicks", "Magnite"],
    "Ford": ["Figo", "Figo Aspire", "Freestyle", "Fiesta", "Ikon", "EcoSport", "Endeavour"],
    "MG": ["Comet", "Astor", "Hector", "Hector Plus", "ZS EV", "Gloster"],
    "Jeep": ["Compass", "Meridian"],
    "Fiat": ["Punto", "Linea"],
    "Chevrolet": ["Spark", "Beat", "Sail", "Cruze", "Enjoy", "Tavera"],
    "Datsun": ["redi-GO", "GO", "GO+"],
    "Citroën": ["C3", "C3 Aircross", "Basalt", "C5 Aircross"],
    "Isuzu": ["D-Max", "MU-X"],
    "Audi": ["A3", "A4", "A6", "Q3", "Q5", "Q7"],
    "BMW": ["1 Series", "3 Series", "5 Series", "X1", "X3", "X5"],
    "Mercedes-Benz": ["A-Class", "C-Class", "E-Class", "GLA", "GLC", "GLE"],
    "Volvo": ["XC40", "XC60", "XC90", "S60", "S90"],
    "Land Rover": ["Discovery Sport", "Range Rover Evoque", "Defender"],
    "Jaguar": ["XE", "XF", "F-Pace"],
    "MINI": ["Cooper", "Countryman"],
    "Other": []
  };
  var FUELS = ["Petrol", "Diesel", "CNG", "Petrol hybrid", "Electric"];

  function load() { try { var v = JSON.parse(localStorage.getItem(KEY) || "null"); return v && v.make ? v : null; } catch (e) { return null; } }
  function save(v) { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch (e) {} if (window.wianWishlist) window.wianWishlist.push(); }
  function label(c) { return c ? [c.make === "Other" ? "" : c.make, c.model, c.year, c.engine].filter(Boolean).join(" ") : ""; }
  function el(tag, attrs, html) { var e = document.createElement(tag); for (var k in attrs || {}) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  var css = ".wg-bar{background:#17191d;color:#fff;font:600 14px/1.4 Calibri,'Segoe UI',Arial,sans-serif}"
    + ".wg-in{max-width:1280px;margin:auto;padding:8px max(16px,env(safe-area-inset-right,0px)) 8px max(16px,env(safe-area-inset-left,0px));display:flex;gap:10px;align-items:center;flex-wrap:wrap}"
    + ".wg-in .wg-car{color:#fff;font-weight:800}.wg-in .wg-muted{color:#c8ccd1;font-weight:600}"
    + ".wg-btn{border:1px solid #e50914;background:#e50914;color:#fff;font:inherit;font-weight:800;padding:5px 12px;border-radius:999px;cursor:pointer}"
    + ".wg-btn.ghost{background:transparent;border-color:#5b5f66}.wg-btn:focus-visible{outline:2px solid #fff;outline-offset:2px}"
    + ".wg-fab{position:fixed;right:calc(16px + env(safe-area-inset-right,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:60;display:flex;align-items:center;gap:8px;background:#1f8f4e;color:#fff;font:800 15px Calibri,'Segoe UI',Arial,sans-serif;padding:12px 16px;border-radius:999px;box-shadow:0 10px 26px rgba(0,0,0,.28);text-decoration:none}"
    + ".wg-fab:hover{background:#18763f}.wg-fab svg{width:20px;height:20px;fill:#fff}"
    + ".wg-dlg{position:fixed;inset:0;z-index:80;background:rgba(10,12,15,.55);display:grid;place-items:center;padding:16px}"
    + ".wg-box{width:min(460px,100%);background:#fff;color:#17191d;border-radius:16px;padding:22px;font:16px Calibri,'Segoe UI',Arial,sans-serif;box-shadow:0 24px 60px rgba(0,0,0,.35)}"
    + ".wg-box h2{margin:0 0 4px;font-size:22px}.wg-box p{margin:0 0 14px;color:#5f6672;font-size:14px}"
    + ".wg-box label{display:grid;gap:4px;font-size:13px;font-weight:800;margin-bottom:10px}"
    + ".wg-box input,.wg-box select{height:44px;border:1px solid #d6dae0;border-radius:9px;padding:0 10px;font:inherit;background:#fff;color:#17191d;width:100%}"
    + ".wg-row{display:grid;grid-template-columns:1fr 1fr;gap:10px}.wg-act{display:flex;gap:8px;justify-content:flex-end;margin-top:6px;flex-wrap:wrap}"
    + ".wg-act button{min-height:42px;padding:0 16px;border-radius:9px;font:inherit;font-weight:800;cursor:pointer;border:1px solid #d6dae0;background:#fff;color:#17191d}"
    + ".wg-act .go{background:#e50914;border-color:#e50914;color:#fff}.wg-act .rm{margin-right:auto;color:#b3121b}"
    + ".wg-fit{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 14px}"
    + "@media print{.wg-bar,.wg-fab{display:none}}";
  document.head.appendChild(el("style", {}, css));

  /* Floating WhatsApp button */
  var fab = el("a", { "class": "wg-fab", href: "https://wa.me/919108327761?text=" + encodeURIComponent("Hi WIAN, I need help with my car."), target: "_blank", rel: "noopener", "aria-label": "Chat with WIAN on WhatsApp" },
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.5-.3z"/></svg><span>WhatsApp</span>');
  document.body.appendChild(fab);

  /* "My car" bar under the header */
  var bar = el("div", { "class": "wg-bar", role: "region", "aria-label": "Your car" });
  var header = document.querySelector("header");
  if (header && header.parentNode) header.parentNode.insertBefore(bar, header.nextSibling); else document.body.insertBefore(bar, document.body.firstChild);

  function renderBar() {
    var c = load();
    bar.innerHTML = '<div class="wg-in">' + (c
      ? '<span class="wg-muted">Your car:</span> <span class="wg-car">' + esc(label(c)) + '</span><button type="button" class="wg-btn ghost" data-wg="edit">Change</button><span class="wg-muted">We check every part fits it.</span>'
      : '<span class="wg-muted">Add your car once and every enquiry includes it, so we can check fitment straight away.</span><button type="button" class="wg-btn" data-wg="edit">Add my car</button>') + "</div>";
    renderFit();
    if (window.wianWishlist) window.wianWishlist.renderLinks();
  }

  /* Catalogue shortcut */
  function renderFit() {
    var search = document.getElementById("listSearch"); var c = load();
    var old = document.querySelector(".wg-fit"); if (old) old.remove();
    if (!search || !c || !c.model) return;
    var wrap = el("div", { "class": "wg-fit" });
    var b = el("button", { type: "button", "class": "wg-btn" }, "Show parts for my " + esc([c.make === "Other" ? "" : c.make, c.model].filter(Boolean).join(" ")));
    b.addEventListener("click", function () { search.value = c.model; search.dispatchEvent(new Event("input", { bubbles: true })); search.scrollIntoView({ behavior: "smooth", block: "center" }); });
    wrap.appendChild(b);
    var tools = search.closest(".tools"); if (tools && tools.parentNode) tools.parentNode.insertBefore(wrap, tools.nextSibling);
  }

  /* Dialog */
  function openDlg() {
    var c = load() || {};
    var makeOpts = Object.keys(MAKES).map(function (m) { return '<option' + (m === c.make ? " selected" : "") + ">" + esc(m) + "</option>"; }).join("");
    var d = el("div", { "class": "wg-dlg", role: "dialog", "aria-modal": "true", "aria-labelledby": "wgT" },
      '<form class="wg-box" id="wgForm"><h2 id="wgT">Your car</h2><p>Saved only on this device and added to your WhatsApp enquiries.</p>'
      + '<div class="wg-row"><label for="wgMake">Make<select id="wgMake"><option value="">Choose…</option>' + makeOpts + "</select></label>"
      + '<label for="wgModel">Model<input id="wgModel" list="wgModels" maxlength="40" autocomplete="off" value="' + esc(c.model || "") + '"></label></div>'
      + '<datalist id="wgModels"></datalist>'
      + '<div class="wg-row"><label for="wgYear">Year<input id="wgYear" inputmode="numeric" maxlength="4" placeholder="e.g. 2019" value="' + esc(c.year || "") + '"></label>'
      + '<label for="wgFuel">Fuel<select id="wgFuel"><option value="">–</option>' + FUELS.map(function (f) { return "<option" + (f === c.fuel ? " selected" : "") + ">" + f + "</option>"; }).join("") + "</select></label></div>"
      + '<label for="wgEngine">Engine (optional)<input id="wgEngine" maxlength="30" placeholder="e.g. 1.0 TSI, 1.5 TDI" value="' + esc(c.engineRaw || "") + '"></label>'
      + '<label for="wgReg">Registration (optional, best for exact fit)<input id="wgReg" maxlength="15" placeholder="GA 08 A 1234" style="text-transform:uppercase" value="' + esc(c.reg || "") + '"></label>'
      + '<div class="wg-act">' + (c.make ? '<button type="button" class="rm" data-wg="remove">Remove</button>' : "") + '<button type="button" data-wg="close">Cancel</button><button type="submit" class="go">Save my car</button></div></form>');
    document.body.appendChild(d);
    var mk = d.querySelector("#wgMake"), dl = d.querySelector("#wgModels");
    function fillModels() { dl.innerHTML = (MAKES[mk.value] || []).map(function (m) { return "<option value=\"" + esc(m) + "\">"; }).join(""); }
    mk.addEventListener("change", fillModels); fillModels();
    (c.make ? d.querySelector("#wgModel") : mk).focus();
    function close() { d.remove(); }
    d.addEventListener("click", function (e) { if (e.target === d || (e.target.dataset && e.target.dataset.wg === "close")) close(); if (e.target.dataset && e.target.dataset.wg === "remove") { save(null); close(); renderBar(); } });
    d.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
    d.querySelector("#wgForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var v = function (id) { return (d.querySelector("#" + id).value || "").replace(/\s+/g, " ").trim(); };
      if (!v("wgMake") || !v("wgModel")) { (v("wgMake") ? d.querySelector("#wgModel") : mk).focus(); return; }
      var eng = v("wgEngine"), fuel = v("wgFuel");
      save({ make: v("wgMake"), model: v("wgModel").slice(0, 40), year: v("wgYear").replace(/\D/g, "").slice(0, 4), fuel: fuel, engineRaw: eng, engine: [eng, fuel].filter(Boolean).join(" "), reg: v("wgReg").toUpperCase().slice(0, 15) });
      close(); renderBar();
      prefillFinder();
    });
  }
  bar.addEventListener("click", function (e) { if (e.target.dataset && e.target.dataset.wg === "edit") openDlg(); });

  /* Add the car to every WhatsApp link when it is clicked */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="https://wa.me/"]'); var c = load();
    if (!a || !c) return;
    try {
      var u = new URL(a.href); var t = u.searchParams.get("text") || "Hi WIAN,";
      if (/My car:/.test(t)) return;
      var line = "My car: " + label(c) + (c.reg ? " (" + c.reg + ")" : "");
      u.searchParams.set("text", t + "\n" + line); a.href = u.toString();
    } catch (err) {}
  }, true);

  /* Pre-fill the homepage parts finder if it is empty */
  function prefillFinder() {
    var c = load(); if (!c) return;
    var set = function (id, val) { var f = document.getElementById(id); if (f && !f.value && val) f.value = val; };
    var mk = c.make === "Other" ? "" : c.make;
    set("finderMake", mk); set("finderModel", [c.model, c.engineRaw].filter(Boolean).join(" ")); set("finderMakeYear", c.year);
    set("finderRegistration", c.reg); set("finderRegYear", c.year); set("fvehicle", c.reg || [mk, c.model].filter(Boolean).join(" "));
    set("hsReg", c.reg); set("hsCar", [mk, c.model, c.engineRaw, c.year].filter(Boolean).join(" "));
    ["finderMakeFuel", "finderRegFuel"].forEach(function (id) { var f = document.getElementById(id); if (f && c.fuel) for (var i = 0; i < f.options.length; i++) if (f.options[i].text.toLowerCase().indexOf(c.fuel.toLowerCase().split(" ")[0]) === 0 && !f.value) f.selectedIndex = i; });
  }

  renderBar(); prefillFinder();
  window.wianMyCar = { get: load, open: openDlg, refresh: function () { renderBar(); prefillFinder(); } };

  /* Wishlist hearts + account links (separate file, same origin) */
  var wl = document.createElement("script"); wl.src = "/assets/js/wishlist.js?v=1"; wl.defer = true; document.head.appendChild(wl);
})();
