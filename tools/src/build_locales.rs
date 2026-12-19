//! `tools build-locales`: writes the UI text in all nine languages.
//!
//! Edit scripts/locales.json, then run this to rewrite extension/_locales/<locale>/messages.json.
//!
//! Each message has one entry per locale, in the order of `locales`. $1 and $2 are substitutions.
//! A button name in square brackets must match the `saveCurrent` or `addAccount` message of that language.
//! extDesc is the store summary and must stay within 132 characters.

use crate::{Exit, Generated};
use serde_json::{json, Map, Value};
use std::path::Path;

pub const SOURCE: &str = "scripts/locales.json";
const MAX_DESCRIPTION: usize = 132;

/// The generated files, and the number of messages in each.
pub fn outputs(root: &Path) -> Result<(Generated, usize), String> {
    let source = crate::read_json(&root.join(SOURCE))?;
    let bad = |what: &str| format!("{SOURCE}: {what}");
    let list = |key: &str| source[key].as_array().ok_or_else(|| bad(&format!("no {key} list")));
    let locales: Vec<&str> = list("locales")?.iter().filter_map(Value::as_str).collect();

    let mut out = vec![Map::new(); locales.len()];
    for section in list("sections")? {
        let messages = section["messages"].as_object().ok_or_else(|| bad("a section has no messages"))?;
        for (key, texts) in messages {
            let texts: Vec<&str> = texts.as_array().into_iter().flatten().filter_map(Value::as_str).collect();
            if texts.len() != locales.len() {
                return Err(format!("{key}: {} entries, expected {}", texts.len(), locales.len()));
            }
            for (messages, text) in out.iter_mut().zip(texts) {
                if messages.insert(key.clone(), json!({ "message": text })).is_some() {
                    return Err(format!("{key}: defined twice"));
                }
            }
        }
    }

    let count = out.first().map_or(0, Map::len);
    let mut files = Vec::new();
    for (locale, messages) in locales.iter().zip(out) {
        let description = messages.get("extDesc").and_then(|m| m["message"].as_str()).ok_or("extDesc is missing")?;
        let length = description.chars().count();
        if length > MAX_DESCRIPTION {
            return Err(format!("{locale}: extDesc is {length} characters (limit {MAX_DESCRIPTION})"));
        }
        let text = serde_json::to_string_pretty(&messages).map_err(|e| e.to_string())? + "\n";
        files.push((format!("extension/_locales/{locale}/messages.json"), text));
    }
    Ok((files, count))
}

pub fn run(root: &Path, check: bool) -> Exit {
    let (files, count) = outputs(root)?;
    if check {
        crate::fail_if_stale(&crate::stale(root, &files), "build-locales")?;
    } else {
        crate::write_all(root, &files)?;
    }
    println!("{} locales x {count} messages{}", files.len(), if check { " (up to date)" } else { "" });
    Ok(())
}
