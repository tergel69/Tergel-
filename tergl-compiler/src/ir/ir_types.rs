use crate::ast::component::Component;
use crate::error::TergelError;

#[derive(Debug, Clone)]
pub enum IrType {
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
    Generic(String, Vec<IrType>),
    Ref(Box<IrType>),
    MutRef(Box<IrType>),
    RawPtr(Box<IrType>),
    Gc(Box<IrType>),
    Option(Box<IrType>),
    Result(Box<IrType>, Box<IrType>),
    Fn(Vec<IrType>, Box<IrType>),
    Tuple(Vec<IrType>),
    Custom(String),
    Never,
    Infer,
    Struct(IrStructType),
    Enum(IrEnumType),
    Trait(IrTraitType),
}

#[derive(Debug, Clone)]
pub struct IrStructType {
    pub name: String,
    pub fields: Vec<(String, IrType)>,
}

#[derive(Debug, Clone)]
pub struct IrEnumType {
    pub name: String,
    pub variants: Vec<IrEnumVariant>,
}

#[derive(Debug, Clone)]
pub struct IrEnumVariant {
    pub name: String,
    pub data: Option<IrEnumVariantData>,
}

#[derive(Debug, Clone)]
pub enum IrEnumVariantData {
    Tuple(Vec<IrType>),
    Struct(Vec<(String, IrType)>),
}

#[derive(Debug, Clone)]
pub struct IrTraitType {
    pub name: String,
    pub methods: Vec<String>,
}

#[derive(Debug, Clone)]
pub struct IrModule {
    pub components: Vec<IrComponent>,
    pub functions: Vec<IrFunction>,
    pub types: Vec<IrType>,
}

impl IrModule {
    pub fn new() -> Self {
        Self {
            components: Vec::new(),
            functions: Vec::new(),
            types: Vec::new(),
        }
    }
}

#[derive(Debug, Clone)]
pub struct IrComponent {
    pub name: String,
    pub params: Vec<(String, IrType)>,
    pub states: Vec<IrState>,
    pub computeds: Vec<IrComputed>,
    pub layout: Option<IrExpr>,
}

#[derive(Debug, Clone)]
pub struct IrState {
    pub name: String,
    pub ty: IrType,
}

#[derive(Debug, Clone)]
pub struct IrComputed {
    pub name: String,
    pub ty: IrType,
}

#[derive(Debug, Clone)]
pub struct IrFunction {
    pub name: String,
    pub params: Vec<(String, IrType)>,
    pub return_type: IrType,
    pub body: Vec<IrStmt>,
    pub is_async: bool,
}

#[derive(Debug, Clone)]
pub enum IrStmt {
    Let {
        name: String,
        ty: IrType,
        initializer: Option<IrExpr>,
        is_mut: bool,
    },
    Expr(IrExpr),
    Nop,
}

#[derive(Debug, Clone)]
pub enum IrExpr {
    Literal(IrLiteral),
    Var(String),
    Binary {
        left: Box<IrExpr>,
        op: IrBinaryOp,
        right: Box<IrExpr>,
    },
    Unary {
        op: IrUnaryOp,
        operand: Box<IrExpr>,
    },
    If {
        condition: Box<IrExpr>,
        then_branch: Box<IrExpr>,
        else_branch: Option<Box<IrExpr>>,
    },
    Call {
        callee: Box<IrExpr>,
        args: Vec<IrExpr>,
    },
    MethodCall {
        receiver: Box<IrExpr>,
        method: String,
        args: Vec<IrExpr>,
    },
    Assign {
        target: Box<IrExpr>,
        op: IrAssignOp,
        value: Box<IrExpr>,
    },
    LayoutTag {
        tag_name: String,
        utilities: Vec<IrUtility>,
        children: Vec<IrExpr>,
    },
    Block {
        stmts: Vec<IrStmt>,
        tail: Option<Box<IrExpr>>,
    },
    Return {
        value: Option<Box<IrExpr>>,
    },
    For {
        pattern: String,
        iterable: Box<IrExpr>,
        body: Box<IrExpr>,
    },
    While {
        condition: Box<IrExpr>,
        body: Box<IrExpr>,
    },
    Loop {
        body: Box<IrExpr>,
    },
    Match {
        scrutinee: Box<IrExpr>,
        arms: Vec<IrMatchArm>,
    },
    FieldAccess {
        target: Box<IrExpr>,
        field: String,
    },
    Index {
        target: Box<IrExpr>,
        index: Box<IrExpr>,
    },
    TypeCast {
        expr: Box<IrExpr>,
        target_type: IrType,
    },
    Try {
        expr: Box<IrExpr>,
    },
    Await {
        expr: Box<IrExpr>,
    },
    Closure {
        params: Vec<(String, Option<IrType>)>,
        body: Box<IrExpr>,
    },
    Template(Vec<IrStringTemplatePart>),
    Interpolation {
        expr: Box<IrExpr>,
    },
}

#[derive(Debug, Clone)]
pub enum IrStringTemplatePart {
    Literal(String),
    Expr(Box<IrExpr>),
}

#[derive(Debug, Clone)]
pub enum IrLiteral {
    Int(i64),
    Float(f64),
    Bool(bool),
    Char(char),
    String(String),
}

#[derive(Debug, Clone)]
pub enum IrBinaryOp {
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
pub enum IrUnaryOp {
    Neg,
    Not,
    Deref,
    AddressOf,
}

#[derive(Debug, Clone)]
pub enum IrAssignOp {
    Assign,
    AddAssign,
    SubAssign,
    MulAssign,
    DivAssign,
}

#[derive(Debug, Clone)]
pub struct IrUtility {
    pub key: String,
    pub value: IrUtilityValue,
}

#[derive(Debug, Clone)]
pub enum IrUtilityValue {
    Static(String),
    Dynamic(Box<IrExpr>),
    Responsive(Vec<IrResponsiveUtility>),
}

#[derive(Debug, Clone)]
pub struct IrResponsiveUtility {
    pub breakpoint: Option<String>,
    pub value: IrUtilityValue,
}

#[derive(Debug, Clone)]
pub struct IrMatchArm {
    pub pattern: IrPattern,
    pub guard: Option<Box<IrExpr>>,
    pub body: IrExpr,
}

#[derive(Debug, Clone)]
pub enum IrPattern {
    Wildcard,
    Ident(String),
    Literal(IrLiteral),
    Tuple(Vec<IrPattern>),
    Struct(String, Vec<(String, IrPattern)>),
    Enum(String, Option<String>, Option<Box<IrPattern>>),
    Or(Vec<IrPattern>),
    Range(Box<IrExpr>, Box<IrExpr>),
}
