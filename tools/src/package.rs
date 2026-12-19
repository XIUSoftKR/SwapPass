//! `tools package`: builds dist/SwapPass-<version>.zip, the package uploaded to the Chrome Web Store.
//! The zip contains the contents of extension/ only, in name order and with a fixed date, so the same files always
//! give the same zip.

use crate::Exit;
use std::fs::File;
use std::io::Write;
use std::path::{Path, PathBuf};
use zip::{write::SimpleFileOptions, CompressionMethod, DateTime, ZipWriter};

fn add(zip: &mut ZipWriter<File>, dir: &Path, prefix: &str) -> Result<(), String> {
    let fail = |path: &Path, e: &dyn std::fmt::Display| format!("{}: {e}", path.display());
    let options = SimpleFileOptions::default()
        .compression_method(CompressionMethod::Deflated)
        .last_modified_time(DateTime::default());
    let read = std::fs::read_dir(dir).map_err(|e| fail(dir, &e))?;
    let mut entries = read.collect::<Result<Vec<_>, _>>().map_err(|e| fail(dir, &e))?;
    entries.sort_by_key(|e| e.file_name());
    for entry in entries {
        let path = entry.path();
        let file_name = entry.file_name();
        let name = format!("{prefix}{}", file_name.to_str().ok_or_else(|| fail(&path, &"not a UTF-8 name"))?);
        if path.is_dir() {
            zip.add_directory(&name, options.unix_permissions(0o755)).map_err(|e| fail(&path, &e))?;
            add(zip, &path, &format!("{name}/"))?;
        } else if !name.ends_with(".DS_Store") {
            let data = std::fs::read(&path).map_err(|e| fail(&path, &e))?;
            zip.start_file(&name, options.unix_permissions(0o644)).map_err(|e| fail(&path, &e))?;
            zip.write_all(&data).map_err(|e| fail(&path, &e))?;
        }
    }
    Ok(())
}

/// Writes the package and returns its path from the repository root.
pub fn build(root: &Path) -> Result<PathBuf, String> {
    let manifest = crate::read_json(&root.join("extension/manifest.json"))?;
    let version = manifest["version"].as_str().ok_or("extension/manifest.json has no version")?;
    let out = Path::new("dist").join(format!("SwapPass-{version}.zip"));
    let path = root.join(&out);
    let fail = |e: &dyn std::fmt::Display| format!("{}: {e}", path.display());
    std::fs::create_dir_all(root.join("dist")).map_err(|e| fail(&e))?;
    let mut zip = ZipWriter::new(File::create(&path).map_err(|e| fail(&e))?);
    let done = add(&mut zip, &root.join("extension"), "").and_then(|()| zip.finish().map_err(|e| fail(&e)));
    if let Err(e) = done {
        // Leave no half-written package behind.
        let _ = std::fs::remove_file(&path);
        return Err(e);
    }
    Ok(out)
}

pub fn run(root: &Path) -> Exit {
    let out = build(root)?;
    let size = std::fs::metadata(root.join(&out)).map_err(|e| format!("{}: {e}", out.display()))?.len();
    println!("{} ({size} bytes)", out.display());
    Ok(())
}
