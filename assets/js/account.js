/* WIAN account page: wishlist, sign in / create account, profile. Needs wishlist.js (loaded via garage.js). */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var WA = "https://wa.me/919108327761?text=";

  function whenReady(cb) { if (window.wianWishlist) cb(window.wianWishlist); else setTimeout(function () { whenReady(cb); }, 50); }

  /* ---------- wishlist ---------- */
  function carLabel() { var c = window.wianMyCar && window.wianMyCar.get(); return c ? [c.make === "Other" ? "" : c.make, c.model, c.year, c.engine, c.fuel].filter(Boolean).join(" ") + (c.reg ? " (" + c.reg + ")" : "") : ""; }
  function renderList(W) {
    var l = W.list(), grid = $("wlGrid");
    $("wlCount").textContent = l.length ? l.length + (l.length === 1 ? " item saved" : " items saved") : "Nothing saved yet";
    $("wlActions").hidden = !l.length;
    if (!l.length) {
      grid.innerHTML = '<div class="wl-empty"><b>Your wishlist is empty.</b> Tap the ♥ on any product to save it here, then ask us for one quote for everything. <div class="actions"><a class="btn" href="/oils/">Oils &amp; fluids</a><a class="btn ghost" href="/parts/filters/">Filters</a><a class="btn ghost" href="/accessories/">Accessories</a></div></div>';
      return;
    }
    grid.innerHTML = l.map(function (i) {
      return '<article class="wl-item">'
        + (i.img ? '<img src="' + esc(i.img) + '" alt="" loading="lazy" width="96" height="96">' : '<span class="wl-noimg" aria-hidden="true">♥</span>')
        + '<div class="wl-body"><span class="wl-meta">' + esc([i.brand, i.group].filter(Boolean).join(" · ")) + '</span>'
        + '<h3>' + esc(i.title) + '</h3>'
        + (i.part && i.part !== i.title ? '<p class="wl-part">' + esc(i.part) + '</p>' : "")
        + (i.price ? '<p class="wl-price">' + esc(i.price) + '</p>' : "")
        + '<div class="wl-btns"><a href="' + esc(/^\/[\w\/-]*$/.test(i.url) ? i.url : "/") + '">View in catalogue</a><button type="button" data-rm="' + esc(i.k) + '">Remove</button></div></div></article>';
    }).join("");
    var lines = l.slice(0, 40).map(function (i, n) { return (n + 1) + ". " + [i.brand, i.title, i.part && i.part !== i.title ? "(" + i.part + ")" : ""].filter(Boolean).join(" "); });
    var car = carLabel();
    $("wlQuote").href = WA + encodeURIComponent("Hi WIAN, please quote for my wishlist:\n" + lines.join("\n") + (car ? "\nMy car: " + car : "") + "\n\nPlease confirm price, availability and fitment.");
  }

  /* ---------- account ---------- */
  var msg = function (t, bad) { var m = $("acMsg"); m.textContent = t || ""; m.className = "ac-msg" + (bad ? " bad" : ""); };
  function errText(e) {
    var c = (e && e.code) || "";
    return ({
      "auth/invalid-credential": "Email or password is not right.", "auth/wrong-password": "Email or password is not right.",
      "auth/user-not-found": "No account with that email. Choose 'Create account'.", "auth/email-already-in-use": "That email already has an account. Sign in instead.",
      "auth/weak-password": "Use a password of at least 8 characters.", "auth/invalid-email": "Check the email address.",
      "auth/popup-closed-by-user": "Google sign-in was closed before finishing.", "auth/popup-blocked": "Your browser blocked the Google window. Allow pop-ups and try again.",
      "auth/too-many-requests": "Too many tries. Wait a few minutes and try again.", "auth/network-request-failed": "No connection. Check your internet and try again.",
      "auth/requires-recent-login": "For your safety, sign out and sign in again, then delete the account."
    })[c] || "Something went wrong. Please try again.";
  }
  function show(state) { ["acOff", "acOut", "acIn"].forEach(function (id) { $(id).hidden = id !== state; }); }

  function wireForms(C, W) {
    var mode = "in";
    function setMode(m) {
      mode = m; $("acName").parentNode.hidden = m !== "up"; $("acTermsRow").hidden = m !== "up";
      $("acSubmit").textContent = m === "up" ? "Create account" : "Sign in";
      $("acTabIn").setAttribute("aria-selected", m === "in"); $("acTabUp").setAttribute("aria-selected", m === "up");
      $("acPw").autocomplete = m === "up" ? "new-password" : "current-password"; msg("");
    }
    $("acTabIn").onclick = function () { setMode("in"); };
    $("acTabUp").onclick = function () { setMode("up"); };
    setMode("in");
    $("acGoogle").onclick = function () { msg("Opening Google…"); C.signInGoogle().then(function () { msg(""); }).catch(function (e) { msg(errText(e), true); }); };
    $("acForm").onsubmit = function (e) {
      e.preventDefault();
      var email = $("acEmail").value.trim(), pw = $("acPw").value;
      if (mode === "up") {
        if (pw.length < 8) return msg("Use a password of at least 8 characters.", true);
        if (!$("acTerms").checked) return msg("Please agree to the terms and privacy notice.", true);
        msg("Creating your account…");
        C.signUpEmail(email, pw, $("acName").value.trim()).then(function () { msg("Account created. We sent a link to confirm your email."); }).catch(function (er) { msg(errText(er), true); });
      } else {
        msg("Signing in…");
        C.signInEmail(email, pw).then(function () { msg(""); }).catch(function (er) { msg(errText(er), true); });
      }
    };
    $("acForgot").onclick = function () {
      var email = $("acEmail").value.trim(); if (!email) return msg("Type your email above first, then tap 'Forgot password'.", true);
      C.resetPassword(email).then(function () { msg("If that email has an account, a reset link is on its way."); }).catch(function (er) { msg(errText(er), true); });
    };
    $("acOutBtn").onclick = function () { C.signOut(); };
    $("acProfile").onsubmit = function (e) {
      e.preventDefault();
      var phone = $("pfPhone").value.replace(/[^\d+]/g, "").slice(0, 15);
      C.save({ name: $("pfName").value.trim().slice(0, 80), phone: phone, offers: $("pfOffers").checked }).then(function () { $("pfMsg").textContent = "Saved."; }).catch(function () { $("pfMsg").textContent = "Could not save. Try again."; });
    };
    $("acDelete").onclick = function () {
      if ($("acDelConfirm").value.trim().toUpperCase() !== "DELETE") { $("pfMsg").textContent = "Type DELETE in the box to confirm."; return; }
      C.deleteAccount().then(function () { W.clear(); $("pfMsg").textContent = ""; msg("Your account and its saved data have been deleted."); }).catch(function (er) { $("pfMsg").textContent = errText(er); });
    };
    $("pfCar").onclick = function () { if (window.wianMyCar) window.wianMyCar.open(); };
  }

  function renderUser(C, u) {
    if (!u) return show("acOut");
    show("acIn");
    $("acWho").textContent = u.name ? u.name + " · " + u.email : u.email;
    $("acVerify").hidden = u.verified || u.provider === "google.com";
    C.load().then(function (d) { d = d || {}; $("pfName").value = d.name || u.name || ""; $("pfPhone").value = d.phone || ""; $("pfOffers").checked = !!d.offers; $("pfCarNow").textContent = carLabel() || "Not added yet"; }).catch(function () {});
  }

  whenReady(function (W) {
    renderList(W);
    W.onChange(function () { renderList(W); var n = $("pfCarNow"); if (n) n.textContent = carLabel() || "Not added yet"; });
    $("wlGrid").addEventListener("click", function (e) { var b = e.target.closest("[data-rm]"); if (b) W.remove(b.dataset.rm); });
    $("wlClear").onclick = function () { if ($("wlClear").dataset.sure) { W.clear(); delete $("wlClear").dataset.sure; $("wlClear").textContent = "Clear list"; } else { $("wlClear").dataset.sure = "1"; $("wlClear").textContent = "Tap again to clear"; } };
    W.cloud().then(function (C) {
      wireForms(C, W);
      C.ready().then(function (u) { renderUser(C, u); });
      C.onUser(function (u) { renderUser(C, u); });
    }).catch(function () { show("acOff"); });
  });
})();
