use clap::{Parser, Subcommand};

#[derive(Parser)]
#[command(name = "trglc")]
#[command(about = "Tergel+ Compiler - A systems language with built-in UI", long_about = None)]
pub struct Cli {
    #[command(subcommand)]
    pub command: Commands,
}

#[derive(Subcommand)]
pub enum Commands {
    /// Build the project
    Build {
        /// Path to the source file or directory
        #[arg(short, long)]
        input: Option<String>,

        /// Output directory
        #[arg(short, long)]
        out: Option<String>,

        /// Target (native, wasm)
        #[arg(short, long, default_value = "native")]
        target: String,

        /// Release mode
        #[arg(short, long)]
        release: bool,
    },

    /// Build and run the project
    Run {
        /// Path to the source file
        #[arg(short, long)]
        input: Option<String>,

        /// Arguments to pass to the program
        #[arg(last = true)]
        args: Vec<String>,
    },

    /// Type-check without emitting binary
    Check {
        /// Path to the source file
        #[arg(short, long)]
        input: Option<String>,
    },

    /// Format source files
    Fmt {
        /// Path to the source file or directory
        #[arg(short, long)]
        input: Option<String>,

        /// Check formatting without modifying
        #[arg(long)]
        check: bool,
    },

    /// Run the linter
    Lint {
        /// Path to the source file
        #[arg(short, long)]
        input: Option<String>,
    },

    /// Initialize a new package
    Init {
        /// Package name
        #[arg(short, long)]
        name: Option<String>,
    },

    /// Add a dependency
    Add {
        /// Dependency name
        name: String,
    },
}
