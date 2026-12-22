/* ============================================================
   НОВОГОДНЯЯ ТЕМА (xmas.js)
   Снегопад, гирлянда, шапка Деда Мороза на слоне и логотипе,
   сугроб с ёлками и снеговиком + ползунок «Новый год» в меню.
   Выбор посетителя запоминается в localStorage.
   Подключается в index.html после app.js. Стили — в xmas.css.
   ============================================================ */
(function () {
  "use strict";

  var KEY = "xmas-theme";
  var body = document.body;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function load() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function save(v) { try { localStorage.setItem(KEY, v ? "on" : "off"); } catch (e) {} }

  var saved = load();
  var on = saved === "on" ? true : saved === "off" ? false : !reduce;

  /* ---------- Шапка Деда Мороза ---------- */
  function hat(attrs) {
    return '<g class="xhat" ' + (attrs || "") + '>' +
      '<path d="M15.6 16.2C15.4 9 19.6 3.6 25.6 3.8c3.7.1 6.2 2.6 6.9 6.2-1.9-1.5-4.2-1.4-5.5.2-.9 1.2-.8 3.2.2 6.2z" fill="#d62b32"/>' +
      '<path d="M15.6 16.2C15.4 9 19.6 3.6 25.6 3.8c-3.6 2.4-5.5 7-4.9 12.4z" fill="#a8161e" opacity=".55"/>' +
      '<rect x="14.2" y="14.2" width="15.4" height="4.2" rx="2.1" fill="#fff"/>' +
      '<rect x="14.2" y="16.4" width="15.4" height="2" rx="1" fill="#cfd9e6" opacity=".7"/>' +
      '<circle cx="32.2" cy="10.6" r="2.5" fill="#fff"/>' +
      '</g>';
  }

  /* Колпак для большого слона на главной: сидит на макушке митры (центр x=22.5) */
  var heroHat =
    '<g class="xhat" transform="rotate(-7 22.5 14)">' +
      '<path d="M17.6 14C17.8 8.6 20 4.6 23.4 4.4c3.2-.2 6.3 2 7.6 6.2-1.7-1.4-3.4-1.5-4.4-.3-.8 1.1.2 2.4.8 3.7z" fill="#d62b32"/>' +
      '<path d="M17.6 14C17.8 8.6 20 4.6 23.4 4.4c-2.4 2.2-3.4 5.600-3.200 9.600z" fill="#a8161e" opacity=".55"/>' +
      '<path d="M16.4 13.7c1.3-1 2.700-.5 4-.9 1.4-.5 2.900-.4 4.200 0 1.400.4 2.700 0 4 .9.9.8.6 2.4-.5 2.600-1.300.3-2.400-.3-3.700.1-1.300.3-2.700.3-4 0-1.400-.3-2.600.3-3.900-.1-1.100-.3-1.100-1.800-.1-2.600z" fill="#f4f9ff"/>' +
      '<circle cx="31.2" cy="11.4" r="2.1" fill="#fff"/>' +
    '</g>';

  var deco = document.getElementById("deco");
  if (deco) deco.insertAdjacentHTML("beforeend", heroHat);

  // Маленькая шапка на логотипе (конь) — в меню и на телефоне
  ["logo", "logo-m"].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.insertAdjacentHTML("beforeend", hat('transform="translate(-0.5 -1.5) scale(.82)"'));
  });

  /* ---------- Плашка в шапке ---------- */
  var heroH1 = document.querySelector(".hero h1");
  if (heroH1) {
    var badge = document.createElement("div");
    badge.className = "x-badge";
    badge.textContent = "🎄 С наступающим 2027 годом!";
    heroH1.parentNode.insertBefore(badge, heroH1);
  }

  /* ---------- Гирлянда ---------- */
  var garland = document.createElement("ul");
  garland.className = "x-garland";
  garland.setAttribute("aria-hidden", "true");
  body.appendChild(garland);
  var COLORS = ["#ff3b3b", "#ffd43b", "#3bdc6a", "#3b9dff", "#ff7bd5"];
  var garlandCount = 0;
  function buildGarland() {
    var n = Math.ceil(window.innerWidth / 60) + 1;
    if (n === garlandCount) return;
    garlandCount = n;
    var html = "";
    for (var i = 0; i < n; i++) {
      html += '<li style="--c:' + COLORS[i % COLORS.length] + ';--d:' + ((i * 0.37) % 1.8).toFixed(2) + 's"></li>';
    }
    garland.innerHTML = html;
  }
  buildGarland();

  /* ---------- Снег на карточках: у каждой свой сугроб ---------- */
  // Случайные числа с «зерном»: у карточки форма своя, но не скачет при перерисовке
  function rng(seed) {
    return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  }

  function capPath(w, R, rnd) {
    var base = 12;                               // линия верха карточки внутри SVG
    var top = [], bot = [], x, i;
    var out = 6 + rnd() * 2, inn = 6 + rnd() * 2; // толщина снега на углах: снаружи и внутри
    var endL = 180 + rnd() * 4, endR = 360 - rnd() * 4;

    // точка на дуге угла: cx — центр скругления, r — радиус, a — угол в градусах
    function arc(cx, r, a) {
      var t = a * Math.PI / 180;
      return [cx + r * Math.cos(t), base + R + r * Math.sin(t)];
    }

    // верх: левый угол, холмики по прямой части, правый угол
    if (R) for (i = 0; i <= 5; i++) top.push(arc(R, R + out, endL + (270 - endL) * i / 5));
    else top.push([0, base - out]);
    for (x = R + 10 + rnd() * 14; x < w - R - 10; x += 18 + rnd() * 40) top.push([x, base - 5 - rnd() * 6]);
    if (R) for (i = 0; i <= 5; i++) top.push(arc(w - R, R + out, 270 + (endR - 270) * i / 5));
    else top.push([w, base - out]);

    // низ (справа налево): тот же угол изнутри, потом неровный край с подтёками
    var rin = Math.max(R - inn, 2);
    if (R) for (i = 0; i <= 4; i++) bot.push(arc(w - R, rin, endR - (endR - 270) * i / 4));
    else bot.push([w, base + inn]);
    for (x = w - R - 12 - rnd() * 8; x > R + 12; x -= 12 + rnd() * 28) {
      var drip = rnd() < 0.2 && x > 40 && x < w - 40 ? 9 + rnd() * 6 : 4 + rnd() * 3.5;
      bot.push([x, base + drip]);
    }
    if (R) for (i = 0; i <= 4; i++) bot.push(arc(R, rin, 270 - (270 - endL) * i / 4));
    else bot.push([0, base + inn]);

    var pts = top.concat(bot), n = pts.length;
    // плавная кривая через все точки (концы на углах получаются круглыми)
    function mid(a, b) { return ((a[0] + b[0]) / 2).toFixed(1) + " " + ((a[1] + b[1]) / 2).toFixed(1); }
    var d = "M" + mid(pts[n - 1], pts[0]);
    for (i = 0; i < n; i++) d += "Q" + pts[i][0].toFixed(1) + " " + pts[i][1].toFixed(1) + " " + mid(pts[i], pts[(i + 1) % n]);
    return d + "Z";
  }

  var caps = Array.prototype.slice.call(document.querySelectorAll(".card, .feat, .step, footer"));
  var seeds = caps.map(function () { return 1 + Math.floor(Math.random() * 100000); });
  function drawCap(el, i) {
    var w = el.offsetWidth;
    if (!w) return;                              // блок скрыт: нарисуем, когда появится
    var svg = el.querySelector(":scope > .x-cap");
    if (!svg) {
      svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "x-cap");
      svg.setAttribute("aria-hidden", "true");
      svg.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "path"));
      el.appendChild(svg);
    }
    svg.setAttribute("width", w);
    svg.setAttribute("height", 42);
    svg.firstChild.setAttribute("d", capPath(w, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, rng(seeds[i])));
  }
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(function (list) {
      list.forEach(function (e) { drawCap(e.target, caps.indexOf(e.target)); });
    });
    caps.forEach(function (el) { ro.observe(el); });
  } else {
    caps.forEach(drawCap);
  }

  /* ---------- Сугроб, ёлки и снеговик ---------- */
  var drift = document.createElement("div");
  drift.className = "x-drift";
  drift.setAttribute("aria-hidden", "true");
  function tree(cls) {
    return '<svg class="x-tree ' + cls + '" viewBox="0 0 60 90">' +
      '<rect x="27" y="76" width="6" height="12" fill="#6b4423"/>' +
      '<path d="M30 28 L50 52 H10 Z" fill="#1d7a49"/>' +
      '<path d="M30 14 L46 36 H14 Z" fill="#26944f"/>' +
      '<path d="M30 40 L56 76 H4 Z" fill="#176b3f"/>' +
      '<path d="M30 6 L42 24 H18 Z" fill="#2fae5e"/>' +
      '<path d="M30 6 L35 13 H25z M30 14 L34 20 H26z" fill="#f4f9ff"/>' +
      '<path d="M7 70 Q18 64 30 70 Q42 64 53 70 L56 76 H4z" fill="#f4f9ff"/>' +
      '<polygon points="30,0 32,5 37,5 33,8 35,13 30,10 25,13 27,8 23,5 28,5" fill="#ffd43b"/>' +
      '<circle class="xb" cx="24" cy="34" r="2.6" fill="#ff3b3b"/>' +
      '<circle class="xb" cx="36" cy="30" r="2.4" fill="#ffd43b"/>' +
      '<circle class="xb" cx="30" cy="52" r="2.8" fill="#3b9dff"/>' +
      '<circle class="xb" cx="18" cy="58" r="2.6" fill="#ffd43b"/>' +
      '<circle class="xb" cx="42" cy="60" r="2.6" fill="#ff3b3b"/>' +
      '<circle class="xb" cx="30" cy="68" r="2.4" fill="#ff7bd5"/>' +
      '</svg>';
  }
  drift.innerHTML =
    '<svg class="x-hills" viewBox="0 0 1200 100" preserveAspectRatio="none">' +
      '<path d="M0,40 C120,8 240,18 360,38 C480,58 560,22 700,18 C840,14 960,50 1080,34 C1140,26 1180,22 1200,24 L1200,100 L0,100z" fill="#cddcee"/>' +
      '<path d="M0,66 C150,38 300,56 450,60 C600,64 700,36 850,42 C1000,48 1100,68 1200,50 L1200,100 L0,100z" fill="#f4f9ff"/>' +
    '</svg>' +
    tree("x-tree1") + tree("x-tree2") +
    '<svg class="x-snowman" viewBox="0 0 60 90">' +
      '<circle cx="30" cy="68" r="19" fill="#f4f9ff"/>' +
      '<circle cx="30" cy="42" r="14" fill="#f4f9ff"/>' +
      '<circle cx="30" cy="22" r="10" fill="#f4f9ff"/>' +
      '<path d="M12 42 L2 32 M48 42 L58 34" stroke="#6b4423" stroke-width="2.4" stroke-linecap="round" fill="none"/>' +
      '<circle cx="26.5" cy="20" r="1.4" fill="#222"/><circle cx="33.5" cy="20" r="1.4" fill="#222"/>' +
      '<path d="M30 23 L38 25 L30 26z" fill="#ff8a1f"/>' +
      '<path d="M22 28 Q30 33 38 28 L38 32 Q30 37 22 32z" fill="#d62b32"/>' +
      '<rect x="22" y="9" width="16" height="3" rx="1" fill="#222"/><rect x="25" y="0" width="10" height="10" rx="1" fill="#222"/><rect x="25" y="6" width="10" height="2.4" fill="#d62b32"/>' +
      '<circle cx="30" cy="40" r="1.6" fill="#222"/><circle cx="30" cy="48" r="1.6" fill="#222"/><circle cx="30" cy="62" r="1.8" fill="#222"/><circle cx="30" cy="70" r="1.8" fill="#222"/>' +
    '</svg>';
  body.appendChild(drift);

  /* ---------- Снегопад (canvas) ---------- */
  var cv = document.createElement("canvas");
  cv.className = "x-snow";
  cv.setAttribute("aria-hidden", "true");
  body.appendChild(cv);
  var ctx = cv.getContext("2d");
  var W = 0, H = 0, flakes = [], raf = 0, last = 0, tick = 0;

  function make(initial) {
    var r = 1 + Math.random() * 3.4;
    return {
      x: Math.random() * W,
      y: initial ? Math.random() * H : -12,
      r: r,
      vy: 0.35 + r * 0.26 + Math.random() * 0.35,
      ph: Math.random() * 6.283,
      sw: 0.4 + Math.random() * 0.9,
      a: 0.45 + Math.random() * 0.5,
      star: r > 3 && Math.random() < 0.55,
      rot: Math.random() * 6.283,
      vr: (Math.random() - 0.5) * 0.03
    };
  }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.round(Math.min(170, Math.max(45, W / 9)));
    if (reduce) n = Math.round(n / 2);
    while (flakes.length < n) flakes.push(make(true));
    flakes.length = n;
    buildGarland();
  }

  function drawStar(f) {
    var s = f.r * 1.5;
    ctx.save();
    ctx.translate(f.x, f.y); ctx.rotate(f.rot);
    ctx.beginPath();
    for (var i = 0; i < 3; i++) {
      var a = i * Math.PI / 3;
      ctx.moveTo(Math.cos(a) * s, Math.sin(a) * s);
      ctx.lineTo(-Math.cos(a) * s, -Math.sin(a) * s);
    }
    ctx.stroke();
    ctx.restore();
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    var dt = Math.min(50, now - (last || now)) / 16.67;
    last = now;
    tick += dt * 0.012;
    var wind = Math.sin(tick) * 0.5;
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1; ctx.lineCap = "round";
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.ph += 0.018 * dt;
      f.x += (Math.sin(f.ph) * f.sw + wind) * dt;
      f.y += f.vy * dt;
      f.rot += f.vr * dt;
      if (f.y > H + 12 || f.x < -20 || f.x > W + 20) {
        flakes[i] = f = make(false);
        if (Math.random() < 0.3) f.x = Math.random() < 0.5 ? -10 : W + 10;
      }
      ctx.globalAlpha = f.a;
      if (f.star) {
        ctx.strokeStyle = "#fff";
        drawStar(f);
      } else {
        ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function startSnow() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
  function stopSnow() { if (raf) { cancelAnimationFrame(raf); raf = 0; } ctx.clearRect(0, 0, W, H); }
  function syncSnow() { if (on && !document.hidden) startSnow(); else stopSnow(); }

  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", syncSnow);

  /* ---------- Ползунок ---------- */
  var inputs = [];
  function makeToggle() {
    var label = document.createElement("label");
    label.className = "xtoggle";
    label.title = "Новогоднее оформление";
    label.innerHTML =
      '<span class="xt-ico" aria-hidden="true">🎄</span>' +
      '<span class="xt-text">Новый год</span>' +
      '<input type="checkbox" role="switch" aria-label="Новогоднее оформление">' +
      '<span class="xt-track"><span class="xt-knob"></span></span>';
    var input = label.querySelector("input");
    input.addEventListener("change", function () { setOn(input.checked); });
    inputs.push(input);
    return label;
  }

  var side = document.querySelector(".sidebar");
  if (side) side.insertBefore(makeToggle(), side.querySelector(".quote"));
  var mTop = document.querySelector(".m-top");
  if (mTop) mTop.appendChild(makeToggle());

  function setOn(v) {
    on = !!v;
    body.classList.toggle("xmas", on);
    inputs.forEach(function (i) { i.checked = on; });
    save(on);
    syncSnow();
  }

  resize();
  body.classList.toggle("xmas", on);
  inputs.forEach(function (i) { i.checked = on; });
  syncSnow();
})();
