/* Page-specific hover animations (see hover.css). Loaded last on every page. */
(() => {
  const { $, $$, scramble } = window.Rupa;
  const page = document.body.dataset.page;
  const fine = matchMedia("(hover: hover)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches;

  const split = (el, cls = "") => {
    const txt = el.textContent; el.textContent = "";
    if (cls) el.classList.add(cls);
    [...txt].forEach((c, i) => { const s = document.createElement("span"); s.className = "hx-ch"; s.style.setProperty("--i", i); s.textContent = c; el.appendChild(s); });
    el.setAttribute("aria-label", txt);
  };

  /* HOME: thumbs swell like a dock around the cursor */
  function home() {
    const strip = $(".strip"), thumbs = $$(".thumb");
    if (!fine) return;
    strip.addEventListener("pointermove", e => {
      thumbs.forEach(t => {
        const r = t.getBoundingClientRect(), d = Math.abs(e.clientX - (r.left + r.width / 2));
        const k = Math.max(0, 1 - d / 260);
        t.style.transform = `translateY(${-k * 14}px) scale(${1 + k * .28})`;
      });
    });
    strip.addEventListener("pointerleave", () => thumbs.forEach(t => t.style.transform = ""));
  }

  /* WORK: 3D tilt with glare in grid, rolling letters on titles */
  function work() {
    $$(".card").forEach(card => {
      split($(".card__title", card), "roll");
      const media = $(".card__media", card);
      const glare = document.createElement("span"); glare.className = "glare"; media.appendChild(glare);
      if (!fine) return;
      card.addEventListener("pointermove", e => {
        if ($("#grid").classList.contains("is-list")) return;
        const r = media.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        media.style.transform = `rotateY(${(x - .5) * 14}deg) rotateX(${(.5 - y) * 12}deg) translateZ(20px)`;
        glare.style.setProperty("--gx", `${x * 100}%`); glare.style.setProperty("--gy", `${y * 100}%`);
      });
      card.addEventListener("pointerleave", () => media.style.transform = "");
    });
  }

  /* PROJECT: colour spotlight on stills, scramble on credits */
  function project() {
    $$(".still").forEach(f => {
      const img = $("img", f), lit = img.cloneNode(); lit.className = "still__lit"; lit.removeAttribute("style");
      f.insertBefore(lit, $("figcaption", f));
      f.addEventListener("pointermove", e => {
        const r = f.getBoundingClientRect();
        f.style.setProperty("--sx", `${e.clientX - r.left}px`); f.style.setProperty("--sy", `${e.clientY - r.top}px`);
      });
    });
    $$(".credits dd").forEach(dd => { const t = dd.textContent; dd.addEventListener("mouseenter", () => scramble(dd, t, 450)); });
    $$(".case-meta div").forEach(d => d.addEventListener("mouseenter", () => { const l = $(".label", d); scramble(l, l.textContent, 400); }));
  }

  /* ABOUT: liquid-distorted portraits (SVG turbulence), inverting service rows (CSS) */
  function about() {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("width", 0); svg.setAttribute("height", 0); svg.style.position = "absolute";
    svg.innerHTML = `<filter id="hx-liquid"><feTurbulence id="hx-turb" type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="2" seed="3"/><feDisplacementMap id="hx-disp" in="SourceGraphic" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter>`;
    document.body.appendChild(svg);
    const turb = $("#hx-turb"), disp = $("#hx-disp");
    let raf, t0;
    $$(".member").forEach(m => {
      const box = $(".member__img", m);
      m.addEventListener("mouseenter", () => {
        $$(".member__img.is-liquid").forEach(b => b.classList.remove("is-liquid"));
        box.classList.add("is-liquid"); t0 = performance.now(); cancelAnimationFrame(raf);
        const tick = now => {
          const k = (now - t0) / 1000, s = Math.max(0, 60 * Math.exp(-k * 2.2) * Math.abs(Math.cos(k * 6)));
          disp.setAttribute("scale", s.toFixed(2));
          turb.setAttribute("baseFrequency", `${(0.012 + Math.sin(k * 3) * .004).toFixed(4)} ${(0.03 + Math.cos(k * 2) * .01).toFixed(4)}`);
          if (k < 2.2) raf = requestAnimationFrame(tick); else box.classList.remove("is-liquid");
        };
        raf = requestAnimationFrame(tick);
      });
    });
  }

  /* LORE: wavy chapter headings, rules turn into tickers */
  function lore() {
    $$(".chapter h3").forEach(h => split(h));
    $$(".rules li").forEach(li => {
      const txt = li.textContent.trim();
      li.innerHTML = `<span class="rule__static">${txt}</span><span class="rule__tick" aria-hidden="true"><span>${(txt + " ✱ ").repeat(6)}</span><span>${(txt + " ✱ ").repeat(6)}</span></span>`;
    });
  }

  /* CONTACT: magnetic buttons, bouncing email */
  function contact() {
    split($(".bigmail"));
    $$(".toggle, .send").forEach(el => el.setAttribute("data-magnetic", ""));
    if (!fine) return;
    $$("[data-magnetic]").forEach(el => {
      const pull = el.classList.contains("send") ? .4 : .25;
      el.addEventListener("pointermove", e => {
        const r = el.getBoundingClientRect();
        el.classList.add("is-pulled");
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * pull}px,${(e.clientY - r.top - r.height / 2) * pull}px)`;
      });
      el.addEventListener("pointerleave", () => { el.classList.remove("is-pulled"); el.style.transform = ""; });
    });
  }

  ({ home, work, project, about, lore, contact })[page]?.();
})();
