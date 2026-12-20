// Count lines, words, and Unicode characters in a UTF-8 file or stdin.
// Build: rustc linecount.rs
// Run:   ./linecount notes.txt
//        ./linecount < notes.txt

use std::env;
use std::fs;
use std::io::{self, Read};
use std::process::ExitCode;

fn run() -> io::Result<()> {
    let mut args = env::args_os().skip(1);
    let path = args.next();
    if args.next().is_some() {
        return Err(io::Error::new(
            io::ErrorKind::InvalidInput,
            "usage: linecount [file|-]",
        ));
    }

    let text = match path {
        Some(path) if path != "-" => fs::read_to_string(path)?,
        _ => {
            let mut input = String::new();
            io::stdin().read_to_string(&mut input)?;
            input
        }
    };

    println!("Lines:      {}", text.lines().count());
    println!("Words:      {}", text.split_whitespace().count());
    println!("Characters: {}", text.chars().count());
    Ok(())
}

fn main() -> ExitCode {
    match run() {
        Ok(()) => ExitCode::SUCCESS,
        Err(error) => {
            eprintln!("linecount: {error}");
            ExitCode::FAILURE
        }
    }
}
