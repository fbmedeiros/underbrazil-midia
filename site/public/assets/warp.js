// Hover líquido em WebGL nas fotos (Felipe, 05/12; só a linguagem visual da ref. de moodboard generativo).
// O cursor "arrasta" as fotos por onde passa, com atraso, como um tecido; parado, nada se mexe.
// Só desktop com mouse, sem "reduzir movimento" e com WebGL. Desliga se o shader de teste estiver ativo.
(function () {
  const mm = (q) => window.matchMedia && matchMedia(q).matches;
  if (!mm('(hover: hover) and (pointer: fine)') || !mm('(min-width: 821px)') || mm('(prefers-reduced-motion: reduce)')) return;
  if (document.documentElement.classList.contains('shader-on')) return;

  const SEL = '.tile figure:not(.cor), .posts figure, .materias figure, .foto-larga, .capa-disco';
  const figs = [...document.querySelectorAll(SEL)].filter((f) => f.querySelector('img'));
  if (!figs.length) return;

  const cv = document.createElement('canvas');
  cv.className = 'warp-tela'; cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl', { premultipliedAlpha: false, alpha: true, antialias: false });
  if (!gl) return;

  const VS = 'attribute vec2 p;uniform vec4 ret;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(mix(ret.xy,ret.zw,v),0.,1.);}';
  const FS = `precision mediump float;
varying vec2 v;uniform sampler2D t;
uniform vec2 pos;uniform vec2 box;uniform vec2 img;uniform vec2 m;uniform vec2 d;
uniform float sig;uniform float zoom;uniform float raio;uniform float alpha;
void main(){
  vec2 q=vec2(v.x,1.-v.y);           // 0..1 dentro da foto, origem no topo
  vec2 p=pos+q*box;                  // pixel da tela (CSS px)
  vec2 e=p-m;float w=exp(-dot(e,e)/(2.*sig*sig));
  vec2 sp=p-d*w;                     // arrasto com o atraso do cursor
  vec2 uv=(sp-pos)/box;
  uv=(uv-.5)/zoom+.5;
  float ra=box.x/box.y,ri=img.x/img.y;vec2 s=ra>ri?vec2(1.,ri/ra):vec2(ra/ri,1.);
  vec2 cu=clamp((uv-.5)*s+.5,0.,1.);
  float k=min(length(d)*w*.0005,.004);vec2 dir=normalize(d+1e-4)*k;
  vec3 c=vec3(texture2D(t,cu+dir).r,texture2D(t,cu).g,texture2D(t,cu-dir).b);
  // cantos arredondados (matérias)
  vec2 b=abs(q*box-box*.5)-(box*.5-raio);
  float fora=length(max(b,0.))+min(max(b.x,b.y),0.)-raio;
  float a=1.-smoothstep(-.5,.5,fora);
  gl_FragColor=vec4(c,a*alpha);
}`;
  const sh = (tp, src) => { const s = gl.createShader(tp); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  let pr;
  try { pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); }
  catch (e) { return; }
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  document.body.appendChild(cv);
  document.documentElement.classList.add('warp-on');
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['ret', 't', 'pos', 'box', 'img', 'm', 'd', 'sig', 'zoom', 'raio', 'alpha'].forEach((n) => { U[n] = gl.getUniformLocation(pr, n); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  const itens = figs.map((f) => {
    const im = f.querySelector('img');
    const card = f.closest('a') || f;
    const it = { f, im, card, tex: null, hov: 0, alvo: 0, raio: parseFloat(getComputedStyle(f).borderTopLeftRadius) || 0 };
    const carrega = () => {
      const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); } catch (e) { return; }
      it.tex = tx;
    };
    const pronta = () => (im.decode ? im.decode() : Promise.resolve()).then(carrega, carrega);
    if (im.complete && im.naturalWidth) pronta(); else im.addEventListener('load', pronta, { once: true });
    card.addEventListener('mouseenter', () => { it.alvo = 1; });
    card.addEventListener('mouseleave', () => { it.alvo = 0; });
    return it;
  });

  // opacidade real do card (as entradas com fade ficam por conta do CSS)
  const opac = (el) => { let o = 1; for (let i = 0; el && i < 4; i++, el = el.parentElement) o *= parseFloat(getComputedStyle(el).opacity); return o; };

  const topo = document.querySelector('.topo');
  let W = 0, H = 0, dpr = 1;
  const ajusta = () => { dpr = Math.min(window.devicePixelRatio || 1, 1.5); W = Math.round(innerWidth * dpr); H = Math.round(innerHeight * dpr); cv.width = W; cv.height = H; };
  ajusta(); window.addEventListener('resize', ajusta);

  // cursor real (c) e cursor atrasado (m); o arrasto é c - m
  let cx = -9999, cy = -9999, mx = -9999, my = -9999, dentro = false;
  window.addEventListener('mousemove', (e) => {
    cx = e.clientX; cy = e.clientY;
    if (!dentro) { mx = cx; my = cy; dentro = true; }
  }, { passive: true });
  document.addEventListener('mouseleave', () => { dentro = false; });

  let ultT = performance.now();
  const quadro = (agora) => {
    const dt = Math.min(0.05, Math.max(0.001, (agora - ultT) / 1000)); ultT = agora;
    const kM = 1 - Math.exp(-dt / 0.16);
    mx += (cx - mx) * kM; my += (cy - my) * kM;
    let dx = cx - mx, dy = cy - my; const dl = Math.hypot(dx, dy), MAXD = 140;
    if (dl > MAXD) { dx *= MAXD / dl; dy *= MAXD / dl; }
    gl.disable(gl.SCISSOR_TEST); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    // o canvas fica acima do topo fixo; corta o desenho na base do topo para as fotos passarem por baixo dele
    const tb = topo ? Math.max(0, topo.getBoundingClientRect().bottom) : 0;
    gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, W, Math.max(0, H - Math.round(tb * dpr)));
    gl.uniform2f(U.m, mx, my); gl.uniform2f(U.d, dx * 1.25, dy * 1.25); gl.uniform1f(U.sig, 170);
    for (const it of itens) {
      // espera o reveal em pixels terminar antes de assumir a foto
      const pronto = it.tex && !it.f.querySelector(':scope > .pixels');
      it.f.classList.toggle('warp-pronto', !!pronto);
      if (!pronto) continue;
      const r = it.f.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight || r.width < 2) continue;
      it.hov += (it.alvo - it.hov) * (1 - Math.exp(-dt / 0.35));
      const iw = innerWidth, ih = innerHeight;
      gl.uniform4f(U.ret, r.left / iw * 2 - 1, 1 - r.bottom / ih * 2, r.right / iw * 2 - 1, 1 - r.top / ih * 2);
      gl.bindTexture(gl.TEXTURE_2D, it.tex);
      gl.uniform2f(U.pos, r.left, r.top); gl.uniform2f(U.box, r.width, r.height);
      gl.uniform2f(U.img, it.im.naturalWidth, it.im.naturalHeight);
      gl.uniform1f(U.zoom, 1 + 0.05 * it.hov); gl.uniform1f(U.raio, it.raio); gl.uniform1f(U.alpha, opac(it.card));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    requestAnimationFrame(quadro);
  };
  requestAnimationFrame(quadro);
})();
