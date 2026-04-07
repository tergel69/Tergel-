use crate::ast::component::{Component, EnumDef, FunctionDef, ImplBlock, StructDef, TraitDef};
use crate::error::Span;

#[derive(Debug, Clone)]
pub struct Module {
    pub items: Vec<ModuleItem>,
    pub file_id: usize,
    pub source: String,
}

#[derive(Debug, Clone)]
pub enum ModuleItem {
    Component(Component),
    Function(FunctionDef),
    Struct(StructDef),
    Enum(EnumDef),
    Trait(TraitDef),
    Impl(ImplBlock),
    Use(UseStmt),
    Mod(ModStmt),
    Expr(crate::ast::expr::ExprNode),
}

#[derive(Debug, Clone)]
pub struct UseStmt {
    pub path: Vec<String>,
    pub alias: Option<String>,
    pub items: Option<Vec<String>>,
    pub span: Span,
}

#[derive(Debug, Clone)]
pub struct ModStmt {
    pub name: String,
    pub span: Span,
}
