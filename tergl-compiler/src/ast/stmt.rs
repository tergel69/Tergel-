use crate::ast::types::TypeAnnotation;
use crate::error::Span;

use super::expr::ExprNode;

#[derive(Debug, Clone)]
pub enum Stmt {
    Let(LetStmt),
    Expr(ExprNode),
    State(StateStmt),
    Computed(ComputedStmt),
}

#[derive(Debug, Clone)]
pub struct StmtNode {
    pub stmt: Stmt,
    pub span: Span,
}

impl StmtNode {
    pub fn new(stmt: Stmt, span: Span) -> Self {
        Self { stmt, span }
    }
}

#[derive(Debug, Clone)]
pub struct LetStmt {
    pub is_mut: bool,
    pub is_const: bool,
    pub pattern: Pattern,
    pub ty: Option<TypeAnnotation>,
    pub initializer: Option<ExprNode>,
}

#[derive(Debug, Clone)]
pub enum Pattern {
    Ident(String),
    Tuple(Vec<Pattern>),
    Struct(String, Vec<FieldPattern>),
    Wildcard,
}

#[derive(Debug, Clone)]
pub struct FieldPattern {
    pub name: String,
    pub pattern: Pattern,
}

#[derive(Debug, Clone)]
pub struct StateStmt {
    pub name: String,
    pub ty: Option<TypeAnnotation>,
    pub initializer: ExprNode,
}

#[derive(Debug, Clone)]
pub struct ComputedStmt {
    pub name: String,
    pub ty: Option<TypeAnnotation>,
    pub body: ExprNode,
}
