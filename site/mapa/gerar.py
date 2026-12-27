#!/usr/bin/env python3
"""Mapa do Rock em formato de diretório.
Lê mapa/casas.json e grava as páginas em src/mapa/ (o build.py chama isto antes de montar o site):
  /mapa                         todas as casas
  /mapa/<regiao>                ex.: /mapa/nordeste
  /mapa/<estado>                ex.: /mapa/pernambuco
  /mapa/<estado>/<cidade>       ex.: /mapa/pernambuco/recife
Para pôr uma casa nova no mapa, edite só o mapa/casas.json."""
import json, pathlib, re, shutil, unicodedata, html as H

R = pathlib.Path(__file__).resolve().parent.parent
D = json.loads((R/'mapa/casas.json').read_text())
OUT = R/'src/mapa'

UFS = {'AC':'Acre','AL':'Alagoas','AP':'Amapá','AM':'Amazonas','BA':'Bahia','CE':'Ceará','DF':'Distrito Federal','ES':'Espírito Santo','GO':'Goiás','MA':'Maranhão','MT':'Mato Grosso','MS':'Mato Grosso do Sul','MG':'Minas Gerais','PA':'Pará','PB':'Paraíba','PR':'Paraná','PE':'Pernambuco','PI':'Piauí','RJ':'Rio de Janeiro','RN':'Rio Grande do Norte','RS':'Rio Grande do Sul','RO':'Rondônia','RR':'Roraima','SC':'Santa Catarina','SP':'São Paulo','SE':'Sergipe','TO':'Tocantins'}
# preposição do estado: "na Bahia", "no Paraná"; os demais ficam com "em"
EM_UF = {'BA':'na','PB':'na', **{u:'no' for u in ('AC','AP','AM','CE','DF','ES','MA','MT','MS','PA','PR','PI','RJ','RN','RS','TO')}}
def em_uf(u): return '%s %s' % (EM_UF.get(u, 'em'), UFS[u])
REGS = ['Norte', 'Nordeste', 'Centro-Oeste', 'Sudeste', 'Sul']
UFREG = D['ufs_regiao']
MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro']

def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')
def e(s): return H.escape(s or '', quote=True)
def url_reg(r): return '/mapa/' + slug(r)
def url_uf(uf): return '/mapa/' + slug(UFS[uf])
def url_cid(uf, c): return url_uf(uf) + '/' + slug(c)
def url_casa(c): return url_cid(c['uf'], c['cidade']) + '/' + c['id']
def plural(n, um, varios): return '%d %s' % (n, um if n == 1 else varios)

CASAS = D['casas']
ORDEM_TAG = lambda c: (0, int(c['tag'].split()[-1])) if c['tag'].startswith('Top') else ((1, 0) if c['tag'] else (2, 0))
at = D['atualizado'].split('-'); ATUAL = '%d de %s de %s' % (int(at[2]), MESES[int(at[1]) - 1], at[0])

# ---------- pedaços ----------
def iniciais(nome):
    ps = [w for w in re.split(r'[^\wÀ-ÿ]+', nome) if w and w.lower() not in ('de', 'do', 'da', 'dos', 'das', 'e', 'o', 'a', 'the')]
    i = ''.join(w[0] for w in ps[:2]).upper() or nome[:1].upper()
    return ps[1][:2].upper() if i in ('CU',) else i  # evita sigla que vira palavrão

def foto_tag(c, cls='dir-foto', lazy=True):
    if not c.get('foto'):
        return '<figure class="%s sem"><span aria-hidden="true">%s</span></figure>' % (cls, e(iniciais(c['nome'])))
    f = c['foto']
    return ('<figure class="%s"><img src="%s" alt="%s"%s decoding="async"%s%s><figcaption>%s</figcaption></figure>'
            % (cls, f['src'], e(f['alt']), ' loading="lazy"' if lazy else '', (' width="%s" height="%s"' % (f['w'], f['h'])) if f.get('w') else '',
               (' style="object-position:%s"' % f['pos']) if f.get('pos') else '', f['legenda']))

def pilula(c):
    if c['status'] == 'fechou': return '<span class="rc-pill">Fechou</span>'
    if c['status'] == 'fila': return '<span class="rc-pill">Em apuração</span>'
    if c.get('pilula'): return '<span class="rc-pill">%s</span>' % c['pilula']  # casa que vai reabrir, por exemplo
    return '<span class="rc-pill%s">%s</span>' % (' top' if c['tag'] else '', 'Destaque' if c['tag'] else 'Aberta')

def card(c, nivel):  # card compacto (visual da Rede, 19/12): foto, pílula, nome, endereço; os detalhes ficam na página da casa
    onde = c['local'].split(' · ', 1)
    end = e(onde[1]) if len(onde) > 1 else e(c['cidade'])
    return ('<a class="dir-card" id="casa-%s" href="%s">%s<div class="dir-corpo"><div class="rc-top">%s<span class="rc-meta">%s, %s</span></div>'
            '<h3 class="rc-tit">%s</h3><p class="rc-sub">%s</p><span class="rc-ver">Ver a casa <span aria-hidden="true">→</span></span>'
            '<span hidden>%s</span></div></a>'
            % (c['id'], url_casa(c), foto_tag(c), pilula(c), e(c['cidade']), c['uf'], e(c['nome']), end, e(' '.join(c['texto']))))

def mini(c, nivel):  # fecharam / na fila: linha compacta
    onde = c['local']
    texto = ' '.join(c['texto'])
    ig = (' <a href="%s" target="_blank" rel="noopener">%s</a>' % (e(c['instagram']['url']), e(c['instagram']['handle']))) if c.get('instagram') and c['instagram']['handle'] not in texto else ''
    fonte = ('<small>Fonte: %s</small>' % c['fonte']) if c.get('fonte') else ''
    return ('<li id="casa-%s"><div><h4><a href="%s">%s</a></h4><span class="dir-mini-onde">%s%s</span></div><p>%s%s</p>%s</li>'
            % (c['id'], url_casa(c), e(c['nome']), e(onde), '' if nivel in ('estado', 'cidade') else ' · ' + c['uf'], texto, ig, fonte))

def blocos_status(cs, nivel):
    out = []
    fe = [c for c in cs if c['status'] == 'fechou']
    fi = [c for c in cs if c['status'] == 'fila']
    if fe:
        out.append('<section class="dir-sec" id="fecharam"><div class="dir-sec-cab"><h2>Fecharam, mas não foram esquecidas</h2><span>%s</span></div>'
                   '<ul class="dir-mini">%s</ul></section>' % (plural(len(fe), 'casa', 'casas'), ''.join(mini(c, nivel) for c in fe)))
    if fi:
        out.append('<section class="dir-sec" id="fila"><div class="dir-sec-cab"><h2>Na fila: indicadas por vocês</h2><span>%s em apuração</span></div>'
                   '<p class="dir-sec-nota">%s</p><div class="dir-grade">%s</div></section>' % (plural(len(fi), 'casa', 'casas'), D['fila_nota'], ''.join(card(c, nivel) for c in fi)))
    return ''.join(out)

def grupos(cs, chave, titulo, link, nivel):
    ab = sorted([c for c in cs if c['status'] == 'aberta'], key=ORDEM_TAG)
    ordem = []
    for c in ab:
        k = chave(c)
        if k not in ordem: ordem.append(k)
    out = []
    for k in ordem:
        g = [c for c in ab if chave(c) == k]
        out.append('<section class="dir-sec"><div class="dir-sec-cab"><h2><a href="%s">%s</a></h2><span>%s</span></div><div class="dir-grade">%s</div></section>'
                   % (link(k, g[0]), e(titulo(k, g[0])), plural(len(g), 'casa', 'casas'), ''.join(card(c, nivel) for c in g)))
    return ''.join(out)

def tiles(itens):  # [(url, nome, sub, ativo)]
    return '<div class="dir-tiles">%s</div>' % ''.join(
        '<a class="dir-tile%s" href="%s"><b>%s</b><span>%s</span></a>' % ('' if at else ' vazio', u, e(n), e(s)) for u, n, s, at in itens)

def filtros(reg='', uf='', cid=''):
    # opções estáticas (funciona sem JS); o site.js navega para a URL ao escolher
    oreg = '<option value="/mapa">Todas as regiões</option>' + ''.join(
        '<option value="%s"%s>%s</option>' % (url_reg(r), ' selected' if r == reg else '', r) for r in REGS)
    ufs = [u for u in sorted(UFS, key=lambda u: UFS[u]) if not reg or UFREG[u] == reg]
    ouf = '<option value="%s">Todos os estados</option>' % (url_reg(reg) if reg else '/mapa') + ''.join(
        '<option value="%s"%s>%s%s</option>' % (url_uf(u), ' selected' if u == uf else '', UFS[u], '' if any(c['uf'] == u for c in CASAS) else ' · em breve') for u in ufs)
    if uf:
        cids = sorted({c['cidade'] for c in CASAS if c['uf'] == uf})
        ocid = '<option value="%s">Todas as cidades</option>' % url_uf(uf) + ''.join(
            '<option value="%s"%s>%s</option>' % (url_cid(uf, c), ' selected' if c == cid else '', e(c)) for c in cids)
        dis = '' if cids else ' disabled'
    else:
        ocid, dis = '<option value="">Escolha um estado</option>', ' disabled'
    return ('<form class="dir-filtros" id="filtros" action="/mapa" onsubmit="return false">'
            '<label class="dir-f"><span>Região</span><select data-mapa-nav>%s</select></label>'
            '<label class="dir-f"><span>Estado</span><select data-mapa-nav>%s</select></label>'
            '<label class="dir-f"><span>Cidade</span><select data-mapa-nav%s>%s</select></label>'
            '<label class="dir-f dir-busca"><span>Buscar</span><input type="search" placeholder="Nome da casa ou bairro" data-mapa-busca></label>'
            '</form><p class="dir-nada" hidden>Nenhuma casa com esse nome aqui. Tente outro filtro.</p>' % (oreg, ouf, dis, ocid))

def migalha(itens):
    return '<nav class="dir-migalha" aria-label="Você está em">%s</nav>' % ' <span>/</span> '.join(
        ('<a href="%s">%s</a>' % (u, e(n))) if u else '<b>%s</b>' % e(n) for u, n in itens)

def numeros(cs):
    ab = [c for c in cs if c['status'] == 'aberta']
    n = [plural(len(ab), 'casa aberta', 'casas abertas'), plural(len({(c['uf'], c['cidade']) for c in ab}), 'cidade', 'cidades')]
    fe = sum(c['status'] == 'fechou' for c in cs); fi = sum(c['status'] == 'fila' for c in cs)
    if fe: n.append(plural(fe, 'que fechou', 'que fecharam'))
    if fi: n.append('%d na fila' % fi)
    return '<ul class="dir-num">%s</ul>' % ''.join('<li>%s</li>' % x for x in n)

def nota_reg(r):
    if r not in D['regioes']: return ''
    g = D['regioes'][r]
    bt = ''.join('<a class="btn%s" href="%s" target="_blank" rel="noopener">%s</a> ' % (' escuro' if b['escuro'] else '', e(b['url']), e(b['txt'])) for b in g['botoes'])
    if not bt: return '<aside class="dir-nota"><h2>O rock no %s</h2><p>%s</p></aside>' % (r, g['nota'])  # edição ainda sem post no Instagram
    return '<aside class="dir-nota"><h2>A edição %s no Instagram</h2><p>%s</p><p class="dir-nota-bt">%s</p></aside>' % ('do ' + r if r != 'Centro-Oeste' else 'do Centro-Oeste', g['nota'], bt)

def edicao_uf(r, u):
    # nota e botões próprios do estado, em regioes.<região>.estados.<UF>; sem eles, valem os da região
    return D['regioes'].get(r, {}).get('estados', {}).get(u)

def nota_uf(r, u):
    g = edicao_uf(r, u)
    if not g: return nota_reg(r)
    bt = ''.join('<a class="btn%s" href="%s" target="_blank" rel="noopener">%s</a> ' % (' escuro' if b['escuro'] else '', e(b['url']), e(b['txt'])) for b in g['botoes'])
    return '<aside class="dir-nota"><h2>O rock %s</h2><p>%s</p>%s</aside>' % (em_uf(u), g['nota'], ('<p class="dir-nota-bt">%s</p>' % bt) if bt else '')

VAZIO = ('<div class="dir-vazio"><h2>%s ainda não entrou no mapa</h2><p>O Mapa do Rock sai por região no Instagram, uma parte por semana. '
         'Conhece uma casa de lá? Manda o nome, a cidade e o @ no Direct do <a href="https://www.instagram.com/underbrazil.com.br/" target="_blank" rel="noopener">@underbrazil.com.br</a>.</p>'
         '<a class="btn escuro" href="https://www.instagram.com/underbrazil.com.br/" target="_blank" rel="noopener">Indicar uma casa</a></div>')

FECHA = ('<section class="fechamento"><h2>Faltou alguma casa?</h2><p>Esse mapa é feito com a comunidade. Comente no post ou mande no Direct do '
         '<a href="https://www.instagram.com/underbrazil.com.br/" target="_blank" rel="noopener">@underbrazil.com.br</a> o nome da casa, a cidade e o @ dela. '
         'A próxima versão sai com as indicações de vocês.</p>'
         '<a class="btn escuro" href="https://www.instagram.com/underbrazil.com.br/" target="_blank" rel="noopener">Indicar uma casa</a></section>')

def pagina(arq, titulo, desc, h1, sobre, lede, corpo, migs, filt, cs, noindex=False, og='/assets/img/mapa-ne-estelita.jpg', extra_topo='', corpo_cls='pg-mapa'):
    h = '''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>%s</title>
<meta name="description" content="%s">%s
<meta property="og:title" content="%s">
<meta property="og:description" content="%s">
<meta property="og:image" content="%s">
<meta property="og:locale" content="pt_BR">
<link rel="icon" href="/favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site.css">
</head>
<body class="%s">
<!--TOPO-->
<header class="dir-topo"><div class="wrap">
%s
<h1 class="titulo">%s</h1>
<p class="dir-lede">%s</p>
%s
%s<p class="dir-atual">Atualizado em %s · Feito com a comunidade</p>
</div></header>
%s
<main class="wrap dir">
%s
%s
</main>
%s
<!--RODAPE-->
</body>
</html>
''' % (e(titulo), e(desc), '\n<meta name="robots" content="noindex">' if noindex else '', e(titulo.split(' · UnderBrazil')[0]), e(desc), og, corpo_cls,
       migalha(migs) if len(migs) > 1 else '<p class="dir-serie">Casas de rock pelo Brasil</p>', e(h1), lede, (numeros(cs) if cs else '') + extra_topo, '', ATUAL, ('<div class="dir-barra"><div class="wrap">%s</div></div>' % filt) if filt else '', sobre, corpo, FECHA)
    p = OUT/arq; p.parent.mkdir(parents=True, exist_ok=True); p.write_text(h)

def gerar():
    if OUT.exists(): shutil.rmtree(OUT)
    OUT.mkdir(parents=True)
    n = 1
    # raiz
    dest = [c for c in CASAS if c.get('foto')]
    dest.sort(key=lambda c: 0 if c['uf'] == 'SC' else 1)
    destq = ('<section class="dir-sec"><div class="dir-sec-cab"><h2>Em destaque</h2><span>casas com destaque nas edições do Instagram</span></div>'
             '<div class="dir-dest">%s</div></section>' % ''.join(
                 '<a href="%s"><figure><img src="%s" alt="%s" loading="lazy" decoding="async"%s></figure><b>%s</b><span>%s (%s)</span></a>'
                 % (url_casa(c), c['foto']['src'], e(c['foto']['alt']), (' style="object-position:%s"' % c['foto']['pos']) if c['foto'].get('pos') else '', e(c['nome']), e(c['cidade']), c['uf']) for c in dest))
    regt = tiles([(url_reg(r), r, (plural(sum(c['regiao'] == r and c['status'] == 'aberta' for c in CASAS), 'casa', 'casas') + ' · ' +
                   plural(len({c['uf'] for c in CASAS if c['regiao'] == r}), 'estado', 'estados')) if any(c['regiao'] == r for c in CASAS) else 'em breve',
                   any(c['regiao'] == r for c in CASAS)) for r in REGS])
    sobre = ('<section class="dir-sec dir-intro"><p>Bares, casas de show, coletivos e festivais que seguram o rock underground (punk, hardcore, metal e autoral). '
             'O mapa sai por região no Instagram, uma parte por semana, e cada edição entra aqui. Começamos pelo Nordeste; o Sul começou por Santa Catarina. '
             'As casas com a etiqueta "Destaque" são as escolhidas de cada edição do Mapa no Instagram. Antes de ir, confira a agenda no perfil da casa.</p></section>'
             '<section class="dir-sec"><div class="dir-sec-cab"><h2>Escolha a região</h2></div>%s</section>%s' % (regt, destq))
    corpo = grupos(CASAS, lambda c: c['uf'], lambda k, c: UFS[k], lambda k, c: url_uf(k), 'raiz') + blocos_status(CASAS, 'raiz')
    pagina('index.html', 'Mapa do Rock: as casas do rock underground no Brasil · UnderBrazil',
           'Diretório das casas de show, bares, coletivos e festivais que seguram o rock underground (punk, hardcore, metal e autoral) no Brasil. Filtre por região, estado e cidade.',
           'Mapa do Rock', sobre, 'As casas que mantêm viva a cena do rock underground no Brasil. Filtre por região, estado e cidade.', corpo,
           [(None, 'Mapa do Rock')], filtros(), CASAS)
    # regiões
    for r in REGS:
        cs = [c for c in CASAS if c['regiao'] == r]
        ufs = [u for u in sorted(UFS, key=lambda u: UFS[u]) if UFREG[u] == r]
        t = tiles([(url_uf(u), UFS[u], plural(sum(c['uf'] == u and c['status'] == 'aberta' for c in CASAS), 'casa', 'casas') if any(c['uf'] == u for c in CASAS) else 'em breve',
                    any(c['uf'] == u for c in CASAS)) for u in ufs])
        sobre = nota_reg(r) + '<section class="dir-sec"><div class="dir-sec-cab"><h2>Estados</h2></div>%s</section>' % t
        corpo = (grupos(cs, lambda c: c['uf'], lambda k, c: UFS[k], lambda k, c: url_uf(k), 'regiao') + blocos_status(cs, 'regiao')) if cs else VAZIO % ('O ' + r)
        pagina(slug(r) + '/index.html', 'Mapa do Rock · %s: casas de rock underground · UnderBrazil' % r,
               'As casas de show, bares e coletivos do rock underground (punk, hardcore, metal) no %s, estado por estado.' % r,
               r, sobre, 'As casas que mantêm o rock underground vivo no %s.' % r, corpo,
               [('/mapa', 'Mapa do Rock'), (None, r)], filtros(r), cs, noindex=not cs); n += 1
    # estados e cidades
    for u in UFS:
        cs = [c for c in CASAS if c['uf'] == u]; r = UFREG[u]; nome = UFS[u]
        cids = sorted({c['cidade'] for c in cs}, key=lambda c: (-sum(x['cidade'] == c and x['status'] == 'aberta' for x in cs), c))
        t = tiles([(url_cid(u, c), c, plural(sum(x['cidade'] == c and x['status'] == 'aberta' for x in cs), 'casa', 'casas') if any(x['cidade'] == c and x['status'] == 'aberta' for x in cs)
                    else ('na fila' if any(x['cidade'] == c and x['status'] == 'fila' for x in cs) else 'memória'), True) for c in cids])
        sobre = nota_uf(r, u) + (('<section class="dir-sec"><div class="dir-sec-cab"><h2>Cidades</h2></div>%s</section>' % t) if cids else '')
        corpo = (grupos(cs, lambda c: c['cidade'], lambda k, c: k, lambda k, c: url_cid(u, k), 'estado') + blocos_status(cs, 'estado')) if cs else VAZIO % nome
        img = next((c['foto']['src'] for c in cs if c.get('foto')), '/assets/img/mapa-ne-estelita.jpg')
        pagina(slug(nome) + '/index.html', 'Mapa do Rock · %s: casas de rock underground · UnderBrazil' % nome,
               'Onde tem rock underground %s: casas de show, bares, coletivos e festivais de punk, hardcore e metal, cidade por cidade.' % em_uf(u),
               nome, sobre, 'As casas que mantêm o rock underground vivo %s (%s).' % (em_uf(u), u), corpo,
               [('/mapa', 'Mapa do Rock'), (url_reg(r), r), (None, nome)], filtros(r, u), cs, noindex=not cs, og=img); n += 1
        for cid in cids:
            cc = [c for c in cs if c['cidade'] == cid]
            corpo = grupos(cc, lambda c: c['cidade'], lambda k, c: 'Casas abertas', lambda k, c: url_cid(u, k), 'cidade') + blocos_status(cc, 'cidade')
            img = next((c['foto']['src'] for c in cc if c.get('foto')), '/assets/img/mapa-ne-estelita.jpg')
            pagina('%s/%s/index.html' % (slug(nome), slug(cid)), 'Mapa do Rock · %s (%s): casas de rock underground · UnderBrazil' % (cid, u),
                   'Onde tem rock underground em %s (%s): casas de show, bares e coletivos de punk, hardcore e metal.' % (cid, u),
                   cid, '', 'As casas de rock underground de %s, %s.' % (cid, nome), corpo,
                   [('/mapa', 'Mapa do Rock'), (url_reg(r), r), (url_uf(u), nome), (None, cid)], filtros(r, u, cid), cc, og=img); n += 1
            for c in cc:
                casa(c, cc, cs); n += 1
    return n

def casa(c, cc, cs):
    u, r, nome = c['uf'], c['regiao'], UFS[c['uf']]
    onde = c['local'].split(' · ', 1)
    end = onde[1] if len(onde) > 1 else ''
    st = {'aberta': 'Aberta', 'fechou': 'Fechou', 'fila': 'Na fila (em apuração)'}[c['status']]
    st = c.get('pilula') or st
    texto = ''.join('<p>%s</p>' % t for t in c['texto'])
    extra = ''.join('<p class="casa-extra">%s</p>' % x for x in c['extra'])
    fonte = ('<p class="casa-fonte"><b>Fontes</b> %s</p>' % c['fonte']) if c.get('fonte') else ''
    gmaps = 'https://www.google.com/maps/search/?api=1&query=' + H.escape('%s, %s, %s' % (c['nome'], end or c['cidade'], u)).replace(' ', '+')
    linhas = [('Endereço', e(end) if end else 'Não divulgado'), ('Cidade', '<a href="%s">%s</a>, <a href="%s">%s</a>' % (url_cid(u, c['cidade']), e(c['cidade']), url_uf(u), u)), ('Situação', st)]
    if c['tag']: linhas.append(('No Mapa', 'Destaque da edição' + (' (%s)' % e(c['tag']) if c['tag'].startswith('Top') else '')))
    info = ''.join('<div><dt>%s</dt><dd>%s</dd></div>' % x for x in linhas)
    bts = ''
    if c.get('instagram'): bts += '<a class="btn escuro" href="%s" target="_blank" rel="noopener">%s no Instagram</a>' % (e(c['instagram']['url']), e(c['instagram']['handle']))
    if c['status'] != 'fechou' and end: bts += '<a class="btn" href="%s" target="_blank" rel="noopener">Ver no mapa</a>' % gmaps
    ed = edicao_uf(r, u) or D['regioes'].get(r)
    edicao = ''.join('<a class="casa-ed" href="%s" target="_blank" rel="noopener">%s <span aria-hidden="true">→</span></a>' % (e(b['url']), e(b['txt'])) for b in ed['botoes']) if ed else ''
    aside = ('<aside class="casa-info"><div class="rc-top">%s<span class="rc-meta">%s, %s</span></div><dl>%s</dl><div class="casa-bts">%s</div>'
             '<p class="casa-aviso">Antes de ir, confira a agenda no perfil da casa.</p>%s</aside>'
             % (pilula(c), e(c['cidade']), u, info, bts, ('<div class="casa-eds"><b>A edição no Instagram</b>' + edicao + '</div>') if edicao else ''))
    viz = [x for x in cc if x is not c and x['status'] == 'aberta'] or [x for x in cs if x is not c and x['status'] == 'aberta']
    viz = sorted(viz, key=ORDEM_TAG)[:3]
    mais = ('<section class="dir-sec"><div class="dir-sec-cab"><h2>Mais casas %s</h2><a class="link" href="%s">Ver todas</a></div><div class="dir-grade">%s</div></section>'
            % (('em ' + e(c['cidade'])) if any(x['cidade'] == c['cidade'] for x in viz) else ('em ' + nome), url_cid(u, c['cidade']) if any(x['cidade'] == c['cidade'] for x in viz) else url_uf(u),
               ''.join(card(x, 'cidade') for x in viz))) if viz else ''
    corpo = ('<div class="casa-grade"><article class="casa-art">%s<div class="casa-txt">%s%s%s</div></article>%s</div>%s'
             % (foto_tag(c, 'casa-foto', False), texto, extra, fonte, aside, mais))
    desc = (c['texto'][0] if c['texto'] else '%s, casa de rock em %s (%s).' % (c['nome'], c['cidade'], u))
    desc = re.sub('<[^>]+>', '', desc)[:155]
    pagina('%s/%s/%s.html' % (slug(nome), slug(c['cidade']), c['id']), '%s · %s (%s) · Mapa do Rock · UnderBrazil' % (c['nome'], c['cidade'], u),
           desc, c['nome'], '', e(end + (' · ' if end else '') + '%s, %s' % (c['cidade'], nome)), corpo,
           [('/mapa', 'Mapa do Rock'), (url_reg(r), r), (url_uf(u), nome), (url_cid(u, c['cidade']), c['cidade']), (None, c['nome'])],
           '', None, noindex=c['status'] == 'fila', og=c['foto']['src'] if c.get('foto') else '/assets/img/mapa-ne-estelita.jpg', corpo_cls='pg-mapa pg-casa')

if __name__ == '__main__':
    print('mapa: %d páginas' % gerar())
