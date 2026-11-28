#!/usr/bin/env python3
"""Generates the translated documents and the issue forms from docs/i18n/strings/<lang>.json.

    python3 scripts/build-docs.py           write the files
    python3 scripts/build-docs.py --check   fail if a file on disk differs (used by scripts/check.sh)

Hand-written sources: README.md, CONTRIBUTING.md, SECURITY.md, CODE_OF_CONDUCT.md (English) and
.github/ISSUE_TEMPLATE/03-translation.yml. Everything this script writes is listed by outputs() below:
  docs/i18n/<lang>/README.md, CONTRIBUTING.md, SECURITY.md, CODE_OF_CONDUCT.md
  .github/ISSUE_TEMPLATE/01-bug_report.yml, 02-feature_request.yml          (English, from strings/en.json)
  .github/ISSUE_TEMPLATE/<nn>-bug_report.<lang>.yml, <nn>-feature_request.<lang>.yml
en.json is the reference for translators; every other file must have the same keys.
"""
import json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
STRINGS = ROOT / 'docs/i18n/strings'
# code, name in its own language, path of that language on swappass.xiu.kr
LANGS = [('ko', '한국어', ''), ('ja', '日本語', 'ja/'), ('zh-CN', '简体中文', 'zh-hans/'), ('zh-TW', '繁體中文', 'zh-hant/'),
         ('de', 'Deutsch', 'de/'), ('fr', 'Français', 'fr/'), ('es', 'Español', 'es/'), ('pt-BR', 'Português (Brasil)', 'pt-br/')]
REPO = 'https://github.com/XIUSoftKR/SwapPass'
q = lambda s: json.dumps(s, ensure_ascii=False)   # a JSON string is also a YAML double-quoted scalar


def shape(x):
    """The key structure of a strings file, to compare translations with en.json."""
    if isinstance(x, dict): return {k: shape(v) for k, v in x.items() if k not in ('_note', 'readme')}
    if isinstance(x, list): return [shape(v) for v in x]
    return None


def switcher(doc, cur):
    """Links to the same document in every language. English lives at the repository root."""
    parts = ['[English](../../../%s)' % doc]
    parts += ['**%s**' % name if code == cur else '[%s](../%s/%s)' % (name, code, doc) for code, name, _ in LANGS]
    return ' · '.join(parts)


def block(text, indent):
    return '\n'.join(' ' * indent + line for line in text.split('\n'))


def bug_form(s, name, lang=None):
    o = [f'name: {q(name)}', f'description: {q(s["description"])}', 'title: "[Bug] "', 'labels: ["bug"]', 'body:',
         '  - type: markdown', '    attributes:', '      value: |', block(s['intro'], 8),
         '  - type: textarea', '    id: what', '    attributes:', f'      label: {q(s["what_label"])}', f'      description: {q(s["what_desc"])}',
         f'      placeholder: {q(s["what_placeholder"])}', '    validations:', '      required: true',
         '  - type: textarea', '    id: steps', '    attributes:', f'      label: {q(s["steps_label"])}', '      placeholder: |', block(s['steps_placeholder'], 8),
         '    validations:', '      required: true',
         '  - type: dropdown', '    id: area', '    attributes:', f'      label: {q(s["area_label"])}', '      options:']
    o += [f'        - {q(x)}' for x in s['area_options']]
    o += ['    validations:', '      required: true',
          '  - type: input', '    id: version', '    attributes:', f'      label: {q(s["version_label"])}', f'      description: {q(s["version_desc"])}',
          '      placeholder: "1.0.0"', '    validations:', '      required: true',
          '  - type: dropdown', '    id: source', '    attributes:', f'      label: {q(s["source_label"])}', '      options:']
    o += [f'        - {q(x)}' for x in s['source_options']]
    o += ['    validations:', '      required: true',
          '  - type: input', '    id: browser', '    attributes:', f'      label: {q(s["browser_label"])}', f'      placeholder: {q(s["browser_placeholder"])}',
          '    validations:', '      required: true',
          '  - type: input', '    id: language', '    attributes:', f'      label: {q(s["language_label"])}', f'      placeholder: {q(s["language_placeholder"])}',
          '  - type: textarea', '    id: errors', '    attributes:', f'      label: {q(s["errors_label"])}', f'      description: {q(s["errors_desc"])}', '      render: text',
          '  - type: checkboxes', '    id: checks', '    attributes:', f'      label: {q(s["checks_label"])}', '      options:',
          f'        - label: {q(s["check_duplicate"])}', '          required: true', f'        - label: {q(s["check_secrets"])}', '          required: true', '']
    return '\n'.join(o)


def feature_form(s, name):
    o = [f'name: {q(name)}', f'description: {q(s["description"])}', 'title: "[Feature] "', 'labels: ["enhancement"]', 'body:',
         '  - type: markdown', '    attributes:', '      value: |', block(s['intro'], 8),
         '  - type: textarea', '    id: problem', '    attributes:', f'      label: {q(s["problem_label"])}', f'      description: {q(s["problem_desc"])}',
         '    validations:', '      required: true',
         '  - type: textarea', '    id: idea', '    attributes:', f'      label: {q(s["idea_label"])}', f'      description: {q(s["idea_desc"])}',
         '    validations:', '      required: true',
         '  - type: textarea', '    id: alternatives', '    attributes:', f'      label: {q(s["alternatives_label"])}',
         '  - type: checkboxes', '    id: scope', '    attributes:', f'      label: {q(s["scope_label"])}', '      options:',
         f'        - label: {q(s["scope_permission"])}', f'        - label: {q(s["scope_self"])}', '']
    return '\n'.join(o)


def head(doc, code, d, title):
    return [f'# {title}', '', switcher(doc, code), '', '> ' + d['english_is_source'].format(en=f'../../../{doc}'), '']


def security(code, d):
    s = d['security']
    o = head('SECURITY.md', code, d, s['title']) + [s['intro'], '', f'## {s["report_h"]}', '', s['report_no_issue'], '',
        f'- {s["report_email"]}', f'- {s["report_github"]}', '', s['report_include'], '', s['report_reply'], '',
        f'## {s["supported_h"]}', '', s['supported_p'], '', f'## {s["design_h"]}', '']
    return '\n'.join(o + [f'- {x}' for x in s['design']] + [''])


def conduct(code, d):
    s = d['conduct']
    o = head('CODE_OF_CONDUCT.md', code, d, s['title']) + [s['follows'], '', s['in_short'], '']
    return '\n'.join(o + [f'- {x}' for x in s['items']] + ['', f'## {s["report_h"]}', '', s['report_p'], ''])


def contributing(code, d):
    s = d['contributing']
    o = head('CONTRIBUTING.md', code, d, s['title']) + [s['intro'], '', f'## {s["before_h"]}', '']
    o += [f'- {x}' for x in s['before']] + ['', f'## {s["fits_h"]}', '', s['fits_p'], ''] + [f'- {x}' for x in s['fits']]
    o += ['', s['out_p'], ''] + [f'- {x}' for x in s['out']] + ['', f'## {s["setup_h"]}', '', s['setup_p'], '']
    o += [f'{i}. {x}' for i, x in enumerate(s['setup'], 1)] + ['', f'## {s["change_h"]}', ''] + [f'- {x}' for x in s['change']]
    o += ['', f'## {s["commit_h"]}', '', s['commit_p'], '', f'## {s["pr_h"]}', ''] + [f'- {x}' for x in s['pr']]
    return '\n'.join(o + ['', f'## {s["license_h"]}', '', s['license_p'], ''])


def readme(code, site, d):
    r = d['readme']; site = f'https://swappass.xiu.kr/{site}'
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
    en = json.loads((STRINGS / 'en.json').read_text(encoding='utf-8'))
    out = {'.github/ISSUE_TEMPLATE/01-bug_report.yml': bug_form(en['issue']['bug'], en['issue']['bug']['name']),
           '.github/ISSUE_TEMPLATE/02-feature_request.yml': feature_form(en['issue']['feature'], en['issue']['feature']['name'])}
    for n, (code, name, site) in enumerate(LANGS, 1):
        d = json.loads((STRINGS / f'{code}.json').read_text(encoding='utf-8'))
        if shape(d) != shape(en): sys.exit(f'docs/i18n/strings/{code}.json: keys or list lengths differ from en.json')
        bug, feat = d['issue']['bug'], d['issue']['feature']
        out[f'.github/ISSUE_TEMPLATE/{n}0-bug_report.{code}.yml'] = bug_form(bug, f'{bug["name"]} ({name})')
        out[f'.github/ISSUE_TEMPLATE/{n}1-feature_request.{code}.yml'] = feature_form(feat, f'{feat["name"]} ({name})')
        base = f'docs/i18n/{code}/'
        out[base + 'README.md'] = readme(code, site, d)
        out[base + 'CONTRIBUTING.md'] = contributing(code, d['docs'])
        out[base + 'SECURITY.md'] = security(code, d['docs'])
        out[base + 'CODE_OF_CONDUCT.md'] = conduct(code, d['docs'])
    return out


if __name__ == '__main__':
    files, check = outputs(), '--check' in sys.argv
    stale = [p for p, text in files.items() if not (ROOT / p).exists() or (ROOT / p).read_text(encoding='utf-8') != text]
    if check:
        if stale: sys.exit('out of date, run python3 scripts/build-docs.py:\n  ' + '\n  '.join(stale))
        print(f'{len(files)} generated documents (up to date)')
    else:
        for p, text in files.items():
            (ROOT / p).parent.mkdir(parents=True, exist_ok=True)
            (ROOT / p).write_text(text, encoding='utf-8')
        print(f'{len(files)} generated documents ({len(stale)} changed)')
