# Site da UnderBrazil (v1)

Site estático: landing + páginas escondidas de posts (`/p/...`, fora do Google por `noindex` e `robots.txt`), pensado para virar blog depois.

- Páginas-fonte: `src/` (topo e rodapé em `src/partials`). Gerar: `python3 build.py` (grava em `public/`).
- Links (Instagram, playlists, newsletter): só em `public/assets/site.js`, no objeto `UB`. Link vazio = "em breve".
- Nova página escondida: copie `src/p/cpm22-a-alguns-quilometros.html`, troque o conteúdo, rode o build.
- Atalho para o ManyChat: `/regina` leva à página do CPM 22 (em `vercel.json`).
- Hospedagem sugerida: Vercel, com Root Directory = `site`.
