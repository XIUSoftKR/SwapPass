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
# The project was discontinued: this notice opens every translated README.
DISCONTINUED = {'ko': '**SwapPass는 개발을 마쳤습니다(2026년 12월).** Game Pass 연결을 옮기려면 원래 Riot 계정에서 Xbox 연결을 해제해야 하는데, 그러면 Riot이 그 계정을 브라우저·Riot 클라이언트·다른 앱 등 모든 곳에서 로그아웃시킵니다. Riot 밖에서는 막을 수 없어, 로그아웃 없이 옮긴다는 약속을 지킬 수 없게 되었습니다. Chrome 웹 스토어에서 내렸고, 이미 설치한 사본은 계속 쓸 수 있습니다. 코드는 읽기 전용으로 남겨 둡니다.', 'ja': '**SwapPass の開発は終了しました（2026年12月）。** Game Pass の連携を移すには元の Riot アカウントで Xbox の連携を解除する必要があり、その際 Riot はそのアカウントをブラウザ・Riot クライアント・他のアプリなどすべての場所でログアウトさせます。Riot の外からは防げないため、ログアウトせずに移すという約束を守れなくなりました。Chrome ウェブストアからは取り下げました。インストール済みのものは引き続き使えます。コードは読み取り専用で残します。', 'zh-CN': '**SwapPass 已停止开发（2026 年 12 月）。** 转移 Game Pass 关联需要在原 Riot 账号上解除 Xbox 关联，而 Riot 随后会让该账号在浏览器、Riot 客户端和其他应用等所有地方退出登录。这无法从 Riot 之外避免，因此无法再兑现“无需退出登录即可转移”的承诺。已从 Chrome 应用商店下架，已安装的副本仍可继续使用。代码以只读方式保留。', 'zh-TW': '**SwapPass 已停止開發（2026 年 12 月）。** 轉移 Game Pass 連結需要在原 Riot 帳號上解除 Xbox 連結，而 Riot 隨後會讓該帳號在瀏覽器、Riot 用戶端和其他應用程式等所有地方登出。這無法從 Riot 之外避免，因此無法再兌現「不必登出即可轉移」的承諾。已從 Chrome 線上應用程式商店下架，已安裝的副本仍可繼續使用。程式碼以唯讀方式保留。', 'de': '**SwapPass wird nicht mehr weiterentwickelt (Dezember 2026).** Um die Game-Pass-Verknüpfung zu verschieben, muss Xbox beim alten Riot-Konto gelöst werden, und Riot meldet dieses Konto dann überall ab: in Browsern, im Riot Client und in anderen Apps. Das lässt sich von außerhalb von Riot nicht verhindern, daher kann die Erweiterung ihr Versprechen, ohne Abmeldung zu verschieben, nicht halten. Sie wurde aus dem Chrome Web Store genommen; bereits installierte Kopien funktionieren weiter. Der Code bleibt hier, schreibgeschützt.', 'fr': '**SwapPass n’est plus développé (décembre 2026).** Pour déplacer le lien Game Pass, il faut délier Xbox de l’ancien compte Riot, et Riot déconnecte alors ce compte partout : navigateurs, client Riot et autres applications. On ne peut pas l’éviter de l’extérieur de Riot, l’extension ne peut donc plus tenir sa promesse de déplacer le lien sans déconnexion. Elle a été retirée du Chrome Web Store ; les copies déjà installées continuent de fonctionner. Le code reste ici, en lecture seule.', 'es': '**SwapPass ya no se desarrolla (diciembre de 2026).** Para mover el vínculo de Game Pass hay que desvincular Xbox de la cuenta de Riot anterior, y Riot cierra entonces la sesión de esa cuenta en todas partes: navegadores, el cliente de Riot y otras apps. Eso no se puede evitar desde fuera de Riot, así que la extensión ya no puede cumplir su promesa de moverlo sin cerrar sesión. Se retiró de Chrome Web Store; las copias ya instaladas siguen funcionando. El código queda aquí, de solo lectura.', 'pt-BR': '**O SwapPass não é mais desenvolvido (dezembro de 2026).** Para mover o vínculo do Game Pass é preciso desvincular o Xbox da conta Riot antiga, e a Riot então desconecta essa conta em todo lugar: navegadores, Riot Client e outros apps. Isso não pode ser evitado de fora da Riot, então a extensão não consegue mais cumprir a promessa de mover sem sair da conta. Ela foi retirada da Chrome Web Store; cópias já instaladas continuam funcionando. O código fica aqui, somente leitura.'}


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
         f'<img src="../../images/hero.png" width="820" alt="{r["hero_alt"]}">', '', '</div>', '', '> [!CAUTION]', f'> {DISCONTINUED[code]}', '',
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
