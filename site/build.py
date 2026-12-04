#!/usr/bin/env python3
"""Monta o site: injeta topo e rodapé (src/partials) em cada página de src/ e grava em public/.
Uso: python3 build.py"""
import pathlib
R = pathlib.Path(__file__).parent
topo = (R/'src/partials/topo.html').read_text()
rodape = (R/'src/partials/rodape.html').read_text()
for f in (R/'src').rglob('*.html'):
    if 'partials' in f.parts: continue
    rel = f.relative_to(R/'src')
    out = R/'public'/rel
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(f.read_text().replace('<!--TOPO-->', topo).replace('<!--RODAPE-->', rodape))
    print('ok', out.relative_to(R))
