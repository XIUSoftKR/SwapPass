//! `tools check-extension`: checks that need no browser: the manifest, every file the pages reference, and message
//! keys.

use crate::Exit;
use regex::Regex;
use serde_json::Value;
use std::collections::{BTreeMap, BTreeSet};
use std::path::{Path, PathBuf};

fn entries(dir: &Path) -> Result<Vec<PathBuf>, String> {
    let read = std::fs::read_dir(dir).map_err(|e| format!("{}: {e}", dir.display()))?;
    let mut paths: Vec<PathBuf> = read.filter_map(|e| Some(e.ok()?.path())).collect();
    paths.sort();
    Ok(paths)
}

/// The text of every file in `dir` with this extension, in name order.
fn texts(dir: &Path, extension: &str) -> Result<Vec<String>, String> {
    let paths = entries(dir)?;
    paths.iter().filter(|p| p.extension().is_some_and(|x| x == extension)).map(|p| crate::read_text(p)).collect()
}

/// Every non-empty capture group of every match.
fn captures(pattern: &str, text: &str) -> Vec<String> {
    let re = Regex::new(pattern).expect("valid pattern");
    re.captures_iter(text)
        .flat_map(|c| c.iter().skip(1).flatten().map(|m| m.as_str().to_string()).collect::<Vec<_>>())
        .collect()
}

fn strings(value: &Value) -> impl Iterator<Item = String> + '_ {
    value.as_array().into_iter().flatten().filter_map(Value::as_str).map(str::to_string)
}

/// The summary line, or every problem found (one per line).
pub fn check(root: &Path) -> Result<String, String> {
    let ext = root.join("extension");
    let manifest = crate::read_json(&ext.join("manifest.json"))?;
    let mut errors = Vec::new();

    if manifest["manifest_version"] != 3 {
        errors.push("manifest_version must be 3".to_string());
    }
    let version = manifest["version"].as_str().unwrap_or_default();
    if !Regex::new(r"^[0-9]+(\.[0-9]+){0,3}$").expect("valid pattern").is_match(version) {
        errors.push(format!("invalid version: {}", manifest["version"]));
    }

    // Files named by the manifest, the pages and the scripts must exist.
    let mut refs = BTreeSet::new();
    for (name, value) in [
        ("background.service_worker", &manifest["background"]["service_worker"]),
        ("action.default_popup", &manifest["action"]["default_popup"]),
    ] {
        match value.as_str() {
            Some(file) => drop(refs.insert(file.to_string())),
            None => errors.push(format!("manifest has no {name}")),
        }
    }
    match manifest["icons"].as_object() {
        Some(icons) => refs.extend(icons.values().filter_map(Value::as_str).map(str::to_string)),
        None => errors.push("manifest has no icons".into()),
    }
    for entry in manifest["content_scripts"].as_array().into_iter().flatten() {
        refs.extend(strings(&entry["js"]).chain(strings(&entry["css"])));
    }
    for entry in manifest["web_accessible_resources"].as_array().into_iter().flatten() {
        refs.extend(strings(&entry["resources"]));
    }
    let pages = texts(&ext, "html")?;
    let scripts = texts(&ext, "js")?;
    for page in &pages {
        refs.extend(captures(r##"(?:src|href)="([^"#:]+)""##, page));
    }
    for script in &scripts {
        refs.extend(captures(r#"src="((?:art|flags|icons)/[^"$]+)""#, script));
    }
    for css in texts(&ext.join("fonts"), "css")? {
        refs.extend(captures(r"url\(([^)]+)\)", &css).into_iter().map(|u| format!("fonts/{u}")));
    }
    errors.extend(refs.iter().filter(|r| !ext.join(r).is_file()).map(|r| format!("missing file: extension/{r}")));

    // Every locale has the same keys, and every key used in the code exists.
    let mut locales = BTreeMap::new();
    for dir in entries(&ext.join("_locales"))?.into_iter().filter(|p| p.is_dir()) {
        let name = dir.file_name().unwrap_or_default().to_string_lossy().into_owned();
        let messages = crate::read_json(&dir.join("messages.json"))?;
        let keys: BTreeSet<String> = messages.as_object().into_iter().flat_map(|m| m.keys().cloned()).collect();
        locales.insert(name, keys);
    }
    let default = manifest["default_locale"].as_str().unwrap_or_default();
    if !locales.contains_key(default) {
        errors.push(format!("default_locale {} has no messages.json", manifest["default_locale"]));
    }
    let keys = locales.get(default).cloned().unwrap_or_default();
    for (name, _) in locales.iter().filter(|(_, k)| **k != keys) {
        errors.push(format!("_locales/{name}: keys differ from {default}"));
    }
    let source = pages.concat() + &scripts.concat();
    let mut used = BTreeSet::new();
    for pattern in [
        r#"\bt\((?:[\w.]+ \? )?"(\w+)"(?: : "(\w+)")?"#,
        r#"data-i18n(?:-\w+)?="(\w+)""#,
        r#"\["((?:msg|progress)\w+)""#,
        r#"\bk: "(\w+)""#,
    ] {
        used.extend(captures(pattern, &source));
    }
    used.extend(captures(r"__MSG_(\w+)__", &manifest.to_string()));
    errors.extend(used.difference(&keys).map(|key| format!("message key used but not defined: {key}")));

    if !errors.is_empty() {
        return Err(errors.join("\n"));
    }
    Ok(format!("ok: {} referenced files, {} locales, {} messages", refs.len(), locales.len(), keys.len()))
}

pub fn run(root: &Path) -> Exit {
    println!("{}", check(root)?);
    Ok(())
}
