/* Shared chrome for every page: header, footer, cursor, text scramble, page transitions. */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const page = document.body.dataset.page || "home";

  /* ---------- text scramble ---------- */
  const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789®*#/";
  function scramble(el, text, dur = 700) {
    el._final = text;
    if (reduced) { el.textContent = text; return; }
    const start = performance.now(), len = text.length;
    cancelAnimationFrame(el._raf);
    const tick = now => {
      const p = Math.min(1, (now - start) / dur); let out = "";
      for (let k = 0; k < len; k++) { const ch = text[k]; out += (k / len < p || ch === " ") ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0]; }
      el.textContent = out; if (p < 1) el._raf = requestAnimationFrame(tick);
    };
    el._raf = requestAnimationFrame(tick);
  }

  /* ---------- header ---------- */
  const NAV = [["work", "WORK", "work.html"], ["about", "ABOUT", "about.html"], ["lore", "RUPA® LORE", "lore.html"], ["contact", "CONTACT", "contact.html"]];
  const header = $("[data-site-header]");
  if (header) header.outerHTML = `
  <header class="top">
    <a class="brand" href="index.html" aria-label="RUPA home" data-label="RUPA®">
      <svg class="brand__logo" viewBox="0 0 120 80" aria-hidden="true">
        <path d="M14 40c0-18 20-30 46-30s46 12 46 30-20 30-46 30S14 58 14 40z" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>
        <path d="M8 46c10 14 34 22 58 20" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>
        <text x="60" y="49" text-anchor="middle" font-family="Archivo, sans-serif" font-weight="800" font-size="26" fill="currentColor" font-style="italic">RP</text>
      </svg>
      <p class="brand__tag">RUPA® is a full-service production studio that makes brands feel current. We don't follow the feed. We interrupt it.</p>
    </a>
    <nav class="nav" aria-label="Main">
      ${NAV.map(([k, label, href]) => `<a class="nav__link${(page === k || (page === "project" && k === "work")) ? " is-active" : ""}" href="${href}"><span data-scramble>${label}</span></a>`).join("")}
    </nav>
  </header>`;
  /* full-screen menu with every page */
  const ALL = [["index.html", "Home", "Reel & filmstrip"], ["work.html", "Work", "Selected projects"], ["showreel.html", "Showreel", "Watch the cut"], ["directors.html", "Directors", "The roster"],
    ["album.html", "Album", "Behind the scenes"], ["journal.html", "Journal", "Notes & news"], ["about.html", "About", "The studio"], ["lore.html", "Lore", "Our history"],
    ["careers.html", "Careers", "Join the crew"], ["contact.html", "Contact", "Start a project"]];
  const navEl = $(".nav");
  if (navEl) {
    const btn = document.createElement("button");
    btn.className = "nav__link nav__menu"; btn.setAttribute("aria-expanded", "false"); btn.innerHTML = `<span data-scramble>MENU</span><i></i>`;
    navEl.appendChild(btn);
    const menu = document.createElement("div");
    menu.className = "menu"; menu.setAttribute("aria-hidden", "true");
    const here = location.pathname.split("/").pop() || "index.html";
    menu.innerHTML = `<div class="menu__inner"><span class="label">Index — ${ALL.length} pages</span><ol class="menu__list">${ALL.map(([h, n, d], i) =>
      `<li style="--i:${i}"><a href="${h}" data-label="${n}"${h === here ? ' aria-current="page"' : ""}><span class="menu__n">${String(i + 1).padStart(2, "0")}</span><span class="menu__name">${n}</span><span class="menu__desc">${d}</span></a></li>`).join("")}</ol></div>`;
    document.body.appendChild(menu);
    const toggle = open => {
      menu.classList.toggle("is-open", open); menu.setAttribute("aria-hidden", String(!open));
      btn.setAttribute("aria-expanded", String(open)); document.documentElement.classList.toggle("menu-open", open);
      scramble($("span", btn), open ? "CLOSE" : "MENU", 350);
    };
    btn.addEventListener("click", () => toggle(!menu.classList.contains("is-open")));
    addEventListener("keydown", e => { if (e.key === "Escape") toggle(false); });
  }
  $$("[data-scramble]").forEach(el => { el.parentElement.addEventListener("mouseenter", () => scramble(el, el._final || el.textContent, 450)); });

  /* hide header on scroll down, bring it back on scroll up (subpages) */
  if (page !== "home") {
    let lastY = scrollY;
    addEventListener("scroll", () => {
      const top = $(".top"), y = scrollY;
      if (top) top.classList.toggle("is-hidden", y > 120 && y > lastY);
      lastY = y;
    }, { passive: true });
  }

  /* ---------- footer ---------- */
  const footer = $("[data-site-footer]");
  if (footer) {
    footer.outerHTML = `
    <footer class="foot">
      <div class="foot__row">
        <a class="foot__cta" href="contact.html" data-cursor="SAY HI" data-label="CONTACT">Got a brief?<br><em>Let's cut through.</em></a>
        <div class="foot__cols">
          <div><h4>Pages</h4>${ALL.slice(1, 6).map(([h, l]) => `<a href="${h}">${l}</a>`).join("")}</div>
          <div><h4>&nbsp;</h4>${ALL.slice(6).map(([h, l]) => `<a href="${h}">${l}</a>`).join("")}</div>
          <div><h4>Studios</h4><span>Jakarta <b data-clock="Asia/Jakarta"></b></span><span>Lisbon <b data-clock="Europe/Lisbon"></b></span></div>
          <div><h4>Social</h4><a href="#">Instagram</a><a href="#">Vimeo</a><a href="#">TikTok</a></div>
        </div>
      </div>
      <div class="foot__mark" aria-hidden="true">RUPA®</div>
      <div class="foot__base"><span>© ${new Date().getFullYear()} RUPA® — a fictional studio. Design study.</span><button class="foot__top" data-totop>BACK TO TOP ↑</button></div>
    </footer>`;
    $("[data-totop]").addEventListener("click", () => scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" }));
  }
  const clocks = () => $$("[data-clock]").forEach(el => el.textContent = new Date().toLocaleTimeString("en-GB", { timeZone: el.dataset.clock, hour: "2-digit", minute: "2-digit", second: "2-digit" }));
  clocks(); setInterval(clocks, 1000);

  /* ---------- page transitions ---------- */
  const curtain = document.createElement("div");
  curtain.className = "curtain" + (page === "home" ? "" : " is-covering");
  curtain.innerHTML = `<span class="curtain__label"></span>`;
  document.body.appendChild(curtain);
  const reveal = () => {
    curtain.classList.add("is-leaving");
    curtain.classList.remove("is-covering");
    setTimeout(() => curtain.classList.remove("is-leaving"), 900);
  };
  if (page !== "home") requestAnimationFrame(() => requestAnimationFrame(reveal));
  addEventListener("pageshow", e => { if (e.persisted) { curtain.classList.remove("is-covering"); curtain.classList.remove("is-leaving"); } });
  function navigate(href, label) {
    if (reduced) { location.href = href; return; }
    $(".curtain__label", curtain).textContent = label || "";
    curtain.classList.add("is-covering");
    setTimeout(() => location.href = href, 700);
  }
  document.addEventListener("click", e => {
    const a = e.target.closest("a[href]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank") return;
    const href = a.getAttribute("href");
    if (!/^[\w-]+\.html(\?.*)?$/.test(href)) return; // only internal pages
    e.preventDefault();
    navigate(href, (a.dataset.label || a.textContent || "").trim().split("\n")[0].slice(0, 40));
  });

  /* ---------- cursor ---------- */
  const cursor = document.createElement("div");
  cursor.className = "cursor"; cursor.setAttribute("aria-hidden", "true"); cursor.innerHTML = "<span></span>";
  document.body.appendChild(cursor);
  const label = $("span", cursor);
  const pos = [innerWidth / 2, innerHeight / 2], target = [...pos];
  addEventListener("pointermove", e => {
    if (e.pointerType === "mouse") cursor.classList.add("is-live");
    target[0] = e.clientX; target[1] = e.clientY;
    const t = e.target;
    const tagged = t.closest("[data-cursor]");
    const link = t.closest("a,button,input,textarea,label,select");
    let text = tagged ? tagged.dataset.cursor : "";
    if (!tagged && page === "home" && !t.closest(".top,.strip")) text = "NEXT";
    if (t.closest(".thumb")) text = "PLAY";
    label.textContent = text;
    cursor.classList.toggle("is-big", !!text);
    cursor.classList.toggle("is-link", !text && !!link);
  });
  (function loop() { pos[0] += (target[0] - pos[0]) * .2; pos[1] += (target[1] - pos[1]) * .2; cursor.style.transform = `translate(${pos[0]}px,${pos[1]}px)`; requestAnimationFrame(loop); })();

  /* ---------- scroll reveals ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { threshold: .12, rootMargin: "0px 0px -6% 0px" });
  const observe = root => $$("[data-reveal]", root).forEach(el => io.observe(el));
  observe(document);

  window.Rupa = { scramble, navigate, observe, $, $$, reduced };
})();
