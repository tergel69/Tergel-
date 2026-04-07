mod parser;

pub use parser::Parser;

use crate::ast::Module;
use crate::error::TergelError;
use crate::lexer::Lexer;

pub fn parse_source(source: &str, file_id: usize) -> Result<Module, TergelError> {
    let mut lexer = Lexer::new(source, file_id);
    let tokens = lexer.tokenize()?;
    let mut parser = Parser::new(tokens);
    parser.parse_module()
}
