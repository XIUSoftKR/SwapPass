//! SwapPass repository tools, one subcommand per job (the list is USAGE in main.rs).
//!
//! Every command works on the repository root, found upwards from the current folder, or else from the
//! executable (`<root>/target/release/tools`).

pub mod build_docs;
pub mod build_locales;
pub mod check;
pub mod check_extension;
pub mod package;

use serde_json::Value;
use std::path::{Path, PathBuf};
use std::process::Command;

/// Result of a subcommand. The error text is printed as it is and the exit status is 1.
pub type Exit = Result<(), String>;

pub fn repo_root() -> Result<PathBuf, String> {
    let is_root = |d: &&Path| d.join("extension/manifest.json").is_file() && d.join("Cargo.toml").is_file();
    let starts = [std::env::current_dir(), std::env::current_exe()];
    starts
        .iter()
        .flatten()
        .find_map(|p| p.ancestors().find(is_root).map(Path::to_path_buf))
        .ok_or_else(|| "repository root not found; run this inside the SwapPass checkout".into())
}

pub fn read_text(path: &Path) -> Result<String, String> {
    std::fs::read_to_string(path).map_err(|e| format!("{}: {e}", path.display()))
}

pub fn read_json(path: &Path) -> Result<Value, String> {
    serde_json::from_str(&read_text(path)?).map_err(|e| format!("{}: {e}", path.display()))
}

pub fn no_args(args: &[String]) -> Result<(), String> {
    args.first().map_or(Ok(()), |a| Err(format!("unexpected argument: {a}")))
}

/// Parses the options of a generator, whose only option is `--check`.
pub fn only_check_flag(args: &[String]) -> Result<bool, String> {
    match args.iter().find(|a| *a != "--check") {
        Some(other) => Err(format!("unexpected argument: {other}")),
        None => Ok(!args.is_empty()),
    }
}

/// A generated file: its path from the repository root (with `/`) and its text.
pub type Generated = Vec<(String, String)>;

/// Paths of the generated files that are missing or differ on disk.
pub fn stale(root: &Path, files: &Generated) -> Vec<String> {
    let differs = |(p, text): &&(String, String)| std::fs::read(root.join(p)).ok().as_deref() != Some(text.as_bytes());
    files.iter().filter(differs).map(|(p, _)| p.clone()).collect()
}

pub fn fail_if_stale(stale: &[String], subcommand: &str) -> Exit {
    if stale.is_empty() {
        return Ok(());
    }
    Err(format!("out of date, run target/release/tools {subcommand}:\n  {}", stale.join("\n  ")))
}

pub fn write_all(root: &Path, files: &Generated) -> Exit {
    for (p, text) in files {
        let path = root.join(p);
        let dir = path.parent().expect("generated files are inside the repository");
        std::fs::create_dir_all(dir).map_err(|e| format!("{}: {e}", dir.display()))?;
        std::fs::write(&path, text).map_err(|e| format!("{}: {e}", path.display()))?;
    }
    Ok(())
}

/// Runs a job under a `build-light` slot of dev-lock, the queue of the XIUSoft build machines. Where dev-lock is
/// not installed (contributors), or the slot is already held, the job just runs.
pub fn in_queue(job: impl FnOnce() -> Exit) -> Exit {
    // On Windows dev-lock starts from a .cmd file, and Command only adds .exe to a bare name.
    let (program, resource) = match std::env::consts::OS {
        "macos" => ("dev-lock", "build-light-mac"),
        "windows" => ("dev-lock.cmd", "build-light-windows"),
        _ => return job(),
    };
    let held = std::env::var("DEV_LOCK_RESOURCES").unwrap_or_default();
    let installed =
        std::env::var_os("PATH").is_some_and(|path| std::env::split_paths(&path).any(|d| d.join(program).is_file()));
    if !installed || held.split(',').any(|r| r == resource) {
        return job();
    }
    let exe = std::env::current_exe().map_err(|e| format!("cannot find this executable: {e}"))?;
    let mut command = Command::new(program);
    command.args(["run", resource, "--"]).arg(exe).args(std::env::args_os().skip(1));
    let status = command.status().map_err(|e| format!("cannot run {program}: {e}"))?;
    // The job has already printed its own error.
    std::process::exit(status.code().unwrap_or(1))
}
