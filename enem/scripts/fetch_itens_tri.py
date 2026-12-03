#!/usr/bin/env python3
"""Extrai ITENS_PROVA_<ano>.csv (parâmetros TRI oficiais de cada item) de dentro do
zip dos microdados do ENEM no site do INEP, usando requisições HTTP Range
(baixa só o pedaço necessário, não o zip inteiro de ~600 MB).

Uso: python3 fetch_itens_tri.py <ano> <pasta_saida> [cacert.pem]
"""
import io, os, ssl, sys, urllib.request, zipfile

class HttpRangeFile(io.RawIOBase):
    def __init__(self, url, ctx):
        self.url, self.ctx, self.pos = url, ctx, 0
        req = urllib.request.Request(url, method="HEAD")
        with urllib.request.urlopen(req, context=ctx, timeout=60) as r:
            self.size = int(r.headers["Content-Length"])
    def seekable(self): return True
    def readable(self): return True
    def tell(self): return self.pos
    def seek(self, off, whence=0):
        self.pos = off if whence == 0 else self.pos + off if whence == 1 else self.size + off
        return self.pos
    def read(self, n=-1):
        if n is None or n < 0: n = self.size - self.pos
        if n == 0 or self.pos >= self.size: return b""
        end = min(self.size, self.pos + n) - 1
        req = urllib.request.Request(self.url, headers={"Range": f"bytes={self.pos}-{end}"})
        for tent in range(4):
            try:
                with urllib.request.urlopen(req, context=self.ctx, timeout=120) as r:
                    data = r.read()
                break
            except Exception:
                if tent == 3: raise
        self.pos += len(data)
        return data
    def readinto(self, b):
        d = self.read(len(b)); b[:len(d)] = d; return len(d)

def main(ano, out, cafile=None):
    ctx = ssl.create_default_context(cafile=cafile) if cafile else ssl.create_default_context()
    url = f"https://download.inep.gov.br/microdados/microdados_enem_{ano}.zip"
    f = io.BufferedReader(HttpRangeFile(url, ctx), buffer_size=1 << 20)
    z = zipfile.ZipFile(f)
    alvo = [n for n in z.namelist() if "ITENS_PROVA" in n.upper() and n.lower().endswith(".csv")]
    if not alvo:
        print("não achei ITENS_PROVA em", ano, [n for n in z.namelist() if n.lower().endswith(".csv")]); return
    os.makedirs(out, exist_ok=True)
    dest = os.path.join(out, f"ITENS_PROVA_{ano}.csv")
    with z.open(alvo[0]) as src, open(dest, "wb") as dst:
        dst.write(src.read())
    print(ano, alvo[0], os.path.getsize(dest), "bytes")

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None)
