use crate::ast::expr::{Expr, LayoutTagExpr, UtilityEntry, UtilityValue};
use crate::ast::module::{Module, ModuleItem};
use crate::ast::stmt::Stmt;
use crate::ast::types::Type;
use crate::error::TergelError;
use crate::ir::ir_types::*;

#[derive(Debug)]
pub struct IrBuilder {
    pub module: IrModule,
    current_function: Option<IrFunction>,
    temp_counter: usize,
}

impl IrBuilder {
    pub fn new() -> Self {
        Self {
            module: IrModule::new(),
            current_function: None,
            temp_counter: 0,
        }
    }

    pub fn build(&mut self, ast: &Module) -> Result<IrModule, TergelError> {
        for item in &ast.items {
            match item {
                ModuleItem::Component(comp) => {
                    let ir_comp = self.build_component(comp)?;
                    self.module.components.push(ir_comp);
                }
                ModuleItem::Function(func) => {
                    let ir_func = self.build_function(func)?;
                    self.module.functions.push(ir_func);
                }
                ModuleItem::Struct(s) => {
                    let fields: Vec<(String, IrType)> = s
                        .fields
                        .iter()
                        .map(|f| (f.name.clone(), self.map_type(&f.ty.ty)))
                        .collect();
                    self.module.types.push(IrType::Struct(IrStructType {
                        name: s.name.clone(),
                        fields,
                    }));
                }
                ModuleItem::Enum(e) => {
                    let variants: Vec<IrEnumVariant> = e
                        .variants
                        .iter()
                        .map(|v| IrEnumVariant {
                            name: v.name.clone(),
                            data: v.data.as_ref().map(|d| match d {
                                crate::ast::component::EnumVariantData::Tuple(types) => {
                                    IrEnumVariantData::Tuple(types.iter().map(|t| self.map_type(&t.ty)).collect())
                                }
                                crate::ast::component::EnumVariantData::Struct(fields) => {
                                    IrEnumVariantData::Struct(
                                        fields.iter().map(|f| (f.name.clone(), self.map_type(&f.ty.ty))).collect(),
                                    )
                                }
                            }),
                        })
                        .collect();
                    self.module.types.push(IrType::Enum(IrEnumType {
                        name: e.name.clone(),
                        variants,
                    }));
                }
                ModuleItem::Trait(t) => {
                    self.module.types.push(IrType::Trait(IrTraitType {
                        name: t.name.clone(),
                        methods: t.methods.iter().map(|m| m.name.clone()).collect(),
                    }));
                }
                ModuleItem::Use(_) | ModuleItem::Impl(_) | ModuleItem::Mod(_) | ModuleItem::Expr(_) => {}
            }
        }

        Ok(self.module.clone())
    }

    fn build_component(
        &mut self,
        comp: &crate::ast::component::Component,
    ) -> Result<IrComponent, TergelError> {
        let params: Vec<(String, IrType)> = comp
            .params
            .iter()
            .map(|p| (p.name.clone(), self.map_type(&p.ty.ty)))
            .collect();

        let mut states = Vec::new();
        let mut computeds = Vec::new();
        let mut layout = None;

        for decl in &comp.body.declarations {
            match &decl.stmt {
                Stmt::State(state) => {
                    let ty = state
                        .ty
                        .as_ref()
                        .map(|t| self.map_type(&t.ty))
                        .unwrap_or(IrType::Infer);
                    states.push(IrState {
                        name: state.name.clone(),
                        ty,
                    });
                }
                Stmt::Computed(comp_stmt) => {
                    let ty = comp_stmt
                        .ty
                        .as_ref()
                        .map(|t| self.map_type(&t.ty))
                        .unwrap_or(IrType::Infer);
                    computeds.push(IrComputed {
                        name: comp_stmt.name.clone(),
                        ty,
                    });
                }
                Stmt::Let(_) | Stmt::Expr(_) => {}
            }
        }

        if let Some(return_expr) = &comp.body.return_expr {
            layout = Some(self.build_layout_expr(&return_expr.expr)?);
        }

        Ok(IrComponent {
            name: comp.name.clone(),
            params,
            states,
            computeds,
            layout,
        })
    }

    fn build_function(
        &mut self,
        func: &crate::ast::component::FunctionDef,
    ) -> Result<IrFunction, TergelError> {
        let params: Vec<(String, IrType)> = func
            .signature
            .params
            .iter()
            .map(|p| (p.name.clone(), self.map_type(&p.ty.ty)))
            .collect();

        let return_type = func
            .signature
            .return_type
            .as_ref()
            .map(|t| self.map_type(&t.ty))
            .unwrap_or(IrType::Void);

        let mut body = Vec::new();
        for stmt in &func.body {
            body.push(self.build_stmt(stmt)?);
        }

        Ok(IrFunction {
            name: func.signature.name.clone(),
            params,
            return_type,
            body,
            is_async: func.signature.is_async,
        })
    }

    fn build_stmt(&mut self, stmt: &crate::ast::stmt::StmtNode) -> Result<IrStmt, TergelError> {
        match &stmt.stmt {
            Stmt::Let(let_stmt) => {
                let initializer = let_stmt
                    .initializer
                    .as_ref()
                    .map(|e| self.build_expr(&e.expr))
                    .transpose()?;
                let ty = let_stmt
                    .ty
                    .as_ref()
                    .map(|t| self.map_type(&t.ty))
                    .unwrap_or(IrType::Infer);

                let name = match &let_stmt.pattern {
                    crate::ast::stmt::Pattern::Ident(n) => n.clone(),
                    _ => self.gen_temp(),
                };

                Ok(IrStmt::Let {
                    name,
                    ty,
                    initializer,
                    is_mut: let_stmt.is_mut,
                })
            }
            Stmt::Expr(expr_node) => {
                let ir_expr = self.build_expr(&expr_node.expr)?;
                Ok(IrStmt::Expr(ir_expr))
            }
            Stmt::State(_) | Stmt::Computed(_) => Ok(IrStmt::Nop),
        }
    }

    fn build_expr(&mut self, expr: &Expr) -> Result<IrExpr, TergelError> {
        match expr {
            Expr::Literal(lit) => match lit {
                crate::ast::expr::Literal::Int(n) => Ok(IrExpr::Literal(IrLiteral::Int(*n))),
                crate::ast::expr::Literal::Float(n) => Ok(IrExpr::Literal(IrLiteral::Float(*n))),
                crate::ast::expr::Literal::Bool(b) => Ok(IrExpr::Literal(IrLiteral::Bool(*b))),
                crate::ast::expr::Literal::Char(c) => Ok(IrExpr::Literal(IrLiteral::Char(*c))),
                crate::ast::expr::Literal::String(s) => Ok(IrExpr::Literal(IrLiteral::String(s.clone()))),
                crate::ast::expr::Literal::StringTemplate(parts) => {
                    let ir_parts: Vec<IrStringTemplatePart> = parts
                        .iter()
                        .map(|p| match p {
                            crate::ast::expr::StringTemplatePart::Literal(s) => {
                                IrStringTemplatePart::Literal(s.clone())
                            }
                            crate::ast::expr::StringTemplatePart::Expr(e) => {
                                IrStringTemplatePart::Expr(Box::new(self.build_expr(&e.expr)?))
                            }
                        })
                        .collect();
                    Ok(IrExpr::Template(ir_parts))
                }
            },
            Expr::Ident(ident) => Ok(IrExpr::Var(ident.name.clone())),
            Expr::Binary(bin) => {
                let left = Box::new(self.build_expr(&bin.left.expr)?);
                let right = Box::new(self.build_expr(&bin.right.expr)?);
                let op = match bin.op {
                    crate::ast::expr::BinaryOp::Add => IrBinaryOp::Add,
                    crate::ast::expr::BinaryOp::Sub => IrBinaryOp::Sub,
                    crate::ast::expr::BinaryOp::Mul => IrBinaryOp::Mul,
                    crate::ast::expr::BinaryOp::Div => IrBinaryOp::Div,
                    crate::ast::expr::BinaryOp::Mod => IrBinaryOp::Mod,
                    crate::ast::expr::BinaryOp::Eq => IrBinaryOp::Eq,
                    crate::ast::expr::BinaryOp::Neq => IrBinaryOp::Neq,
                    crate::ast::expr::BinaryOp::Lt => IrBinaryOp::Lt,
                    crate::ast::expr::BinaryOp::Gt => IrBinaryOp::Gt,
                    crate::ast::expr::BinaryOp::Le => IrBinaryOp::Le,
                    crate::ast::expr::BinaryOp::Ge => IrBinaryOp::Ge,
                    crate::ast::expr::BinaryOp::And => IrBinaryOp::And,
                    crate::ast::expr::BinaryOp::Or => IrBinaryOp::Or,
                };
                Ok(IrExpr::Binary { left, op, right })
            }
            Expr::Unary(unary) => {
                let operand = Box::new(self.build_expr(&unary.operand.expr)?);
                let op = match unary.op {
                    crate::ast::expr::UnaryOp::Neg => IrUnaryOp::Neg,
                    crate::ast::expr::UnaryOp::Not => IrUnaryOp::Not,
                    crate::ast::expr::UnaryOp::Deref => IrUnaryOp::Deref,
                    crate::ast::expr::UnaryOp::AddressOf => IrUnaryOp::AddressOf,
                };
                Ok(IrExpr::Unary { op, operand })
            }
            Expr::If(if_expr) => {
                let condition = Box::new(self.build_expr(&if_expr.condition.expr)?);
                let then_branch = Box::new(self.build_expr(&if_expr.then_branch.expr)?);
                let else_branch = if_expr
                    .else_branch
                    .as_ref()
                    .map(|e| self.build_expr(&e.expr))
                    .transpose()?
                    .map(Box::new);
                Ok(IrExpr::If {
                    condition,
                    then_branch,
                    else_branch,
                })
            }
            Expr::Call(call) => {
                let callee = Box::new(self.build_expr(&call.callee.expr)?);
                let args: Vec<IrExpr> = call
                    .args
                    .iter()
                    .map(|a| self.build_expr(&a.expr))
                    .collect::<Result<_, _>>()?;
                Ok(IrExpr::Call { callee, args })
            }
            Expr::MethodCall(method_call) => {
                let receiver = Box::new(self.build_expr(&method_call.receiver.expr)?);
                let args: Vec<IrExpr> = method_call
                    .args
                    .iter()
                    .map(|a| self.build_expr(&a.expr))
                    .collect::<Result<_, _>>()?;
                Ok(IrExpr::MethodCall {
                    receiver,
                    method: method_call.method.clone(),
                    args,
                })
            }
            Expr::Assignment(assign) => {
                let target = Box::new(self.build_expr(&assign.target.expr)?);
                let value = Box::new(self.build_expr(&assign.value.expr)?);
                let op = match assign.op {
                    crate::ast::expr::AssignmentOp::Assign => IrAssignOp::Assign,
                    crate::ast::expr::AssignmentOp::AddAssign => IrAssignOp::AddAssign,
                    crate::ast::expr::AssignmentOp::SubAssign => IrAssignOp::SubAssign,
                    crate::ast::expr::AssignmentOp::MulAssign => IrAssignOp::MulAssign,
                    crate::ast::expr::AssignmentOp::DivAssign => IrAssignOp::DivAssign,
                };
                Ok(IrExpr::Assign { target, op, value })
            }
            Expr::LayoutTag(layout) => self.build_layout_expr(layout),
            Expr::Block(block) => {
                let mut stmts = Vec::new();
                for stmt in &block.stmts {
                    stmts.push(self.build_stmt(stmt)?);
                }
                let tail = block
                    .tail_expr
                    .as_ref()
                    .map(|e| self.build_expr(&e.expr))
                    .transpose()?
                    .map(Box::new);
                Ok(IrExpr::Block { stmts, tail })
            }
            Expr::Return(ret) => {
                let value = ret
                    .value
                    .as_ref()
                    .map(|e| self.build_expr(&e.expr))
                    .transpose()?
                    .map(Box::new);
                Ok(IrExpr::Return { value })
            }
            Expr::ForLoop(for_loop) => {
                let iterable = Box::new(self.build_expr(&for_loop.iterable.expr)?);
                let body = Box::new(self.build_expr(&for_loop.body.expr)?);
                let pattern = match &for_loop.pattern {
                    crate::ast::stmt::Pattern::Ident(n) => n.clone(),
                    _ => self.gen_temp(),
                };
                Ok(IrExpr::For {
                    pattern,
                    iterable,
                    body,
                })
            }
            Expr::WhileLoop(while_loop) => {
                let condition = Box::new(self.build_expr(&while_loop.condition.expr)?);
                let body = Box::new(self.build_expr(&while_loop.body.expr)?);
                Ok(IrExpr::While { condition, body })
            }
            Expr::Match(match_expr) => {
                let scrutinee = Box::new(self.build_expr(&match_expr.scrutinee.expr)?);
                let arms: Vec<IrMatchArm> = match_expr
                    .arms
                    .iter()
                    .map(|arm| {
                        let pattern = self.build_pattern(&arm.pattern);
                        let body = self.build_expr(&arm.body.expr)?;
                        let guard = arm
                            .guard
                            .as_ref()
                            .map(|g| self.build_expr(&g.expr))
                            .transpose()?
                            .map(Box::new);
                        Ok(IrMatchArm {
                            pattern,
                            guard,
                            body,
                        })
                    })
                    .collect::<Result<_, TergelError>>()?;
                Ok(IrExpr::Match { scrutinee, arms })
            }
            Expr::FieldAccess(field_access) => {
                let target = Box::new(self.build_expr(&field_access.target.expr)?);
                Ok(IrExpr::FieldAccess {
                    target,
                    field: field_access.field.clone(),
                })
            }
            Expr::Index(index) => {
                let target = Box::new(self.build_expr(&index.target.expr)?);
                let index_expr = Box::new(self.build_expr(&index.index.expr)?);
                Ok(IrExpr::Index {
                    target,
                    index: index_expr,
                })
            }
            Expr::TypeCast(cast) => {
                let expr = Box::new(self.build_expr(&cast.expr.expr)?);
                let target_type = self.map_type(&cast.target_type.ty);
                Ok(IrExpr::TypeCast { expr, target_type })
            }
            Expr::Try(try_expr) => {
                let expr = Box::new(self.build_expr(&try_expr.expr)?);
                Ok(IrExpr::Try { expr })
            }
            Expr::Await(await_expr) => {
                let expr = Box::new(self.build_expr(&await_expr.expr)?);
                Ok(IrExpr::Await { expr })
            }
            Expr::Closure(closure) => {
                let params: Vec<(String, Option<IrType>)> = closure
                    .params
                    .iter()
                    .map(|p| {
                        (
                            p.name.clone(),
                            p.ty.as_ref().map(|t| self.map_type(&t.ty)),
                        )
                    })
                    .collect();
                let body = Box::new(self.build_expr(&closure.body.expr)?);
                Ok(IrExpr::Closure { params, body })
            }
            Expr::Loop(loop_expr) => {
                let body = Box::new(self.build_expr(&loop_expr.body.expr)?);
                Ok(IrExpr::Loop { body })
            }
            Expr::Interpolation(interp) => {
                let expr = Box::new(self.build_expr(&interp.expr.expr)?);
                Ok(IrExpr::Interpolation { expr })
            }
        }
    }

    fn build_layout_expr(&mut self, layout: &LayoutTagExpr) -> Result<IrExpr, TergelError> {
        let utilities: Vec<IrUtility> = layout
            .utilities
            .iter()
            .map(|u| {
                let value = match &u.value {
                    UtilityValue::Static(s) => IrUtilityValue::Static(s.clone()),
                    UtilityValue::Dynamic(e) => {
                        IrUtilityValue::Dynamic(Box::new(self.build_expr(&e.expr).unwrap_or(IrExpr::Literal(IrLiteral::String(String::new())))))
                    }
                    UtilityValue::Responsive(responsive) => {
                        let ir_responsive: Vec<IrResponsiveUtility> = responsive
                            .iter()
                            .map(|r| IrResponsiveUtility {
                                breakpoint: r.breakpoint.clone(),
                                value: match &r.value {
                                    UtilityValue::Static(s) => IrUtilityValue::Static(s.clone()),
                                    UtilityValue::Dynamic(e) => IrUtilityValue::Dynamic(Box::new(
                                        self.build_expr(&e.expr).unwrap_or(IrExpr::Literal(IrLiteral::String(String::new()))),
                                    )),
                                    UtilityValue::Responsive(_) => IrUtilityValue::Static(String::new()),
                                },
                            })
                            .collect();
                        IrUtilityValue::Responsive(ir_responsive)
                    }
                };
                IrUtility {
                    key: u.key.clone(),
                    value,
                }
            })
            .collect();

        let children: Vec<IrExpr> = layout
            .children
            .iter()
            .map(|c| self.build_expr(&c.expr))
            .collect::<Result<_, _>>()?;

        Ok(IrExpr::LayoutTag {
            tag_name: layout.tag_name.clone(),
            utilities,
            children,
        })
    }

    fn build_pattern(&mut self, pattern: &crate::ast::expr::Pattern) -> IrPattern {
        match pattern {
            crate::ast::expr::Pattern::Wildcard => IrPattern::Wildcard,
            crate::ast::expr::Pattern::Ident(name) => IrPattern::Ident(name.clone()),
            crate::ast::expr::Pattern::Literal(lit) => match lit {
                crate::ast::expr::Literal::Int(n) => IrPattern::Literal(IrLiteral::Int(*n)),
                crate::ast::expr::Literal::Bool(b) => IrPattern::Literal(IrLiteral::Bool(*b)),
                crate::ast::expr::Literal::Char(c) => IrPattern::Literal(IrLiteral::Char(*c)),
                crate::ast::expr::Literal::String(s) => IrPattern::Literal(IrLiteral::String(s.clone())),
                crate::ast::expr::Literal::Float(n) => IrPattern::Literal(IrLiteral::Float(*n)),
                crate::ast::expr::Literal::StringTemplate(_) => IrPattern::Wildcard,
            },
            crate::ast::expr::Pattern::Tuple(patterns) => {
                let ir_patterns: Vec<IrPattern> = patterns.iter().map(|p| self.build_pattern(p)).collect();
                IrPattern::Tuple(ir_patterns)
            }
            crate::ast::expr::Pattern::Struct(name, fields) => {
                let ir_fields: Vec<(String, IrPattern)> = fields
                    .iter()
                    .map(|f| (f.name.clone(), self.build_pattern(&f.pattern)))
                    .collect();
                IrPattern::Struct(name.clone(), ir_fields)
            }
            crate::ast::expr::Pattern::Enum(name, variant, data) => {
                IrPattern::Enum(
                    name.clone(),
                    variant.clone(),
                    data.as_ref().map(|d| Box::new(self.build_pattern(d))),
                )
            }
            crate::ast::expr::Pattern::Or(patterns) => {
                let ir_patterns: Vec<IrPattern> = patterns.iter().map(|p| self.build_pattern(p)).collect();
                IrPattern::Or(ir_patterns)
            }
            crate::ast::expr::Pattern::Range(start, end) => IrPattern::Range(
                Box::new(self.build_expr(&start.expr).unwrap_or(IrExpr::Literal(IrLiteral::Int(0)))),
                Box::new(self.build_expr(&end.expr).unwrap_or(IrExpr::Literal(IrLiteral::Int(0)))),
            ),
        }
    }

    fn map_type(&self, ty: &Type) -> IrType {
        match ty {
            Type::Primitive(p) => match p {
                crate::ast::types::PrimitiveType::Int => IrType::Int,
                crate::ast::types::PrimitiveType::U8 => IrType::U8,
                crate::ast::types::PrimitiveType::U16 => IrType::U16,
                crate::ast::types::PrimitiveType::U32 => IrType::U32,
                crate::ast::types::PrimitiveType::U64 => IrType::U64,
                crate::ast::types::PrimitiveType::I8 => IrType::I8,
                crate::ast::types::PrimitiveType::I16 => IrType::I16,
                crate::ast::types::PrimitiveType::I32 => IrType::I32,
                crate::ast::types::PrimitiveType::I64 => IrType::I64,
                crate::ast::types::PrimitiveType::F32 => IrType::F32,
                crate::ast::types::PrimitiveType::F64 => IrType::F64,
                crate::ast::types::PrimitiveType::Bool => IrType::Bool,
                crate::ast::types::PrimitiveType::Char => IrType::Char,
                crate::ast::types::PrimitiveType::String => IrType::String,
                crate::ast::types::PrimitiveType::Void => IrType::Void,
            },
            Type::Generic(name, args) => {
                let ir_args: Vec<IrType> = args.iter().map(|a| self.map_type(a)).collect();
                IrType::Generic(name.clone(), ir_args)
            }
            Type::Ref(inner) => IrType::Ref(Box::new(self.map_type(inner))),
            Type::MutRef(inner) => IrType::MutRef(Box::new(self.map_type(inner))),
            Type::RawPtr(inner) => IrType::RawPtr(Box::new(self.map_type(inner))),
            Type::Gc(inner) => IrType::Gc(Box::new(self.map_type(inner))),
            Type::Option(inner) => IrType::Option(Box::new(self.map_type(inner))),
            Type::Result(ok, err) => IrType::Result(
                Box::new(self.map_type(ok)),
                Box::new(self.map_type(err)),
            ),
            Type::Fn(params, ret) => {
                let ir_params: Vec<IrType> = params.iter().map(|p| self.map_type(p)).collect();
                IrType::Fn(ir_params, Box::new(self.map_type(ret)))
            }
            Type::Tuple(types) => {
                let ir_types: Vec<IrType> = types.iter().map(|t| self.map_type(t)).collect();
                IrType::Tuple(ir_types)
            }
            Type::Custom(name) => IrType::Custom(name.clone()),
            Type::Never => IrType::Never,
            Type::Infer => IrType::Infer,
        }
    }

    fn gen_temp(&mut self) -> String {
        let name = format!("_t{}", self.temp_counter);
        self.temp_counter += 1;
        name
    }
}
