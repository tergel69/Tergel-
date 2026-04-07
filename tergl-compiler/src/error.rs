use thiserror::Error;

#[derive(Error, Debug, Clone)]
pub enum TergelError {
    #[error("Lexical error: {message}")]
    Lexical { message: String, span: Span },

    #[error("Parse error: {message}")]
    Parse { message: String, span: Span },

    #[error("Type error: {message}")]
    Type { message: String, span: Span },

    #[error("Ownership error: {message}")]
    Ownership { message: String, span: Span },

    #[error("Utility validation error: {message}")]
    UtilityValidation { message: String, span: Span },

    #[error("IO error: {message}")]
    IO { message: String },
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub struct Span {
    pub start: usize,
    pub end: usize,
    pub file: usize,
}

impl Span {
    pub fn new(start: usize, end: usize, file: usize) -> Self {
        Self { start, end, file }
    }

    pub fn unknown() -> Self {
        Self { start: 0, end: 0, file: 0 }
    }
}
