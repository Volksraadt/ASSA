/* RUPA® — design & interaction study. Vanilla JS + one WebGL shader, no build step. */
(() => {
  const P = window.PROJECTS;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const AUTOPLAY_MS = 7000;

  /* ------------------------------------------------------------------ */
  /* Shader: procedural "footage". Two scenes are rendered and mixed     */
  /* through a noisy wipe so switching projects feels like a cut.       */
  /* ------------------------------------------------------------------ */
  const { makeRenderer } = window.RupaGL;
  const thumbs = window.RupaGL.thumbs(P);

  /* main stage */
  const stage = $("#stage");
  const R = makeRenderer(stage);
  const DPR = Math.min(devicePixelRatio || 1, 1.5);
  const resize = () => { stage.width = innerWidth * DPR * .75; stage.height = innerHeight * DPR * .75; };
  addEventListener("resize", resize); resize();

  /* ------------------------------------------------------------------ */
  /* State                                                              */
  /* ------------------------------------------------------------------ */
  let current = 0, from = 0, mix = 1, mixStart = 0, autoStart = performance.now(), paused = false;
  const mouse = [.5, .5], mouseS = [.5, .5];
  addEventListener("pointermove", e => { mouse[0] = e.clientX / innerWidth; mouse[1] = 1 - e.clientY / innerHeight; });

  function go(i, { user = false } = {}) {
    i = (i + P.length) % P.length;
    if (i === current) return;
    from = current; current = i; mix = 0; mixStart = performance.now();
    if (user) autoStart = performance.now();
    setTitle(P[i]); markActive();
  }

  const scramble = window.Rupa.scramble;
  const heroTitle = $("#heroTitle"), heroSub = $("#heroSub"), heroIndex = $("#heroIndex");
  function setTitle(p) {
    scramble(heroTitle, p.title);
    scramble(heroSub, `[${p.sub}]`, 900);
    heroIndex.textContent = `${String(current + 1).padStart(2, "0")} / ${String(P.length).padStart(2, "0")}`;
  }

  /* filmstrip */
  const strip = $("#strip");
  strip.innerHTML = P.map((p, i) => `
    <button class="thumb" data-i="${i}" aria-label="${p.title}">
      <img src="${thumbs[i]}" alt="" draggable="false" /><span class="thumb__n">${String(i + 1).padStart(2, "0")}</span>
    </button>`).join("");
  const thumbEls = $$(".thumb", strip);
  function markActive() {
    thumbEls.forEach((t, i) => t.classList.toggle("is-active", i === current));
    const el = thumbEls[current];
    const sl = el.offsetLeft - (strip.clientWidth - el.clientWidth) / 2;
    strip.scrollTo({ left: sl, behavior: reduced ? "auto" : "smooth" });
  }
  let hoverT;
  thumbEls.forEach(t => {
    const i = +t.dataset.i;
    t.addEventListener("mouseenter", () => { clearTimeout(hoverT); hoverT = setTimeout(() => go(i, { user: true }), 90); });
    t.addEventListener("click", () => go(i, { user: true }));
    t.addEventListener("focus", () => go(i, { user: true }));
  });
  $(".strip").addEventListener("mouseenter", () => paused = true);
  $(".strip").addEventListener("mouseleave", () => { paused = false; autoStart = performance.now(); clearTimeout(hoverT); });
  // drag-to-scroll / wheel horizontal
  strip.addEventListener("wheel", e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { strip.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });

  /* keyboard */
  addEventListener("keydown", e => {
    if (e.key === "ArrowRight") go(current + 1, { user: true });
    if (e.key === "ArrowLeft") go(current - 1, { user: true });
  });

  /* click on the stage = next project; click the title = open its case study */
  $(".hero__title").style.pointerEvents = "auto";
  $(".hero__title").addEventListener("click", e => { e.stopPropagation(); window.Rupa.navigate(`project.html?p=${P[current].slug}`); });
  addEventListener("click", e => {
    if (e.target.closest(".top,.strip,a,button")) return;
    go(current + 1, { user: true });
  });

  /* ------------------------------------------------------------------ */
  /* Loop                                                               */
  /* ------------------------------------------------------------------ */
  const progress = $("#stripProgress"), heroTime = $("#heroTime");
  const t0 = performance.now();
  function frame(now) {
    const t = (now - t0) / 1000;
    // transition
    if (mix < 1) mix = Math.min(1, (now - mixStart) / (reduced ? 1 : 1100));
    const e = mix < .5 ? 4 * mix ** 3 : 1 - (-2 * mix + 2) ** 3 / 2;
    // parallax smoothing
    mouseS[0] += (mouse[0] - mouseS[0]) * .05; mouseS[1] += (mouse[1] - mouseS[1]) * .05;
    if (R) R.draw({ time: reduced ? 3 : t, mix: e, a: P[from], b: P[current], mouse: mouseS });
    // autoplay
    if (paused) autoStart += 16.7; // effectively hold
    const ap = Math.min(1, (now - autoStart) / AUTOPLAY_MS);
    progress.style.transform = `scaleX(${ap})`;
    if (ap >= 1 && !document.body.classList.contains("is-loading")) { autoStart = now; go(current + 1); }
    // timecode
    const s = t % 3600; heroTime.textContent =
      [s / 60 | 0, s % 60 | 0, (s * 24 % 24) | 0].map(v => String(v).padStart(2, "0")).join(":");
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------ */
  /* Intro loader                                                       */
  /* ------------------------------------------------------------------ */
  const lc = $("#loaderCount"), lb = $("#loaderBar");
  const LDUR = reduced ? 200 : 1800, ls = performance.now();
  (function load(now) {
    const p = Math.min(1, (now - ls) / LDUR), e = 1 - (1 - p) ** 3;
    lc.textContent = String(Math.round(e * 100)).padStart(3, "0");
    lb.style.transform = `scaleX(${e})`;
    if (p < 1) requestAnimationFrame(load);
    else setTimeout(() => { document.body.classList.remove("is-loading"); autoStart = performance.now(); setTitle(P[current]); }, 200);
  })(ls);

  markActive();
  requestAnimationFrame(frame);
})();
