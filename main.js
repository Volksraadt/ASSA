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
  const VERT = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
  const FRAG = `
precision highp float;
uniform vec2 uRes;uniform float uTime;uniform float uMix;uniform vec2 uMouse;
uniform float uModeA,uModeB;uniform vec3 uA0,uA1,uA2,uB0,uB1,uB2;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
vec3 pal(float t,vec3 c0,vec3 c1,vec3 c2){t=clamp(t,0.,1.);return t<.5?mix(c0,c1,t*2.):mix(c1,c2,t*2.-1.);}

float scene(float m,vec2 uv,vec2 p,float t){
  if(m<.5){ // corridor: vertical panels + lit doorway with sliding doors
    float panels=.35+.25*fbm(vec2(uv.x*40.,uv.y*2.+t*.02))+.15*step(.96,fract(uv.x*18.));
    vec2 d=abs(p-vec2(0.,.05));float door=step(d.x,.24)*step(d.y,.5);
    float slide=.5+.5*sin(t*.35);float gap=step(abs(p.x),.22*slide);
    float metal=.55+.35*sin(p.x*60.)*.15+.3*(1.-abs(p.y));
    float inside=.95-length(p-vec2(0.,-.3))*.6;
    float v=mix(panels*.55,mix(metal*.8,inside,gap),door);
    v+=.15*step(d.x,.26)*step(.24,d.x)*step(d.y,.52);
    return v;
  } else if(m<1.5){ // smoke: domain warped fbm
    vec2 q=vec2(fbm(p*1.6+t*.05),fbm(p*1.6-t*.04+3.1));
    return fbm(p*2.+q*2.5+t*.03)*1.15;
  } else if(m<2.5){ // rings
    vec2 c=vec2(.25*sin(t*.2),.15*cos(t*.27));float r=length(p-c);
    return .5+.5*sin(r*28.-t*1.4+fbm(p*3.)*4.)*smoothstep(1.4,.0,r);
  } else if(m<3.5){ // starfield + horizon glow
    vec2 g=p*14.;g.x+=t*.3;vec2 id=floor(g);vec2 f=fract(g)-.5;
    float s=h(id);float star=smoothstep(.06,.0,length(f-vec2(h(id+3.)-.5,s-.5)*.6))*step(.75,s);
    float glow=smoothstep(.0,-.8,p.y)*.7+fbm(p*2.+t*.02)*.25;
    return star+glow;
  } else if(m<4.5){ // waves
    float v=0.;for(int i=0;i<6;i++){float fi=float(i);
      float y=-.1-fi*.09+.04*sin(p.x*(3.+fi)+t*(.4+fi*.1)+fi);
      v=max(v,smoothstep(.006,.0,abs(p.y-y))*(1.-fi*.12));}
    return v+smoothstep(.6,-.6,p.y)*.45+fbm(p*3.-t*.05)*.15;
  } else { // polar warp tiles
    float a=atan(p.y,p.x),r=length(p);
    vec2 g=vec2(a*3.1831,log(r+.001)*2.-t*.25);
    float c=mod(floor(g.x*2.)+floor(g.y*2.),2.);
    return mix(.15,.95,c)*smoothstep(.0,.35,r)+fbm(p*4.)*.15;
  }
}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes;
  vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y;
  p+=(uMouse-.5)*.03; // subtle parallax
  float t=uTime;
  vec3 a=pal(scene(uModeA,uv,p,t),uA0,uA1,uA2);
  vec3 b=pal(scene(uModeB,uv,p,t+7.),uB0,uB1,uB2);
  float w=uv.x*.7+fbm(uv*vec2(3.,8.)+t*.1)*.6;      // noisy wipe edge
  float k=smoothstep(uMix*1.4-.2,uMix*1.4-.1,w);
  vec3 col=mix(b,a,k);
  col+=vec3(1.)*.35*(smoothstep(.02,.0,abs(w-(uMix*1.4-.15)))*step(.001,uMix)*step(uMix,.999)); // light leak on the cut
  col*=.92+.08*sin(gl_FragCoord.y*1.6+t*20.)*.5;    // faint scanline flicker
  gl_FragColor=vec4(col,1.);
}`;

  function makeRenderer(canvas, opts = {}) {
    const gl = canvas.getContext("webgl", { antialias: false, preserveDrawingBuffer: !!opts.preserve });
    if (!gl) return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog); gl.useProgram(prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {}; ["uRes","uTime","uMix","uMouse","uModeA","uModeB","uA0","uA1","uA2","uB0","uB1","uB2"].forEach(k => U[k] = gl.getUniformLocation(prog, k));
    return {
      draw({ time, mix, a, b, mouse = [.5,.5] }) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(U.uRes, canvas.width, canvas.height);
        gl.uniform1f(U.uTime, time); gl.uniform1f(U.uMix, mix); gl.uniform2f(U.uMouse, mouse[0], mouse[1]);
        gl.uniform1f(U.uModeA, a.mode); gl.uniform1f(U.uModeB, b.mode);
        gl.uniform3fv(U.uA0, a.pal[0]); gl.uniform3fv(U.uA1, a.pal[1]); gl.uniform3fv(U.uA2, a.pal[2]);
        gl.uniform3fv(U.uB0, b.pal[0]); gl.uniform3fv(U.uB1, b.pal[1]); gl.uniform3fv(U.uB2, b.pal[2]);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
    };
  }

  /* thumbnails: render each scene once into an image */
  const thumbs = (() => {
    const c = document.createElement("canvas"); c.width = 320; c.height = 200;
    const r = makeRenderer(c, { preserve: true });
    return P.map((p, i) => { if (!r) return ""; r.draw({ time: 4 + i * 1.7, mix: 0, a: p, b: p }); return c.toDataURL("image/jpeg", .82); });
  })();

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

  function go(i, { user = false } = {}) {
    i = (i + P.length) % P.length;
    if (i === current) return;
    from = current; current = i; mix = 0; mixStart = performance.now();
    if (user) autoStart = performance.now();
    setTitle(P[i]); markActive();
  }

  /* text scramble */
  const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789®*#/";
  function scramble(el, text, dur = 700) {
    const start = performance.now(); const len = text.length;
    cancelAnimationFrame(el._raf);
    const tick = now => {
      const p = Math.min(1, (now - start) / dur); let out = "";
      for (let k = 0; k < len; k++) {
        const ch = text[k];
        out += (k / len < p || ch === " ") ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out; if (p < 1) el._raf = requestAnimationFrame(tick);
    };
    el._raf = requestAnimationFrame(tick);
  }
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
    if (e.key === "Escape") closePanels();
    if (openPanel) return;
    if (e.key === "ArrowRight") go(current + 1, { user: true });
    if (e.key === "ArrowLeft") go(current - 1, { user: true });
  });

  /* ------------------------------------------------------------------ */
  /* Panels                                                             */
  /* ------------------------------------------------------------------ */
  let openPanel = null;
  const navLinks = $$(".nav__link");
  function open(name) {
    if (openPanel === name) return closePanels();
    closePanels(true);
    const el = $(`#panel-${name}`); el.classList.add("is-open"); el.setAttribute("aria-hidden", "false"); el.scrollTop = 0;
    navLinks.forEach(n => n.classList.toggle("is-active", n.dataset.panel === name));
    openPanel = name;
  }
  function closePanels(silent) {
    $$(".panel.is-open").forEach(p => { p.classList.remove("is-open"); p.setAttribute("aria-hidden", "true"); });
    if (!silent) navLinks.forEach(n => n.classList.remove("is-active"));
    openPanel = null; preview.classList.remove("is-on");
  }
  navLinks.forEach(n => n.addEventListener("click", () => open(n.dataset.panel)));
  $$("[data-close]").forEach(b => b.addEventListener("click", e => { e.preventDefault(); closePanels(); }));

  // work index
  const list = $("#worklist"), preview = $("#workPreview"), previewImg = $("img", preview);
  list.innerHTML = P.map((p, i) => `
    <li data-i="${i}" style="transition-delay:${.25 + i * .04}s">
      <span class="n">${String(i + 1).padStart(2, "0")}</span>
      <span class="t">${p.title.replace("RUPA® x ", "")}<small>${p.sub}</small></span>
      <span class="y">${p.year}</span>
    </li>`).join("");
  $$("li", list).forEach(li => {
    const i = +li.dataset.i;
    li.addEventListener("mouseenter", () => { previewImg.src = thumbs[i]; preview.classList.add("is-on"); });
    li.addEventListener("mouseleave", () => preview.classList.remove("is-on"));
    li.addEventListener("click", () => { closePanels(); go(i, { user: true }); });
  });

  /* ------------------------------------------------------------------ */
  /* Cursor                                                             */
  /* ------------------------------------------------------------------ */
  const cursor = $("#cursor"), cursorLabel = $("#cursorLabel");
  const cpos = [innerWidth / 2, innerHeight / 2], ctarget = [...cpos];
  addEventListener("pointermove", e => {
    if (e.pointerType === "mouse") cursor.classList.add("is-live");
    ctarget[0] = e.clientX; ctarget[1] = e.clientY;
    mouse[0] = e.clientX / innerWidth; mouse[1] = 1 - e.clientY / innerHeight;
    const t = e.target;
    const overThumb = t.closest(".thumb"), overWork = t.closest(".worklist li");
    const overLink = t.closest("a,button");
    const overStage = !openPanel && !t.closest(".top,.strip");
    cursor.classList.toggle("is-big", !!(overThumb || overWork || overStage));
    cursor.classList.toggle("is-link", !!overLink && !overThumb);
    cursorLabel.textContent = overThumb ? "PLAY" : overWork ? "OPEN" : "NEXT";
    if (openPanel && overWork) { preview.style.left = e.clientX + "px"; preview.style.top = e.clientY + "px"; }
  });
  // click on the stage = next project
  addEventListener("click", e => {
    if (openPanel || e.target.closest(".top,.strip,.panel")) return;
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
    if (paused || openPanel) autoStart += 16.7; // effectively hold
    const ap = Math.min(1, (now - autoStart) / AUTOPLAY_MS);
    progress.style.transform = `scaleX(${ap})`;
    if (ap >= 1 && !document.body.classList.contains("is-loading")) { autoStart = now; go(current + 1); }
    // timecode
    const s = t % 3600; heroTime.textContent =
      [s / 60 | 0, s % 60 | 0, (s * 24 % 24) | 0].map(v => String(v).padStart(2, "0")).join(":");
    // cursor easing
    cpos[0] += (ctarget[0] - cpos[0]) * .2; cpos[1] += (ctarget[1] - cpos[1]) * .2;
    cursor.style.transform = `translate(${cpos[0]}px,${cpos[1]}px)`;
    requestAnimationFrame(frame);
  }

  /* nav hover scramble */
  $$("[data-scramble]").forEach(el => {
    const txt = el.textContent;
    el.parentElement.addEventListener("mouseenter", () => scramble(el, txt, 450));
  });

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
