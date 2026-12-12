#!/usr/bin/env python3
"""Generates the translated READMEs, docs/i18n/<lang>/README.md, from docs/i18n/strings/<lang>.json.

    python3 scripts/build-docs.py           write the files
    python3 scripts/build-docs.py --check   fail if a file on disk differs (used by scripts/check.sh)

README.md at the repository root (English) is hand-written and is the source. The other documents and the issue
forms exist in English only.
"""
import json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
STRINGS = ROOT / 'docs/i18n/strings'
# code, name in its own language, path of that language on swappass.xiu.kr
LANGS = [('ko', '한국어', ''), ('ja', '日本語', 'ja/'), ('zh-CN', '简体中文', 'zh-hans/'), ('zh-TW', '繁體中文', 'zh-hant/'),
         ('de', 'Deutsch', 'de/'), ('fr', 'Français', 'fr/'), ('es', 'Español', 'es/'), ('pt-BR', 'Português (Brasil)', 'pt-br/')]
REPO = 'https://github.com/XIUSoftKR/SwapPass'


def switcher(doc, cur):
    """Links to the same document in every language. English lives at the repository root."""
    parts = ['[English](../../../%s)' % doc]
    parts += ['**%s**' % name if code == cur else '[%s](../%s/%s)' % (name, code, doc) for code, name, _ in LANGS]
    return ' · '.join(parts)


def readme(code, site, d):
    r = d; site = f'https://swappass.xiu.kr/{site}'
    sep = {'ko': ': ', 'ja': '：', 'zh-CN': '：', 'zh-TW': '：'}
    o = ['<div align="center">', '', '<img src="../../../extension/icons/icon128.png" width="96" height="96" alt="SwapPass">', '', '# SwapPass', '',
         f'**{r["tag"]}**', '', r['lead'], '', switcher('README.md', code), '',
         f'[{r["links"][0]}]({site}) · [{r["links"][1]}]({site}privacy/) · [{r["links"][2]}]({REPO}/issues/new/choose)', '',
         f'<img src="../../images/hero.png" width="820" alt="{r["hero_alt"]}">', '', '</div>', '',
         '> [!NOTE]', f'> {r["note"]}', '', f'## {r["why_h"]}', '', r['why_p'], '']
    o += [f'{i}. {x}' for i, x in enumerate(r['steps'], 1)] + ['', r['why_end'], '', f'## {r["feat_h"]}', '']
    o += [f'- **{a}**{sep[code]}{b}' if code in sep else f'- **{a}.** {b}' for a, b in r['feats']]
    o += ['', f'## {r["inst_h"]}', '', f'### {r["store_h"]}', '', r['store_p'], '', f'### {r["src_h"]}', '']
    o += [f'{i}. {x}' for i, x in enumerate(r['src'], 1)] + ['', r['src_note'], '', f'## {r["priv_h"]}', '']
    o += [f'- {x}' for x in r['priv']] + ['', r['policy'].format(site=site), '', f'## {r["more_h"]}', '', r['more'], '', f'## {r["lic_h"]}', '', r['lic'], '',
          '<div align="center">', f'<sub>{r["made"]} <a href="https://xiu.kr/{site.split("swappass.xiu.kr/")[1]}">XIUSoft</a></sub>', '</div>', '']
    return '\n'.join(o)


def outputs():
    out = {}
    for code, name, site in LANGS:
        out[f'docs/i18n/{code}/README.md'] = readme(code, site, json.loads((STRINGS / f'{code}.json').read_text(encoding='utf-8')))
    return out


if __name__ == '__main__':
    files, check = outputs(), '--check' in sys.argv
    stale = [p for p, text in files.items() if not (ROOT / p).exists() or (ROOT / p).read_text(encoding='utf-8') != text]
    if check:
        if stale: sys.exit('out of date, run python3 scripts/build-docs.py:\n  ' + '\n  '.join(stale))
        print(f'{len(files)} translated READMEs (up to date)')
    else:
        for p, text in files.items():
            (ROOT / p).parent.mkdir(parents=True, exist_ok=True)
            (ROOT / p).write_text(text, encoding='utf-8')
        print(f'{len(files)} translated READMEs ({len(stale)} changed)')
