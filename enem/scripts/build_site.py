#!/usr/bin/env python3
"""Gera enem/app.html (página completa, com <!doctype>) a partir de enem/index.html,
para hospedar no GitHub Pages ou abrir com um servidor local:
  cd enem && python3 -m http.server 8000  ->  http://localhost:8000/app.html
"""
import os
here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
body = open(os.path.join(here, "index.html"), encoding="utf-8").read()
head = ('<!doctype html>\n<html lang="pt-BR">\n<head>\n<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
        '<meta name="apple-mobile-web-app-capable" content="yes">\n'
        '<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}'
        'body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>\n</head>\n<body>\n')
open(os.path.join(here, "app.html"), "w", encoding="utf-8").write(head + body + "\n</body>\n</html>\n")
print("ok: app.html")
