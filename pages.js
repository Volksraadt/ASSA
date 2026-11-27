/* Page-specific behaviour for the five subpages. */
(() => {
  const { $, $$, reduced, scramble, observe, navigate } = window.Rupa;
  const P = window.PROJECTS;
  const page = document.body.dataset.page;
  const pad = n => String(n).padStart(2, "0");

  /* split big titles into letters for the rise-in */
  function splitTitle(el) {
    $$(".line", el).forEach(line => {
      const txt = line.textContent; line.textContent = "";
      [...txt].forEach((c, i) => {
        const s = document.createElement("span"); s.className = "ch"; s.textContent = c === " " ? " " : c;
        s.style.transitionDelay = `${.25 + i * .035}s`; line.appendChild(s);
      });
    });
  }
  const ready = () => requestAnimationFrame(() => document.body.classList.add("is-ready"));

  /* ================= WORK ================= */
  function work() {
    const thumbs = window.RupaGL.thumbs(P, 640, 400);
    const grid = $("#grid"), chips = $("#chips"), hover = $("#hoverimg"), hoverImg = $("img", hover);
    grid.innerHTML = P.map((p, i) => `
      <a class="card" href="project.html?p=${p.slug}" data-cat="${p.cat}" data-i="${i}" data-cursor="VIEW" data-label="${p.name}" data-reveal>
        <span class="card__media bracket"><img src="${thumbs[i]}" alt="" loading="lazy" /></span>
        <span class="card__info">
          <span class="card__n">${pad(i + 1)}</span>
          <span class="card__t"><span class="card__title">${p.name}</span><span class="card__sub">${p.sub}</span></span>
          <span class="card__y card__n">${p.cat} — ${p.year}</span>
        </span>
      </a>`).join("");
    observe(grid);
    const cats = ["All", ...new Set(P.map(p => p.cat))];
    chips.innerHTML = cats.map((c, i) => `<button class="chip${i ? "" : " is-on"}" data-cat="${c}" aria-pressed="${!i}">${c}<sup>${c === "All" ? P.length : P.filter(p => p.cat === c).length}</sup></button>`).join("");
    const cards = $$(".card", grid);
    chips.addEventListener("click", e => {
      const b = e.target.closest(".chip"); if (!b) return;
      $$(".chip", chips).forEach(c => { c.classList.toggle("is-on", c === b); c.setAttribute("aria-pressed", c === b); });
      const cat = b.dataset.cat; let n = 0;
      grid.animate([{ opacity: 1 }, { opacity: 0 }, { opacity: 1 }], { duration: reduced ? 1 : 600, easing: "ease-in-out" });
      setTimeout(() => {
        cards.forEach(c => { const on = cat === "All" || c.dataset.cat === cat; c.classList.toggle("is-hidden", !on); if (on) { n++; c.classList.add("is-in"); } });
        scramble($("#workCount"), `${n} project${n === 1 ? "" : "s"}`, 400);
        $("#empty").style.display = n ? "none" : "block";
      }, reduced ? 0 : 300);
    });
    $$("[data-view]").forEach(b => b.addEventListener("click", () => {
      $$("[data-view]").forEach(x => x.classList.toggle("is-on", x === b));
      grid.classList.toggle("is-list", b.dataset.view === "list");
    }));
    cards.forEach(c => {
      c.addEventListener("mouseenter", () => { if (!grid.classList.contains("is-list")) return; hoverImg.src = thumbs[+c.dataset.i]; hover.classList.add("is-on"); });
      c.addEventListener("mouseleave", () => hover.classList.remove("is-on"));
    });
    addEventListener("pointermove", e => { hover.style.left = e.clientX + "px"; hover.style.top = e.clientY + "px"; });
    addEventListener("scroll", () => hover.classList.remove("is-on"), { passive: true });
  }

  /* ================= PROJECT ================= */
  function project() {
    const slug = new URLSearchParams(location.search).get("p");
    let i = P.findIndex(p => p.slug === slug); if (i < 0) i = 0;
    const p = P[i], nxt = P[(i + 1) % P.length];
    document.title = `${p.name} — RUPA®`;
    $("#caseKicker").textContent = `Case study ${pad(i + 1)} / ${pad(P.length)}`;
    $("#caseTitle").innerHTML = `<span class="line">${p.name}</span>`;
    $("#caseMeta").innerHTML = [["Client", p.name + " (fictional)"], ["Discipline", p.cat], ["Location", p.city], ["Runtime", p.len]]
      .map(([k, v]) => `<div><span class="label">${k}</span>${v}</div>`).join("");
    $("#caseLede").textContent = p.blurb;
    $("#credits").innerHTML = [["Year", p.year], ["Director", "R. Wiratama"], ["Producer", "M. Sousa"], ["DOP", "A. Halim"], ["Editor", "J. Reyes"], ["Colour", "Studio RUPA®"], ["Sound", "Low End Club"], ["Format", "ARRI / 4K"]]
      .map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("");
    window.RupaGL.live($("#caseCanvas"), p, { scale: .7 });

    // stills: frames of the same "footage" at different moments
    const frames = [2, 6.5, 11, 15.5, 21, 27, 33];
    $("#stills").innerHTML = frames.map((t, k) => `<figure class="still"><img src="${window.RupaGL.still(p, t, k % 2 ? 480 : 800, k % 2 ? 600 : 500)}" alt="" /><figcaption>FRAME ${pad(k + 1)} — TC 00:00:${pad(Math.round(t))}:00</figcaption></figure>`).join("");
    $("#stillCount").textContent = `${pad(frames.length)} frames`;
    const hs = $("#hscroll"), track = $("#stills"), bar = $("#stillBar");
    const size = () => { hs.style.height = `${innerHeight + Math.max(0, track.scrollWidth - innerWidth)}px`; };
    const onScroll = () => {
      const r = hs.getBoundingClientRect(), max = Math.max(1, hs.offsetHeight - innerHeight);
      const pr = Math.min(1, Math.max(0, -r.top / max));
      track.style.transform = `translateX(${-pr * Math.max(0, track.scrollWidth - innerWidth)}px)`;
      bar.style.transform = `scaleX(${pr})`;
      $$(".still", track).forEach((f, k) => $$("img", f).forEach(im => im.style.transform = `scale(1.15) translateX(${(pr - k / frames.length) * -8}%)`));
    };
    addEventListener("resize", () => { size(); onScroll(); }); addEventListener("scroll", onScroll, { passive: true });
    $$("img", track).forEach(im => im.complete ? 0 : im.addEventListener("load", size));
    size(); onScroll();

    const next = $("#next");
    next.href = `project.html?p=${nxt.slug}`; next.dataset.label = nxt.name;
    $("#nextTitle").textContent = nxt.name; $("#nextSub").textContent = `${nxt.cat} — ${nxt.year} →`;
    window.RupaGL.live($("#nextCanvas"), nxt, { scale: .4 });
    splitTitle($("#caseTitle"));
  }

  /* ================= ABOUT ================= */
  function about() {
    // word-by-word highlight tied to scroll
    const st = $("#statement");
    st.innerHTML = st.textContent.split(" ").map(w => `<span class="w">${w}</span>`).join(" ");
    const words = $$(".w", st);
    const light = () => {
      const r = st.getBoundingClientRect();
      const pr = Math.min(1, Math.max(0, (innerHeight * .85 - r.top) / (r.height + innerHeight * .35)));
      const n = Math.round(pr * words.length);
      words.forEach((w, k) => w.classList.toggle("on", k < n));
    };
    addEventListener("scroll", light, { passive: true }); light();

    const svc = ["Direction", "Production", "Post & colour", "Social-first", "Music video", "Live & experiential"];
    $("#marquee").innerHTML = [...svc, ...svc].map(s => `<span>${s} ✱</span>`).join("");

    // counters
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; io.unobserve(e.target);
      const el = e.target, to = +el.dataset.count, suf = el.dataset.suffix || "", t0 = performance.now(), d = reduced ? 1 : 1600;
      const tick = now => { const k = Math.min(1, (now - t0) / d), v = Math.round(to * (1 - (1 - k) ** 4)); el.textContent = v + suf; if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }), { threshold: .5 });
    $$("[data-count]").forEach(el => io.observe(el));

    // services accordion
    const S = [
      ["Creative direction", "From one-line brief to full treatment. We find the idea that is worth filming before anyone books a camera.", ["Concepts", "Treatments", "Scripts", "Casting"]],
      ["Film & commercial production", "Full crews or guerrilla units, anywhere. We handle permits, people, gear and the occasional live animal.", ["Commercials", "Brand films", "Documentary", "Stills"]],
      ["Post & finishing", "Edit, colour, VFX and sound under one roof, so the film that leaves is the film we imagined.", ["Edit", "Colour", "VFX", "Sound design"]],
      ["Social-first content", "Built for thumbs, not TVs. Vertical, looping, sound-off and still unmistakably yours.", ["Vertical", "Loops", "Creator collabs", "Always-on"]],
      ["Music videos", "Low budgets, big swings. The best place to try things nobody has approved yet.", ["Performance", "Narrative", "Visualisers", "Live sessions"]],
    ];
    $("#services").innerHTML = S.map(([n, d, tags], k) => `
      <div class="svc${k ? "" : " is-open"}" data-reveal>
        <button class="svc__btn" aria-expanded="${!k}"><span class="label">${pad(k + 1)}</span><span class="svc__name">${n}</span><span class="svc__plus" aria-hidden="true"></span></button>
        <div class="svc__body"><div><div class="svc__inner"><span></span><p>${d}</p><ul>${tags.map(t => `<li>${t}</li>`).join("")}</ul></div></div></div>
      </div>`).join("");
    $$(".svc").forEach(s => $(".svc__btn", s).addEventListener("click", () => {
      const open = !s.classList.contains("is-open");
      $$(".svc").forEach(x => { x.classList.remove("is-open"); $(".svc__btn", x).setAttribute("aria-expanded", "false"); });
      if (open) { s.classList.add("is-open"); $(".svc__btn", s).setAttribute("aria-expanded", "true"); }
    }));

    // team (portraits are generated frames, initials on top)
    const T = [["Raka Wiratama", "Founder / Director"], ["Marta Sousa", "Executive Producer"], ["Ayu Halim", "Director of Photography"], ["Jonas Reyes", "Editor"], ["Sekar Putri", "Colourist"], ["Tomás Leal", "Producer"], ["Dimas Arya", "Motion & VFX"], ["Miso", "Head of Morale (cat)"]];
    $("#team").innerHTML = T.map(([n, r], k) => {
      const ini = n.split(" ").map(x => x[0]).join("").slice(0, 2);
      return `<div class="member" data-reveal data-cursor="HI"><div class="member__img bracket"><img src="${window.RupaGL.still(P[(k * 5) % P.length], 3 + k * 2.3, 300, 400)}" alt="" /><b>${ini}</b></div><h4>${n}</h4><span class="label">${r}</span></div>`;
    }).join("");
    observe(document);
  }

  /* ================= LORE ================= */
  function lore() {
    const C = [
      [2019, "A borrowed camera", "It started on a rooftop in Jakarta with a borrowed camera, no permit and a neighbour's cat that refused to leave the frame. The cat stayed. So did we."],
      [2020, "The kitchen-table years", "When the world closed, we edited from a kitchen table and shot remotely through other people's phones. Turns out constraints make better ideas."],
      [2021, "First real client", "A coffee brand saw a weird little film we made for fun and asked for 'exactly that, but longer'. We said yes before checking the calendar."],
      [2022, "Two cities", "Lisbon happened by accident: one shoot, three extra weeks, a lease. Now the sun never really sets on the edit suite."],
      [2024, "Going long", "Our first documentary series took a full dry season on one stretch of coast. We came back slower, quieter and better at listening."],
      [2026, "Still interrupting", "Twelve directors, one very senior cat and the same rule as day one: if it looks like an ad, start again."],
    ];
    $("#chapters").innerHTML = C.map(([y, t, d], k) => `<article class="chapter" data-k="${k}"><span class="label">Chapter ${pad(k + 1)} — ${y}</span><h3>${t}</h3><p>${d}</p></article>`).join("");
    $("#yearMedia").innerHTML = C.map((_, k) => `<img src="${window.RupaGL.still(P[(k * 2 + 1) % P.length], 5 + k * 3, 640, 400)}" alt="" class="${k ? "" : "on"}" />`).join("");
    const yearEl = $("#year"), lab = $("#chapterLabel"), imgs = $$("#yearMedia img"), chs = $$(".chapter");
    let cur = -1;
    const set = k => {
      if (k === cur) return; cur = k;
      scramble(yearEl, String(C[k][0]), 500); lab.textContent = `Chapter ${pad(k + 1)}`;
      imgs.forEach((im, j) => im.classList.toggle("on", j === k)); chs.forEach((c, j) => c.classList.toggle("on", j === k));
    };
    const prog = $("#progress");
    const onScroll = () => {
      const mid = innerHeight * .5; let k = 0;
      chs.forEach((c, j) => { if (c.getBoundingClientRect().top < mid) k = j; });
      set(k);
      const max = document.documentElement.scrollHeight - innerHeight;
      prog.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    };
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
  }

  /* ================= CONTACT ================= */
  function contact() {
    const mk = (id, items, multi) => {
      const box = $(id);
      box.innerHTML = items.map(t => `<button type="button" class="toggle" aria-pressed="false">${t}</button>`).join("");
      box.addEventListener("click", e => {
        const b = e.target.closest(".toggle"); if (!b) return;
        if (!multi) $$(".toggle", box).forEach(x => x !== b && x.setAttribute("aria-pressed", "false"));
        b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true"); summary();
      });
    };
    mk("#needs", ["Commercial", "Brand film", "Social content", "Music video", "Documentary", "Not sure yet"], true);
    mk("#when", ["ASAP", "1–2 months", "This quarter", "Just exploring"], false);
    const budget = $("#budget"), out = $("#budgetOut");
    const fmt = v => v >= 500 ? "$500k+" : `$${v}k`;
    budget.addEventListener("input", () => { out.textContent = fmt(+budget.value); summary(); });
    const picked = id => $$(`${id} [aria-pressed="true"]`).map(b => b.textContent);
    const summary = () => {
      const n = picked("#needs"), w = picked("#when");
      $("#summary").textContent = `BRIEF → ${n.length ? n.join(", ") : "—"} · ${fmt(+budget.value)} · ${w[0] || "—"}`;
    };
    summary();
    $("#brief").addEventListener("submit", e => {
      e.preventDefault();
      const body = [`Needs: ${picked("#needs").join(", ") || "-"}`, `Budget: ${fmt(+budget.value)}`, `Timing: ${picked("#when")[0] || "-"}`, `Name: ${$("#fname").value}`, `Email: ${$("#femail").value}`, "", $("#fmsg").value].join("\n");
      location.href = `mailto:hello@rupa.example?subject=${encodeURIComponent("New brief via rupa.example")}&body=${encodeURIComponent(body)}`;
      $("#brief").classList.add("is-sent");
    });
    // analog dials
    const dials = () => $$("[data-dial]").forEach(d => {
      const [h, m, s] = new Date().toLocaleTimeString("en-GB", { timeZone: d.dataset.dial, hour12: false }).split(":").map(Number);
      $(".h", d).style.transform = `rotate(${(h % 12) * 30 + m * .5}deg)`;
      $(".m", d).style.transform = `rotate(${m * 6}deg)`;
      $(".s", d).style.transform = `rotate(${s * 6}deg)`;
    });
    dials(); setInterval(dials, 1000);
  }

  ({ work, project, about, lore, contact })[page]?.();
  $$(".ptitle").forEach(t => { if (!$(".ch", t)) splitTitle(t); });
  setTimeout(ready, 150);
})();
