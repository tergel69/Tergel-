use crate::ast::types::TypeAnnotation;
use crate::error::Span;

#[derive(Debug, Clone)]
pub enum Expr {
    Literal(Literal),
    Ident(IdentExpr),
    Binary(BinaryExpr),
    Unary(UnaryExpr),
    Call(CallExpr),
    MethodCall(MethodCallExpr),
    Index(IndexExpr),
    FieldAccess(FieldAccessExpr),
    Block(BlockExpr),
    If(IfExpr),
    Match(MatchExpr),
    ForLoop(ForLoopExpr),
    WhileLoop(WhileLoopExpr),
    Loop(LoopExpr),
    Return(ReturnExpr),
    Assignment(AssignmentExpr),
    Interpolation(InterpolationExpr),
    LayoutTag(LayoutTagExpr),
    Closure(ClosureExpr),
    TypeCast(TypeCastExpr),
    Try(TryExpr),
    Await(AwaitExpr),
}

#[derive(Debug, Clone)]
pub struct ExprNode {
    pub expr: Expr,
    pub span: Span,
}

impl ExprNode {
    pub fn new(expr: Expr, span: Span) -> Self {
        Self { expr, span }
    }
}

#[derive(Debug, Clone)]
pub enum Literal {
    Int(i64),
    Float(f64),
    Bool(bool),
    Char(char),
    String(String),
    StringTemplate(Vec<StringTemplatePart>),
}

#[derive(Debug, Clone)]
pub enum StringTemplatePart {
    Literal(String),
    Expr(ExprNode),
}

#[derive(Debug, Clone)]
pub struct IdentExpr {
    pub name: String,
}

#[derive(Debug, Clone)]
pub struct BinaryExpr {
    pub left: Box<ExprNode>,
    pub op: BinaryOp,
    pub right: Box<ExprNode>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum BinaryOp {
    Add,
    Sub,
    Mul,
    Div,
    Mod,
    Eq,
    Neq,
    Lt,
    Gt,
    Le,
    Ge,
    And,
    Or,
}

#[derive(Debug, Clone)]
pub struct UnaryExpr {
    pub op: UnaryOp,
    pub operand: Box<ExprNode>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum UnaryOp {
    Neg,
    Not,
    Deref,
    AddressOf,
}

#[derive(Debug, Clone)]
pub struct CallExpr {
    pub callee: Box<ExprNode>,
    pub args: Vec<ExprNode>,
}

#[derive(Debug, Clone)]
pub struct MethodCallExpr {
    pub receiver: Box<ExprNode>,
    pub method: String,
    pub args: Vec<ExprNode>,
}

#[derive(Debug, Clone)]
pub struct IndexExpr {
    pub target: Box<ExprNode>,
    pub index: Box<ExprNode>,
}

#[derive(Debug, Clone)]
pub struct FieldAccessExpr {
    pub target: Box<ExprNode>,
    pub field: String,
}

#[derive(Debug, Clone)]
pub struct BlockExpr {
    pub stmts: Vec<StmtNode>,
    pub tail_expr: Option<Box<ExprNode>>,
}

#[derive(Debug, Clone)]
pub struct IfExpr {
    pub condition: Box<ExprNode>,
    pub then_branch: Box<ExprNode>,
    pub else_branch: Option<Box<ExprNode>>,
}

#[derive(Debug, Clone)]
pub struct MatchExpr {
    pub scrutinee: Box<ExprNode>,
    pub arms: Vec<MatchArm>,
}

#[derive(Debug, Clone)]
pub struct MatchArm {
    pub pattern: Pattern,
    pub guard: Option<Box<ExprNode>>,
    pub body: Box<ExprNode>,
}

#[derive(Debug, Clone)]
pub enum Pattern {
    Wildcard,
    Ident(String),
    Literal(Literal),
    Tuple(Vec<Pattern>),
    Struct(String, Vec<FieldPattern>),
    Enum(String, Option<String>, Option<Box<Pattern>>),
    Or(Vec<Pattern>),
    Range(Box<ExprNode>, Box<ExprNode>),
}

#[derive(Debug, Clone)]
pub struct FieldPattern {
    pub name: String,
    pub pattern: Pattern,
}

#[derive(Debug, Clone)]
pub struct ForLoopExpr {
    pub pattern: Pattern,
    pub iterable: Box<ExprNode>,
    pub body: Box<ExprNode>,
}

#[derive(Debug, Clone)]
pub struct WhileLoopExpr {
    pub condition: Box<ExprNode>,
    pub body: Box<ExprNode>,
}

#[derive(Debug, Clone)]
pub struct LoopExpr {
    pub body: Box<ExprNode>,
}

#[derive(Debug, Clone)]
pub struct ReturnExpr {
    pub value: Option<Box<ExprNode>>,
}

#[derive(Debug, Clone)]
pub struct AssignmentExpr {
    pub target: Box<ExprNode>,
    pub op: AssignmentOp,
    pub value: Box<ExprNode>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum AssignmentOp {
    Assign,
    AddAssign,
    SubAssign,
    MulAssign,
    DivAssign,
}

#[derive(Debug, Clone)]
pub struct InterpolationExpr {
    pub expr: Box<ExprNode>,
}

#[derive(Debug, Clone)]
pub struct LayoutTagExpr {
    pub tag_name: String,
    pub utilities: Vec<UtilityEntry>,
    pub children: Vec<ExprNode>,
    pub event_handlers: Vec<EventHandler>,
}

#[derive(Debug, Clone)]
pub struct UtilityEntry {
    pub key: String,
    pub value: UtilityValue,
    pub span: Span,
}

#[derive(Debug, Clone)]
pub enum UtilityValue {
    Static(String),
    Dynamic(ExprNode),
    Responsive(Vec<ResponsiveUtility>),
}

#[derive(Debug, Clone)]
pub struct ResponsiveUtility {
    pub breakpoint: Option<String>,
    pub value: UtilityValue,
}

#[derive(Debug, Clone)]
pub struct EventHandler {
    pub event: String,
    pub handler: Box<ExprNode>,
    pub span: Span,
}

#[derive(Debug, Clone)]
pub struct ClosureExpr {
    pub params: Vec<Param>,
    pub body: Box<ExprNode>,
    pub captures: Vec<String>,
}

#[derive(Debug, Clone)]
pub struct Param {
    pub name: String,
    pub ty: Option<TypeAnnotation>,
}

#[derive(Debug, Clone)]
pub struct TypeCastExpr {
    pub expr: Box<ExprNode>,
    pub target_type: TypeAnnotation,
}

#[derive(Debug, Clone)]
pub struct TryExpr {
    pub expr: Box<ExprNode>,
}

#[derive(Debug, Clone)]
pub struct AwaitExpr {
    pub expr: Box<ExprNode>,
}

use crate::ast::stmt::StmtNode;
