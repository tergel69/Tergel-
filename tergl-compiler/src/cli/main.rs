mod cli;

use clap::Parser;
use cli::{Cli, Commands};
use std::fs;
use std::path::Path;
use std::process;
use tergl_compiler::error::TergelError;
use tergl_compiler::ir::IrBuilder;
use tergl_compiler::parser::parse_source;
use tergl_compiler::semantic::{DesignTokenRegistry, TypeChecker};

fn main() {
    let cli = Cli::parse();

    let result = match &cli.command {
        Commands::Build {
            input,
            out,
            target,
            release,
        } => cmd_build(input, out, target, *release),
        Commands::Run { input, args } => cmd_run(input, args),
        Commands::Check { input } => cmd_check(input),
        Commands::Fmt { input, check } => cmd_fmt(input, *check),
        Commands::Lint { input } => cmd_lint(input),
        Commands::Init { name } => cmd_init(name),
        Commands::Add { name } => cmd_add(name),
    };

    if let Err(e) = result {
        eprintln!("Error: {}", e);
        process::exit(1);
    }
}

fn cmd_build(
    input: &Option<String>,
    _out: &Option<String>,
    _target: &str,
    _release: bool,
) -> Result<(), TergelError> {
    let source_path = input.as_deref().unwrap_or("src/main.trgl");
    let source = fs::read_to_string(source_path).map_err(|e| TergelError::IO {
        message: format!("Failed to read '{}': {}", source_path, e),
    })?;

    println!("Compiling {}...", source_path);

    let module = parse_source(&source, 0).map_err(|e| {
        eprintln!("Parse error: {}", e);
        e
    })?;

    let mut checker = TypeChecker::new();
    checker.check_module(&module).map_err(|errors| {
        for err in &errors {
            eprintln!("Type error: {}", err);
        }
        errors[0].clone()
    })?;

    let mut ir_builder = IrBuilder::new();
    let ir = ir_builder.build(&module).map_err(|e| {
        eprintln!("IR generation error: {}", e);
        e
    })?;

    println!("Generated IR with {} components, {} functions", ir.components.len(), ir.functions.len());

    let registry = DesignTokenRegistry::new();
    println!("Design token registry loaded with {} utilities", registry.tokens.len());

    println!("Build successful!");
    Ok(())
}

fn cmd_run(input: &Option<String>, _args: &[String]) -> Result<(), TergelError> {
    cmd_build(input, &None, "native", false)?;
    println!("Running...");
    Ok(())
}

fn cmd_check(input: &Option<String>) -> Result<(), TergelError> {
    let source_path = input.as_deref().unwrap_or("src/main.trgl");
    let source = fs::read_to_string(source_path).map_err(|e| TergelError::IO {
        message: format!("Failed to read '{}': {}", source_path, e),
    })?;

    println!("Checking {}...", source_path);

    let module = parse_source(&source, 0).map_err(|e| {
        eprintln!("Parse error: {}", e);
        e
    })?;

    let mut checker = TypeChecker::new();
    checker.check_module(&module).map_err(|errors| {
        for err in &errors {
            eprintln!("Type error: {}", err);
        }
        errors[0].clone()
    })?;

    println!("Check passed!");
    Ok(())
}

fn cmd_fmt(_input: &Option<String>, _check: bool) -> Result<(), TergelError> {
    println!("Formatter not yet implemented");
    Ok(())
}

fn cmd_lint(_input: &Option<String>) -> Result<(), TergelError> {
    println!("Linter not yet implemented");
    Ok(())
}

fn cmd_init(name: &Option<String>) -> Result<(), TergelError> {
    let pkg_name = name.as_deref().unwrap_or("my-tergl-app");
    let base_path = Path::new(pkg_name);

    if base_path.exists() {
        return Err(TergelError::IO {
            message: format!("Directory '{}' already exists", pkg_name),
        });
    }

    fs::create_dir_all(base_path.join("src"))?;

    let tergl_toml = format!(
        r#"[package]
name = "{}"
version = "0.1.0"
edition = "2024"

[dependencies]
"#,
        pkg_name
    );

    fs::write(base_path.join("tergl.toml"), tergl_toml)?;

    let main_trgl = r#"use tergl::ui::{Window, Text};

component Main() {
    return Window<title: "My Tergel+ App", width: 800, height: 600> {
        Text<content: "Hello, Tergel+!", font: 24, weight: bold, color: slate-100>;
    };
}

int main() {
    launch<Main>();
    return 0;
}
"#;

    fs::write(base_path.join("src/main.trgl"), main_trgl)?;

    println!("Initialized package '{}' at {}", pkg_name, base_path.display());
    Ok(())
}

fn cmd_add(_name: &str) -> Result<(), TergelError> {
    println!("Dependency management not yet implemented");
    Ok(())
}
