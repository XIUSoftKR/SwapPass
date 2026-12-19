//! The committed repository passes its own checks, and each check notices the mistake it is there for.

use serde_json::Value;
use std::collections::BTreeMap;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::process::Command;
use tools::{build_docs, build_locales, check, check_extension, package, stale};

fn repo() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).parent().unwrap().to_path_buf()
}

fn copy(from: &Path, to: &Path) {
    std::fs::create_dir_all(to).unwrap();
    for entry in std::fs::read_dir(from).unwrap() {
        let path = entry.unwrap().path();
        let target = to.join(path.file_name().unwrap());
        if path.is_dir() {
            copy(&path, &target);
        } else {
            std::fs::copy(&path, target).unwrap();
        }
    }
}

/// A copy of everything the tools read, kept on the external SSD where there is one.
fn sandbox() -> tempfile::TempDir {
    let ssd = Path::new("/Volumes/SSD/tmp");
    let base = if ssd.is_dir() { ssd.to_path_buf() } else { std::env::temp_dir() };
    let dir = tempfile::Builder::new().prefix("swappass-tools-").tempdir_in(base).unwrap();
    for part in ["extension", "scripts", "docs/i18n"] {
        copy(&repo().join(part), &dir.path().join(part));
    }
    std::fs::copy(repo().join("Cargo.toml"), dir.path().join("Cargo.toml")).unwrap();
    dir
}

fn edit(root: &Path, file: &str, from: &str, to: &str) {
    let path = root.join(file);
    let text = std::fs::read_to_string(&path).unwrap();
    assert!(text.contains(from), "{file} does not contain {from}");
    std::fs::write(path, text.replacen(from, to, 1)).unwrap();
}

fn tools(root: &Path, args: &[&str]) -> (bool, String) {
    let out = Command::new(env!("CARGO_BIN_EXE_tools")).args(args).current_dir(root).output().unwrap();
    (out.status.success(), String::from_utf8_lossy(&[out.stdout, out.stderr].concat()).into_owned())
}

#[test]
fn committed_files_are_up_to_date() {
    build_locales::run(&repo(), true).unwrap();
    build_docs::run(&repo(), true).unwrap();
    check_extension::run(&repo()).unwrap();
}

#[test]
fn javascript_syntax_and_background_logic() {
    if Command::new("node").arg("--version").output().is_err() {
        eprintln!("skipped: Node.js is not installed");
        return;
    }
    check::syntax(&repo()).unwrap();
    check::background_tests(&repo()).unwrap();
    let dir = sandbox();
    edit(dir.path(), "extension/countries.js", "=", "= =");
    assert!(check::syntax(dir.path()).is_err());
}

#[test]
fn generators_report_and_repair_stale_files() {
    let dir = sandbox();
    let root = dir.path();
    for (command, file) in
        [("build-locales", "extension/_locales/fr/messages.json"), ("build-docs", "docs/i18n/de/README.md")]
    {
        let original = std::fs::read(root.join(file)).unwrap();
        std::fs::write(root.join(file), "old").unwrap();
        let (ok, text) = tools(root, &[command, "--check"]);
        assert!(!ok && text.contains(file) && text.contains(&format!("tools {command}")), "{text}");
        assert_eq!(std::fs::read(root.join(file)).unwrap(), b"old", "--check must not write");
        std::fs::remove_file(root.join(file)).unwrap();
        assert!(!tools(root, &[command, "--check"]).0);
        assert!(tools(root, &[command]).0);
        assert_eq!(std::fs::read(root.join(file)).unwrap(), original);
    }
}

#[test]
fn a_mistyped_option_does_not_write() {
    let dir = sandbox();
    edit(dir.path(), "extension/_locales/fr/messages.json", "\n", "\n\n");
    assert!(!tools(dir.path(), &["build-locales", "--chek"]).0);
    assert!(!tools(dir.path(), &["nope"]).0);
    let (files, _) = build_locales::outputs(dir.path()).unwrap();
    assert_eq!(stale(dir.path(), &files), ["extension/_locales/fr/messages.json"]);
}

#[test]
fn locale_source_mistakes() {
    let source = std::fs::read_to_string(repo().join(build_locales::SOURCE)).unwrap();
    let dir = sandbox();
    let error_after = |change: &dyn Fn(&mut Value)| {
        let mut json: Value = serde_json::from_str(&source).unwrap();
        change(&mut json);
        std::fs::write(dir.path().join(build_locales::SOURCE), json.to_string()).unwrap();
        build_locales::outputs(dir.path()).unwrap_err()
    };
    let missing = error_after(&|j| drop(j["sections"][1]["messages"]["loading"].as_array_mut().unwrap().pop()));
    assert_eq!(missing, "loading: 8 entries, expected 9");
    let long = error_after(&|j| j["sections"][0]["messages"]["extDesc"][1] = "é".repeat(133).into());
    assert_eq!(long, "en: extDesc is 133 characters (limit 132)");
    let twice =
        error_after(&|j| j["sections"][0]["messages"]["loading"] = j["sections"][1]["messages"]["loading"].clone());
    assert_eq!(twice, "loading: defined twice");
}

#[test]
fn extension_mistakes() {
    let dir = sandbox();
    let root = dir.path();
    edit(root, "extension/manifest.json", "\"manifest_version\": 3", "\"manifest_version\": 2");
    edit(root, "extension/manifest.json", "\"version\": \"", "\"version\": \"v");
    edit(root, "extension/_locales/de/messages.json", "\"loading\"", "\"loadingX\"");
    std::fs::remove_file(root.join("extension/icons/icon128.png")).unwrap();
    std::fs::write(root.join("extension/extra.js"), "t(a.b ? \"noSuchA\" : \"noSuchB\"); t(\"loading\");").unwrap();
    let errors = check_extension::check(root).unwrap_err();
    for expected in [
        "manifest_version must be 3",
        "invalid version: \"v",
        "_locales/de: keys differ from ",
        "missing file: extension/icons/icon128.png",
        "message key used but not defined: noSuchA",
        "message key used but not defined: noSuchB",
    ] {
        assert!(errors.contains(expected), "{expected} is not in:\n{errors}");
    }
    assert_eq!(errors.lines().count(), 6, "{errors}");
}

fn files_under(dir: &Path, prefix: &str, out: &mut BTreeMap<String, Vec<u8>>) {
    for entry in std::fs::read_dir(dir).unwrap() {
        let path = entry.unwrap().path();
        let name = format!("{prefix}{}", path.file_name().unwrap().to_str().unwrap());
        if path.is_dir() {
            files_under(&path, &format!("{name}/"), out);
        } else {
            out.insert(name, std::fs::read(&path).unwrap());
        }
    }
}

#[test]
fn package_holds_exactly_the_extension() {
    let dir = sandbox();
    let root = dir.path();
    let mut expected = BTreeMap::new();
    files_under(&root.join("extension"), "", &mut expected);
    expected.retain(|name, _| !name.ends_with(".DS_Store"));
    std::fs::write(root.join("extension/flags/.DS_Store"), "x").unwrap();

    let path = root.join(package::build(root).unwrap());
    let version = tools::read_json(&root.join("extension/manifest.json")).unwrap()["version"].clone();
    assert_eq!(path.file_name().unwrap().to_str().unwrap(), format!("SwapPass-{}.zip", version.as_str().unwrap()));
    let mut archive = zip::ZipArchive::new(std::fs::File::open(&path).unwrap()).unwrap();
    let mut found = BTreeMap::new();
    for i in 0..archive.len() {
        let mut entry = archive.by_index(i).unwrap();
        if entry.is_file() {
            let mut data = Vec::new();
            entry.read_to_end(&mut data).unwrap();
            found.insert(entry.name().to_string(), data);
        }
    }
    assert!(found == expected, "the zip and extension/ differ");

    let first = std::fs::read(&path).unwrap();
    package::build(root).unwrap();
    assert!(std::fs::read(&path).unwrap() == first, "the same files must give the same zip");
}
