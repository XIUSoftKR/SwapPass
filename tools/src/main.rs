//! SwapPass repository tools: `tools <subcommand> [options]`. See lib.rs.

use tools::{build_docs, build_locales, check, check_extension, no_args, only_check_flag, package, Exit};

const USAGE: &str = "\
usage: tools <subcommand> [options]

  build-locales [--check]   scripts/locales.json -> extension/_locales/<locale>/messages.json
  build-docs [--check]      docs/i18n/strings/<lang>.json -> docs/i18n/<lang>/README.md
  check-extension           manifest, every file the pages reference, and message keys
  check                     everything to run before a push: JavaScript syntax, the checks above and the
                            background logic tests (needs Node.js)
  package                   dist/SwapPass-<version>.zip, the package for the Chrome Web Store

--check only verifies that the generated files are up to date and exits with status 1 if they are not.
check and package wait for a build-light slot by themselves on machines that have dev-lock.

Build: cargo build --release -p tools (XIUSoft machines: dev-lock run build-light-mac -- cargo build --release -p tools)
Run:   target/release/tools <subcommand>
";

fn run(sub: &str, args: &[String]) -> Exit {
    let root = tools::repo_root()?;
    match sub {
        "build-locales" => build_locales::run(&root, only_check_flag(args)?),
        "build-docs" => build_docs::run(&root, only_check_flag(args)?),
        "check-extension" => no_args(args).and_then(|()| check_extension::run(&root)),
        "check" => no_args(args).and_then(|()| tools::in_queue(|| check::run(&root))),
        "package" => no_args(args).and_then(|()| tools::in_queue(|| package::run(&root))),
        other => Err(format!("unknown subcommand '{other}'\n{USAGE}")),
    }
}

fn main() {
    let argv: Vec<String> = std::env::args().skip(1).collect();
    let Some(sub) = argv.first() else {
        eprint!("{USAGE}");
        std::process::exit(2);
    };
    if matches!(sub.as_str(), "-h" | "--help" | "help") {
        print!("{USAGE}");
        return;
    }
    if let Err(e) = run(sub, &argv[1..]) {
        eprintln!("{e}");
        std::process::exit(1);
    }
}
