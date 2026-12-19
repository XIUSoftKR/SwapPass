//! `tools check`: static checks, run locally before every push: JavaScript syntax, generated locales and READMEs,
//! manifest and file references, and the background logic tests. Stops at the first step that fails.

use crate::Exit;
use std::path::{Path, PathBuf};
use std::process::Command;

fn node(root: &Path, args: &[&str]) -> Exit {
    let status = Command::new("node").args(args).current_dir(root).status();
    match status.map_err(|e| format!("cannot run node (Node.js is required): {e}"))? {
        s if s.success() => Ok(()),
        s => Err(format!("node {} failed ({s})", args.join(" "))),
    }
}

pub fn syntax(root: &Path) -> Exit {
    let dir = root.join("extension");
    let read = std::fs::read_dir(&dir).map_err(|e| format!("{}: {e}", dir.display()))?;
    let mut scripts: Vec<PathBuf> = read.filter_map(|e| Some(e.ok()?.path())).collect();
    scripts.retain(|p| p.extension().is_some_and(|x| x == "js"));
    scripts.sort();
    scripts.iter().try_for_each(|p| node(root, &["--check", &p.to_string_lossy()]))
}

pub fn background_tests(root: &Path) -> Exit {
    node(root, &["scripts/test-background.js"])
}

pub fn run(root: &Path) -> Exit {
    syntax(root)?;
    crate::build_locales::run(root, true)?;
    crate::build_docs::run(root, true)?;
    crate::check_extension::run(root)?;
    background_tests(root)
}
