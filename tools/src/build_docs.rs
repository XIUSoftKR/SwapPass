//! `tools build-docs`: writes the translated READMEs, docs/i18n/<lang>/README.md, from
//! docs/i18n/strings/<lang>.json.
//!
//! README.md at the repository root (English) is hand-written and is the source. The other documents and the issue
//! forms exist in English only.

use crate::{Exit, Generated};
use serde_json::Value;
use std::path::Path;

/// Code, name in its own language, path of that language on swappass.xiu.kr.
const LANGS: [(&str, &str, &str); 8] = [
    ("ko", "한국어", ""),
    ("ja", "日本語", "ja/"),
    ("zh-CN", "简体中文", "zh-hans/"),
    ("zh-TW", "繁體中文", "zh-hant/"),
    ("de", "Deutsch", "de/"),
    ("fr", "Français", "fr/"),
    ("es", "Español", "es/"),
    ("pt-BR", "Português (Brasil)", "pt-br/"),
];
const REPO: &str = "https://github.com/XIUSoftKR/SwapPass";

/// Links to the same document in every language. English lives at the repository root.
fn switcher(doc: &str, current: &str) -> String {
    let mut parts = vec![format!("[English](../../../{doc})")];
    parts.extend(LANGS.iter().map(|(code, name, _)| match *code == current {
        true => format!("**{name}**"),
        false => format!("[{name}](../{code}/{doc})"),
    }));
    parts.join(" · ")
}

/// The strings of one language; a missing one is an error that names it.
struct Strings {
    code: &'static str,
    json: Value,
}

impl Strings {
    fn missing(&self, key: &str) -> String {
        format!("docs/i18n/strings/{}.json: {key} is missing or has the wrong type", self.code)
    }

    fn text(&self, key: &str) -> Result<&str, String> {
        self.json[key].as_str().ok_or_else(|| self.missing(key))
    }

    fn list(&self, key: &str) -> Result<Vec<&str>, String> {
        let items = self.json[key].as_array().ok_or_else(|| self.missing(key))?;
        items.iter().map(|v| v.as_str().ok_or_else(|| self.missing(key))).collect()
    }

    fn pairs(&self, key: &str) -> Result<Vec<(&str, &str)>, String> {
        let items = self.json[key].as_array().ok_or_else(|| self.missing(key))?;
        fn pair(v: &Value) -> Option<(&str, &str)> {
            match v.as_array().map(Vec::as_slice) {
                Some([Value::String(a), Value::String(b)]) => Some((a.as_str(), b.as_str())),
                _ => None,
            }
        }
        items.iter().map(|v| pair(v).ok_or_else(|| self.missing(key))).collect()
    }
}

fn numbered(items: &[&str]) -> String {
    items.iter().enumerate().map(|(i, x)| format!("{}. {x}\n", i + 1)).collect()
}

fn readme(s: &Strings, site_path: &str) -> Result<String, String> {
    let code = s.code;
    let site = format!("https://swappass.xiu.kr/{site_path}");
    let links = s.list("links")?;
    let [home, privacy, report] = links[..] else { return Err(s.missing("links")) };
    // Chinese, Japanese and Korean put a colon after the name of a feature, the others a full stop.
    let feature = |(name, text): (&str, &str)| match code {
        "ko" => format!("- **{name}**: {text}\n"),
        "ja" | "zh-CN" | "zh-TW" => format!("- **{name}**：{text}\n"),
        _ => format!("- **{name}.** {text}\n"),
    };
    let features: String = s.pairs("feats")?.into_iter().map(feature).collect();
    let privacy_points: String = s.list("priv")?.iter().map(|x| format!("- {x}\n")).collect();
    Ok(format!(
        r#"<div align="center">

<img src="../../../extension/icons/icon128.png" width="96" height="96" alt="SwapPass">

# SwapPass

**{tag}**

{lead}

{switcher}

[{home}]({site}) · [{privacy}]({site}privacy/) · [{report}]({REPO}/issues/new/choose)

<img src="../../images/hero.png" width="820" alt="{hero_alt}">

</div>

> [!NOTE]
> {note}

## {why_h}

{why_p}

{steps}
{why_end}

## {feat_h}

{features}
## {inst_h}

### {store_h}

{store_p}

### {src_h}

{src}
{src_note}

## {priv_h}

{privacy_points}
{policy}

## {more_h}

{more}

## {lic_h}

{lic}

<div align="center">
<sub>{made} <a href="https://xiu.kr/{site_path}">XIUSoft</a></sub>
</div>
"#,
        switcher = switcher("README.md", code),
        tag = s.text("tag")?,
        lead = s.text("lead")?,
        hero_alt = s.text("hero_alt")?,
        note = s.text("note")?,
        why_h = s.text("why_h")?,
        why_p = s.text("why_p")?,
        steps = numbered(&s.list("steps")?),
        why_end = s.text("why_end")?,
        feat_h = s.text("feat_h")?,
        inst_h = s.text("inst_h")?,
        store_h = s.text("store_h")?,
        store_p = s.text("store_p")?,
        src_h = s.text("src_h")?,
        src = numbered(&s.list("src")?),
        src_note = s.text("src_note")?,
        priv_h = s.text("priv_h")?,
        policy = s.text("policy")?.replace("{site}", &site),
        more_h = s.text("more_h")?,
        more = s.text("more")?,
        lic_h = s.text("lic_h")?,
        lic = s.text("lic")?,
        made = s.text("made")?,
    ))
}

pub fn outputs(root: &Path) -> Result<Generated, String> {
    let one = |(code, _, site): &(&'static str, &str, &str)| {
        let json = crate::read_json(&root.join(format!("docs/i18n/strings/{code}.json")))?;
        Ok((format!("docs/i18n/{code}/README.md"), readme(&Strings { code, json }, site)?))
    };
    LANGS.iter().map(one).collect()
}

pub fn run(root: &Path, check: bool) -> Exit {
    let files = outputs(root)?;
    let stale = crate::stale(root, &files);
    if check {
        crate::fail_if_stale(&stale, "build-docs")?;
        println!("{} translated READMEs (up to date)", files.len());
    } else {
        crate::write_all(root, &files)?;
        println!("{} translated READMEs ({} changed)", files.len(), stale.len());
    }
    Ok(())
}
