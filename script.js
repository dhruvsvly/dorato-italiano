// Dorato Italiano
// All text comes from content.json (the site's simple "CMS"): edit that file to change
// the story, dishes, hours, photos or contact details.
// Everything below is plain JavaScript: no libraries.

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

fetch("content.json")
  .then((r) => r.json())
  .then(build)
  .catch((err) => {
    console.error(err);
    $("loader").classList.add("done");
    document.querySelector("main").insertAdjacentHTML("afterbegin",
      '<p style="padding:160px 24px 24px;text-align:center">Could not load content.json. Open the site through a web server or GitHub Pages.</p>');
  });

/* ------------------------------------------------------------------ */
/* 1. Fill the page from content.json                                  */
/* ------------------------------------------------------------------ */
function build(c) {
  // rotating message bar
  const msgs = $("topMsgs");
  msgs.innerHTML = c.topMessages.map((m) => `<p>${m}</p>`).join("");
  const items = msgs.querySelectorAll("p");
  let n = 0;
  items[0].classList.add("on");
  setInterval(() => {
    items[n].classList.remove("on");
    n = (n + 1) % items.length;
    items[n].classList.add("on");
  }, 3500);

  // hero
  $("heroLabel").textContent = c.hero.label;
  $("heroTitle").innerHTML = c.hero.title.map((l) => `<span><i>${l}</i></span>`).join("");
  $("heroText").textContent = c.hero.text;

  // ribbon
  const word = (w) => `<span>${w}</span><b>&#10022;</b>`;
  $("marquee").innerHTML = c.marquee.map(word).join("").repeat(4);

  // story, banner
  $("storyLabel").textContent = c.story.label;
  $("storyTitle").textContent = c.story.title;
  $("storyText").innerHTML = c.story.paragraphs.map((p, i) => `<p data-reveal="fade" style="--d:${0.1 * i}s">${p}</p>`).join("");
  $("rating").innerHTML = `<b><span data-count="${c.rating.score}" data-dec="1">0</span> &#9733;</b> from <span data-count="${c.rating.count}">0</span> ${c.rating.source} reviews`;
  $("bannerLabel").textContent = c.banner.label;
  $("bannerTitle").textContent = c.banner.title;
  $("bannerText").textContent = c.banner.text;
  $("cuisines").textContent = c.cuisines;

  // dishes (the pinned horizontal scroller)
  $("dishes").innerHTML = c.dishes.map((d) => `
    <article class="dish">
      <div class="dish-photo"><div><img src="${d.img}" alt="${d.name}" loading="eager"></div></div>
      <h3>${d.name}</h3>
      <p>${d.text}</p>
      <span class="tag">Vegetarian</span>
    </article>`).join("");
  $("hsTotal").textContent = String(c.dishes.length).padStart(2, "0");

  // gallery
  $("insideLabel").textContent = c.inside.label;
  $("insideTitle").textContent = c.inside.title;
  $("insideText").textContent = c.inside.text;
  $("gallery").innerHTML = c.inside.photos.map((p) => `
    <figure class="shot"><div class="frame"><img src="${p.img}" alt="${p.cap}" loading="lazy"></div><figcaption>${p.cap}</figcaption></figure>`).join("");

  // hours table + open/closed badge
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const today = days[new Date().getDay()];
  const fmt = (t) => {
    let [h, m] = t.split(":").map(Number);
    const ampm = h % 24 >= 12 && h !== 24 ? "PM" : "AM";
    h = h % 12 === 0 ? 12 : h % 12;
    return m ? `${h}:${String(m).padStart(2, "0")} ${ampm}` : `${h} ${ampm}`;
  };
  $("hoursTable").querySelector("tbody").innerHTML = c.hours.map((r, i) =>
    `<tr class="${r.day === today ? "today" : ""}" style="--d:${(0.06 * i).toFixed(2)}s"><td>${r.day}</td><td>${fmt(r.open)} - ${fmt(r.close)}</td></tr>`).join("");
  const row = c.hours.find((r) => r.day === today);
  const toNum = (t) => Number(t.split(":")[0]) + Number(t.split(":")[1]) / 60;
  const now = new Date().getHours() + new Date().getMinutes() / 60;
  const isOpen = row && now >= toNum(row.open) && now < toNum(row.close);
  $("status").textContent = isOpen ? `Open now, till ${fmt(row.close)}` : `Closed now, opens ${fmt(row.open)}`;
  $("status").classList.toggle("open", isOpen);

  // contact + map
  const k = c.contact;
  $("address").textContent = k.address;
  $("mapFrame").src = `https://maps.google.com/maps?q=${k.lat},${k.lng}&z=17&output=embed`;
  $("directions").href = k.mapsLink;
  const tel = "tel:" + k.phone;
  ["callNav", "callHero", "phone", "footPhone"].forEach((id) => ($(id).href = tel));
  $("phone").textContent = k.phoneDisplay;
  $("footPhone").textContent = k.phoneDisplay;
  const ig = "https://www.instagram.com/" + k.instagram + "/";
  ["insta", "footInsta", "heroInsta"].forEach((id) => ($(id).href = ig));
  $("insta").textContent = "@" + k.instagram;
  $("addr2").href = k.mapsLink;
  $("addr2").textContent = k.address;
  $("footTag").textContent = c.tagline;
  $("year").textContent = new Date().getFullYear();

  splitHeadlines();
  setupMenuToggle();
  setupGallery();
  setupCursorAndButtons();
  setupBulge();
  startMotion();

  // lift the green curtain, then start the hero animations
  setTimeout(() => {
    $("loader").classList.add("done");
    document.body.classList.add("ready");
  }, 800);
}

// wrap each word of .split headlines so words can slide up one by one
function splitHeadlines() {
  document.querySelectorAll(".headline.split").forEach((h) => {
    const words = h.textContent.trim().split(/\s+/);
    h.innerHTML = words.map((w, i) => `<span class="w"><i style="--d:${(i * 0.07).toFixed(2)}s">${w}</i></span>`).join(" ");
  });
}

/* ------------------------------------------------------------------ */
/* 2. The scroll engine: one loop drives every scroll animation        */
/* ------------------------------------------------------------------ */
function startMotion() {
  const header = $("header");
  const hscroll = document.querySelector(".hscroll");
  const sticky = hscroll.querySelector(".hscroll-sticky");
  const track = $("dishes");
  const dishImgs = [...track.querySelectorAll(".dish-photo img")];
  const bar = $("hsBar"), now = $("hsNow"), total = dishImgs.length;
  const marquee = $("marquee");
  const badge = $("badge");
  const bannerImg = $("bannerImg");
  const parallax = [...document.querySelectorAll("[data-speed]")];
  let pending = [...document.querySelectorAll("[data-reveal]")];
  const counters = [...document.querySelectorAll("[data-count]")];

  let dist = 0, marqueeX = 0, marqueeHalf = 0;
  let lastY = scrollY, shown = 0, shownMenu = 0;
  const wide = () => innerWidth > 1000;

  // the pinned section is as tall as the sideways distance + one screen
  function measure() {
    dist = Math.max(0, track.scrollWidth - innerWidth);
    hscroll.style.height = dist + sticky.offsetHeight + "px";
    marqueeHalf = marquee.scrollWidth / 4;
  }
  measure();
  addEventListener("resize", measure);
  addEventListener("load", measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  dishImgs.forEach((im) => im.addEventListener("load", measure));

  function countUp(el) {
    const end = Number(el.dataset.count), dec = Number(el.dataset.dec || 0);
    if (reduce) { el.textContent = end.toFixed(dec); return; }
    const t0 = performance.now();
    (function step(t) {
      const p = clamp((t - t0) / 1400, 0, 1);
      el.textContent = (end * (1 - Math.pow(1 - p, 3))).toFixed(dec);
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  function frame() {
    const y = scrollY;
    const vel = y - lastY;
    lastY = y;

    // header: hide on scroll down, show on scroll up
    header.classList.toggle("hide-bar", y > 40);
    header.classList.toggle("hide", vel > 0 && y > 400);

    // reveal elements once they enter the screen (checks the position directly)
    if (pending.length) {
      const limit = innerHeight * 0.9;
      pending = pending.filter((el) => {
        const r = el.getBoundingClientRect();
        if (r.top < limit && r.bottom > 0) { el.classList.add("in"); return false; }
        return true;
      });
      document.querySelectorAll(".hours-table:not(.in)").forEach((t) => {
        const r = t.getBoundingClientRect();
        if (r.top < limit) t.classList.add("in");
      });
      counters.forEach((el) => {
        if (el.dataset.done) return;
        const r = el.getBoundingClientRect();
        if (r.top < limit && r.bottom > 0) { el.dataset.done = 1; countUp(el); }
      });
    }

    // parallax: photos drift at different speeds
    parallax.forEach((el) => {
      if (!wide() && !el.classList.contains("hero-photo")) { el.style.translate = ""; return; }
      const r = el.getBoundingClientRect();
      if (r.bottom < -300 || r.top > innerHeight + 300) return;
      const off = (r.top + r.height / 2 - innerHeight / 2) * Number(el.dataset.speed);
      el.style.translate = `0 ${off.toFixed(1)}px`;
    });

    // banner photo moves slower than the page
    const br = bannerImg.parentElement.getBoundingClientRect();
    if (br.bottom > 0 && br.top < innerHeight) {
      const shift = (br.top + br.height / 2 - innerHeight / 2) * -0.1;
      bannerImg.style.transform = `translateY(${clamp(shift, -70, 70).toFixed(1)}px)`;
    }

    // ribbon: always drifting, faster while you scroll
    marqueeX -= 0.8 + Math.min(Math.abs(vel), 60) * 0.45;
    if (marqueeHalf && marqueeX < -marqueeHalf) marqueeX += marqueeHalf;
    marquee.style.transform = `translate3d(${marqueeX.toFixed(1)}px,0,0)`;

    // badge spins, and spins faster on scroll
    shown += 0.35 + vel * 0.25;
    badge.style.transform = `rotate(${shown.toFixed(1)}deg)`;

    // pinned horizontal menu: vertical scroll becomes sideways movement
    const hr = hscroll.getBoundingClientRect();
    const span = hscroll.offsetHeight - innerHeight;
    const target = span > 0 ? clamp(-hr.top / span, 0, 1) : 0;
    shownMenu += (target - shownMenu) * 0.12;          // smooth follow
    track.style.transform = `translate3d(${(-shownMenu * dist).toFixed(1)}px,0,0)`;
    bar.style.transform = `scaleX(${shownMenu.toFixed(3)})`;
    now.textContent = String(clamp(Math.round(shownMenu * (total - 1)) + 1, 1, total)).padStart(2, "0");
    dishImgs.forEach((im, i) => { im.style.transform = `rotate(${(shownMenu * 110 + i * 18).toFixed(1)}deg) scale(1.02)`; });

    requestAnimationFrame(frame);
  }
  if (reduce) {
    pending.forEach((el) => el.classList.add("in"));
    document.querySelectorAll(".hours-table").forEach((t) => t.classList.add("in"));
    counters.forEach(countUp);
    hscroll.style.height = "auto";
    sticky.style.position = "static";
    sticky.style.height = "auto";
    sticky.style.overflowX = "auto";
    return;
  }
  requestAnimationFrame(frame);
}

/* ------------------------------------------------------------------ */
/* 3. Mobile menu                                                      */
/* ------------------------------------------------------------------ */
function setupMenuToggle() {
  const burger = $("burger"), links = $("links");
  burger.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    burger.setAttribute("aria-expanded", open);
  });
  links.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => {
    links.classList.remove("open");
    burger.setAttribute("aria-expanded", "false");
  }));
}

/* ------------------------------------------------------------------ */
/* 4. Draggable photo carousel with arrows                             */
/* ------------------------------------------------------------------ */
function setupGallery() {
  const g = $("gallery"), prev = $("prev"), next = $("next");
  const step = () => (g.querySelector(".shot").offsetWidth + 24);
  const update = () => {
    prev.disabled = g.scrollLeft < 5;
    next.disabled = g.scrollLeft > g.scrollWidth - g.clientWidth - 5;
  };
  prev.addEventListener("click", () => g.scrollBy({ left: -step(), behavior: "smooth" }));
  next.addEventListener("click", () => g.scrollBy({ left: step(), behavior: "smooth" }));
  g.addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();

  let down = false, startX = 0, startLeft = 0, moved = 0;
  g.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch") return;     // touch screens already scroll natively
    down = true; moved = 0; startX = e.clientX; startLeft = g.scrollLeft;
    g.classList.add("dragging");
    g.setPointerCapture(e.pointerId);
  });
  g.addEventListener("pointermove", (e) => {
    if (!down) return;
    moved = e.clientX - startX;
    g.scrollLeft = startLeft - moved;
  });
  const stop = () => {
    if (!down) return;
    down = false;
    g.classList.remove("dragging");
    // snap to the nearest photo
    const i = Math.round(g.scrollLeft / step());
    g.scrollTo({ left: i * step(), behavior: "smooth" });
  };
  g.addEventListener("pointerup", stop);
  g.addEventListener("pointercancel", stop);
}

/* ------------------------------------------------------------------ */
/* 5. Cursor ring and magnetic buttons (mouse only)                    */
/* ------------------------------------------------------------------ */
function setupCursorAndButtons() {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches || reduce) return;
  const cur = $("cursor");
  let x = -100, y = -100, cx = -100, cy = -100;
  addEventListener("mousemove", (e) => { x = e.clientX; y = e.clientY; });
  (function loop() {
    cx += (x - cx) * 0.2; cy += (y - cy) * 0.2;
    cur.style.transform = `translate3d(${cx}px,${cy}px,0)`;
    requestAnimationFrame(loop);
  })();
  const over = (sel, cls) => document.querySelectorAll(sel).forEach((el) => {
    el.addEventListener("mouseenter", () => cur.classList.add(...cls.split(" ")));
    el.addEventListener("mouseleave", () => cur.classList.remove(...cls.split(" ")));
  });
  over("a, button", "big");
  over(".gallery", "big drag");
  over(".dish-photo, .pic", "big");

  document.querySelectorAll(".btn").forEach((b) => {
    b.addEventListener("mousemove", (e) => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${((e.clientX - r.left - r.width / 2) * 0.2).toFixed(1)}px, ${((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1)}px)`;
    });
    b.addEventListener("mouseleave", () => { b.style.transform = ""; });
  });
}

/* ------------------------------------------------------------------ */
/* 6. Hero photo bulges where the mouse is (WebGL, with a fallback)    */
/* ------------------------------------------------------------------ */
function setupBulge() {
  const canvas = $("bulge"), img = $("heroImg"), wrap = canvas.parentElement;
  if (reduce) return;
  const gl = canvas.getContext("webgl", { premultipliedAlpha: false });
  if (!gl) return;

  const vs = `attribute vec2 p; varying vec2 uv; void main(){ uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
  const fs = `precision mediump float;
    varying vec2 uv; uniform sampler2D tex; uniform vec2 mouse; uniform float power; uniform vec2 fit; uniform float ratio;
    void main(){
      vec2 d = (uv - mouse) * vec2(ratio, 1.0);
      float k = smoothstep(0.42, 0.0, length(d)) * power;
      vec2 u = mouse + (uv - mouse) * (1.0 - k * 0.55);
      u = (u - 0.5) * fit + 0.5;
      gl_FragColor = texture2D(tex, u);
    }`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(prog, n);

  let mx = 0.5, my = 0.5, tx = 0.5, ty = 0.5, power = 0, target = 0, ready = false, raf = 0;

  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(wrap.clientWidth * dpr);
    canvas.height = Math.round(wrap.clientHeight * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const ca = canvas.width / canvas.height, ia = img.naturalWidth / img.naturalHeight;
    gl.uniform2f(U("fit"), ca > ia ? 1 : ca / ia, ca > ia ? ia / ca : 1);
    gl.uniform1f(U("ratio"), ca);
  }
  function draw() {
    mx += (tx - mx) * 0.12; my += (ty - my) * 0.12; power += (target - power) * 0.1;
    gl.uniform2f(U("mouse"), mx, my);
    gl.uniform1f(U("power"), power);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    raf = (Math.abs(target - power) > 0.002 || target > 0) ? requestAnimationFrame(draw) : 0;
  }
  function start() {
    try {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      size();
      draw();
      wrap.classList.add("gl");      // show the canvas instead of the plain image
      ready = true;
    } catch (e) { /* keep the normal <img> */ }
  }
  if (img.complete && img.naturalWidth) start(); else img.addEventListener("load", start);
  addEventListener("resize", () => { if (ready) { size(); draw(); } });

  const area = $("heroPhoto");
  area.addEventListener("mousemove", (e) => {
    const r = wrap.getBoundingClientRect();
    tx = clamp((e.clientX - r.left) / r.width, 0, 1);
    ty = clamp(1 - (e.clientY - r.top) / r.height, 0, 1);
    target = 1;
    if (!raf && ready) raf = requestAnimationFrame(draw);
  });
  area.addEventListener("mouseleave", () => { target = 0; if (!raf && ready) raf = requestAnimationFrame(draw); });
}
