/* Behavior shared by every page. Pages read and work without it. */
document.documentElement.classList.add("js");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const wide = matchMedia("(min-width: 880px)");
/* the size of the layout, set in build.mjs */
const SIZE = {"desktop":0.8,"phone":1};
let K = 1;
const resize = () => { K = wide.matches ? SIZE.desktop : SIZE.phone; };
resize();
wide.addEventListener("change", resize);

/* ---------- snow ---------- */
/* The same snow as the old esleytel.space (react-snowfall 2.4.0), with fewer flakes: same color, sizes, speeds and
   changing wind. Speeds are pixels per 1/60 second. Here it falls inside the dark sections, and it starts already falling. */
const FLAKES = 20; // for each screen of height; the old site had 75
const between = (a, b) => a + Math.random() * (b - a);
const fall = () => 1 + Math.floor(Math.random() * 3);
const wind = () => between(-0.5, 2);
document.querySelectorAll("canvas.snow").forEach((canvas) => {
  const ctx = canvas.getContext("2d");
  const flakes = [];
  let w = 0, h = 0, raf = 0, last = 0, seen = false;
  const size = () => {
    const box = canvas.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    w = box.width; h = box.height;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.min(200, Math.round((FLAKES * h) / (innerHeight || 800)));
    while (flakes.length < n) flakes.push({ x: Math.random() * w, y: Math.random() * h, r: between(0.5, 3), v: fall(), nextV: fall(), dx: wind(), nextDx: wind(), age: 0, change: between(200, 300) });
    flakes.length = n;
    draw();
  };
  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#dee4fd";
    ctx.beginPath();
    for (const f of flakes) { ctx.moveTo(f.x + f.r, f.y); ctx.arc(f.x, f.y, f.r, 0, 6.2832); }
    ctx.fill();
  };
  const tick = (now) => {
    const t = Math.min(6, (now - last) / (1000 / 60));
    last = now;
    for (const f of flakes) {
      f.x += f.dx * t;
      f.y += f.v * t;
      if (f.x > w + f.r) f.x = -f.r;
      if (f.y > h + f.r) f.y = -f.r;
      f.v += (f.nextV - f.v) * 0.01 * t;
      f.dx += (f.nextDx - f.dx) * 0.01 * t;
      f.age += t;
      if (f.age > f.change) { f.age = 0; f.nextV = fall(); f.nextDx = wind(); }
    }
    draw();
    raf = requestAnimationFrame(tick);
  };
  const sync = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    if (seen && !still.matches) { last = performance.now(); raf = requestAnimationFrame(tick); }
  };
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; sync(); }).observe(canvas);
  still.addEventListener("change", sync);
});

/* ---------- the film of the Vault app: computers only, while it is on the screen ---------- */
document.querySelectorAll("video.film").forEach((film) => {
  const button = film.nextElementSibling;
  const icon = button.querySelector("path");
  let seen = false, paused = false;
  const sync = () => {
    const can = wide.matches && !still.matches;
    button.hidden = !can || !film.classList.contains("on");
    if (!can) film.classList.remove("on");
    if (can && seen && !paused) {
      if (!film.src) film.src = film.dataset.src;
      film.play().catch(() => {});
    } else film.pause();
  };
  film.addEventListener("playing", () => { film.classList.add("on"); button.hidden = false; });
  button.addEventListener("click", () => {
    paused = !paused;
    button.setAttribute("aria-label", paused ? "Play the animation" : "Pause the animation");
    icon.setAttribute("d", paused ? "M5 3l8 5-8 5z" : "M4 3h3v10H4zM9 3h3v10H9z");
    sync();
  });
  new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; sync(); }, { threshold: 0.3 }).observe(film.parentElement);
  wide.addEventListener("change", sync);
  still.addEventListener("change", sync);
});

/* ---------- the ring carried from number 1 to 2 to 3 ---------- */
const DOC = '<svg width="S" height="S" viewBox="0 0 24 24"><g fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6"/><path d="M9 17h4"/></g></svg>';
document.querySelectorAll(".s-cont").forEach((cont) => {
  const track = cont.querySelector(".s-trk");
  const nums = [...cont.querySelectorAll(".s-num")];
  if (!track || nums.length !== 3) return;
  let pts, stops, top, T, ring, line, radius, queued = false;

  const layout = () => {
    const box = cont.getBoundingClientRect();
    const c = nums.map((n) => { const b = n.getBoundingClientRect(); return { x: b.left - box.left + b.width / 2, y: b.top - box.top + b.height / 2 }; });
    const big = wide.matches;
    const spine = big ? box.width / 2 : -12 * K;
    radius = (big ? 28 : 20) * K;
    top = c[0].y;
    T = c[2].y - top;
    const y2 = c[1].y - top;
    pts = [[c[0].x, 0], [spine, 0], [spine, y2], [c[1].x, y2], [spine, y2], [spine, T], [c[2].x, T]];
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]));
    /* how far along the path the ring is (f) when a given height of the block (q) reaches the middle of the screen */
    stops = [0, 0.1, (y2 - 0.1 * T) / T, y2 / T, (y2 + 0.045 * T) / T, 0.9, 1].map((q, i) => ({ q, d: cum[i] }));
    const path = "M" + pts.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L");
    const badge = (big ? 22 : 16) * K;
    track.style.top = top + "px";
    track.innerHTML = '<svg width="1" height="1"><path d="' + path + '" stroke="#D5DED9"/><path d="' + path + '" stroke="#0F3D2E" pathLength="1" stroke-dasharray="1"/></svg><span class="s-ring" style="width:' + radius * 2 + "px;height:" + radius * 2 + "px;border-width:" + (big ? 3 : 2) * K + 'px"><span style="width:' + badge + "px;height:" + badge + "px;right:" + (big ? -10 : -8) * K + "px;top:" + (big ? -10 : -8) * K + 'px">' + DOC.replace(/S/g, (s, i) => (i < 30 ? (big ? 12 : 9) * K : s)) + "</span></span>";
    line = track.querySelectorAll("path")[1];
    ring = track.querySelector(".s-ring");
    stops.total = cum[6];
    move();
  };

  const move = () => {
    queued = false;
    if (!ring) return;
    const y = cont.getBoundingClientRect().top + top;
    const q = still.matches ? 1 : Math.max(0, Math.min(1, (innerHeight / 2 - y) / T));
    let i = 1;
    while (i < 6 && q > stops[i].q) i++;
    const a = stops[i - 1], b = stops[i];
    const d = a.d + (b.d - a.d) * Math.max(0, Math.min(1, (q - a.q) / (b.q - a.q || 1)));
    let left = d, p = pts[0];
    for (let k = 1; k < pts.length; k++) {
      const len = Math.abs(pts[k][0] - pts[k - 1][0]) + Math.abs(pts[k][1] - pts[k - 1][1]);
      const f = len ? Math.min(1, left / len) : 1;
      p = [pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * f, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * f];
      if (left <= len) break;
      left -= len;
    }
    ring.style.transform = "translate(" + (p[0] - radius).toFixed(1) + "px," + (p[1] - radius).toFixed(1) + "px)";
    line.style.strokeDashoffset = 1 - d / stops.total;
    const reached = innerHeight / 2 - y;
    nums.forEach((n, k) => n.classList.toggle("on", still.matches || reached >= stops[[0, 3, 6][k]].q * T - 12 * K));
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(move); } };

  new ResizeObserver(layout).observe(cont);
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  still.addEventListener("change", queue);
});

/* ---------- phone menu ---------- */
const menu = document.getElementById("menu");
const open = document.querySelector("[data-menu-open]");
if (menu && open) {
  open.addEventListener("click", () => { menu.showModal(); document.documentElement.classList.add("menu-open"); });
  menu.addEventListener("click", (e) => { if (e.target.closest("a, [data-menu-close]")) menu.close(); });
  menu.addEventListener("close", () => document.documentElement.classList.remove("menu-open"));
  wide.addEventListener("change", () => menu.open && menu.close());
}
