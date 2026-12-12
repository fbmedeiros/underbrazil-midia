#!/usr/bin/env python3
"""Monta o site: injeta topo e rodapé (src/partials) em cada página de src/ e grava em public/.
Uso: python3 build.py"""
import pathlib, hashlib
R = pathlib.Path(__file__).parent
topo = (R/'src/partials/topo.html').read_text()
rodape = (R/'src/partials/rodape.html').read_text()
# Versão dos arquivos (hash do conteúdo) para o navegador não usar CSS/JS velho do cache.
def v(nome): return hashlib.md5((R/'public/assets'/nome).read_bytes()).hexdigest()[:8]
VER = {'/assets/site.css"': f'/assets/site.css?v={v("site.css")}"', '/assets/site.js"': f'/assets/site.js?v={v("site.js")}"', '/assets/shader.js"': f'/assets/shader.js?v={v("shader.js")}"', '/assets/warp.js"': f'/assets/warp.js?v={v("warp.js")}"'}
for f in (R/'src').rglob('*.html'):
    if 'partials' in f.parts: continue
    rel = f.relative_to(R/'src')
    out = R/'public'/rel
    out.parent.mkdir(parents=True, exist_ok=True)
    html = f.read_text().replace('<!--TOPO-->', topo + '<div class="conteudo">').replace('<!--RODAPE-->', '</div>\n' + rodape)
    for a, b in VER.items(): html = html.replace(a, b)
    out.write_text(html)
    print('ok', out.relative_to(R))

# ---------- Busca e IA: canonical, JSON-LD, sitemap.xml, robots.txt, llms.txt ----------
import json, re, subprocess, datetime, html as H
SITE = 'https://underbrazil.com.br'
ORG = {
  '@type': 'NewsMediaOrganization', '@id': SITE + '/#org', 'name': 'UnderBrazil', 'url': SITE + '/',
  'logo': {'@type': 'ImageObject', 'url': SITE + '/assets/img/logo-preto.png', 'width': 400, 'height': 410},
  'slogan': 'O que o algoritmo não te entrega, a gente mostra.',
  'description': 'O hub da cultura underground do Brasil: punk, hardcore e rock nacional, bandas novas, shows, festivais e histórias da cena, de Norte a Sul.',
  'areaServed': 'BR', 'inLanguage': 'pt-BR',
  'sameAs': ['https://www.instagram.com/underbrazil.com.br/',
             'https://open.spotify.com/playlist/4h7IZQ8RJIZIpSqDhNmvs2',
             'https://open.spotify.com/playlist/6ovwJzFbCJMwEgfrf5AXxH'],
}
def meta(h, attr, nome):
    m = re.search(r'<meta %s="%s" content="([^"]*)"' % (attr, re.escape(nome)), h)
    return H.unescape(m.group(1)) if m else ''
def data_git(f):
    try: d = subprocess.run(['git', 'log', '--diff-filter=A', '--format=%aI', '--', str(f)], cwd=R, capture_output=True, text=True).stdout.split()
    except Exception: d = []
    return d[-1] if d else datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).isoformat()
def data_mod(f):
    try: d = subprocess.run(['git', 'log', '-1', '--format=%aI', '--', str(f)], cwd=R, capture_output=True, text=True).stdout.strip()
    except Exception: d = ''
    return d or data_git(f)
def ld(obj): return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + '</script>'

atalho = {}
for r in json.loads((R/'vercel.json').read_text()).get('redirects', []):
    atalho[r['destination']] = r['source']

paginas = []  # (caminho, titulo, descricao, data, mod, tipo)
for f in sorted((R/'src').rglob('*.html')):
    if 'partials' in f.parts: continue
    rel = f.relative_to(R/'src')
    out = R/'public'/rel
    h = out.read_text()
    caminho = '/' + str(rel.with_suffix('')).replace('index', '').rstrip('/')
    caminho = caminho if caminho != '/' else '/'
    url = SITE + (caminho if caminho != '/' else '/')
    noindex = 'name="robots" content="noindex' in h
    titulo = re.search(r'<title>(.*?)</title>', h, re.S).group(1).strip()
    desc = meta(h, 'name', 'description')
    img = meta(h, 'property', 'og:image')
    img_abs = (SITE + img) if img.startswith('/') else img
    extra = ['<link rel="canonical" href="%s">' % url, '<meta property="og:url" content="%s">' % url,
             '<meta property="og:site_name" content="UnderBrazil">', '<meta name="twitter:card" content="summary_large_image">']
    if img: h = h.replace('property="og:image" content="%s"' % img, 'property="og:image" content="%s"' % img_abs)
    tipo = 'pagina'
    if caminho == '/':
        extra.append(ld({'@context': 'https://schema.org', '@graph': [ORG, {
            '@type': 'WebSite', '@id': SITE + '/#site', 'url': SITE + '/', 'name': 'UnderBrazil',
            'description': desc, 'inLanguage': 'pt-BR', 'publisher': {'@id': SITE + '/#org'}}]}))
    elif rel.parts[0] == 'p':
        tipo = 'materia'
        h1 = re.search(r'<h1[^>]*>(.*?)</h1>', h, re.S)
        manchete = re.sub(r'<[^>]+>', '', h1.group(1)).strip() if h1 else titulo.split(' · ')[0]
        pub, mod = data_git(f), data_mod(f)
        sec = re.search(r'class="secao-nome">(.*?)<', h)
        art = {'@context': 'https://schema.org', '@type': 'NewsArticle', 'mainEntityOfPage': url, 'url': url,
               'headline': H.unescape(manchete)[:110], 'description': desc, 'inLanguage': 'pt-BR',
               'datePublished': pub, 'dateModified': mod,
               'author': {'@type': 'Organization', 'name': 'Redação UnderBrazil', 'url': SITE + '/'},
               'publisher': {k: ORG[k] for k in ('@type', 'name', 'url', 'logo')}, 'isAccessibleForFree': True}
        if img: art['image'] = [img_abs]
        if sec: art['articleSection'] = H.unescape(sec.group(1))
        extra.append(ld(art))
        extra.append('<meta property="og:type" content="article">')
        paginas.append((caminho, H.unescape(manchete), desc, pub, mod, tipo, atalho.get(caminho)))
    else:
        extra.append(ld({'@context': 'https://schema.org', '@type': 'CollectionPage', 'url': url, 'name': H.unescape(titulo),
                         'description': desc, 'inLanguage': 'pt-BR', 'isPartOf': {'@type': 'WebSite', 'url': SITE + '/', 'name': 'UnderBrazil'}}))
    if not noindex and tipo != 'materia': paginas.append((caminho, H.unescape(titulo), desc, None, data_mod(f), tipo, None))
    if 'rel="canonical"' not in h:
        h = h.replace('</head>', '\n'.join(extra) + '\n</head>', 1)
    out.write_text(h)

# sitemap.xml
linhas = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
for c, t, d, pub, mod, tipo, a in paginas:
    linhas.append('  <url><loc>%s%s</loc><lastmod>%s</lastmod></url>' % (SITE, c if c != '/' else '/', (mod or '')[:10]))
linhas.append('</urlset>')
(R/'public/sitemap.xml').write_text('\n'.join(linhas) + '\n')

# robots.txt: tudo liberado, inclusive buscadores de IA
bots = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'Bingbot', 'Googlebot']
rb = ['# UnderBrazil: conteúdo aberto para buscadores e ferramentas de IA', 'User-agent: *', 'Allow: /', '']
for b in bots: rb += ['User-agent: ' + b, 'Allow: /', '']
rb.append('Sitemap: %s/sitemap.xml' % SITE)
(R/'public/robots.txt').write_text('\n'.join(rb) + '\n')

# llms.txt (resumo do site para ferramentas de IA: https://llmstxt.org)
mats = sorted([p for p in paginas if p[5] == 'materia'], key=lambda p: p[3], reverse=True)
lt = ['# UnderBrazil', '', '> ' + ORG['description'] + ' ' + ORG['slogan'], '',
      'A UnderBrazil é um veículo independente brasileiro sobre a cena underground: punk, hardcore e rock nacional. '
      'Publica no Instagram (@underbrazil.com.br) e no site, com apuração de fontes e crédito em toda foto. '
      'Prioriza diversidade: bandas com mulheres, pessoas negras, LGBTQIA+, periferias e regiões fora do eixo Rio-SP.', '',
      '## Matérias', '']
for c, t, d, pub, mod, tipo, a in mats:
    lt.append('- [%s](%s%s): %s' % (t, SITE, c, d))
lt += ['', '## Páginas', '',
       '- [Início](%s/): destaques, posts recentes do Instagram, matérias e playlists' % SITE,
       '- [Matérias](%s/materias): todas as matérias publicadas' % SITE,
       '- [Posts](%s/posts): todos os posts publicados no Instagram' % SITE, '',
       '## Links', '',
       '- [Instagram @underbrazil.com.br](https://www.instagram.com/underbrazil.com.br/)',
       '- [Playlist UnderBrazil · Punk Rock Brazuca (Spotify)](https://open.spotify.com/playlist/4h7IZQ8RJIZIpSqDhNmvs2)',
       '- [Playlist Radar Under · Nova Geração do Punk BR (Spotify)](https://open.spotify.com/playlist/6ovwJzFbCJMwEgfrf5AXxH)', '']
(R/'public/llms.txt').write_text('\n'.join(lt))
print('ok sitemap.xml, robots.txt, llms.txt (%d matérias)' % len(mats))
