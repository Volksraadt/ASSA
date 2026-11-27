/* Behaviour for album, showreel, directors, journal and careers. */
(() => {
  const { $, $$, reduced, scramble, observe } = window.Rupa;
  const P = window.PROJECTS;
  const GL = window.RupaGL;
  const page = document.body.dataset.page;
  const pad = n => String(n).padStart(2, "0");
  const rgb = c => `rgb(${c.map(v => Math.round(v * 255)).join(",")})`;
  const palVars = p => `--c0:${rgb(p.pal[0])};--c1:${rgb(p.pal[1])};--c2:${rgb(p.pal[2])}`;

  /* ================= ALBUM ================= */
  function album() {
    const ROLLS = [
      { name: "Roll 01 — Nightswim set", p: P[0] }, { name: "Roll 02 — Kopi Lab", p: P[1] },
      { name: "Roll 03 — Salt & Iron", p: P[4] }, { name: "Roll 04 — Monogram", p: P[5] },
      { name: "Roll 05 — Duskwave", p: P[6] }, { name: "Roll 06 — Static", p: P[10] },
    ];
    const shapes = [[600, 750], [600, 400], [600, 600], [600, 820], [600, 450]];
    const photos = [];
    ROLLS.forEach((r, ri) => { for (let k = 0; k < 6; k++) photos.push({ roll: ri, p: r.p, t: 3 + k * 4.1 + ri, shape: shapes[(k + ri) % shapes.length], n: k + 1 }); });
    photos.forEach(ph => ph.src = GL.still(ph.p, ph.t, ph.shape[0] / 2, ph.shape[1] / 2));

    $("#rolls").innerHTML = `<button class="roll-tab is-on" data-roll="all"><i style="--c0:#fff;--c1:#777;--c2:#222"></i>All rolls</button>` +
      ROLLS.map((r, i) => `<button class="roll-tab" data-roll="${i}"><i style="${palVars(r.p)}"></i>${r.name}</button>`).join("");
    const box = $("#album");
    box.innerHTML = photos.map((ph, i) => `
      <button class="photo" data-i="${i}" data-roll="${ph.roll}" style="--rot:${((i * 37) % 7) - 3}deg" data-cursor="OPEN" aria-label="Open photo ${i + 1}">
        <span class="photo__frame"><img src="${ph.src}" alt="" loading="lazy" width="${ph.shape[0] / 2}" height="${ph.shape[1] / 2}" /></span>
        <span class="photo__cap"><span>${pad(ph.roll + 1)}·${pad(ph.n)}</span><span>${ph.p.city.toUpperCase()}</span></span>
      </button>`).join("");
    const count = () => { const n = $$(".photo:not(.is-hidden)", box).length; $("#albumCount").textContent = `${n} frames`; };
    count();
    $("#rolls").addEventListener("click", e => {
      const b = e.target.closest(".roll-tab"); if (!b) return;
      $$(".roll-tab").forEach(t => t.classList.toggle("is-on", t === b));
      box.animate([{ opacity: 0, transform: "translateY(20px)" }, { opacity: 1, transform: "none" }], { duration: reduced ? 1 : 600, easing: "cubic-bezier(.16,1,.3,1)" });
      $$(".photo", box).forEach(ph => ph.classList.toggle("is-hidden", b.dataset.roll !== "all" && ph.dataset.roll !== b.dataset.roll));
      count();
    });

    // lightbox
    const lb = $("#lightbox"), img = $("#lbImg"), strip = $("#lbStrip");
    let cur = 0, list = [];
    const big = {};
    const show = i => {
      cur = (i + list.length) % list.length;
      const ph = photos[list[cur]];
      img.classList.remove("is-in");
      big[list[cur]] ??= GL.still(ph.p, ph.t, ph.shape[0] * 1.6, ph.shape[1] * 1.6);
      img.src = big[list[cur]];
      requestAnimationFrame(() => requestAnimationFrame(() => img.classList.add("is-in")));
      $("#lbCount").textContent = `${pad(cur + 1)} / ${pad(list.length)}`;
      $("#lbCap").textContent = `${ROLLS[ph.roll].name} — frame ${pad(ph.n)} — ${ph.p.city}`;
      $$("button", strip).forEach((b, k) => b.classList.toggle("is-on", k === cur));
      $$("button", strip)[cur]?.scrollIntoView({ inline: "center", block: "nearest" });
    };
    const open = i => {
      list = $$(".photo:not(.is-hidden)", box).map(el => +el.dataset.i);
      strip.innerHTML = list.map(k => `<button aria-label="Photo ${k + 1}"><img src="${photos[k].src}" alt="" /></button>`).join("");
      $$("button", strip).forEach((b, k) => b.addEventListener("click", () => show(k)));
      lb.classList.add("is-open"); lb.setAttribute("aria-hidden", "false"); document.documentElement.classList.add("menu-open");
      show(list.indexOf(i)); $("#lbClose").focus();
    };
    const close = () => { lb.classList.remove("is-open"); lb.setAttribute("aria-hidden", "true"); document.documentElement.classList.remove("menu-open"); };
    box.addEventListener("click", e => { const ph = e.target.closest(".photo"); if (ph) open(+ph.dataset.i); });
    $("#lbClose").addEventListener("click", close);
    $("#lbPrev").addEventListener("click", () => show(cur - 1));
    $("#lbNext").addEventListener("click", () => show(cur + 1));
    addEventListener("keydown", e => {
      if (!lb.classList.contains("is-open")) return;
      if (e.key === "Escape") close(); if (e.key === "ArrowRight") show(cur + 1); if (e.key === "ArrowLeft") show(cur - 1);
    });
    let sx = null;
    lb.addEventListener("touchstart", e => sx = e.touches[0].clientX, { passive: true });
    lb.addEventListener("touchend", e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) show(cur + (dx < 0 ? 1 : -1)); sx = null; });
  }

  /* ================= SHOWREEL ================= */
  function showreel() {
    const CH = [P[0], P[2], P[5], P[4], P[6], P[3]].map((p, i) => ({ p, start: i * 10, name: p.name }));
    const DUR = 60;
    const player = $("#player"), canvas = $("#reelCanvas"), R = GL.makeRenderer(canvas);
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const size = () => { const b = canvas.getBoundingClientRect(); canvas.width = b.width * dpr * .7; canvas.height = b.height * dpr * .7; };
    size(); addEventListener("resize", size);
    const thumbs = CH.map((c, i) => GL.still(c.p, 6 + i, 320, 180));
    $("#reelChapters").innerHTML = CH.map((c, i) => `
      <li><button class="chap" data-i="${i}" data-cursor="JUMP">
        <span class="chap__img"><img src="${thumbs[i]}" alt="" /><span class="chap__play">▶</span></span>
        <span class="chap__meta"><span>CH.${pad(i + 1)}</span><span>00:${pad(c.start)}</span></span>
        <span class="chap__name">${c.name}</span>
        <span class="chap__prog"><b></b></span>
      </button></li>`).join("");
    $("#scrubMarks").innerHTML = CH.slice(1).map(c => `<i style="left:${c.start / DUR * 100}%"></i>`).join("");
    let t = 0, playing = false, last = performance.now(), muted = false;
    const chapAt = s => Math.min(CH.length - 1, Math.floor(s / 10));
    const fmt = s => `${pad(Math.floor(s / 60))}:${pad(Math.floor(s % 60))}`;
    const setPlaying = v => { playing = v; player.classList.toggle("is-playing", v); $("#reelPlay").textContent = v ? "❚❚" : "▶"; $("#reelPlay").setAttribute("aria-label", v ? "Pause" : "Play"); player.dataset.cursor = v ? "PAUSE" : "PLAY"; };
    const seek = s => { t = Math.max(0, Math.min(DUR - .01, s)); };
    $("#reelBig").addEventListener("click", e => { e.stopPropagation(); setPlaying(true); });
    $("#reelPlay").addEventListener("click", e => { e.stopPropagation(); setPlaying(!playing); });
    player.addEventListener("click", e => { if (e.target.closest(".player__ui")) return; setPlaying(!playing); });
    $("#reelMute").addEventListener("click", e => { e.stopPropagation(); muted = !muted; e.currentTarget.classList.toggle("is-off", muted); });
    $("#reelFull").addEventListener("click", e => { e.stopPropagation(); document.fullscreenElement ? document.exitFullscreen() : player.requestFullscreen?.(); });
    addEventListener("keydown", e => {
      if (e.target.closest("input,textarea")) return;
      if (e.code === "Space") { e.preventDefault(); setPlaying(!playing); }
      if (e.key === "ArrowRight") seek(t + 5); if (e.key === "ArrowLeft") seek(t - 5);
    });
    $$(".chap").forEach(b => b.addEventListener("click", () => { seek(CH[+b.dataset.i].start); setPlaying(true); player.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" }); }));
    // scrubbing + hover preview
    const scrub = $("#scrub"), tip = $("#scrubTip");
    const posToS = x => { const r = scrub.getBoundingClientRect(); return Math.max(0, Math.min(1, (x - r.left) / r.width)) * DUR; };
    let drag = false;
    scrub.addEventListener("pointerdown", e => { drag = true; scrub.setPointerCapture(e.pointerId); seek(posToS(e.clientX)); });
    scrub.addEventListener("pointerup", () => drag = false);
    scrub.addEventListener("pointermove", e => {
      const s = posToS(e.clientX), r = scrub.getBoundingClientRect();
      if (drag) seek(s);
      tip.style.left = `${Math.max(80, Math.min(r.width - 80, e.clientX - r.left))}px`;
      $("img", tip).src = thumbs[chapAt(s)]; $("span", tip).textContent = `${fmt(s)} — ${CH[chapAt(s)].name}`;
    });
    scrub.addEventListener("keydown", e => { if (e.key === "ArrowRight") seek(t + 2); if (e.key === "ArrowLeft") seek(t - 2); });
    let lastCh = -1;
    const loop = now => {
      const dt = Math.min(.1, (now - last) / 1000); last = now;
      if (playing) { t += dt; if (t >= DUR) t = 0; }
      const ci = chapAt(t), local = t - CH[ci].start;
      const prev = CH[Math.max(0, ci - 1)].p, cur = CH[ci].p;
      const m = ci === 0 ? 1 : Math.min(1, local / .9);
      const e = m < .5 ? 4 * m ** 3 : 1 - (-2 * m + 2) ** 3 / 2;
      if (R) R.draw({ time: 3 + t, mix: e, a: prev, b: cur });
      $("#scrubFill").style.transform = `scaleX(${t / DUR})`;
      scrub.setAttribute("aria-valuenow", Math.round(t));
      $("#reelTc").textContent = `${fmt(t)} / ${fmt(DUR)}`;
      $$(".chap").forEach((b, k) => { b.classList.toggle("is-on", k === ci); $(".chap__prog b", b).style.transform = `scaleX(${k < ci ? 1 : k === ci ? local / 10 : 0})`; });
      if (ci !== lastCh) { lastCh = ci; scramble($("#reelChapter"), `CH.${pad(ci + 1)} — ${CH[ci].name.toUpperCase()}`, 500); }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  /* ================= DIRECTORS ================= */
  function directors() {
    const D = [
      ["Raka Wiratama", "Narrative / Comedy", [0, 6, 9], "Finds the joke inside the brief, then plays it completely straight."],
      ["Lia Moreno", "Fashion / Dance", [5, 1], "Choreographs cameras the way other people choreograph dancers."],
      ["Ayu Halim", "Documentary", [4, 9], "Patient, quiet, and always first to arrive on location."],
      ["Kenji Arai", "Sport / Action", [2, 8], "Will strap a camera to anything that moves faster than a bicycle."],
      ["Noor Hadi", "Music video", [6, 11], "Turns small budgets into big strange worlds."],
      ["Tomás Leal", "Automotive / Tech", [8, 7], "Clean frames, hard light, zero wasted movement."],
      ["Sekar Putri", "Food / Lifestyle", [1, 9], "Makes a cup of coffee look like a feature film."],
      ["The Collective", "Hybrid / Animation", [3, 10], "A rotating crew of animators, coders and very online people."],
    ];
    const canvas = $("#dirBg"), R = GL.makeRenderer(canvas);
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const size = () => { canvas.width = innerWidth * dpr * .5; canvas.height = innerHeight * dpr * .5; };
    size(); addEventListener("resize", size);
    $("#dirList").innerHTML = D.map(([n, s], i) => `<li class="dir__item"><a href="work.html" data-i="${i}" data-cursor="REEL" data-label="${n}"><span class="label">${pad(i + 1)}</span><span class="dir__name">${n}</span><span class="dir__tag">${s}</span></a></li>`).join("");
    const card = $("#dirCard");
    let from = P[D[0][2][0]], to = from, mixStart = 0;
    const setCard = i => {
      const [n, s, works, bio] = D[i];
      card.innerHTML = `<span class="label">${pad(i + 1)} / ${pad(D.length)} — ${s}</span><h3>${n}</h3><p>${bio}</p><ul>${works.map(w => `<li>${P[w].name}<span>${P[w].year}</span></li>`).join("")}</ul>`;
    };
    setCard(0);
    $$(".dir__item a").forEach(a => {
      const i = +a.dataset.i;
      const enter = () => {
        const p = P[D[i][2][0]];
        if (p !== to) { from = to; to = p; mixStart = performance.now(); }
        document.body.classList.add("dir-hot"); setCard(i);
      };
      a.addEventListener("mouseenter", enter); a.addEventListener("focus", enter);
      a.addEventListener("mouseleave", () => document.body.classList.remove("dir-hot"));
    });
    const t0 = performance.now();
    const loop = now => {
      const m = Math.min(1, (now - mixStart) / (reduced ? 1 : 900)), e = 1 - (1 - m) ** 3;
      if (R) R.draw({ time: reduced ? 5 : 5 + (now - t0) / 1000, mix: e, a: from, b: to });
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  /* ================= JOURNAL ================= */
  function journal() {
    $("#jDate").textContent = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).toUpperCase();
    const A = [
      ["Why we stopped writing treatments longer than one page", "Process", "2026-11-14", P[3]],
      ["Behind Salt & Iron: a season on the coast", "Behind the scenes", "2026-10-30", P[4]],
      ["The cat is now on payroll", "Studio", "2026-10-02", P[0]],
      ["Vertical first, horizontal never (almost)", "Opinion", "2026-09-18", P[10]],
      ["Ten songs that were on every edit-suite playlist this year", "Culture", "2026-08-27", P[6]],
      ["How we lit a pool with car headlights", "Craft", "2026-08-05", P[0]],
      ["Lisbon studio: one year in", "Studio", "2026-07-11", P[5]],
      ["What a good brief actually looks like", "Process", "2026-06-20", P[7]],
    ];
    const body = ["We have been doing this long enough to have opinions, and short enough to change them every few months. This is one of those notes we write mostly for ourselves, then decide to share because someone in the studio says 'people would like this'.",
      "The short version: the best work we have made started with a constraint nobody wanted. A smaller budget, a tighter schedule, a location that fell through the night before. Constraints remove options, and fewer options mean faster, braver decisions.",
      "The long version involves a whiteboard, three arguments, a borrowed drone and a lunch that ran until dinner. We will spare you most of it.",
      "If you take one thing away: decide what the film should feel like before you decide what it should show. Everything else is logistics."];
    const fmtD = d => new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase();
    const imgs = A.map((a, i) => GL.still(a[3], 4 + i * 2.2, 640, 400));
    const f = A[0];
    $("#jFeature").innerHTML = `<div class="j-feature__img"><img src="${GL.still(f[3], 9, 1000, 750)}" alt="" /></div>
      <div><span class="label">Featured — ${f[1]} — ${fmtD(f[2])}</span><h2><span>${f[0]}</span></h2><p>${body[0]}</p></div>`;
    const cats = ["All", ...new Set(A.slice(1).map(a => a[1]))];
    $("#jTags").innerHTML = cats.map((c, i) => `<button class="chip${i ? "" : " is-on"}" data-cat="${c}">${c}</button>`).join("");
    $("#jList").innerHTML = A.slice(1).map((a, k) => `<li class="j-row" data-cat="${a[1]}"><button data-i="${k + 1}" data-cursor="READ">
      <span class="j-row__date">${fmtD(a[2])}</span><span class="j-row__thumb"><img src="${imgs[k + 1]}" alt="" /></span>
      <span class="j-row__title">${a[0]}</span><span class="j-row__cat">${a[1]}</span><span class="j-row__arrow">→</span></button></li>`).join("");
    $("#jTags").addEventListener("click", e => {
      const b = e.target.closest(".chip"); if (!b) return;
      $$("#jTags .chip").forEach(c => c.classList.toggle("is-on", c === b));
      $$(".j-row").forEach(r => r.classList.toggle("is-hidden", b.dataset.cat !== "All" && r.dataset.cat !== b.dataset.cat));
    });
    const drawer = $("#drawer");
    const open = i => {
      const a = A[i];
      $("#drawerBody").innerHTML = `<span class="label">${a[1]} — ${fmtD(a[2])} — 4 min read</span><h2>${a[0]}</h2><img src="${imgs[i]}" alt="" />${body.map(p => `<p>${p}</p>`).join("")}`;
      drawer.classList.add("is-open"); drawer.setAttribute("aria-hidden", "false"); document.documentElement.classList.add("menu-open");
      $(".drawer__panel").scrollTop = 0; $("#drawerClose").focus();
    };
    const close = () => { drawer.classList.remove("is-open"); drawer.setAttribute("aria-hidden", "true"); document.documentElement.classList.remove("menu-open"); };
    $("#jFeature").addEventListener("click", () => open(0));
    $("#jList").addEventListener("click", e => { const b = e.target.closest("button[data-i]"); if (b) open(+b.dataset.i); });
    $("#drawerClose").addEventListener("click", close); $("#drawerBg").addEventListener("click", close);
    addEventListener("keydown", e => { if (e.key === "Escape") close(); });
    $("#jNews").addEventListener("submit", e => { e.preventDefault(); $("#jNews").classList.add("is-done"); });
  }

  /* ================= CAREERS ================= */
  function careers() {
    const R = [["Senior Editor", "Post", "Jakarta", "Full-time", P[4]], ["Producer", "Production", "Lisbon", "Full-time", P[5]], ["Motion Designer", "Post", "Remote", "Contract", P[10]],
      ["Social Content Lead", "Strategy", "Jakarta", "Full-time", P[2]], ["Junior Colourist", "Post", "Lisbon", "Full-time", P[6]], ["Set Cat (Understudy)", "Morale", "Anywhere", "Treats", P[0]]];
    $("#roleCount").textContent = `${R.length} open`;
    $("#roles").innerHTML = R.map(([n, team, loc, type, p]) => `
      <a class="role" role="row" href="mailto:join@rupa.example?subject=${encodeURIComponent("Application: " + n)}" style="${palVars(p)}" data-cursor="APPLY">
        <span class="role__name" role="cell">${n}</span><span role="cell">${team}</span><span role="cell">${loc}</span><span role="cell">${type}</span><span class="role__go" aria-hidden="true">→</span>
      </a>`).join("");
    const K = [["☀", "4-day weeks in August", "Every August is four days a week. The city is too hot anyway."], ["✈", "One shoot abroad a year", "Everyone gets on at least one international shoot, any role."],
      ["▶", "Passion-project fund", "A small budget each year to make anything you want. No brief."], ["♥", "Real health cover", "Full coverage for you and whoever you live with. Including pets."],
      ["✎", "Learning budget", "Courses, books, workshops. If it makes you better, we pay."], ["⌂", "Work from anywhere", "Two studios, one rule: be online for the team when it matters."],
      ["☕", "Unreasonably good coffee", "We did a whole campaign for a coffee brand. We kept the machine."], ["∞", "Sabbatical at 4 years", "Six paid weeks off after four years. Go do something weird."]];
    $("#perks").innerHTML = K.map(([ic, h, d], i) => `<div class="perk" tabindex="0" data-reveal><div class="perk__face perk__face--front"><b>${ic}</b><h3>${h}</h3><span class="label">Perk ${pad(i + 1)}</span></div><div class="perk__face perk__face--back"><span class="label">${h}</span><p>${d}</p></div></div>`).join("");
    const S = [["Say hi", "Send a short note and something you made. No cover letters, please."], ["Coffee chat", "A 30-minute call with two people you'd work with."], ["Paid trial", "A small, real task. We pay for your time, always."], ["Welcome", "Offer, kit, and a very long onboarding lunch."]];
    $("#process").insertAdjacentHTML("beforeend", S.map(([h, d], i) => `<div class="step2"><span class="label">Step ${pad(i + 1)}</span><h3>${h}</h3><p>${d}</p></div>`).join(""));
    observe(document);
    const proc = $("#process"), fill = $("#processFill"), steps = $$(".step2");
    const onScroll = () => {
      const r = proc.getBoundingClientRect(), pr = Math.min(1, Math.max(0, (innerHeight * .8 - r.top) / (r.height + innerHeight * .3)));
      fill.style.transform = `scaleX(${pr})`;
      steps.forEach((s, i) => s.classList.toggle("is-lit", pr >= i / steps.length + .02));
    };
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
  }

  ({ album, showreel, directors, journal, careers })[page]?.();
})();
