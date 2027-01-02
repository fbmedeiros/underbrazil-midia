#!/usr/bin/env python3
"""Monta o site: injeta topo e rodapé (src/partials) em cada página de src/ e grava em public/.
Uso: python3 build.py"""
import pathlib, hashlib
R = pathlib.Path(__file__).parent
topo = (R/'src/partials/topo.html').read_text()
rodape = (R/'src/partials/rodape.html').read_text()
# Versão dos arquivos (hash do conteúdo) para o navegador não usar CSS/JS velho do cache.
def v(nome): return hashlib.md5((R/'public/assets'/nome).read_bytes()).hexdigest()[:8]
VER = {'/assets/site.css"': f'/assets/site.css?v={v("site.css")}"', '/assets/site.js"': f'/assets/site.js?v={v("site.js")}"', '/assets/shader.js"': f'/assets/shader.js?v={v("shader.js")}"', '/assets/warp.js"': f'/assets/warp.js?v={v("warp.js")}"', '/assets/sticker-peel.js"': f'/assets/sticker-peel.js?v={v("sticker-peel.js")}"'}

# ---------- Agenda: agenda/shows.json vira a lista de /agenda (filtros e limpeza por data no site.js) ----------
import json as _j, html as _h, datetime as _dt
UFS = {'AC':'Acre','AL':'Alagoas','AP':'Amapá','AM':'Amazonas','BA':'Bahia','CE':'Ceará','DF':'Distrito Federal','ES':'Espírito Santo','GO':'Goiás','MA':'Maranhão','MT':'Mato Grosso','MS':'Mato Grosso do Sul','MG':'Minas Gerais','PA':'Pará','PB':'Paraíba','PR':'Paraná','PE':'Pernambuco','PI':'Piauí','RJ':'Rio de Janeiro','RN':'Rio Grande do Norte','RS':'Rio Grande do Sul','RO':'Rondônia','RR':'Roraima','SC':'Santa Catarina','SP':'São Paulo','SE':'Sergipe','TO':'Tocantins'}
MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro']
DIAS = ['seg','ter','qua','qui','sex','sáb','dom']
def agenda_html():
    d = _j.loads((R/'agenda/shows.json').read_text())
    hoje = _dt.datetime.now(_dt.timezone(_dt.timedelta(hours=-3))).date().isoformat()
    shows = sorted([s for s in d['shows'] if (s.get('fim') or s['data']) >= hoje], key=lambda s: (s['data'], s['cidade']))
    e = lambda x: _h.escape(x or '', quote=True)
    out, mes, evs = [], None, []
    for s in shows:
        dt = _dt.date.fromisoformat(s['data'])
        m = (dt.year, dt.month)
        if m != mes:
            if mes: out.append('</ol>')
            out.append('<h2 class="ag-mes" data-mes="%d-%02d">%s de %d</h2><ol class="ag-lista">' % (m[0], m[1], MESES[dt.month-1].capitalize(), dt.year))
            mes = m
        fim = s.get('fim')
        quando = DIAS[dt.weekday()]
        if fim: quando = 'até %s/%s' % (fim[8:10], fim[5:7])
        local = ', '.join(x for x in [s.get('casa') or 'Local a confirmar', s.get('endereco')] if x)
        bandas = ', '.join(e(b) for b in s['bandas'])
        tags = []
        if s.get('gratis'): tags.append('<span class="rc-pill preto">Grátis</span>')
        if s.get('mulheres'): tags.append('<span class="rc-pill">Com mulheres</span>')
        btns = []
        if s.get('ingresso'): btns.append('<a class="btn escuro" href="%s" target="_blank" rel="noopener">Ingressos</a>' % e(s['ingresso']))
        btns.append('<a class="ag-fonte" href="%s" target="_blank" rel="noopener">Fonte: %s</a>' % (e(s['fonte']), e(s['fonte_nome'])))
        foto = ('<figure class="ag-foto"><img src="%s" alt="%s" loading="lazy" decoding="async"><figcaption>%s</figcaption></figure>' % (e(s['foto']), e(s.get('foto_alt')), e(s.get('foto_credito')))) if s.get('foto') else ''
        # card no visual da Rede UnderBrazil (19/12): pílula com a data, meta com a cidade, título Hubot, rodapé com a casa e a seta
        dia = '%d de %s' % (dt.day, MESES[dt.month-1])
        if fim:
            df = _dt.date.fromisoformat(fim); dia += ' a %d de %s' % (df.day, MESES[df.month-1])
        else:
            dia += ' · ' + DIAS[dt.weekday()]
        if s.get('hora'): dia += ' · ' + e(s['hora'])
        pilulas = '<span class="rc-pill top">%s %s</span>' % (dt.strftime('%d'), MESES[dt.month-1][:3]) + ''.join(tags)
        casa = s.get('casa') or 'Local a confirmar'
        ini = ''.join(w[0] for w in [w for w in casa.replace('-', ' ').split() if w.lower() not in ('de','do','da','dos','das','e','o','a')][:2]).upper() if s.get('casa') else '?'
        if ini == 'CU': ini = casa.replace('-', ' ').split()[-1][:2].upper()  # evita sigla que vira palavrão
        alvo = s.get('ingresso') or s['fonte']
        pe = ('<a class="rc-pe" href="%s" target="_blank" rel="noopener" aria-label="%s"><span class="rc-av" aria-hidden="true">%s</span>'
              '<span class="rc-quem"><b>%s</b><small>%s</small></span><span class="rc-seta" aria-hidden="true">→</span></a>'
              % (e(alvo), 'Comprar ingresso' if s.get('ingresso') else 'Ver a fonte do show', e(ini), e(casa),
                 e(s.get('endereco') or ('%s, %s' % (s['cidade'], s['uf']))) + (' · Ingressos' if s.get('ingresso') else '')))
        out.append('<li class="ag-show%s" data-data="%s" data-fim="%s" data-uf="%s" data-cidade="%s"%s>%s'
                   '<div class="rc-top">%s<span class="rc-meta">%s, %s</span></div>'
                   '<h3 class="rc-tit">%s</h3><p class="rc-data">%s</p><p class="ag-bandas">%s</p>%s%s'
                   '<p class="ag-fonte">Fonte: <a href="%s" target="_blank" rel="noopener">%s</a></p></li>'
                   % (' com-foto' if foto else '', s['data'], fim or s['data'], s['uf'], e(s['cidade']), ' data-mulheres="1"' if s.get('mulheres') else '', foto,
                      pilulas, e(s['cidade']), s['uf'], e(s['titulo']), dia, bandas,
                      ('<p class="ag-nota">' + e(s['nota']) + '</p>') if s.get('nota') else '', pe, e(s['fonte']), e(s['fonte_nome'])))
        ev = {'@type':'MusicEvent','name':s['titulo'],'startDate':s['data'] + ('' if not fim else ''),'eventStatus':'https://schema.org/EventScheduled',
              'eventAttendanceMode':'https://schema.org/OfflineEventAttendanceMode',
              'location':{'@type':'Place','name':s.get('casa') or s['cidade'],'address':{'@type':'PostalAddress','streetAddress':s.get('endereco',''),'addressLocality':s['cidade'],'addressRegion':s['uf'],'addressCountry':'BR'}},
              'performer':[{'@type':'MusicGroup','name':b} for b in s['bandas'] if 'divulgar' not in b]}
        if fim: ev['endDate'] = fim
        if s.get('ingresso'): ev['offers'] = {'@type':'Offer','url':s['ingresso']}
        evs.append(ev)
    if mes: out.append('</ol>')
    ufs = sorted({s['uf'] for s in shows}, key=lambda u: UFS[u])
    opts = '<option value="">Todos os estados</option>' + ''.join('<option value="%s">%s</option>' % (u, UFS[u]) for u in ufs)
    at = _dt.date.fromisoformat(d['atualizado'])
    return '\n'.join(out), opts, '%d de %s de %d' % (at.day, MESES[at.month-1], at.year), len(shows), evs
AG = agenda_html() if (R/'agenda/shows.json').exists() else None
# Matérias: a fonte segue em src/p/<slug>.html, mas a página sai em /materias/<slug> (19/12). /p/<slug> redireciona (vercel.json).
def saida(rel): return (R/'public/materias'/rel.name) if rel.parts[0] == 'p' else (R/'public'/rel)
import shutil as _sh
if (R/'public/p').exists(): _sh.rmtree(R/'public/p')
# Mapa do Rock: mapa/casas.json vira as páginas de src/mapa (diretório por região, estado e cidade)
import importlib.util as _iu
_sp = _iu.spec_from_file_location('mapa_gerar', R/'mapa/gerar.py'); _mg = _iu.module_from_spec(_sp); _sp.loader.exec_module(_mg); print('mapa: %d páginas' % _mg.gerar())
for f in (R/'src').rglob('*.html'):
    if 'partials' in f.parts: continue
    rel = f.relative_to(R/'src')
    out = saida(rel)
    out.parent.mkdir(parents=True, exist_ok=True)
    html = f.read_text().replace('<!--TOPO-->', topo + '<div class="conteudo">').replace('<!--RODAPE-->', '</div>\n' + rodape)
    for a, b in VER.items(): html = html.replace(a, b)
    if AG and '<!--AGENDA-->' in html:
        html = (html.replace('<!--AGENDA-->', AG[0]).replace('<!--AGENDA-UF-->', AG[1]).replace('<!--AGENDA-DATA-->', AG[2]).replace('<!--AGENDA-N-->', str(AG[3]))
                .replace('</head>', '<script type="application/ld+json">' + _j.dumps({'@context':'https://schema.org','@graph':AG[4]}, ensure_ascii=False, separators=(',', ':')) + '</script>\n</head>', 1))
    out.write_text(html)
    print('ok', out.relative_to(R))

# ---------- Embargo: matéria com <meta name="ub-libera" content="UTC"> (hora do post no Instagram) ----------
# Até essa hora: some das listas (home, /materias, relacionados), fica fora do sitemap/llms e com noindex.
# A URL direta continua funcionando (ManyChat). O site.js libera os cards sozinho na hora marcada.
import re as _re
AGORA = _dt.datetime.now(_dt.timezone.utc)
_atal = {}  # uma matéria pode ter mais de um atalho (ex.: /festivais e /rota27)
for r in _j.loads((R/'vercel.json').read_text()).get('redirects', []): _atal.setdefault(r['destination'].replace('/p/', '/materias/', 1), []).append(r['source'])
EMB = {}
for f in (R/'src/p').glob('*.html'):
    m = _re.search(r'<meta name="ub-libera" content="([^"]+)"', f.read_text())
    if not m or _dt.datetime.fromisoformat(m.group(1).replace('Z', '+00:00')) <= AGORA: continue
    EMB['/materias/' + f.stem] = m.group(1)
    for c in _atal.get('/materias/' + f.stem, []): EMB[c] = m.group(1)
CARD = _re.compile(r'<a href="(/[^"]+)"(?: data-libera="[^"]*")?><figure>.*?</a>', _re.S)
def _marca(h):
    for c, iso in EMB.items(): h = h.replace('<a href="%s"><figure>' % c, '<a href="%s" data-libera="%s"><figure>' % (c, iso))
    return h
for f in sorted((R/'public').rglob('*.html'), key=lambda p: p.name == 'index.html' and p.parent == R/'public'):
    h0 = h = f.read_text()
    c = '/' + str(f.relative_to(R/'public').with_suffix(''))
    if c in EMB and 'name="robots"' not in h: h = h.replace('<head>', '<head>\n<meta name="robots" content="noindex">', 1)
    h = _marca(h)
    if f == R/'public/index.html' and EMB:
        i = h.find('<div class="materias revela">', h.find('id="materias"')); j = h.find('</div>', i)
        bloco = h[i:j]
        if 'data-libera' in bloco:
            tem = set(_re.findall(r'<a href="(/[^"]+)"', bloco))
            res, livres = [], 0
            for m in CARD.finditer((R/'public/materias.html').read_text()):
                if m.group(1) in tem or livres >= 4: continue
                res.append(m.group(0).replace('<a href=', '<a class="reserva" href=', 1)); livres += 'data-libera' not in m.group(0)
            h = h[:j] + '\n'.join(res) + '\n    ' + h[j:]
    if h != h0: f.write_text(h)
print('embargo:', sorted(k for k in EMB if k.startswith('/materias/')))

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
    atalho[r['destination'].replace('/p/', '/materias/', 1)] = r['source']

paginas = []  # (caminho, titulo, descricao, data, mod, tipo)
for f in sorted((R/'src').rglob('*.html')):
    if 'partials' in f.parts: continue
    rel = f.relative_to(R/'src')
    out = saida(rel)
    h = out.read_text()
    caminho = ('/materias/' + rel.stem) if rel.parts[0] == 'p' else '/' + str(rel.with_suffix('')).replace('index', '').rstrip('/')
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
        if caminho not in EMB: paginas.append((caminho, H.unescape(manchete), desc, pub, mod, tipo, atalho.get(caminho)))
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
       '- [Posts](%s/posts): todos os posts publicados no Instagram' % SITE,
       '- [Mapa do Rock](%s/mapa): diretório das casas de rock underground do Brasil, por região, estado e cidade' % SITE,
       '- [Agenda](%s/agenda): próximos shows de punk, hardcore e rock underground no Brasil, por estado e cidade' % SITE, '',
       '## Links', '',
       '- [Instagram @underbrazil.com.br](https://www.instagram.com/underbrazil.com.br/)',
       '- [Playlist UnderBrazil · Punk Rock Brazuca (Spotify)](https://open.spotify.com/playlist/4h7IZQ8RJIZIpSqDhNmvs2)',
       '- [Playlist Radar Under · Nova Geração do Punk BR (Spotify)](https://open.spotify.com/playlist/6ovwJzFbCJMwEgfrf5AXxH)', '']
(R/'public/llms.txt').write_text('\n'.join(lt))
print('ok sitemap.xml, robots.txt, llms.txt (%d matérias)' % len(mats))
