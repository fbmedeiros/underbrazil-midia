// UnderBrazil, configuração única dos links do site.
// Quando a playlist ou a newsletter existirem, basta preencher aqui: o site inteiro atualiza.
const UB = {
  instagram: 'https://www.instagram.com/underbrazil.com.br/',
  playlistOficial: 'https://open.spotify.com/playlist/4h7IZQ8RJIZIpSqDhNmvs2', // UnderBrazil · Punk Rock Brazuca
  playlistRadar: 'https://open.spotify.com/playlist/6ovwJzFbCJMwEgfrf5AXxH', // Radar Under · Nova Geração do Punk BR
  // Endpoint do serviço de newsletter (ex.: Buttondown: https://buttondown.com/api/emails/embed-subscribe/USUARIO)
  newsletterAction: '',
  // Planilha do Google (Apps Script publicado como app da web; Felipe, 08/12): URL que termina em /exec
  newsletterPlanilha: '',
  // Formulário de /contato: URL /exec de um Apps Script (vazio = abre o e-mail da pessoa já preenchido)
  contatoEndpoint: 'https://script.google.com/macros/s/AKfycbwU9g2YbivIkrtKVBChgX6dJrV4MCL1Yfdij0TmgAisrNwQvIBbb228MDCykWchIYiw/exec',
  contatoEmail: 'underbraziloficial@gmail.com',
  // Google Analytics 4: ID de medição (G-XXXXXXXXXX). Vazio = sem Analytics e sem aviso de cookies.
  ga: 'G-TJF2SXKZJ5', // GA4 da conta underbraziloficial (18/12)
};

document.querySelectorAll('[data-link]').forEach((el) => {
  const url = UB[el.dataset.link];
  if (url) {
    el.href = url;
    el.target = '_blank';
    el.rel = 'noopener';
    el.querySelectorAll('[data-breve]').forEach((b) => b.remove());
  } else {
    el.removeAttribute('href');
    el.setAttribute('aria-disabled', 'true');
    el.classList.add('breve');
    el.querySelectorAll('[data-ativo]').forEach((b) => b.remove());
  }
});

document.querySelectorAll('form[data-newsletter]').forEach((form) => {
  const msg = form.parentElement.querySelector('.form-msg');
  if (UB.newsletterPlanilha) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const d = new URLSearchParams();
      d.set('email', (form.email && form.email.value) || '');
      d.set('consentimento', form.consentimento && form.consentimento.checked ? 'sim' : '');
      d.set('pagina', location.pathname);
      d.set('site_url', (form.site_url && form.site_url.value) || '');
      fetch(UB.newsletterPlanilha, { method: 'POST', mode: 'no-cors', body: d }).catch(() => {});
      if (msg) msg.textContent = 'Valeu! Teu e-mail está na lista do Radar Semanal. Te avisamos quando a primeira edição sair.';
      form.reset();
    });
  } else if (UB.newsletterAction) {
    form.action = UB.newsletterAction;
    form.method = 'post';
    form.target = '_blank';
    form.addEventListener('submit', () => { if (msg) msg.textContent = 'Valeu! Confere seu e-mail para confirmar.'; });
  } else {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (msg) msg.textContent = 'O Radar Semanal abre em breve. Enquanto isso, segue a gente no Instagram.';
    });
  }
});

// Formulário de contato (/contato, 18/12)
document.querySelectorAll('form[data-contato]').forEach((form) => {
  const msg = form.querySelector('.contato-msg');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); if (msg) msg.textContent = 'Falta preencher algum campo (e marcar o assunto).'; return; }
    if (form.site_url && form.site_url.value) return;
    const v = (n) => ((form[n] && form[n].value) || '').trim();
    const assunto = (form.querySelector('input[name=assunto]:checked') || {}).value || 'Outros';
    if (UB.contatoEndpoint) {
      const d = new URLSearchParams();
      ['nome', 'email', 'link', 'mensagem'].forEach((n) => d.set(n, v(n)));
      d.set('assunto', assunto); d.set('pagina', location.pathname);
      fetch(UB.contatoEndpoint, { method: 'POST', mode: 'no-cors', body: d }).catch(() => {});
      if (msg) msg.textContent = 'Valeu! Sua mensagem chegou. A gente responde no seu e-mail.';
      form.reset();
    } else {
      const corpo = 'Nome: ' + v('nome') + '\nE-mail: ' + v('email') + '\nInstagram/link: ' + v('link') + '\n\n' + v('mensagem');
      location.href = 'mailto:' + UB.contatoEmail + '?subject=' + encodeURIComponent('[' + assunto + '] ' + v('nome')) + '&body=' + encodeURIComponent(corpo);
      if (msg) msg.textContent = 'Abrimos o seu app de e-mail com a mensagem pronta. É só enviar.';
    }
  });
});

document.querySelectorAll('[data-ano]').forEach((el) => { el.textContent = new Date().getFullYear(); });

// Capa da home: sorteia uma foto a cada visita (pedido do Felipe, 04/12).
const CAPAS = [
  // Felipe escolheu a foto do Läjä em 04/12 e assumiu publicar sem licença formal da VICE.
  { src: '/assets/img/hero-laja-festival-2017-pb.jpg', pos: 'center 45%', posCel: '22% 45%',
    alt: 'Roda punk no Läjä Festival, no Correria Music Bar, em Vila Velha (ES), em 2017',
    cred: 'Läjä Festival, Vila Velha (ES), 2017. Foto: Felipe Larozza / VICE' },
];
document.querySelectorAll('.hero[data-rotativo]').forEach((h) => {
  const c = CAPAS[Math.floor(Math.random() * CAPAS.length)];
  const img = h.querySelector('img'); const cred = h.querySelector('.cred');
  const cel = window.matchMedia('(max-width:820px)').matches;
  img.src = c.src; img.alt = c.alt; img.style.objectPosition = cel ? c.posCel : c.pos;
  if (cred) cred.textContent = c.cred;
});

// Imagens com lazy load aparecem suavemente quando terminam de carregar.
document.documentElement.classList.add('js');
document.querySelectorAll('img[loading="lazy"]').forEach((img) => {
  const ok = () => img.classList.add('carregada');
  if (img.complete && img.naturalWidth) ok(); else { img.addEventListener('load', ok); img.addEventListener('error', ok); }
});

// Botões: texto que rola no hover (cópia entra por baixo).
document.querySelectorAll('.btn').forEach((b) => {
  const t = b.textContent.trim(); if (!t) return;
  b.innerHTML = '<span class="rolo"><span>' + t + '</span><span aria-hidden="true">' + t + '</span></span>';
});

const semMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const ponteiroFino = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

// Efeito magnético leve nos botões (só com mouse).
if (ponteiroFino && !semMovimento) {
  document.querySelectorAll('.btn').forEach((b) => {
    b.addEventListener('mousemove', (e) => {
      const r = b.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * 0.18, y = (e.clientY - r.top - r.height / 2) * 0.3;
      b.style.transform = `translate(${x}px, ${y}px)`;
    });
    b.addEventListener('mouseleave', () => { b.style.transform = ''; });
  });
}

// Seções entram com um leve deslize ao rolar a página.
if ('IntersectionObserver' in window && !semMovimento) {
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('visivel'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.revela').forEach((el) => io.observe(el));
} else {
  document.querySelectorAll('.revela').forEach((el) => el.classList.add('visivel'));
}

// Marquee da newsletter: etiqueta que segue o cursor e clique leva ao formulário
document.querySelectorAll('[data-marquee]').forEach((m) => {
  const tag = m.querySelector('.mq-cursor');
  m.addEventListener('mousemove', (e) => {
    const r = m.getBoundingClientRect();
    tag.style.transform = `translate(${e.clientX - r.left}px, ${e.clientY - r.top}px) translate(-50%,-50%) rotate(-8deg)`;
    m.classList.add('mira');
  });
  m.addEventListener('mouseleave', () => m.classList.remove('mira'));
  m.addEventListener('click', (e) => {
    const alvo = document.getElementById('radar-semanal');
    if (!alvo) return;
    e.preventDefault();
    alvo.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const input = alvo.querySelector('input[type=email]');
    if (input) setTimeout(() => input.focus({ preventScroll: true }), 450);
  });
});

// ===== Animações inspiradas no duo-studio.co (Felipe, 04/12) =====
// 1) Títulos sobem palavra por palavra de dentro de uma máscara.
// 2) Fotos aparecem num "glitch" de blocos que somem em ordem aleatória (eco da faixa em falha da marca).
// 3) A marca gigante do rodapé sobe ao entrar na tela.
if ('IntersectionObserver' in window && !semMovimento) {
  const TITULOS = '.hero h1, .cab h2, .chamada h2, .mat-cab h1, .rodape .news h3, .item h2, .faixa h2, .fechamento h2, .pl .titulo';
  document.querySelectorAll(TITULOS).forEach((el) => {
    if ([...el.childNodes].some((n) => n.nodeType === 1 && n.tagName !== 'BR')) return;
    let i = 0;
    el.innerHTML = el.innerHTML.split(/(<br\b[^>]*>)/i).map((parte) => /^<br\b/i.test(parte) ? parte :
      parte.split(/(\s+)/).map((w) => (!w.trim() ? w : `<span class="m-pal"><span style="--i:${i++}">${w}</span></span>`)).join('')).join('');
    el.classList.add('m-titulo');
  });

  // Pixels pequenos (Felipe, 04/12, ref. pixelimageeffect.pages.dev): um canvas por foto, quadrados de ~14 px
  // que somem numa onda de baixo para cima com ruído. Leve: nenhum elemento extra por quadrado.
  const FOTOS = '.tile figure:not(.cor), .posts figure, .foto-larga, .capa-disco, .mat-hero';
  const CEL = innerWidth < 820 ? 12 : 14;
  document.querySelectorAll(FOTOS).forEach((f) => {
    const cv = document.createElement('canvas');
    cv.className = 'pixels'; cv.setAttribute('aria-hidden', 'true');
    if (getComputedStyle(f).position === 'static') f.style.position = 'relative';
    f.appendChild(cv); f.classList.add('m-foto');
    cv._revela = () => {
      const r = f.getBoundingClientRect(), w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
      cv.width = w; cv.height = h;
      const ctx = cv.getContext('2d'); ctx.fillStyle = '#0c0c0c'; ctx.fillRect(0, 0, w, h);
      cv.style.background = 'none';
      const cols = Math.ceil(w / CEL), rows = Math.ceil(h / CEL), cels = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++)
        cels.push([x * CEL, y * CEL, (1 - y / rows) * 520 + Math.random() * 420]);
      cels.sort((a, b) => a[2] - b[2]);
      let i = 0; const t0 = performance.now();
      const passo = (t) => {
        const dt = t - t0;
        while (i < cels.length && cels[i][2] <= dt) { ctx.clearRect(cels[i][0], cels[i][1], CEL, CEL); i++; }
        if (i < cels.length) requestAnimationFrame(passo); else cv.remove();
      };
      requestAnimationFrame(passo);
    };
  });

  document.querySelectorAll('.rodape .base .marcas').forEach((m) => m.classList.add('m-marca'));

  const io2 = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('em-cena'); io2.unobserve(e.target);
    const px = e.target.querySelector(':scope > .pixels');
    if (px && px._revela) px._revela();
  }), { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('.m-titulo, .m-foto, .m-marca').forEach((el) => io2.observe(el));
}

// Loading com o globo e contagem discreta (só na primeira visita da sessão)
(function () {
  const d = document.documentElement;
  if (!d.classList.contains('carregando')) return;
  const num = document.querySelector('.loader-num');
  const ini = performance.now(); let pronto = document.readyState === 'complete'; let fim = false;
  window.addEventListener('load', () => { pronto = true; });
  const sai = () => {
    if (fim) return; fim = true;
    // Saída em quadrados (Felipe, 05/12, ref. Codrops PixelTransition): a tela preta se desfaz em grade
    const cv = document.createElement('canvas');
    const W = innerWidth, H = innerHeight, ctx = cv.getContext && cv.getContext('2d');
    if (!ctx) { d.classList.add('saindo'); d.classList.remove('carregando'); setTimeout(() => d.classList.remove('saindo'), 1100); return; }
    cv.width = W; cv.height = H; cv.className = 'px-saida'; cv.setAttribute('aria-hidden', 'true');
    ctx.fillStyle = '#0C0C0C'; ctx.fillRect(0, 0, W, H);
    document.body.appendChild(cv);
    d.classList.add('saindo-px'); d.classList.remove('carregando');
    const L = Math.ceil(W / (W < 820 ? 8 : 14)), cols = Math.ceil(W / L), rows = Math.ceil(H / L), cels = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) cels.push([x * L, y * L, 160 + (1 - y / rows) * 380 + Math.random() * 360]);
    cels.sort((a, b) => a[2] - b[2]);
    let i = 0; const t0 = performance.now();
    const q = (t) => {
      const dt = t - t0;
      while (i < cels.length && cels[i][2] <= dt) { ctx.clearRect(cels[i][0], cels[i][1], L, L); i++; }
      if (i < cels.length) requestAnimationFrame(q);
      else { cv.remove(); setTimeout(() => d.classList.remove('saindo-px'), 900); }
    };
    requestAnimationFrame(q);
  };
  const passo = (t) => {
    const dt = t - ini;
    let p = Math.min(dt / 1600, 1);
    if (!pronto && dt < 3000) p = Math.min(p, 0.9);
    const v = Math.round((p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2) * 100);
    if (num) num.textContent = String(v).padStart(3, '0');
    if (v >= 100) { setTimeout(sai, 180); return; }
    requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
  setTimeout(sai, 4000);
})();

// Rodapé revelado no scroll (parallax): o rodapé fica "parado" por trás e a página rola por cima até revelar
// a primeira tela dele; se ele for mais alto que a tela, depois continua rolando normal.
(function () {
  const d = document.documentElement, r = document.querySelector('.rodape');
  if (!r || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  d.classList.add('rodape-parallax');
  let pend = false;
  const upd = () => {
    pend = false;
    const vh = window.innerHeight, h = r.offsetHeight;
    let topo = 0, el = r; while (el) { topo += el.offsetTop; el = el.offsetParent; }
    const visivel = vh - (topo - window.scrollY), faixa = Math.min(h, vh);
    const desloc = visivel <= 0 ? faixa : Math.max(0, faixa - visivel);
    r.style.transform = desloc ? `translate3d(0,${-desloc}px,0)` : '';
  };
  const pede = () => { if (!pend) { pend = true; requestAnimationFrame(upd); } };
  upd(); window.addEventListener('scroll', pede, { passive: true }); window.addEventListener('resize', pede);
  if ('ResizeObserver' in window) new ResizeObserver(pede).observe(r);
})();

// Lazy load da home: itens de cada grade entram um a um (fade + subida), em cascata conforme aparecem
(function () {
  const GRUPOS = '.tiles, .posts, .duas, .secao .cab, .chamada';
  const grupos = document.querySelectorAll(GRUPOS);
  if (!grupos.length || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const itens = [];
  grupos.forEach((g) => { g.classList.add('esc'); [...g.children].forEach((c) => { c.classList.add('esc-item'); itens.push(c); }); });
  const io = new IntersectionObserver((es) => {
    const novos = es.filter((e) => e.isIntersecting).map((e) => e.target)
      .sort((a, b) => { const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(); return (ra.top - rb.top) || (ra.left - rb.left); });
    novos.forEach((el, k) => {
      io.unobserve(el);
      el.style.setProperty('--esc-d', `${k * 110}ms`);
      el.classList.add('esc-in');
      setTimeout(() => { el.classList.remove('esc-item', 'esc-in'); el.style.removeProperty('--esc-d'); }, 1500 + k * 110);
    });
  }, { rootMargin: '0px 0px -6% 0px' });
  itens.forEach((el) => io.observe(el));
})();

// Selo da marca: some na rolagem e, no desktop, entra "sendo colado" (peel) uma vez depois do loading
(function () {
  const d = document.documentElement, selo = document.querySelector('.selo');
  if (!selo) return;
  const confere = () => d.classList.toggle('selo-fora', window.scrollY > 40);
  confere(); window.addEventListener('scroll', confere, { passive: true });
  if (!d.classList.contains('selo-espera')) return;
  const libera = () => d.classList.remove('selo-espera');
  const seguro = setTimeout(libera, 6000);
  const box = selo.querySelector('.selo-in'), img = box.querySelector('img');
  const cola = () => {
    if (window.scrollY > 40) { clearTimeout(seguro); libera(); return; }
    const W = box.offsetWidth, H = box.offsetHeight, D = Math.ceil(Math.hypot(W, H)), fi = Math.atan2(H, W);
    const quadro = (el) => { el.style.cssText = `left:${(W - D) / 2}px;top:${(H - D) / 2}px;width:${D}px;height:${D}px`; };
    const dentro = (el) => { el.style.cssText = `left:${(D - W) / 2}px;top:${(D - H) / 2}px;width:${W}px;height:${H}px;transform:rotate(${-fi}rad)`; };
    const pl = document.createElement('div'); pl.className = 'pl'; quadro(pl); pl.style.transform = `rotate(${fi}rad)`;
    const c = img.cloneNode(); c.removeAttribute('fetchpriority'); c.alt = ''; dentro(c); pl.appendChild(c);
    const pf = document.createElement('div'); pf.className = 'pf'; quadro(pf);
    const aba = document.createElement('div'); const v = document.createElement('div'); v.className = 'verso'; dentro(v); aba.appendChild(v); pf.appendChild(aba);
    box.append(pl, pf);
    const f0 = D * 0.6, dur = 1700, ini = performance.now();
    const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const quadroF = (f) => {
      pl.style.clipPath = `inset(0 ${D - f}px 0 0)`;
      aba.style.clipPath = `inset(0 0 0 ${f}px)`;
      aba.style.transform = `translate(${D / 2}px,${D / 2}px) rotate(${fi}rad) translate(${-D / 2}px,${-D / 2}px) translate(${f}px,0) scaleX(-1) translate(${-f}px,0)`;
    };
    quadroF(f0);
    const passo = (t) => {
      const p = Math.min((t - ini) / dur, 1);
      quadroF(f0 + (D + 2 - f0) * ease(p));
      if (p < 1) return requestAnimationFrame(passo);
      clearTimeout(seguro); libera(); pl.remove(); pf.remove();
    };
    requestAnimationFrame(passo);
  };
  const vai = () => (img.complete ? setTimeout(cola, 120) : img.addEventListener('load', () => setTimeout(cola, 120), { once: true }));
  if (d.classList.contains('carregando')) {
    const mo = new MutationObserver(() => { if (!d.classList.contains('carregando')) { mo.disconnect(); setTimeout(vai, 250); } });
    mo.observe(d, { attributes: true, attributeFilter: ['class'] });
  } else vai();
})();

// Cursor próprio: seta chapada branca com contorno preto; em links/botões fica amarela com etiqueta (só desktop com mouse)
(function () {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const d = document.documentElement;
  const c = document.createElement('div'); c.className = 'cur'; c.setAttribute('aria-hidden', 'true');
  c.innerHTML = '<svg viewBox="0 0 30 38" width="36" height="46"><path d="M3 3 L3 31 L10.5 24.5 L15.5 35 L21.5 32.2 L16.6 21.8 L26.5 21.8 Z" stroke-linejoin="round"/></svg><span class="cur-tag">Ver</span>';
  document.body.appendChild(c); d.classList.add('cursor-ub');
  const tag = c.querySelector('.cur-tag');
  let x = -100, y = -100, pend = false;
  const pinta = () => { pend = false; c.style.transform = `translate3d(${x}px,${y}px,0)`; };
  // Etiqueta = ação real do clique
  const rotulo = (a) => {
    if (a.dataset.cursor) return a.dataset.cursor;
    if (a.matches('button[type=submit], .marquee')) return 'Assinar';
    if (a.classList.contains('selo')) return 'Início';
    const href = a.getAttribute('href') || a.href || '', txt = (a.textContent || '').toLowerCase(), k = a.dataset.link || '';
    if (k.startsWith('playlist') || /spotify\.com|lnk\.to|deezer|bandcamp/.test(href)) return 'Ouvir';
    if (/indique|conte uma|mande|manda o seu|direct|pauta/.test(txt)) return 'Enviar';
    if (/instagram\.com\/reel\//.test(href)) return 'Assistir';
    if (/instagram\.com\/p\//.test(href)) return /comentar/.test(txt) ? 'Comentar' : 'Ver';
    if (k === 'instagram') return a.classList.contains('tile') ? 'Ver' : 'Seguir';
    if (/^\/?#/.test(href)) return 'Ir';
    if (/cappen\.com|instagram\.com\/[^/]+\/?$|google\.com\/maps/.test(href)) return 'Visitar';
    if (/sympla|shotgun|eventim|ingresso|pixelticket|101tickets/.test(href) || /ingresso/.test(txt)) return 'Comprar';
    if (/^\/(p\/|materias\/|privacidade|regina|versus)/.test(href) || /^https?:/.test(href)) return 'Ler';
    return 'Ver';
  };
  document.addEventListener('mousemove', (e) => {
    x = e.clientX; y = e.clientY; c.classList.add('on');
    if (!pend) { pend = true; requestAnimationFrame(pinta); }
    const t = e.target.closest ? e.target : null; if (!t) return;
    const campo = t.closest('input:not([type=checkbox]):not([type=submit]), textarea, select');
    const alvo = !campo && t.closest('a, button, label, [role=button], .marquee, input[type=checkbox]');
    c.classList.toggle('campo', !!campo);
    c.classList.toggle('alvo', !!alvo);
    c.classList.toggle('sem-tag', !alvo || !!t.closest('.marquee') || alvo.matches('label, input[type=checkbox]'));
    if (alvo) tag.textContent = rotulo(alvo);
  }, { passive: true });
  document.addEventListener('mouseleave', () => c.classList.remove('on'));
  document.addEventListener('mousedown', () => c.classList.add('click'));
  document.addEventListener('mouseup', () => c.classList.remove('click'));
})();

// Entrada do topo: selo com fade (junto do "colar") e itens do menu em cascata, depois do loading
(function () {
  const d = document.documentElement;
  if (!d.classList.contains('intro')) return;
  [...document.querySelectorAll('.topo nav a, .topo .dir a')].forEach((a, i) => a.style.setProperty('--n', i));
  const entra = () => {
    d.classList.add('intro-on');
    setTimeout(() => { d.classList.remove('intro', 'intro-on'); }, 2600);
  };
  if (d.classList.contains('carregando')) {
    const mo = new MutationObserver(() => { if (!d.classList.contains('carregando')) { mo.disconnect(); setTimeout(entra, 250); } });
    mo.observe(d, { attributes: true, attributeFilter: ['class'] });
  } else requestAnimationFrame(() => setTimeout(entra, 60));
  setTimeout(() => d.classList.remove('intro', 'intro-on'), 8000);
})();

// Hero: segunda linha do título sobre faixa amarela levemente torta (teste do Felipe, 04/12)
(function () {
  const h = document.querySelector('.hero h1');
  if (!h) return;
  const br = h.querySelector('br');
  if (!br) return;
  const faixa = document.createElement('span');
  faixa.className = 'faixa-am';
  while (br.nextSibling) faixa.appendChild(br.nextSibling);
  h.appendChild(faixa);
})();

// Marquee do rodapé com curvatura leve que reage à rolagem (inspirado no InfiniteScrollParallax do Codrops; Felipe, 04/12)
(function () {
  return; // 08/12: Felipe tirou o arco do marquee, que volta a ser reto
  const faixa = document.querySelector('.rodape .mq-faixa');
  if (!faixa || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const itens = [...faixa.querySelectorAll('.mq-grupo > *')];
  const BASE = 18, MAX = 90;                // px: curva em repouso e curva máxima (mais forte, Felipe 05/12)
  let vel = 0, alvo = 0, ultimoY = scrollY, ativo = false, raf = 0;
  addEventListener('scroll', () => { const y = scrollY; alvo = Math.max(-1, Math.min(1, (y - ultimoY) / 40)); ultimoY = y; }, { passive: true });
  function quadro() {
    if (faixa.dataset.gl) { for (const el of itens) { el.style.translate = ''; el.style.rotate = ''; } raf = 0; return; }
    vel += (alvo - vel) * 0.12; alvo *= 0.88;
    const W = innerWidth, A = (BASE + Math.abs(vel) * (MAX - BASE)) * Math.min(1, W / 1200), s = vel < -0.02 ? -1 : 1;
    for (const el of itens) {
      const r = el.getBoundingClientRect();
      if (r.right < -200 || r.left > W + 200) continue;
      const u = ((r.left + r.width / 2) / W) * 2 - 1;     // -1 (esquerda) a 1 (direita)
      el.style.translate = `0 ${(s * A * (u * u - 0.35)).toFixed(2)}px`;
      el.style.rotate = `${(s * A * u * 0.07).toFixed(2)}deg`;
    }
    raf = ativo ? requestAnimationFrame(quadro) : 0;
  }
  new IntersectionObserver(([e]) => { ativo = e.isIntersecting; if (ativo && !raf) raf = requestAnimationFrame(quadro); }, { rootMargin: '100px' }).observe(faixa);
})();

// Sublinhado aleatório nos links de texto (ref. Osmo "random underline", Felipe 05/12):
// em repouso, linha reta; no hover a linha sai e um rabisco feito à mão, sorteado entre 6, se desenha.
(function () {
  const RABISCOS = [
    'M2 22 C 60 12, 120 30, 180 20 S 280 14, 308 22',
    'M2 26 Q 40 8, 80 24 T 160 22 T 240 20 T 308 18',
    'M2 18 C 90 30, 200 6, 308 24',
    'M2 24 L 40 16 L 80 26 L 120 15 L 160 26 L 200 16 L 240 25 L 280 17 L 308 22',
    'M2 20 C 50 30, 70 8, 120 20 S 190 32, 230 18 S 290 10, 308 22',
    'M4 26 C 80 18, 160 16, 306 14 M 30 32 C 110 26, 200 24, 290 22'
  ];
  const NS = 'http://www.w3.org/2000/svg';
  document.querySelectorAll('a.link, a.mais-link').forEach((a) => {
    a.classList.add('sub-rand');
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 310 40'); svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true'); svg.classList.add('rabisco');
    const p = document.createElementNS(NS, 'path'); p.setAttribute('pathLength', '1'); p.setAttribute('vector-effect', 'non-scaling-stroke');
    svg.appendChild(p); a.appendChild(svg);
    const alvo = a.closest('.pl') || a;
    let ultimo = -1;
    alvo.addEventListener('mouseenter', () => {
      let i; do { i = Math.floor(Math.random() * RABISCOS.length); } while (i === ultimo); ultimo = i;
      p.setAttribute('d', RABISCOS[i]);
      a.classList.remove('sai'); void p.getBoundingClientRect(); a.classList.add('rabiscando');
    });
    alvo.addEventListener('mouseleave', () => { a.classList.remove('rabiscando'); a.classList.add('sai'); });
  });
})();


// Marquee do rodapé em WebGL (Felipe, 05/12): texto e gato viram uma textura única que se curva
// como uma faixa contínua. Sem WebGL, fica a versão em blocos acima.
(function () {
  return; // 08/12: Felipe tirou o arco do marquee, que volta a ser reto
  const faixa = document.querySelector('.rodape .mq-faixa');
  if (!faixa || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const trilho = faixa.querySelector('.mq-trilho'), grupo = faixa.querySelector('.mq-grupo');
  if (!trilho || !grupo) return;
  const cv = document.createElement('canvas');
  const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: true });
  if (!gl) return;

  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  // Texto em volta de um círculo enorme (ideia do Felipe, 05/12): o centro fica abaixo da faixa e a tela
  // mostra só o topo do círculo passando (arco para cima, Felipe 05/12), o que dá o arco simétrico na largura da viewport.
  // Cada pixel vira coordenada polar: o ângulo × raio é a posição no texto e a distância ao raio é a altura.
  const FS = `precision highp float;
uniform sampler2D t;uniform vec2 res;uniform float off,tw,th,dpr,R,cy;
void main(){
  vec2 f=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/dpr;
  vec2 c=vec2(res.x/dpr*.5,cy+R);
  vec2 v=f-c;
  float y=R-length(v)+th*.5;
  if(y<0.||y>th){gl_FragColor=vec4(0.);return;}
  float s=atan(v.x,-v.y)*R;
  float x=mod(s+off,tw);
  gl_FragColor=texture2D(t,vec2(x/tw,y/th));
}`;
  function sh(tipo, src) { const o = gl.createShader(tipo); gl.shaderSource(o, src); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null; }
  const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return;
  const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aP = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['res', 'off', 'tw', 'th', 'dpr', 'R', 'cy'].forEach((k) => { U[k] = gl.getUniformLocation(pr, k); });
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b));
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const MAXT = gl.getParameter(gl.MAX_TEXTURE_SIZE);

  let tw = 1, th = 1, dpr = 1, pronto = false;
  function rasteriza() {
    const gr = grupo.getBoundingClientRect(), tr = trilho.getBoundingClientRect();
    const pad = tr.height * 0.3; tw = gr.width; th = tr.height + pad * 2;
    const esc = Math.min(Math.min(devicePixelRatio || 1, 2), (MAXT - 2) / tw, 4096 / tw);
    const oc = document.createElement('canvas'); oc.width = Math.ceil(tw * esc); oc.height = Math.ceil(th * esc);
    const c = oc.getContext('2d'); c.scale(esc, esc); c.translate(0, pad);
    for (const el of grupo.children) {
      const cs = getComputedStyle(el);
      if (el.tagName === 'IMG') {
        if (!el.complete || !el.naturalWidth) continue;
        const r = el.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
        const cx = r.left + r.width / 2 - gr.left, cy = r.top + r.height / 2 - tr.top;
        const m = cs.transform && cs.transform !== 'none' ? new DOMMatrix(cs.transform) : null;
        c.save(); c.translate(cx, cy); if (m) c.rotate(Math.atan2(m.b, m.a));
        c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = h * 0.08; c.shadowOffsetY = h * 0.04;
        c.drawImage(el, -w / 2, -h / 2, w, h); c.restore();
      } else {
        const r = el.getBoundingClientRect(), fs = parseFloat(cs.fontSize);
        c.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
        try { c.letterSpacing = cs.letterSpacing; } catch (e) {}
        c.fillStyle = cs.color; c.textBaseline = 'alphabetic';
        let txt = el.textContent; if (cs.textTransform === 'uppercase') txt = txt.toUpperCase();
        const mt = c.measureText(txt), asc = mt.fontBoundingBoxAscent || fs * 0.8, desc = mt.fontBoundingBoxDescent || fs * 0.2;
        const lh = r.height, base = r.top - tr.top + (lh - (asc + desc)) / 2 + asc;
        c.fillText(txt, r.left - gr.left + parseFloat(cs.paddingLeft), base);
      }
    }
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, oc);
  }
  let EXT = 0, tam = 100;
  function mede() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    tam = parseFloat(getComputedStyle(trilho).fontSize) || 100;
    EXT = Math.round(Math.max(tam * 0.9, faixa.clientWidth * 0.16));   // a curva passa das bordas da faixa: o canvas cresce para cima e para baixo
    const W = faixa.clientWidth, H = faixa.clientHeight + EXT * 2;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.style.top = -EXT + 'px';
    gl.viewport(0, 0, cv.width, cv.height);
  }

  // Curva em repouso: um arco largo que desce no meio e sobe nas pontas, com leve balanço no tempo.
  // Rolar a página aprofunda o arco, inclina a faixa e acelera o texto (o sentido da rolagem inverte a inclinação).
  let vel = 0, alvo = 0, ultimoY = scrollY, ativo = false, raf = 0, off = 0, t0 = 0;
  addEventListener('scroll', () => { const y = scrollY; alvo = Math.max(-1, Math.min(1, (y - ultimoY) / 40)); ultimoY = y; }, { passive: true });
  function quadro(t) {
    const dt = t0 ? Math.min(t - t0, 50) : 16; t0 = t;
    vel += (alvo - vel) * 0.08; alvo *= 0.9;
    const W = cv.width / dpr, H = cv.height / dpr, av = Math.abs(vel);
    // flecha do arco: ~9% da largura visível em repouso, até ~14% rolando (raio do círculo sai da flecha)
    const flecha = W * (0.09 + av * 0.05);
    const R = ((W / 2) * (W / 2) + flecha * flecha) / (2 * flecha);
    const cy = H / 2 - flecha * 0.45;   // ponto mais alto do arco; as pontas descem a flecha inteira
    off = (off + dt * (tw / 26000) * (1 + av * 2.2)) % tw;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.res, cv.width, cv.height); gl.uniform1f(U.off, off); gl.uniform1f(U.tw, tw);
    gl.uniform1f(U.th, th); gl.uniform1f(U.dpr, dpr);
    gl.uniform1f(U.R, R); gl.uniform1f(U.cy, cy);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    raf = ativo ? requestAnimationFrame(quadro) : 0; if (!raf) t0 = 0;
  }
  async function liga() {
    try { await document.fonts.ready; await document.fonts.load('900 100px "Under 3"'); } catch (e) {}
    await Promise.all([...grupo.querySelectorAll('img')].map((im) => im.decode ? im.decode().catch(() => {}) : null));
    mede(); rasteriza();
    cv.className = 'mq-gl'; cv.setAttribute('aria-hidden', 'true');
    faixa.appendChild(cv); faixa.dataset.gl = '1'; faixa.classList.add('com-gl');
    pronto = true;
    new IntersectionObserver(([e]) => { ativo = e.isIntersecting; if (ativo && !raf) raf = requestAnimationFrame(quadro); }, { rootMargin: '100px' }).observe(faixa);
  }
  let rt; addEventListener('resize', () => { if (!pronto) return; clearTimeout(rt); rt = setTimeout(() => { mede(); rasteriza(); }, 200); });
  liga();
})();


/* Google Analytics 4 só com consentimento (LGPD). Escolha guardada em localStorage 'ub-cookies' (sim/nao).
   Prévia do aviso sem ID: ?cookies=1 */
(() => {
  const ID = UB.ga, demo = /[?&]cookies=1/.test(location.search);
  const ler = () => { try { return localStorage.getItem('ub-cookies'); } catch (e) { return null; } };
  const gravar = (v) => { try { localStorage.setItem('ub-cookies', v); } catch (e) {} };
  let carregado = false;
  const carregaGA = () => {
    if (!ID || carregado) return; carregado = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag('js', new Date());
    gtag('config', ID);
    const sc = document.createElement('script'); sc.async = true;
    sc.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ID);
    document.head.appendChild(sc);
  };
  const apagaCookiesGA = () => {
    document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => /^_ga/.test(n)).forEach((n) => {
      const dom = location.hostname.replace(/^www\./, '');
      ['', '; domain=' + dom, '; domain=.' + dom].forEach((d) => { document.cookie = n + '=; Max-Age=0; path=/' + d; });
    });
  };
  let aviso;
  const abre = () => {
    if (aviso) { aviso.classList.add('aberto'); return; }
    aviso = document.createElement('div');
    aviso.className = 'cookies'; aviso.setAttribute('role', 'dialog'); aviso.setAttribute('aria-label', 'Aviso de cookies');
    aviso.innerHTML = '<p><b>Cookies?</b> Usamos o Google Analytics para contar as visitas e saber o que vocês mais leem. Sem publicidade. Só ativamos se você aceitar. <a href="/privacidade">Saiba mais</a></p>'
      + '<div class="cookies-acoes"><button type="button" class="ck-sim" data-cursor="ACEITAR">Aceitar</button><button type="button" class="ck-nao" data-cursor="RECUSAR">Recusar</button></div>';
    document.body.appendChild(aviso);
    requestAnimationFrame(() => requestAnimationFrame(() => aviso.classList.add('aberto')));
    const fecha = (v) => { gravar(v); aviso.classList.remove('aberto'); if (v === 'sim') carregaGA(); else apagaCookiesGA(); };
    aviso.querySelector('.ck-sim').addEventListener('click', () => fecha('sim'));
    aviso.querySelector('.ck-nao').addEventListener('click', () => fecha('nao'));
  };
  document.querySelectorAll('[data-cookies]').forEach((el) => {
    if (!ID && !demo) { el.closest('li')?.remove(); return; }
    el.addEventListener('click', (e) => { e.preventDefault(); abre(); });
  });
  const escolha = ler();
  if (ID && escolha === 'sim') carregaGA();
  else if ((ID && !escolha) || demo) setTimeout(abre, document.documentElement.classList.contains('carregando') ? 4200 : 1200);
})();

// Playlists: troca o player ao clicar na lista (08/12)
(function(){var fr=document.getElementById('pl-frame');if(!fr)return;var bs=document.querySelectorAll('.pl-lista button');var ab=document.querySelector('#playlists .cab .link');
bs.forEach(function(b){b.addEventListener('click',function(){bs.forEach(function(x){x.setAttribute('aria-selected','false')});b.setAttribute('aria-selected','true');var id=b.getAttribute('data-pl');fr.src='https://open.spotify.com/embed/playlist/'+id+'?utm_source=generator&theme=0';fr.title=b.getAttribute('data-nome')+' no Spotify';if(ab){ab.href='https://open.spotify.com/playlist/'+id;ab.removeAttribute('data-link')}})})})();

// Mapa do Rock em diretório (19/12): os filtros levam para a página da região, do estado ou da cidade
(function(){
  var f=document.getElementById('filtros');
  // link antigo do ManyChat (/mapa?uf=SC) e da página antiga: leva para a página do estado
  if(document.body.classList.contains('pg-mapa')&&location.pathname.replace(/\/$/,'')==='/mapa'){
    var q=new URLSearchParams(location.search),uf=(q.get('uf')||'').toUpperCase();
    if(uf){
      var nomes={AC:'acre',AL:'alagoas',AP:'amapa',AM:'amazonas',BA:'bahia',CE:'ceara',DF:'distrito-federal',ES:'espirito-santo',GO:'goias',MA:'maranhao',MT:'mato-grosso',MS:'mato-grosso-do-sul',MG:'minas-gerais',PA:'para',PB:'paraiba',PR:'parana',PE:'pernambuco',PI:'piaui',RJ:'rio-de-janeiro',RN:'rio-grande-do-norte',RS:'rio-grande-do-sul',RO:'rondonia',RR:'roraima',SC:'santa-catarina',SP:'sao-paulo',SE:'sergipe',TO:'tocantins'};
      if(nomes[uf]){location.replace('/mapa/'+nomes[uf]+(location.hash||''));return;}}
  }
  if(!f)return;
  f.querySelectorAll('select[data-mapa-nav]').forEach(function(s){s.addEventListener('change',function(){if(s.value)location.href=s.value+'#filtros';});});
  var b=f.querySelector('[data-mapa-busca]');if(!b)return;
  var tira=function(t){return (t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();};
  var nada=document.querySelector('.dir-nada');
  b.addEventListener('input',function(){
    var v=tira(b.value.trim()),vis=0;
    document.querySelectorAll('.dir-card,.dir-mini li').forEach(function(c){var ok=!v||tira(c.textContent).indexOf(v)>=0;c.hidden=!ok;if(ok)vis++;});
    document.querySelectorAll('main.dir .dir-sec').forEach(function(s){var it=s.querySelectorAll('.dir-card,.dir-mini li');if(!it.length)return;var algum=false;it.forEach(function(c){if(!c.hidden)algum=true;});s.hidden=!!v&&!algum;});
    document.querySelectorAll('main.dir .dir-sec').forEach(function(s){if(!s.querySelector('.dir-card,.dir-mini li'))s.hidden=!!v;});
    var n=document.querySelector('main.dir .dir-nota');if(n)n.hidden=!!v;
    if(nada)nada.hidden=!(v&&!vis);
  });
})();

// ---------- Agenda (/agenda): some com o que já passou e filtra por estado, cidade, mulheres e fora do eixo ----------
(function () {
  const uf = document.getElementById('ag-uf'); if (!uf) return;
  const cid = document.getElementById('ag-cidade'), bm = document.getElementById('ag-mulheres'), be = document.getElementById('ag-eixo');
  const n = document.getElementById('ag-n'), vazio = document.querySelector('.ag-vazio');
  const shows = [...document.querySelectorAll('.ag-show')];
  const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
  shows.forEach((s) => { if (s.dataset.fim < hoje) { s.remove(); s.dataset.passou = '1'; } });
  const vivos = shows.filter((s) => !s.dataset.passou);
  const q = new URLSearchParams(location.search);
  function cidades() {
    const atual = cid.value, lista = [...new Set(vivos.filter((s) => !uf.value || s.dataset.uf === uf.value).map((s) => s.dataset.cidade))].sort((a, b) => a.localeCompare(b, 'pt'));
    cid.innerHTML = '<option value="">Todas as cidades</option>' + lista.map((c) => '<option>' + c.replace(/</g, '&lt;') + '</option>').join('');
    if (lista.includes(atual)) cid.value = atual;
  }
  function aplica(grava) {
    let k = 0;
    vivos.forEach((s) => {
      const ok = (!uf.value || s.dataset.uf === uf.value) && (!cid.value || s.dataset.cidade === cid.value)
        && (bm.getAttribute('aria-pressed') !== 'true' || s.dataset.mulheres) && (be.getAttribute('aria-pressed') !== 'true' || !/^(SP|RJ)$/.test(s.dataset.uf));
      s.hidden = !ok; if (ok) k++;
    });
    document.querySelectorAll('.ag-lista').forEach((l) => { const t = l.previousElementSibling; const tem = [...l.children].some((s) => !s.hidden); l.hidden = !tem; if (t) t.hidden = !tem; });
    n.textContent = k; vazio.hidden = k > 0;
    if (grava) { const p = new URLSearchParams(); if (uf.value) p.set('uf', uf.value); if (cid.value) p.set('cidade', cid.value); history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : '')); }
  }
  if (q.get('uf')) uf.value = q.get('uf');
  cidades(); if (q.get('cidade')) cid.value = q.get('cidade');
  uf.addEventListener('change', () => { cid.value = ''; cidades(); aplica(true); });
  cid.addEventListener('change', () => aplica(true));
  [bm, be].forEach((b) => b.addEventListener('click', () => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); aplica(); }));
  aplica();
})();

// Embargo: libera na hora marcada os cards de matéria com data-libera (hora do post no Instagram)
// e mantém 4 matérias visíveis na home, puxando as reservas.
(() => {
  const agora = Date.now();
  document.querySelectorAll('[data-libera]').forEach((a) => { if (Date.parse(a.dataset.libera) <= agora) a.removeAttribute('data-libera'); });
  document.querySelectorAll('#materias .materias').forEach((b) => {
    let n = 0;
    b.querySelectorAll(':scope > a').forEach((a) => {
      if (a.hasAttribute('data-libera')) return;
      if (n < 4) { a.classList.remove('reserva'); n++; } else a.classList.add('reserva');
    });
  });
})();

// Selo do topo: efeito "sticker peel" no hover (só desktop com mouse). Porte do React Bits em sticker-peel.js.
(() => {
  if (!window.UBStickerPeel || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const d = document.documentElement, selo = document.querySelector('.selo');
  const box = selo && selo.querySelector('.selo-in'), img = box && box.querySelector('img');
  if (!img) return;
  let sp = null, larg = 0;
  const monta = () => {
    const w = box.offsetWidth;
    if (!w || w === larg) return;
    if (sp) sp.destroy(), sp.root.remove();
    larg = w;
    sp = window.UBStickerPeel(box, {
      imageSrc: img.currentSrc || img.src, width: w, draggable: false, intro: false,
      peelBackHoverPct: 28, peelBackActivePct: 42, peelDirection: 210, curlRadius: 14,
      finish: 'matte', backColor: '#ece4d6', lightingIntensity: 0.4, shadowIntensity: 0.55,
      onReady: () => d.classList.add('selo-peel')
    });
    if (!sp) d.classList.remove('selo-peel');
  };
  const espera = () => d.classList.contains('selo-espera') || d.classList.contains('carregando');
  const vai = () => { monta(); window.addEventListener('resize', () => { clearTimeout(vai.t); vai.t = setTimeout(monta, 200); }); };
  if (!espera()) vai();
  else { const mo = new MutationObserver(() => { if (!espera()) { mo.disconnect(); setTimeout(vai, 120); } }); mo.observe(d, { attributes: true, attributeFilter: ['class'] }); }
})();

// Menu no celular (18/12)
document.querySelectorAll('.menu-btn').forEach((b) => {
  const d = document.documentElement;
  const fecha = () => { d.classList.remove('menu-aberto'); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', 'Abrir menu'); };
  b.addEventListener('click', () => {
    const t = document.querySelector('.topo');
    if (t) d.style.setProperty('--menu-top', Math.max(0, t.getBoundingClientRect().bottom) + 'px');
    const aberto = d.classList.toggle('menu-aberto');
    b.setAttribute('aria-expanded', aberto ? 'true' : 'false');
    b.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
  });
  document.querySelectorAll('.topo nav a').forEach((a) => a.addEventListener('click', fecha));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fecha(); });
  let y0 = 0;
  b.addEventListener('click', () => { y0 = window.scrollY; });
  window.addEventListener('scroll', () => { if (d.classList.contains('menu-aberto') && Math.abs(window.scrollY - y0) > 60) fecha(); }, { passive: true });
});

/* Celular: botão "Filtrar" fixo no Mapa e na Agenda, abre os filtros por baixo (Felipe, 19/12) */
(function () {
  const bar = document.querySelector('.dir-barra');
  if (!bar) return;
  const html = document.documentElement;
  const mq = window.matchMedia('(max-width:820px)');
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'filtro-fab'; btn.setAttribute('aria-label', 'Abrir filtros');
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg><span>Filtrar</span>';
  const fundo = document.createElement('div'); fundo.className = 'filtro-fundo';
  const ph = document.createElement('div'); ph.className = 'filtro-ph';
  const cab = document.createElement('div'); cab.className = 'filtro-cab';
  cab.innerHTML = '<b>Filtrar</b><button type="button" class="filtro-x" aria-label="Fechar filtros">×</button>';
  const ok = document.createElement('button'); ok.type = 'button'; ok.className = 'filtro-ok'; ok.textContent = 'Ver resultados';
  const w = bar.querySelector('.wrap') || bar;
  w.prepend(cab); w.append(ok);
  bar.before(ph); bar.before(fundo); document.body.append(btn);
  function abre() { ph.style.height = bar.offsetHeight + 'px'; html.classList.add('filtro-aberto'); }
  function fecha(rolar) {
    if (!html.classList.contains('filtro-aberto')) return;
    html.classList.remove('filtro-aberto'); ph.style.height = '0';
    if (rolar) { const alvo = document.querySelector('.ag-lista:not([hidden]), .dir'); if (alvo) window.scrollTo({ top: ph.getBoundingClientRect().top + window.scrollY + 1, behavior: 'smooth' }); }
  }
  btn.addEventListener('click', abre);
  fundo.addEventListener('click', () => fecha(false));
  cab.querySelector('.filtro-x').addEventListener('click', () => fecha(false));
  ok.addEventListener('click', () => fecha(true));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fecha(false); });
  mq.addEventListener ? mq.addEventListener('change', () => fecha(false)) : 0;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((es) => {
      es.forEach((e) => { if (!html.classList.contains('filtro-aberto')) html.classList.toggle('filtro-fab-on', !e.isIntersecting && e.boundingClientRect.top < 0); });
    }).observe(ph.nextElementSibling === bar ? bar : bar);
  }
})();
