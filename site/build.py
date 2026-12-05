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
