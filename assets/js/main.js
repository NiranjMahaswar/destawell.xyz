/* Destawell: shared behaviour (vanilla JS, no dependencies) */
(function () {
  "use strict";
  var doc = document, body = doc.body;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };

  /* toast + copy */
  var toastEl = $("#toast"), toastT;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("on");
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove("on"); }, 1800);
  }
  function copy(text, msg) {
    var done = function () { toast(msg || "Copied to clipboard"); };
    function fallback() {
      var t = doc.createElement("textarea");
      t.value = text; t.style.position = "fixed"; t.style.opacity = "0";
      body.appendChild(t); t.select();
      try { doc.execCommand("copy"); done(); } catch (e) { toast("Copy failed"); }
      body.removeChild(t);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  }

  /* header shadow + mobile menu */
  var hdr = $(".hdr");
  function onScroll() { if (hdr) hdr.classList.toggle("is-stuck", (window.scrollY || 0) > 8); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var burger = $(".burger");
  function setNav(open) {
    body.classList.toggle("nav-open", open);
    if (burger) burger.setAttribute("aria-expanded", String(open));
  }
  if (burger) burger.addEventListener("click", function () { setNav(!body.classList.contains("nav-open")); });
  doc.addEventListener("keydown", function (e) { if (e.key === "Escape") setNav(false); });

  /* gentle reveal on scroll */
  var rv = $$(".rv");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.08 });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add("in"); });

  /* copy buttons */
  $$(".js-copy").forEach(function (b) {
    b.addEventListener("click", function () { copy((b.getAttribute("data-copy") || "").trim(), "Copied"); });
  });

  /* advisory filters */
  var fbtns = $$(".fbtn");
  function apply(f) {
    fbtns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-f") === f)); });
    var shown = 0;
    $$(".adv").forEach(function (a) {
      var ok = f === "all" || (a.getAttribute("data-type") || "").split(" ").indexOf(f) > -1;
      a.hidden = !ok; if (ok) shown++;
    });
    var c = $("#adv-count"); if (c) c.textContent = shown;
  }
  fbtns.forEach(function (b) { b.addEventListener("click", function () { apply(b.getAttribute("data-f")); }); });

  var yr = $("#yr"); if (yr) yr.textContent = new Date().getFullYear();
})();
