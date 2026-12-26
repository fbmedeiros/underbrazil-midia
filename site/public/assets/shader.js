// TESTE de shader nas fotos (inspirado em shader.se). Liga sozinho nos deploys de preview;
// na produção só com ?shader=1. Desktop com mouse, sem reduced-motion e com WebGL; senão nada muda.
(function () {
  const PROD = location.hostname === 'underbrazil-site.vercel.app' || /underbrazil\.com\.br$/.test(location.hostname);
  let ligado = !PROD;
  try {
    const q = new URLSearchParams(location.search).get('shader');
    if (q === '1') sessionStorage.setItem('ub-shader', '1');
    if (q === '0') sessionStorage.removeItem('ub-shader');
    if (sessionStorage.getItem('ub-shader') === '1') ligado = true;
    if (q === '0') ligado = false;
  } catch (e) {}
  if (!ligado) return;
  const mm = (q) => window.matchMedia && matchMedia(q).matches;
  if (!mm('(hover: hover) and (pointer: fine)') || !mm('(min-width: 821px)') || mm('(prefers-reduced-motion: reduce)')) return;

  const cv = document.createElement('canvas');
  cv.className = 'shader-tela'; cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl', { premultipliedAlpha: false, alpha: true, antialias: false });
  if (!gl) return;
  document.body.appendChild(cv);
  document.documentElement.classList.add('shader-on');
  const crt = document.createElement('div'); crt.className = 'crt-tela'; crt.setAttribute('aria-hidden', 'true'); crt.innerHTML = '<i class="crt-grao"></i>'; document.body.appendChild(crt);
  const mold = document.createElement('div'); mold.className = 'crt-moldura'; mold.setAttribute('aria-hidden', 'true'); document.body.appendChild(mold);

  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const FS = `precision mediump float;
varying vec2 v;uniform sampler2D t;uniform vec2 box;uniform vec2 img;uniform vec2 mouse;
uniform float hover;uniform float time;uniform float vel;uniform float reveal;uniform float alpha;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
  vec2 uv=vec2(v.x,1.-v.y);
  // ondas leves com a velocidade do scroll
  uv.x+=sin(uv.y*9.+time*2.)*vel*.006;
  uv.y+=sin(uv.x*7.-time*1.5)*vel*.005;
  // lente no mouse + zoom suave no hover
  vec2 d=uv-mouse;float r=length(d*vec2(box.x/box.y,1.));
  float he=hover*hover*(3.-2.*hover);
  float lente=smoothstep(.62,0.,r);lente=lente*lente*he;
  uv-=d*lente*.05;
  uv=(uv-.5)*(1.-.025*he)+.5;
  // cover
  float ra=box.x/box.y,ri=img.x/img.y;vec2 s=ra>ri?vec2(1.,ri/ra):vec2(ra/ri,1.);
  vec2 cu=(uv-.5)*s+.5;
  // separação RGB no hover e no scroll
  float k=.002*he+.0025*lente+abs(vel)*.005;
  vec2 dir=normalize(d+1e-4)*k;
  vec3 c=vec3(texture2D(t,cu+dir).r,texture2D(t,cu).g,texture2D(t,cu-dir).b);
  // grão
  c+=(h(v*box+time*60.)-.5)*.035;
  // puxa levemente para o branco
  c=mix(c,vec3(1.),.07);
  // revelação em blocos (eco da faixa em falha da marca)
  vec2 cel=floor(v*vec2(8.,8.*box.y/box.x));
  float n=h(cel);
  float a=step(n,reveal*1.15-.05);
  // borda clara nos blocos que estão chegando
  float borda=step(n,reveal*1.15)-a;
  c=mix(c,vec3(.95,.93,.88),borda);
  gl_FragColor=vec4(c,max(a,borda)*alpha);
}`;
  const sh = (tp, src) => { const s = gl.createShader(tp); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  let pr;
  try {
    pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  } catch (e) { cv.remove(); document.documentElement.classList.remove('shader-on'); return; }
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['t', 'box', 'img', 'mouse', 'hover', 'time', 'vel', 'reveal', 'alpha'].forEach((n) => { U[n] = gl.getUniformLocation(pr, n); });
  gl.enable(gl.SCISSOR_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  const SEL = '.tile figure:not(.cor) img, .posts figure img, .foto-larga img, .capa-disco img';
  const itens = [];
  document.querySelectorAll(SEL).forEach((im) => {
    const box = im.closest('figure') || im.parentElement;
    const card = im.closest('.tile, .posts > a') || box;
    const it = { im, box, card, tex: null, hover: 0, alvo: 0, mx: .5, my: .5, tx: .5, ty: .5, rev: 0, visto: false, t0: 0 };
    const carrega = () => {
      const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); } catch (e) { return; }
      it.tex = tx; box.classList.add('shader-pronto');
      const px = box.querySelector(':scope > .pixels'); if (px) px.remove();
    };
    if (im.complete && im.naturalWidth) carrega(); else im.addEventListener('load', carrega, { once: true });
    card.addEventListener('mouseenter', () => { it.alvo = 1; });
    card.addEventListener('mouseleave', () => { it.alvo = 0; });
    const pos = (e) => { const r = box.getBoundingClientRect(); it.tx = (e.clientX - r.left) / r.width; it.ty = (e.clientY - r.top) / r.height; };
    box.addEventListener('mousemove', pos);
    box.addEventListener('mouseenter', (e) => { pos(e); if (it.hover < 0.05) { it.mx = it.tx; it.my = it.ty; } });
    itens.push(it);
  });
  if (!itens.length) { cv.remove(); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const it = itens.find((i) => i.box === e.target);
    if (it && e.isIntersecting && !it.visto) { it.visto = true; it.t0 = performance.now(); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  itens.forEach((it) => io.observe(it.box));

  let W = 0, H = 0, dpr = 1, ultY = window.scrollY, vel = 0;
  const ajusta = () => { dpr = Math.min(window.devicePixelRatio || 1, 1.5); W = Math.round(innerWidth * dpr); H = Math.round(innerHeight * dpr); cv.width = W; cv.height = H; };
  ajusta(); window.addEventListener('resize', ajusta);
  const ini = performance.now();
  let ultT = performance.now();
  const quadro = (agora) => {
    const dt = Math.min(0.05, Math.max(0.001, (agora - ultT) / 1000)); ultT = agora;
    const y = window.scrollY; vel += (Math.max(-60, Math.min(60, y - ultY)) / 60 - vel) * 0.12; ultY = y;
    gl.disable(gl.SCISSOR_TEST); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST);
    gl.uniform1f(U.time, (agora - ini) / 1000); gl.uniform1f(U.vel, vel);
    for (const it of itens) {
      if (!it.tex) continue;
      const r = it.box.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight || r.width < 2) continue;
      const kH = 1 - Math.exp(-dt / (it.alvo ? 0.32 : 0.45)), kM = 1 - Math.exp(-dt / 0.14);
      it.hover += (it.alvo - it.hover) * kH;
      it.mx += (it.tx - it.mx) * kM; it.my += (it.ty - it.my) * kM;
      if (it.visto) it.rev = Math.min(1, (agora - it.t0) / 900);
      const op = parseFloat(getComputedStyle(it.card).opacity) || 0;
      const x = Math.round(r.left * dpr), yb = Math.round(H - r.bottom * dpr), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
      gl.viewport(x, yb, w, h); gl.scissor(Math.max(0, x), Math.max(0, yb), w, h);
      gl.bindTexture(gl.TEXTURE_2D, it.tex);
      gl.uniform2f(U.box, r.width, r.height); gl.uniform2f(U.img, it.im.naturalWidth, it.im.naturalHeight);
      gl.uniform2f(U.mouse, it.mx, it.my); gl.uniform1f(U.hover, it.hover); gl.uniform1f(U.reveal, it.rev); gl.uniform1f(U.alpha, op);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    requestAnimationFrame(quadro);
  };
  requestAnimationFrame(quadro);
})();
