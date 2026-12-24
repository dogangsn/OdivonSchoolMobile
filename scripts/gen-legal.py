#!/usr/bin/env python3
"""Web'deki yasal metin şablonunu (legal-page.html) mobil için bloklara çevirir.

Kullanım: python3 scripts/gen-legal.py ../OdivonSchool/src/app/features/legal/legal-page.html
Çıktı: src/features/legal/content.ts. {{ email }} gibi alanlar çalışırken LEGAL'den doldurulur.
Çerez tercih düğmeleri ve @if blokları uygulamada ayrıca ele alındığı için atlanır.
"""
import json, re, sys
from html.parser import HTMLParser

src = open(sys.argv[1], encoding='utf-8').read()
# {{ alan }} → ⟦alan⟧: süslü parantez sayımını bozmasın.
src = re.sub(r'\{\{\s*([\w.]+)\s*\}\}', r'⟦\1⟧', src)


def block_after(s, i):
    """s[i] '{' ise eşleşen '}' konumunu döner."""
    depth = 0
    for j in range(i, len(s)):
        if s[j] == '{':
            depth += 1
        elif s[j] == '}':
            depth -= 1
            if depth == 0:
                return j
    raise ValueError('kapanmayan blok')


def strip_ifs(s):
    while True:
        m = re.search(r'@(if|switch) \([^)]*\) \{', s)
        if not m:
            return s
        end = block_after(s, m.end() - 1)
        s = s[: m.start()] + s[end + 1 :]


docs = {}
for m in re.finditer(r"@case \('([a-z-]+)'\) \{", src):
    if m.group(1) not in ('kvkk', 'gizlilik', 'cerez', 'hesap-silme'):
        continue
    end = block_after(src, m.end() - 1)
    body = src[m.end() : end]
    body = re.sub(r'<h2>Tercihinizi değiştirin</h2>.*?<p class="muted">', '<p>', body, flags=re.S)
    body = body.replace('Tarayıcı ayarlarından da çerezleri', 'Web sitesinde tarayıcı ayarlarından çerezleri')
    docs[m.group(1)] = strip_ifs(body)


class P(HTMLParser):
    def __init__(self):
        super().__init__()
        self.blocks, self.cur, self.inl, self.bold, self.link = [], None, None, 0, None
        self.list, self.row, self.table = None, None, None

    def flush_text(self, t):
        t = re.sub(r'⟦(\w+)⟧', r'{\1}', t)
        t = re.sub(r'\s+', ' ', t)
        if not t.strip(' ') or self.inl is None:
            return
        part = {'text': t}
        if self.bold:
            part['b'] = True
        if self.link:
            part['to'] = self.link
        self.inl.append(part)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ('p', 'h2', 'li', 'dt', 'dd', 'td', 'th'):
            self.inl = []
        if tag in ('ul', 'ol'):
            self.list = {'t': tag, 'items': []}
        elif tag == 'dl':
            self.list = {'t': 'dl', 'rows': []}
        elif tag == 'table':
            self.table = {'t': 'table', 'rows': []}
        elif tag == 'tr':
            self.row = []
        elif tag in ('strong', 'b'):
            self.bold += 1
        elif tag == 'a':
            self.link = a.get('routerlink') or a.get('href')
        elif tag == 'tbody' and self.table is not None:
            pass

    def handle_endtag(self, tag):
        trim = lambda l: [x for x in l if x['text'].strip()] if l else []
        if tag in ('p', 'h2') and self.inl is not None:
            parts = self.inl
            if parts:
                parts[0]['text'] = parts[0]['text'].lstrip()
                parts[-1]['text'] = parts[-1]['text'].rstrip()
                self.blocks.append({'t': tag, 'parts': parts})
            self.inl = None
        elif tag == 'li':
            parts = self.inl or []
            if parts:
                parts[0]['text'] = parts[0]['text'].lstrip()
                parts[-1]['text'] = parts[-1]['text'].rstrip()
            self.list['items'].append(parts)
            self.inl = None
        elif tag in ('dt', 'dd'):
            txt = ''.join(x['text'] for x in self.inl or []).strip()
            if tag == 'dt':
                self.list['rows'].append([txt, ''])
            else:
                self.list['rows'][-1][1] = txt
            self.inl = None
        elif tag in ('td', 'th'):
            self.row.append(''.join(x['text'] for x in self.inl or []).strip())
            self.inl = None
        elif tag == 'tr':
            if self.row and not any('⟦' in c for c in self.row):
                self.table['rows'].append(self.row)
            self.row = None
        elif tag in ('ul', 'ol', 'dl'):
            self.blocks.append(self.list)
            self.list = None
        elif tag == 'table':
            rows = self.table['rows']
            # @for ile dolan tablolar: categories / processors
            header = rows[0] if rows else []
            if header and header[0] == 'Veri kategorisi':
                self.blocks.append({'t': 'categories'})
            elif header and header[0] == 'Hizmet sağlayıcı':
                self.blocks.append({'t': 'processors'})
            else:
                self.blocks.append(self.table)
            self.table = None
        elif tag in ('strong', 'b'):
            self.bold -= 1
        elif tag == 'a':
            self.link = None

    def handle_data(self, d):
        if re.search(r'@for|@if|^\s*\}\s*$', d):
            d = re.sub(r'@for \([^)]*\) \{|\}', '', d)
        self.flush_text(d)


out = {}
for k, body in docs.items():
    body = re.sub(r'@for \([^)]*\) \{(.*?)\}\s*', r'\1', body, flags=re.S)
    p = P()
    p.feed(body)
    out[k] = p.blocks

ts = (
    '// Bu dosya scripts/gen-legal.py ile web legal-page.html şablonundan üretilir; elle düzenlemeyin.\n'
    "import type { LegalBlock } from './types';\n\n"
    'export const LEGAL_CONTENT: Record<string, LegalBlock[]> = '
    + json.dumps(out, ensure_ascii=False, indent=2)
    + ';\n'
)
open('src/features/legal/content.ts', 'w', encoding='utf-8').write(ts)
print({k: len(v) for k, v in out.items()})
