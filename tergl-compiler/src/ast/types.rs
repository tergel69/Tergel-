use crate::error::Span;

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Type {
    Primitive(PrimitiveType),
    Generic(String, Vec<Type>),
    Ref(Box<Type>),
    MutRef(Box<Type>),
    RawPtr(Box<Type>),
    Gc(Box<Type>),
    Option(Box<Type>),
    Result(Box<Type>, Box<Type>),
    Fn(Vec<Type>, Box<Type>),
    Tuple(Vec<Type>),
    Custom(String),
    Never,
    Infer,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum PrimitiveType {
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
}

impl Type {
    pub fn is_void(&self) -> bool {
        matches!(self, Type::Primitive(PrimitiveType::Void))
    }

    pub fn display(&self) -> String {
        match self {
            Type::Primitive(p) => match p {
                PrimitiveType::Int => "int".to_string(),
                PrimitiveType::U8 => "u8".to_string(),
                PrimitiveType::U16 => "u16".to_string(),
                PrimitiveType::U32 => "u32".to_string(),
                PrimitiveType::U64 => "u64".to_string(),
                PrimitiveType::I8 => "i8".to_string(),
                PrimitiveType::I16 => "i16".to_string(),
                PrimitiveType::I32 => "i32".to_string(),
                PrimitiveType::I64 => "i64".to_string(),
                PrimitiveType::F32 => "f32".to_string(),
                PrimitiveType::F64 => "f64".to_string(),
                PrimitiveType::Bool => "bool".to_string(),
                PrimitiveType::Char => "char".to_string(),
                PrimitiveType::String => "string".to_string(),
                PrimitiveType::Void => "void".to_string(),
            },
            Type::Generic(name, args) => {
                if args.is_empty() {
                    name.clone()
                } else {
                    let args_str: Vec<String> = args.iter().map(|a| a.display()).collect();
                    format!("{}<{}>", name, args_str.join(", "))
                }
            }
            Type::Ref(t) => format!("Ref<{}>", t.display()),
            Type::MutRef(t) => format!("MutRef<{}>", t.display()),
            Type::RawPtr(t) => format!("RawPtr<{}>", t.display()),
            Type::Gc(t) => format!("Gc<{}>", t.display()),
            Type::Option(t) => format!("Option<{}>", t.display()),
            Type::Result(ok, err) => format!("Result<{}, {}>", ok.display(), err.display()),
            Type::Fn(params, ret) => {
                let params_str: Vec<String> = params.iter().map(|p| p.display()).collect();
                format!("fn({}) -> {}", params_str.join(", "), ret.display())
            }
            Type::Tuple(types) => {
                let types_str: Vec<String> = types.iter().map(|t| t.display()).collect();
                format!("({})", types_str.join(", "))
            }
            Type::Custom(name) => name.clone(),
            Type::Never => "!".to_string(),
            Type::Infer => "_".to_string(),
        }
    }
}

#[derive(Debug, Clone)]
pub struct TypeAnnotation {
    pub ty: Type,
    pub span: Span,
}

#[derive(Debug, Clone)]
pub struct FunctionSignature {
    pub name: String,
    pub params: Vec<Param>,
    pub return_type: Option<TypeAnnotation>,
    pub is_async: bool,
    pub is_pub: bool,
    pub span: Span,
}

#[derive(Debug, Clone)]
pub struct Param {
    pub name: String,
    pub ty: TypeAnnotation,
    pub span: Span,
}
