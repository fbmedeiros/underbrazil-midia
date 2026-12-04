// UnderBrazil, configuração única dos links do site.
// Quando a playlist ou a newsletter existirem, basta preencher aqui: o site inteiro atualiza.
const UB = {
  instagram: 'https://www.instagram.com/underbrazil.com.br/',
  playlistOficial: '', // link do Spotify da playlist oficial (a criar)
  playlistRadar: '',   // link do Spotify da playlist Radar (a criar)
  // Endpoint do serviço de newsletter (ex.: Buttondown: https://buttondown.com/api/emails/embed-subscribe/USUARIO)
  newsletterAction: '',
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
  if (UB.newsletterAction) {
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

document.querySelectorAll('[data-ano]').forEach((el) => { el.textContent = new Date().getFullYear(); });

// Capa da home: sorteia uma foto a cada visita (pedido do Felipe, 04/12).
const CAPAS = [
  { src: '/assets/img/hero-laja-festival-2017-pb.jpg', pos: 'center 45%', posCel: '22% 45%',
    alt: 'Roda punk no Läjä Festival, no Correria Music Bar, em Vila Velha (ES), em 2017',
    cred: 'Läjä Festival, Vila Velha (ES), 2017. Foto: Felipe Larozza / VICE' },
  { src: '/assets/img/hero-laja-festival-2017-palco-pb.jpg', pos: 'center 40%', posCel: '45% 40%',
    alt: 'Banda tocando no palco do Läjä Festival, em Vila Velha (ES), em 2017',
    cred: 'Läjä Festival, Vila Velha (ES), 2017. Foto: Felipe Larozza / VICE' },
  { src: '/assets/img/hero-hangar-2011-pb.jpg', pos: 'center 40%', posCel: '50% 40%',
    alt: 'Hangar 110 lotado, com o público de braços para o alto, no lançamento do disco Seiva, do Rancore, em 2011',
    cred: 'Rancore no Hangar 110, São Paulo, 2011. Foto: Julio Fugimoto, CC BY 2.0' },
];
document.querySelectorAll('.hero[data-rotativo]').forEach((h) => {
  const c = CAPAS[Math.floor(Math.random() * CAPAS.length)];
  const img = h.querySelector('img'); const cred = h.querySelector('.cred');
  const cel = window.matchMedia('(max-width:820px)').matches;
  img.src = c.src; img.alt = c.alt; img.style.objectPosition = cel ? c.posCel : c.pos;
  if (cred) cred.textContent = c.cred;
});
