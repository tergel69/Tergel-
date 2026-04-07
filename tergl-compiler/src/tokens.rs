use std::fmt;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Token {
    pub kind: TokenKind,
    pub span: crate::error::Span,
    pub lexeme: String,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum TokenKind {
    // Literals
    IntLiteral(i64),
    FloatLiteral(f64),
    StringLiteral(String),
    CharLiteral(char),
    BoolLiteral(bool),

    // Identifiers
    Ident(String),

    // Keywords
    Let,
    Mut,
    Const,
    Auto,
    Fn,
    Component,
    State,
    Computed,
    Trait,
    Impl,
    Struct,
    Enum,
    Match,
    If,
    Else,
    For,
    In,
    While,
    Loop,
    Break,
    Continue,
    Return,
    Use,
    Unsafe,
    Async,
    Await,
    Pub,
    Mod,
    As,
    As,

    // Types
    Int,
    U8,
    U16,
    U32,
    U64,
    I8,
    I16,
    I32,
    I64,
    F32,
    F64,
    Bool,
    Char,
    String,
    Void,

    // Operators
    Plus,
    Minus,
    Star,
    Slash,
    Percent,
    Eq,
    EqEq,
    Neq,
    Lt,
    Gt,
    Le,
    Ge,
    And,
    Or,
    Not,
    PlusEq,
    MinusEq,
    StarEq,
    SlashEq,
    Arrow,
    FatArrow,
    Colon,
    DoubleColon,
    Semicolon,
    Comma,
    Dot,
    Question,
    At,

    // Delimiters
    LParen,
    RParen,
    LBrace,
    RBrace,
    LBracket,
    RBracket,
    LAngle,
    RAngle,

    // Utility syntax tokens (Tailwind-like)
    UtilityKey(String),
    UtilityValue(String),

    // Interpolation
    LBrace,
    RBrace,

    // Special
    Eof,
    Newline,
    Whitespace,
    Comment,
}

impl fmt::Display for TokenKind {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            TokenKind::IntLiteral(n) => write!(f, "integer({})", n),
            TokenKind::FloatLiteral(n) => write!(f, "float({})", n),
            TokenKind::StringLiteral(s) => write!(f, "string({})", s),
            TokenKind::CharLiteral(c) => write!(f, "char({})", c),
            TokenKind::BoolLiteral(b) => write!(f, "bool({})", b),
            TokenKind::Ident(s) => write!(f, "identifier({})", s),
            TokenKind::UtilityKey(k) => write!(f, "utility_key({})", k),
            TokenKind::UtilityValue(v) => write!(f, "utility_value({})", v),
            _ => write!(f, "{:?}", self),
        }
    }
}

// Keyword mapping
pub fn keyword_from_ident(ident: &str) -> Option<TokenKind> {
    match ident {
        "let" => Some(TokenKind::Let),
        "mut" => Some(TokenKind::Mut),
        "const" => Some(TokenKind::Const),
        "auto" => Some(TokenKind::Auto),
        "fn" => Some(TokenKind::Fn),
        "component" => Some(TokenKind::Component),
        "state" => Some(TokenKind::State),
        "computed" => Some(TokenKind::Computed),
        "trait" => Some(TokenKind::Trait),
        "impl" => Some(TokenKind::Impl),
        "struct" => Some(TokenKind::Struct),
        "enum" => Some(TokenKind::Enum),
        "match" => Some(TokenKind::Match),
        "if" => Some(TokenKind::If),
        "else" => Some(TokenKind::Else),
        "for" => Some(TokenKind::For),
        "in" => Some(TokenKind::In),
        "while" => Some(TokenKind::While),
        "loop" => Some(TokenKind::Loop),
        "break" => Some(TokenKind::Break),
        "continue" => Some(TokenKind::Continue),
        "return" => Some(TokenKind::Return),
        "use" => Some(TokenKind::Use),
        "unsafe" => Some(TokenKind::Unsafe),
        "async" => Some(TokenKind::Async),
        "await" => Some(TokenKind::Await),
        "pub" => Some(TokenKind::Pub),
        "mod" => Some(TokenKind::Mod),
        "int" => Some(TokenKind::Int),
        "u8" => Some(TokenKind::U8),
        "u16" => Some(TokenKind::U16),
        "u32" => Some(TokenKind::U32),
        "u64" => Some(TokenKind::U64),
        "i8" => Some(TokenKind::I8),
        "i16" => Some(TokenKind::I16),
        "i32" => Some(TokenKind::I32),
        "i64" => Some(TokenKind::I64),
        "f32" => Some(TokenKind::F32),
        "f64" => Some(TokenKind::F64),
        "bool" => Some(TokenKind::Bool),
        "char" => Some(TokenKind::Char),
        "string" => Some(TokenKind::String),
        "void" => Some(TokenKind::Void),
        _ => None,
    }
}
