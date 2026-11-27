/* Shared procedural "footage" renderer (WebGL). Used by every page. */
(() => {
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


  const cache = {};
  function thumbs(P, w = 320, h = 200) {
    const key = w + "x" + h; if (cache[key]) return cache[key];
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const r = makeRenderer(c, { preserve: true });
    return cache[key] = P.map((p, i) => { if (!r) return ""; r.draw({ time: 4 + i * 1.7, mix: 0, a: p, b: p }); return c.toDataURL("image/jpeg", .82); });
  }
  /* Live looping canvas for a single project (used on subpages). */
  function live(canvas, p, { scale = .6, still = false } = {}) {
    const r = makeRenderer(canvas); if (!r) return;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const size = () => { const b = canvas.getBoundingClientRect(); canvas.width = Math.max(2, b.width * dpr * scale); canvas.height = Math.max(2, b.height * dpr * scale); };
    size(); addEventListener("resize", size);
    let vis = true; new IntersectionObserver(e => vis = e[0].isIntersecting).observe(canvas);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t0 = performance.now(), seed = (p.mode + 1) * 3.3;
    const loop = now => { if (vis) r.draw({ time: still || reduced ? seed : seed + (now - t0) / 1000, mix: 0, a: p, b: p }); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  /* One still frame of a project at a given time (for galleries). */
  let stillR, stillC;
  function still(p, t, w = 640, h = 400) {
    if (!stillC) { stillC = document.createElement("canvas"); stillR = makeRenderer(stillC, { preserve: true }); }
    if (!stillR) return "";
    stillC.width = w; stillC.height = h; stillR.draw({ time: t, mix: 0, a: p, b: p });
    return stillC.toDataURL("image/jpeg", .85);
  }
  window.RupaGL = { makeRenderer, thumbs, live, still };
})();
