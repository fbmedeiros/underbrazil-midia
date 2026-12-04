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
