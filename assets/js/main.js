/* Destawell — shared behaviour (vanilla JS, no dependencies) */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement, body = doc.body;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };

  /* ---------- toast ---------- */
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
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else fallback();
    function fallback() {
      var t = doc.createElement("textarea");
      t.value = text; t.style.position = "fixed"; t.style.opacity = "0";
      body.appendChild(t); t.select();
      try { doc.execCommand("copy"); done(); } catch (e) { toast("Copy failed"); }
      body.removeChild(t);
    }
  }

  /* ---------- header: sticky state, progress bar, mobile nav ---------- */
  var hdr = $(".hdr"), bar = $("#progress"), ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY || 0;
      if (hdr) hdr.classList.toggle("is-stuck", y > 8);
      if (bar) {
        var h = root.scrollHeight - window.innerHeight;
        bar.style.width = (h > 0 ? (y / h) * 100 : 0) + "%";
      }
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var burger = $(".burger");
  function setNav(open) {
    body.classList.toggle("nav-open", open);
    if (burger) burger.setAttribute("aria-expanded", String(open));
  }
  if (burger) burger.addEventListener("click", function () { setNav(!body.classList.contains("nav-open")); });

  /* ---------- page transitions for internal links ---------- */
  doc.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    var href = a.getAttribute("href");
    if (a.target === "_blank" || !/^[\w-]+\.html$/.test(href)) return;
    if (reduce) return;
    e.preventDefault();
    setNav(false);
    body.classList.add("is-leaving");
    setTimeout(function () { window.location.href = href; }, 200);
  });
  window.addEventListener("pageshow", function () { body.classList.remove("is-leaving"); });

  /* ---------- scroll reveal ---------- */
  var rv = $$(".rv");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add("in"); });

  /* ---------- text scramble on headings ---------- */
  var GLYPHS = "!<>-_\\/[]{}=+*^?#01";
  function scramble(el) {
    var final = el.getAttribute("data-scramble") || el.textContent;
    el.setAttribute("data-scramble", final);
    el.setAttribute("aria-label", final);
    var frame = 0, total = 34;
    (function tick() {
      var out = "";
      for (var i = 0; i < final.length; i++) {
        var ch = final.charAt(i);
        var at = (i / final.length) * total * 0.7;
        out += (ch === " " || frame >= at + 8) ? ch : GLYPHS.charAt(Math.floor(Math.random() * GLYPHS.length));
      }
      el.textContent = out;
      if (frame++ < total + 8) requestAnimationFrame(tick); else el.textContent = final;
    })();
  }
  if (!reduce) {
    $$("[data-scramble]").forEach(function (el) {
      if (!("IntersectionObserver" in window)) return;
      var o = new IntersectionObserver(function (ents) {
        if (ents[0].isIntersecting) { scramble(el); o.disconnect(); }
      }, { threshold: 0.4 });
      o.observe(el);
    });
  }

  /* ---------- animated counters ---------- */
  $$("[data-count]").forEach(function (el) {
    var to = parseInt(el.getAttribute("data-count"), 10) || 0;
    if (reduce || !("IntersectionObserver" in window)) { el.textContent = to; return; }
    el.textContent = "0";
    var o = new IntersectionObserver(function (ents) {
      if (!ents[0].isIntersecting) return;
      o.disconnect();
      var t0 = performance.now(), dur = 1300;
      (function step(t) {
        var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(to * e);
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    }, { threshold: 0.5 });
    o.observe(el);
  });

  /* ---------- card spotlight + 3D tilt, cursor glow ---------- */
  if (fine && !reduce) {
    $$(".card, [data-tilt]").forEach(function (el) {
      var max = el.hasAttribute("data-tilt") ? 5 : 3.5;
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.setProperty("--mx", x * 100 + "%");
        el.style.setProperty("--my", y * 100 + "%");
        el.style.transform = "perspective(900px) rotateX(" + ((0.5 - y) * max) + "deg) rotateY(" + ((x - 0.5) * max) + "deg)";
      });
      el.addEventListener("pointerleave", function () { el.style.transform = ""; });
    });
    var glow = $("#glow");
    if (glow) window.addEventListener("pointermove", function (e) {
      glow.style.transform = "translate(" + (e.clientX - 260) + "px," + (e.clientY - 260) + "px)";
    }, { passive: true });
  }

  /* ---------- hero: particle network canvas ---------- */
  var cv = $("#net");
  if (cv && cv.getContext) {
    var ctx = cv.getContext("2d"), pts = [], W = 0, H = 0, dpr = 1, raf = 0, mouse = { x: -9999, y: -9999 };
    var size = function () {
      var r = cv.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.max(24, Math.min(90, Math.round((W * H) / 16000)));
      pts = [];
      for (var i = 0; i < n; i++) pts.push({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
        r: Math.random() * 1.4 + 0.6
      });
    };
    var draw = function () {
      ctx.clearRect(0, 0, W, H);
      var LINK = 130;
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
        var dxm = p.x - mouse.x, dym = p.y - mouse.y, dm = Math.sqrt(dxm * dxm + dym * dym);
        if (dm < 150 && dm > 0.1) { p.x += (dxm / dm) * 0.9; p.y += (dym / dm) * 0.9; }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283);
        ctx.fillStyle = "rgba(184,255,61,.75)"; ctx.fill();
        for (var j = i + 1; j < pts.length; j++) {
          var q = pts[j], dx = p.x - q.x, dy = p.y - q.y, d = dx * dx + dy * dy;
          if (d < LINK * LINK) {
            ctx.strokeStyle = "rgba(184,255,61," + (0.22 * (1 - Math.sqrt(d) / LINK)).toFixed(3) + ")";
            ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
          }
        }
      }
    };
    var loop = function () { draw(); raf = requestAnimationFrame(loop); };
    size(); draw();
    if (!reduce) {
      loop();
      doc.addEventListener("visibilitychange", function () {
        cancelAnimationFrame(raf);
        if (!doc.hidden) loop();
      });
      window.addEventListener("pointermove", function (e) {
        var r = cv.getBoundingClientRect();
        mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
      }, { passive: true });
    }
    var rz;
    window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { size(); draw(); }, 150); });
  }

  /* ---------- hero: rotating tagline ---------- */
  var tag = $("[data-rotate]");
  if (tag && !reduce) {
    var words = tag.getAttribute("data-rotate").split("|"), wi = 0, ci = words[0].length, del = true;
    var type = function () {
      var w = words[wi];
      ci += del ? -1 : 1;
      tag.textContent = w.slice(0, ci);
      var wait = del ? 28 : 55;
      if (!del && ci === w.length) { del = true; wait = 2200; }
      else if (del && ci === 0) { del = false; wi = (wi + 1) % words.length; wait = 350; }
      setTimeout(type, wait);
    };
    setTimeout(type, 2600); // hold the full tagline first, then start cycling
  }

  /* ---------- hero: typed terminal ---------- */
  var term = $("#term");
  if (term) {
    var script = [
      ["c", "whoami"],
      ["o", "destawell — security research & offensive operations"],
      ["c", "cat focus.txt"],
      ["k", "› mobile-first penetration testing (android)"],
      ["k", "› ai red teaming (llm security)"],
      ["k", "› vulnerability research & responsible disclosure"],
      ["k", "› open-source tooling for termux / arm64"],
      ["c", "./disclosures --summary"],
      ["o", "[+] 1 CVE assigned"],
      ["o", "[+] 4 GitHub Security Advisories"],
      ["o", "[+] 5x Bugcrowd Hall of Fame"],
      ["c", "uname -m"],
      ["w", "aarch64  # no desktop required"]
    ];
    var esc = function (s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;"); };
    var prompt = '<span class="p">root@destawell</span>:<span class="k">~</span>$ ';
    var cur = '<span class="cur"></span>';
    if (reduce) {
      term.innerHTML = script.map(function (l) {
        return l[0] === "c" ? prompt + esc(l[1]) : '<span class="' + l[0] + '">' + esc(l[1]) + "</span>";
      }).join("\n");
    } else {
      var done = "", li = 0;
      var next = function () {
        if (li >= script.length) { term.innerHTML = done + prompt + cur; return; }
        var l = script[li++];
        if (l[0] === "c") {
          var k = 0;
          (function key() {
            term.innerHTML = done + prompt + esc(l[1].slice(0, k)) + cur;
            if (k++ < l[1].length) setTimeout(key, 38 + Math.random() * 50);
            else { done += prompt + esc(l[1]) + "\n"; setTimeout(next, 260); }
          })();
        } else {
          done += '<span class="' + l[0] + '">' + esc(l[1]) + "</span>\n";
          term.innerHTML = done + cur;
          setTimeout(next, 130);
        }
      };
      setTimeout(next, 600);
    }
  }

  /* ---------- email links: address is assembled only on click ---------- */
  function addr(el) { return el.getAttribute("data-u") + "\u0040" + el.getAttribute("data-d"); }
  $$(".js-mail").forEach(function (el) {
    el.setAttribute("role", "link");
    el.setAttribute("tabindex", "0");
    el.style.cursor = "pointer";
    var go = function (e) { e.preventDefault(); window.location.href = "mailto:" + addr(el); };
    el.addEventListener("click", go);
    el.addEventListener("keydown", function (e) { if (e.key === "Enter") go(e); });
  });
  $$(".js-copy-mail").forEach(function (b) {
    b.addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation();
      copy(addr(b), "Email copied");
    });
  });
  $$(".js-copy").forEach(function (b) {
    b.addEventListener("click", function () {
      var src = b.getAttribute("data-copy") || (b.parentNode.querySelector("pre") || {}).textContent || "";
      copy(src.trim(), "Copied");
    });
  });

  /* ---------- advisory filters ---------- */
  var fbtns = $$(".fbtn");
  if (fbtns.length) {
    var apply = function (f) {
      fbtns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-f") === f)); });
      var shown = 0;
      $$(".adv").forEach(function (a) {
        var ok = f === "all" || (a.getAttribute("data-type") || "").split(" ").indexOf(f) > -1;
        a.hidden = !ok; if (ok) shown++;
      });
      var c = $("#adv-count"); if (c) c.textContent = shown;
    };
    fbtns.forEach(function (b) { b.addEventListener("click", function () { apply(b.getAttribute("data-f")); }); });
  }

  /* ---------- command palette (Ctrl/⌘ + K or "/") ---------- */
  var pal = $("#pal");
  if (pal) {
    var input = $("input", pal), list = $("ul", pal), sel = 0;
    var items = [
      ["Home", "index.html", "page"], ["Team", "team.html", "page"], ["Research & advisories", "research.html", "page"],
      ["Recognition", "recognition.html", "page"], ["Open-source tools", "tools.html", "page"], ["Contact", "contact.html", "page"],
      ["GitHub — NiranjMahaswar", "https://github.com/NiranjMahaswar", "external"],
      ["Instagram — @_niranj_mahaswar_", "https://www.instagram.com/_niranj_mahaswar_/", "external"]
    ];
    var render = function () {
      var q = input.value.trim().toLowerCase();
      var m = items.filter(function (i) { return i[0].toLowerCase().indexOf(q) > -1; });
      if (sel >= m.length) sel = Math.max(0, m.length - 1);
      list.innerHTML = m.length ? m.map(function (i, n) {
        var ext = i[2] === "external";
        return '<li><a href="' + i[1] + '"' + (ext ? ' target="_blank" rel="noopener noreferrer"' : "") +
          (n === sel ? ' class="sel"' : "") + ">" + i[0] + "<small>" + i[2] + "</small></a></li>";
      }).join("") : '<li><a>No matches<small>—</small></a></li>';
    };
    var open = function () { pal.classList.add("open"); input.value = ""; sel = 0; render(); input.focus(); };
    var close = function () { pal.classList.remove("open"); };
    $$(".js-pal").forEach(function (b) { b.addEventListener("click", open); });
    pal.addEventListener("click", function (e) { if (e.target === pal) close(); });
    input.addEventListener("input", function () { sel = 0; render(); });
    doc.addEventListener("keydown", function (e) {
      var isOpen = pal.classList.contains("open");
      var typing = /INPUT|TEXTAREA/.test((e.target.tagName || ""));
      if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing && !isOpen)) { e.preventDefault(); isOpen ? close() : open(); return; }
      if (e.key === "Escape") { close(); setNav(false); return; }
      if (!isOpen) return;
      var links = $$("a[href]", list);
      if (e.key === "ArrowDown") { e.preventDefault(); sel = (sel + 1) % Math.max(1, links.length); render(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); sel = (sel - 1 + links.length) % Math.max(1, links.length); render(); }
      else if (e.key === "Enter" && links[sel]) { e.preventDefault(); close(); links[sel].click(); }
    });
  }

  /* ---------- footer: year + live Kerala (IST) clock ---------- */
  var yr = $("#yr"); if (yr) yr.textContent = new Date().getFullYear();
  var clk = $("#clock");
  if (clk) {
    var tickClock = function () {
      try {
        clk.textContent = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour12: false }) + " IST";
      } catch (e) { clk.textContent = "IST"; }
    };
    tickClock(); setInterval(tickClock, 1000);
  }

  /* ---------- console signature ---------- */
  if (window.console && console.log) {
    console.log("%cDESTAWELL%c  Security Research & Offensive Operations\nFound something? Disclose responsibly — see contact.html",
      "background:#b8ff3d;color:#071000;font-weight:700;padding:3px 8px;border-radius:4px", "color:#8b9893");
  }
})();
