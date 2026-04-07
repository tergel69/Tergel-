use crate::ast::expr::Expr;
use crate::ast::module::Module;
use crate::ast::stmt::Stmt;
use crate::ast::types::{PrimitiveType, Type};
use crate::error::{Span, TergelError};
use crate::semantic::scope::Scope;

#[derive(Debug, Clone)]
pub struct SignalNode {
    pub name: String,
    pub ty: Type,
    pub dependents: Vec<String>,
}

#[derive(Debug, Clone)]
pub struct SignalGraph {
    pub signals: Vec<SignalNode>,
}

impl SignalGraph {
    pub fn new() -> Self {
        Self { signals: Vec::new() }
    }

    pub fn add_signal(&mut self, name: String, ty: Type) {
        self.signals.push(SignalNode {
            name,
            ty,
            dependents: Vec::new(),
        });
    }

    pub fn add_dependency(&mut self, signal: &str, dependent: &str) {
        if let Some(node) = self.signals.iter_mut().find(|s| s.name == signal) {
            if !node.dependents.contains(&dependent.to_string()) {
                node.dependents.push(dependent.to_string());
            }
        }
    }
}

pub struct TypeChecker {
    pub scope: Scope,
    pub signal_graph: SignalGraph,
    pub errors: Vec<TergelError>,
}

impl TypeChecker {
    pub fn new() -> Self {
        let mut scope = Scope::new();

        scope.insert("true".to_string(), Type::Primitive(PrimitiveType::Bool));
        scope.insert("false".to_string(), Type::Primitive(PrimitiveType::Bool));

        Self {
            scope,
            signal_graph: SignalGraph::new(),
            errors: Vec::new(),
        }
    }

    pub fn check_module(&mut self, module: &Module) -> Result<(), Vec<TergelError>> {
        for item in &module.items {
            match item {
                crate::ast::module::ModuleItem::Component(comp) => {
                    self.check_component(comp);
                }
                crate::ast::module::ModuleItem::Function(func) => {
                    self.check_function(func);
                }
                crate::ast::module::ModuleItem::Use(_) => {}
                crate::ast::module::ModuleItem::Struct(s) => {
                    for field in &s.fields {
                        self.scope.insert(field.name.clone(), field.ty.ty.clone());
                    }
                }
                crate::ast::module::ModuleItem::Enum(e) => {
                    self.scope.insert(e.name.clone(), Type::Custom(e.name.clone()));
                }
                crate::ast::module::ModuleItem::Trait(t) => {
                    self.scope.insert(t.name.clone(), Type::Custom(t.name.clone()));
                }
                crate::ast::module::ModuleItem::Impl(_) => {}
                crate::ast::module::ModuleItem::Mod(_) => {}
                crate::ast::module::ModuleItem::Expr(_) => {}
            }
        }

        if self.errors.is_empty() {
            Ok(())
        } else {
            Err(self.errors.clone())
        }
    }

    fn check_component(&mut self, comp: &crate::ast::component::Component) {
        let mut component_scope = self.scope.child();

        for param in &comp.params {
            component_scope.insert(param.name.clone(), param.ty.ty.clone());
        }

        let mut checker = TypeChecker {
            scope: component_scope,
            signal_graph: SignalGraph::new(),
            errors: Vec::new(),
        };

        for decl in &comp.body.declarations {
            match &decl.stmt {
                Stmt::State(state) => {
                    let ty = if let Some(ty_ann) = &state.ty {
                        ty_ann.ty.clone()
                    } else {
                        checker.infer_expr(&state.initializer.expr).unwrap_or(Type::Infer)
                    };
                    checker.scope.insert(state.name.clone(), ty.clone());
                    checker.signal_graph.add_signal(state.name.clone(), ty);
                }
                Stmt::Computed(comp_stmt) => {
                    let ty = if let Some(ty_ann) = &comp_stmt.ty {
                        ty_ann.ty.clone()
                    } else {
                        checker.infer_expr(&comp_stmt.body.expr).unwrap_or(Type::Infer)
                    };
                    checker.scope.insert(comp_stmt.name.clone(), ty);
                }
                Stmt::Let(let_stmt) => {
                    if let Some(init) = &let_stmt.initializer {
                        let ty = if let Some(ty_ann) = &let_stmt.ty {
                            ty_ann.ty.clone()
                        } else {
                            checker.infer_expr(&init.expr).unwrap_or(Type::Infer)
                        };
                        if let Stmt::Pattern::Ident(name) = &let_stmt.pattern {
                            checker.scope.insert(name.clone(), ty);
                        }
                    }
                }
                Stmt::Expr(expr_node) => {
                    checker.check_expr(expr_node);
                }
            }
        }

        if let Some(return_expr) = &comp.body.return_expr {
            checker.check_expr(return_expr);
        }

        self.errors.extend(checker.errors);
    }

    fn check_function(&mut self, func: &crate::ast::component::FunctionDef) {
        let mut func_scope = self.scope.child();

        for param in &func.signature.params {
            func_scope.insert(param.name.clone(), param.ty.ty.clone());
        }

        let mut checker = TypeChecker {
            scope: func_scope,
            signal_graph: SignalGraph::new(),
            errors: Vec::new(),
        };

        for stmt in &func.body {
            checker.check_stmt(stmt);
        }

        self.errors.extend(checker.errors);
    }

    fn check_stmt(&mut self, stmt: &crate::ast::stmt::StmtNode) {
        match &stmt.stmt {
            Stmt::Let(let_stmt) => {
                if let Some(init) = &let_stmt.initializer {
                    let _ = self.infer_expr(&init.expr);
                }
            }
            Stmt::Expr(expr_node) => {
                self.check_expr(expr_node);
            }
            Stmt::State(_) | Stmt::Computed(_) => {}
        }
    }

    fn check_expr(&mut self, expr: &crate::ast::expr::ExprNode) {
        let _ = self.infer_expr(&expr.expr);
    }

    fn infer_expr(&mut self, expr: &Expr) -> Result<Type, TergelError> {
        match expr {
            Expr::Literal(lit) => match lit {
                crate::ast::expr::Literal::Int(_) => Ok(Type::Primitive(PrimitiveType::Int)),
                crate::ast::expr::Literal::Float(_) => Ok(Type::Primitive(PrimitiveType::F64)),
                crate::ast::expr::Literal::Bool(_) => Ok(Type::Primitive(PrimitiveType::Bool)),
                crate::ast::expr::Literal::Char(_) => Ok(Type::Primitive(PrimitiveType::Char)),
                crate::ast::expr::Literal::String(_) => Ok(Type::Primitive(PrimitiveType::String)),
                crate::ast::expr::Literal::StringTemplate(_) => Ok(Type::Primitive(PrimitiveType::String)),
            },
            Expr::Ident(ident) => {
                if let Some(ty) = self.scope.lookup(&ident.name) {
                    Ok(ty)
                } else {
                    Err(TergelError::Type {
                        message: format!("Undefined variable: '{}'", ident.name),
                        span: Span::unknown(),
                    })
                }
            }
            Expr::Binary(bin) => {
                let left_ty = self.infer_expr(&bin.left.expr)?;
                let right_ty = self.infer_expr(&bin.right.expr)?;

                match bin.op {
                    crate::ast::expr::BinaryOp::Add
                    | crate::ast::expr::BinaryOp::Sub
                    | crate::ast::expr::BinaryOp::Mul
                    | crate::ast::expr::BinaryOp::Div
                    | crate::ast::expr::BinaryOp::Mod => {
                        if left_ty == right_ty {
                            Ok(left_ty)
                        } else {
                            Err(TergelError::Type {
                                message: format!(
                                    "Type mismatch: cannot apply arithmetic operator to '{}' and '{}'",
                                    left_ty.display(),
                                    right_ty.display()
                                ),
                                span: Span::unknown(),
                            })
                        }
                    }
                    crate::ast::expr::BinaryOp::Eq
                    | crate::ast::expr::BinaryOp::Neq
                    | crate::ast::expr::BinaryOp::Lt
                    | crate::ast::expr::BinaryOp::Gt
                    | crate::ast::expr::BinaryOp::Le
                    | crate::ast::expr::BinaryOp::Ge => {
                        Ok(Type::Primitive(PrimitiveType::Bool))
                    }
                    crate::ast::expr::BinaryOp::And | crate::ast::expr::BinaryOp::Or => {
                        if left_ty == Type::Primitive(PrimitiveType::Bool)
                            && right_ty == Type::Primitive(PrimitiveType::Bool)
                        {
                            Ok(Type::Primitive(PrimitiveType::Bool))
                        } else {
                            Err(TergelError::Type {
                                message: "Logical operators require bool operands".to_string(),
                                span: Span::unknown(),
                            })
                        }
                    }
                }
            }
            Expr::Unary(unary) => {
                let operand_ty = self.infer_expr(&unary.operand.expr)?;
                match unary.op {
                    crate::ast::expr::UnaryOp::Neg => {
                        match operand_ty {
                            Type::Primitive(PrimitiveType::Int)
                            | Type::Primitive(PrimitiveType::F64)
                            | Type::Primitive(PrimitiveType::F32)
                            | Type::Primitive(PrimitiveType::I8)
                            | Type::Primitive(PrimitiveType::I16)
                            | Type::Primitive(PrimitiveType::I32)
                            | Type::Primitive(PrimitiveType::I64) => Ok(operand_ty),
                            _ => Err(TergelError::Type {
                                message: "Cannot negate non-numeric type".to_string(),
                                span: Span::unknown(),
                            }),
                        }
                    }
                    crate::ast::expr::UnaryOp::Not => {
                        if operand_ty == Type::Primitive(PrimitiveType::Bool) {
                            Ok(Type::Primitive(PrimitiveType::Bool))
                        } else {
                            Err(TergelError::Type {
                                message: "Cannot negate non-bool type".to_string(),
                                span: Span::unknown(),
                            })
                        }
                    }
                    _ => Ok(operand_ty),
                }
            }
            Expr::If(if_expr) => {
                let cond_ty = self.infer_expr(&if_expr.condition.expr)?;
                if cond_ty != Type::Primitive(PrimitiveType::Bool) {
                    return Err(TergelError::Type {
                        message: "If condition must be bool".to_string(),
                        span: Span::unknown(),
                    });
                }

                let then_ty = self.infer_expr(&if_expr.then_branch.expr)?;

                if let Some(else_branch) = &if_expr.else_branch {
                    let else_ty = self.infer_expr(&else_branch.expr)?;
                    if then_ty == else_ty {
                        Ok(then_ty)
                    } else {
                        Ok(Type::Infer)
                    }
                } else {
                    Ok(Type::Primitive(PrimitiveType::Void))
                }
            }
            Expr::Block(block) => {
                let mut block_scope = self.scope.child();
                let mut prev_scope = std::mem::replace(&mut self.scope, block_scope);

                for stmt in &block.stmts {
                    match &stmt.stmt {
                        Stmt::Let(let_stmt) => {
                            if let Some(init) = &let_stmt.initializer {
                                let _ = self.infer_expr(&init.expr);
                            }
                        }
                        Stmt::Expr(expr_node) => {
                            let _ = self.infer_expr(&expr_node.expr);
                        }
                        _ => {}
                    }
                }

                let result = if let Some(tail) = &block.tail_expr {
                    self.infer_expr(&tail.expr)
                } else {
                    Ok(Type::Primitive(PrimitiveType::Void))
                };

                self.scope = prev_scope;
                result
            }
            Expr::Call(call) => {
                let callee_ty = self.infer_expr(&call.callee.expr)?;
                match callee_ty {
                    Type::Fn(_, ret) => Ok(*ret),
                    _ => Ok(Type::Infer),
                }
            }
            Expr::MethodCall(method_call) => {
                let _ = self.infer_expr(&method_call.receiver.expr)?;
                Ok(Type::Infer)
            }
            Expr::FieldAccess(field_access) => {
                let _ = self.infer_expr(&field_access.target.expr)?;
                Ok(Type::Infer)
            }
            Expr::Assignment(assign) => {
                let value_ty = self.infer_expr(&assign.value.expr)?;
                Ok(value_ty)
            }
            Expr::LayoutTag(layout) => {
                for child in &layout.children {
                    self.check_expr(child);
                }
                Ok(Type::Custom("LayoutNode".to_string()))
            }
            Expr::Return(ret) => {
                if let Some(value) = &ret.value {
                    self.infer_expr(&value.expr)
                } else {
                    Ok(Type::Primitive(PrimitiveType::Void))
                }
            }
            Expr::ForLoop(for_loop) => {
                let _ = self.infer_expr(&for_loop.iterable.expr)?;
                let _ = self.infer_expr(&for_loop.body.expr)?;
                Ok(Type::Primitive(PrimitiveType::Void))
            }
            Expr::WhileLoop(while_loop) => {
                let cond_ty = self.infer_expr(&while_loop.condition.expr)?;
                if cond_ty != Type::Primitive(PrimitiveType::Bool) {
                    return Err(TergelError::Type {
                        message: "While condition must be bool".to_string(),
                        span: Span::unknown(),
                    });
                }
                let _ = self.infer_expr(&while_loop.body.expr)?;
                Ok(Type::Primitive(PrimitiveType::Void))
            }
            Expr::Match(match_expr) => {
                let _ = self.infer_expr(&match_expr.scrutinee.expr)?;
                let mut arm_types = Vec::new();
                for arm in &match_expr.arms {
                    let arm_ty = self.infer_expr(&arm.body.expr)?;
                    arm_types.push(arm_ty);
                }
                if arm_types.is_empty() {
                    Ok(Type::Never)
                } else {
                    Ok(arm_types[0].clone())
                }
            }
            Expr::Closure(closure) => {
                let _ = self.infer_expr(&closure.body.expr)?;
                Ok(Type::Infer)
            }
            Expr::TypeCast(cast) => Ok(cast.target_type.ty.clone()),
            Expr::Try(try_expr) => self.infer_expr(&try_expr.expr),
            Expr::Await(await_expr) => self.infer_expr(&await_expr.expr),
            Expr::Index(index) => {
                let _ = self.infer_expr(&index.target.expr)?;
                let _ = self.infer_expr(&index.index.expr)?;
                Ok(Type::Infer)
            }
            Expr::Unary(_) => Ok(Type::Infer),
            Expr::Loop(loop_expr) => {
                let _ = self.infer_expr(&loop_expr.body.expr)?;
                Ok(Type::Never)
            }
            Expr::Interpolation(_) => Ok(Type::Primitive(PrimitiveType::String)),
        }
    }
}
