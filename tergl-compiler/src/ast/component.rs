use crate::ast::types::FunctionSignature;
use crate::error::Span;

use super::expr::ExprNode;
use super::stmt::StmtNode;

#[derive(Debug, Clone)]
pub struct Component {
    pub name: String,
    pub params: Vec<ComponentParam>,
    pub body: ComponentBody,
    pub span: Span,
}

#[derive(Debug, Clone)]
pub struct ComponentParam {
    pub name: String,
    pub ty: crate::ast::types::TypeAnnotation,
    pub span: Span,
}

#[derive(Debug, Clone)]
pub struct ComponentBody {
    pub declarations: Vec<StmtNode>,
    pub return_expr: Option<Box<ExprNode>>,
}

#[derive(Debug, Clone)]
pub struct StructDef {
    pub name: String,
    pub fields: Vec<StructField>,
    pub span: Span,
}

#[derive(Debug, Clone)]
pub struct StructField {
    pub name: String,
    pub ty: crate::ast::types::TypeAnnotation,
    pub span: Span,
}

#[derive(Debug, Clone)]
pub struct EnumDef {
    pub name: String,
    pub variants: Vec<EnumVariant>,
    pub span: Span,
}

#[derive(Debug, Clone)]
pub struct EnumVariant {
    pub name: String,
    pub data: Option<EnumVariantData>,
    pub span: Span,
}

#[derive(Debug, Clone)]
pub enum EnumVariantData {
    Tuple(Vec<crate::ast::types::TypeAnnotation>),
    Struct(Vec<StructField>),
}

#[derive(Debug, Clone)]
pub struct TraitDef {
    pub name: String,
    pub methods: Vec<FunctionSignature>,
    pub span: Span,
}

#[derive(Debug, Clone)]
pub struct ImplBlock {
    pub target: ImplTarget,
    pub methods: Vec<FunctionDef>,
    pub span: Span,
}

#[derive(Debug, Clone)]
pub enum ImplTarget {
    Type(crate::ast::types::Type),
    Trait(String, crate::ast::types::Type),
}

#[derive(Debug, Clone)]
pub struct FunctionDef {
    pub signature: FunctionSignature,
    pub body: Vec<StmtNode>,
}
