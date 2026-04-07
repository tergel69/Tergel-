use crate::ast::component::{Component, ComponentBody, ComponentParam};
use crate::ast::expr::*;
use crate::ast::module::{ModStmt, Module, ModuleItem, UseStmt};
use crate::ast::stmt::{ComputedStmt, LetStmt, Pattern as StmtPattern, StateStmt, Stmt, StmtNode};
use crate::ast::types::{FunctionSignature, Param as TypeParam, PrimitiveType, Type, TypeAnnotation};
use crate::error::{Span, TergelError};
use crate::tokens::Token;
use crate::tokens::TokenKind;

pub struct Parser {
    tokens: Vec<Token>,
    pos: usize,
}

impl Parser {
    pub fn new(tokens: Vec<Token>) -> Self {
        Self { tokens, pos: 0 }
    }

    pub fn parse_module(&mut self) -> Result<Module, TergelError> {
        let mut items = Vec::new();

        while !self.is_at_end() {
            if self.check(TokenKind::Use) {
                items.push(self.parse_use()?);
            } else if self.check(TokenKind::Component) {
                items.push(ModuleItem::Component(self.parse_component()?));
            } else if self.check(TokenKind::Fn) {
                items.push(ModuleItem::Function(self.parse_function()?));
            } else if self.check(TokenKind::Struct) {
                items.push(ModuleItem::Struct(self.parse_struct()?));
            } else if self.check(TokenKind::Enum) {
                items.push(ModuleItem::Enum(self.parse_enum()?));
            } else if self.check(TokenKind::Trait) {
                items.push(ModuleItem::Trait(self.parse_trait()?));
            } else if self.check(TokenKind::Impl) {
                items.push(ModuleItem::Impl(self.parse_impl()?));
            } else if self.check(TokenKind::Mod) {
                items.push(ModuleItem::Mod(self.parse_mod()?));
            } else {
                self.advance();
            }
        }

        Ok(Module {
            items,
            file_id: 0,
            source: String::new(),
        })
    }

    fn parse_use(&mut self) -> Result<ModuleItem, TergelError> {
        let start = self.current_span();
        self.expect(TokenKind::Use)?;

        let mut path = Vec::new();

        if let TokenKind::Ident(name) = self.current().kind.clone() {
            path.push(name);
            self.advance();
        } else {
            return self.err("Expected identifier after 'use'");
        }

        while self.check(TokenKind::DoubleColon) {
            self.advance();
            if let TokenKind::Ident(name) = self.current().kind.clone() {
                path.push(name);
                self.advance();
            } else {
                return self.err("Expected identifier after '::'");
            }
        }

        let mut items = None;
        if self.check(TokenKind::LBrace) {
            self.advance();
            let mut item_list = Vec::new();
            while !self.check(TokenKind::RBrace) && !self.is_at_end() {
                if let TokenKind::Ident(name) = self.current().kind.clone() {
                    item_list.push(name);
                    self.advance();
                }
                if self.check(TokenKind::Comma) {
                    self.advance();
                }
            }
            self.expect(TokenKind::RBrace)?;
            items = Some(item_list);
        }

        let mut alias = None;
        if self.check(TokenKind::As) {
            self.advance();
            if let TokenKind::Ident(name) = self.current().kind.clone() {
                alias = Some(name);
                self.advance();
            }
        }

        self.expect_semicolon()?;

        Ok(ModuleItem::Use(UseStmt {
            path,
            alias,
            items,
            span: start,
        }))
    }

    fn parse_component(&mut self) -> Result<Component, TergelError> {
        let span = self.current_span();
        self.expect(TokenKind::Component)?;

        let name = self.parse_ident()?;

        self.expect(TokenKind::LParen)?;

        let mut params = Vec::new();
        while !self.check(TokenKind::RParen) && !self.is_at_end() {
            let param_span = self.current_span();
            let param_name = self.parse_ident()?;
            self.expect(TokenKind::Colon)?;
            let param_ty = self.parse_type()?;
            params.push(ComponentParam {
                name: param_name,
                ty: TypeAnnotation {
                    ty: param_ty,
                    span: param_span,
                },
                span: param_span,
            });
            if self.check(TokenKind::Comma) {
                self.advance();
            }
        }

        self.expect(TokenKind::RParen)?;

        let body = self.parse_component_body()?;

        Ok(Component {
            name,
            params,
            body,
            span,
        })
    }

    fn parse_component_body(&mut self) -> Result<ComponentBody, TergelError> {
        self.expect(TokenKind::LBrace)?;

        let mut declarations = Vec::new();
        let mut return_expr = None;

        while !self.check(TokenKind::RBrace) && !self.is_at_end() {
            if self.check(TokenKind::State) {
                declarations.push(StmtNode {
                    stmt: Stmt::State(self.parse_state()?),
                    span: self.current_span(),
                });
            } else if self.check(TokenKind::Computed) {
                declarations.push(StmtNode {
                    stmt: Stmt::Computed(self.parse_computed()?),
                    span: self.current_span(),
                });
            } else if self.check(TokenKind::Let) {
                declarations.push(StmtNode {
                    stmt: Stmt::Let(self.parse_let()?),
                    span: self.current_span(),
                });
            } else if self.check(TokenKind::Fn) {
                declarations.push(StmtNode {
                    stmt: Stmt::Expr(ExprNode::new(
                        Expr::Ident(IdentExpr {
                            name: "__fn_placeholder__".to_string(),
                        }),
                        self.current_span(),
                    )),
                    span: self.current_span(),
                });
            } else if self.check(TokenKind::Return) {
                return_expr = Some(Box::new(self.parse_return_expr()?));
                self.expect_semicolon()?;
            } else {
                let expr = self.parse_expression()?;
                declarations.push(StmtNode {
                    stmt: Stmt::Expr(expr),
                    span: self.current_span(),
                });
                if self.check(TokenKind::Semicolon) {
                    self.advance();
                }
            }
        }

        self.expect(TokenKind::RBrace)?;

        Ok(ComponentBody {
            declarations,
            return_expr,
        })
    }

    fn parse_function(&mut self) -> Result<crate::ast::component::FunctionDef, TergelError> {
        let span = self.current_span();
        self.expect(TokenKind::Fn)?;

        let is_pub = false;
        let name = self.parse_ident()?;

        self.expect(TokenKind::LParen)?;

        let mut params = Vec::new();
        while !self.check(TokenKind::RParen) && !self.is_at_end() {
            let param_span = self.current_span();
            let param_name = self.parse_ident()?;
            self.expect(TokenKind::Colon)?;
            let param_ty = self.parse_type()?;
            params.push(TypeParam {
                name: param_name,
                ty: TypeAnnotation {
                    ty: param_ty,
                    span: param_span,
                },
                span: param_span,
            });
            if self.check(TokenKind::Comma) {
                self.advance();
            }
        }

        self.expect(TokenKind::RParen)?;

        let mut return_type = None;
        if self.check(TokenKind::Arrow) {
            self.advance();
            return_type = Some(TypeAnnotation {
                ty: self.parse_type()?,
                span: self.current_span(),
            });
        }

        let signature = FunctionSignature {
            name,
            params,
            return_type,
            is_async: false,
            is_pub,
            span,
        };

        let body = self.parse_block()?;

        Ok(crate::ast::component::FunctionDef { signature, body })
    }

    fn parse_struct(&mut self) -> Result<crate::ast::component::StructDef, TergelError> {
        let span = self.current_span();
        self.expect(TokenKind::Struct)?;

        let name = self.parse_ident()?;

        self.expect(TokenKind::LBrace)?;

        let mut fields = Vec::new();
        while !self.check(TokenKind::RBrace) && !self.is_at_end() {
            let field_span = self.current_span();
            let field_name = self.parse_ident()?;
            self.expect(TokenKind::Colon)?;
            let field_ty = self.parse_type()?;
            fields.push(crate::ast::component::StructField {
                name: field_name,
                ty: TypeAnnotation {
                    ty: field_ty,
                    span: field_span,
                },
                span: field_span,
            });
            if self.check(TokenKind::Comma) {
                self.advance();
            }
        }

        self.expect(TokenKind::RBrace)?;

        Ok(crate::ast::component::StructDef {
            name,
            fields,
            span,
        })
    }

    fn parse_enum(&mut self) -> Result<crate::ast::component::EnumDef, TergelError> {
        let span = self.current_span();
        self.expect(TokenKind::Enum)?;

        let name = self.parse_ident()?;

        self.expect(TokenKind::LBrace)?;

        let mut variants = Vec::new();
        while !self.check(TokenKind::RBrace) && !self.is_at_end() {
            let variant_span = self.current_span();
            let variant_name = self.parse_ident()?;

            let data = if self.check(TokenKind::LParen) {
                self.advance();
                let mut types = Vec::new();
                while !self.check(TokenKind::RParen) && !self.is_at_end() {
                    types.push(TypeAnnotation {
                        ty: self.parse_type()?,
                        span: self.current_span(),
                    });
                    if self.check(TokenKind::Comma) {
                        self.advance();
                    }
                }
                self.expect(TokenKind::RParen)?;
                Some(crate::ast::component::EnumVariantData::Tuple(types))
            } else if self.check(TokenKind::LBrace) {
                self.advance();
                let mut fields = Vec::new();
                while !self.check(TokenKind::RBrace) && !self.is_at_end() {
                    let field_span = self.current_span();
                    let field_name = self.parse_ident()?;
                    self.expect(TokenKind::Colon)?;
                    let field_ty = self.parse_type()?;
                    fields.push(crate::ast::component::StructField {
                        name: field_name,
                        ty: TypeAnnotation {
                            ty: field_ty,
                            span: field_span,
                        },
                        span: field_span,
                    });
                    if self.check(TokenKind::Comma) {
                        self.advance();
                    }
                }
                self.expect(TokenKind::RBrace)?;
                Some(crate::ast::component::EnumVariantData::Struct(fields))
            } else {
                None
            };

            variants.push(crate::ast::component::EnumVariant {
                name: variant_name,
                data,
                span: variant_span,
            });

            if self.check(TokenKind::Comma) {
                self.advance();
            }
        }

        self.expect(TokenKind::RBrace)?;

        Ok(crate::ast::component::EnumDef {
            name,
            variants,
            span,
        })
    }

    fn parse_trait(&mut self) -> Result<crate::ast::component::TraitDef, TergelError> {
        let span = self.current_span();
        self.expect(TokenKind::Trait)?;

        let name = self.parse_ident()?;

        self.expect(TokenKind::LBrace)?;

        let mut methods = Vec::new();
        while !self.check(TokenKind::RBrace) && !self.is_at_end() {
            if self.check(TokenKind::Fn) {
                let fn_span = self.current_span();
                self.advance();
                let fn_name = self.parse_ident()?;

                self.expect(TokenKind::LParen)?;
                let mut params = Vec::new();
                while !self.check(TokenKind::RParen) && !self.is_at_end() {
                    let param_span = self.current_span();
                    let param_name = self.parse_ident()?;
                    self.expect(TokenKind::Colon)?;
                    let param_ty = self.parse_type()?;
                    params.push(TypeParam {
                        name: param_name,
                        ty: TypeAnnotation {
                            ty: param_ty,
                            span: param_span,
                        },
                        span: param_span,
                    });
                    if self.check(TokenKind::Comma) {
                        self.advance();
                    }
                }
                self.expect(TokenKind::RParen)?;

                let mut return_type = None;
                if self.check(TokenKind::Arrow) {
                    self.advance();
                    return_type = Some(TypeAnnotation {
                        ty: self.parse_type()?,
                        span: self.current_span(),
                    });
                }

                methods.push(FunctionSignature {
                    name: fn_name,
                    params,
                    return_type,
                    is_async: false,
                    is_pub: false,
                    span: fn_span,
                });

                if self.check(TokenKind::Semicolon) {
                    self.advance();
                }
            } else {
                self.advance();
            }
        }

        self.expect(TokenKind::RBrace)?;

        Ok(crate::ast::component::TraitDef {
            name,
            methods,
            span,
        })
    }

    fn parse_impl(&mut self) -> Result<crate::ast::component::ImplBlock, TergelError> {
        let span = self.current_span();
        self.expect(TokenKind::Impl)?;

        let target = if self.check(TokenKind::Ident) {
            let trait_name = self.parse_ident()?;
            if self.check(TokenKind::For) {
                self.advance();
                let ty = self.parse_type()?;
                crate::ast::component::ImplTarget::Trait(trait_name, ty)
            } else {
                crate::ast::component::ImplTarget::Type(Type::Custom(trait_name))
            }
        } else {
            let ty = self.parse_type()?;
            crate::ast::component::ImplTarget::Type(ty)
        };

        self.expect(TokenKind::LBrace)?;

        let mut methods = Vec::new();
        while !self.check(TokenKind::RBrace) && !self.is_at_end() {
            if self.check(TokenKind::Fn) {
                methods.push(self.parse_function()?);
            } else {
                self.advance();
            }
        }

        self.expect(TokenKind::RBrace)?;

        Ok(crate::ast::component::ImplBlock {
            target,
            methods,
            span,
        })
    }

    fn parse_mod(&mut self) -> Result<ModuleItem, TergelError> {
        let span = self.current_span();
        self.expect(TokenKind::Mod)?;

        let name = self.parse_ident()?;
        self.expect_semicolon()?;

        Ok(ModuleItem::Mod(ModStmt { name, span }))
    }

    fn parse_state(&mut self) -> Result<StateStmt, TergelError> {
        self.expect(TokenKind::State)?;

        let name = self.parse_ident()?;

        let mut ty = None;
        if self.check(TokenKind::Colon) {
            self.advance();
            ty = Some(TypeAnnotation {
                ty: self.parse_type()?,
                span: self.current_span(),
            });
        }

        self.expect(TokenKind::Eq)?;

        let initializer = self.parse_expression()?;
        self.expect_semicolon()?;

        Ok(StateStmt {
            name,
            ty,
            initializer,
        })
    }

    fn parse_computed(&mut self) -> Result<ComputedStmt, TergelError> {
        self.expect(TokenKind::Computed)?;

        let name = self.parse_ident()?;

        let mut ty = None;
        if self.check(TokenKind::Colon) {
            self.advance();
            ty = Some(TypeAnnotation {
                ty: self.parse_type()?,
                span: self.current_span(),
            });
        }

        self.expect(TokenKind::Eq)?;

        let body = self.parse_expression()?;
        self.expect_semicolon()?;

        Ok(ComputedStmt { name, ty, body })
    }

    fn parse_let(&mut self) -> Result<LetStmt, TergelError> {
        self.expect(TokenKind::Let)?;

        let is_mut = if self.check(TokenKind::Mut) {
            self.advance();
            true
        } else {
            false
        };

        let is_const = false;

        let pattern = if let TokenKind::Ident(name) = &self.current().kind {
            let n = name.clone();
            self.advance();
            StmtPattern::Ident(n)
        } else {
            return self.err("Expected identifier in let binding");
        };

        let mut ty = None;
        if self.check(TokenKind::Colon) {
            self.advance();
            ty = Some(TypeAnnotation {
                ty: self.parse_type()?,
                span: self.current_span(),
            });
        }

        let mut initializer = None;
        if self.check(TokenKind::Eq) {
            self.advance();
            initializer = Some(self.parse_expression()?);
        }

        self.expect_semicolon()?;

        Ok(LetStmt {
            is_mut,
            is_const,
            pattern,
            ty,
            initializer,
        })
    }

    fn parse_return_expr(&mut self) -> Result<ExprNode, TergelError> {
        let span = self.current_span();
        self.expect(TokenKind::Return)?;

        let value = if !self.check(TokenKind::Semicolon) && !self.check(TokenKind::RBrace) && !self.is_at_end() {
            Some(Box::new(self.parse_expression()?))
        } else {
            None
        };

        Ok(ExprNode::new(Expr::Return(ReturnExpr { value }), span))
    }

    fn parse_type(&mut self) -> Result<Type, TergelError> {
        let span = self.current_span();

        match &self.current().kind {
            TokenKind::Int => { self.advance(); Ok(Type::Primitive(PrimitiveType::Int)) }
            TokenKind::U8 => { self.advance(); Ok(Type::Primitive(PrimitiveType::U8)) }
            TokenKind::U16 => { self.advance(); Ok(Type::Primitive(PrimitiveType::U16)) }
            TokenKind::U32 => { self.advance(); Ok(Type::Primitive(PrimitiveType::U32)) }
            TokenKind::U64 => { self.advance(); Ok(Type::Primitive(PrimitiveType::U64)) }
            TokenKind::I8 => { self.advance(); Ok(Type::Primitive(PrimitiveType::I8)) }
            TokenKind::I16 => { self.advance(); Ok(Type::Primitive(PrimitiveType::I16)) }
            TokenKind::I32 => { self.advance(); Ok(Type::Primitive(PrimitiveType::I32)) }
            TokenKind::I64 => { self.advance(); Ok(Type::Primitive(PrimitiveType::I64)) }
            TokenKind::F32 => { self.advance(); Ok(Type::Primitive(PrimitiveType::F32)) }
            TokenKind::F64 => { self.advance(); Ok(Type::Primitive(PrimitiveType::F64)) }
            TokenKind::Bool => { self.advance(); Ok(Type::Primitive(PrimitiveType::Bool)) }
            TokenKind::Char => { self.advance(); Ok(Type::Primitive(PrimitiveType::Char)) }
            TokenKind::String => { self.advance(); Ok(Type::Primitive(PrimitiveType::String)) }
            TokenKind::Void => { self.advance(); Ok(Type::Primitive(PrimitiveType::Void)) }
            TokenKind::Ident(name) => {
                let type_name = name.clone();
                self.advance();

                if self.check(TokenKind::LAngle) {
                    self.advance();
                    let mut args = Vec::new();
                    while !self.check(TokenKind::RAngle) && !self.is_at_end() {
                        args.push(self.parse_type()?);
                        if self.check(TokenKind::Comma) {
                            self.advance();
                        }
                    }
                    self.expect(TokenKind::RAngle)?;
                    Ok(Type::Generic(type_name, args))
                } else {
                    Ok(Type::Custom(type_name))
                }
            }
            _ => self.err("Expected type"),
        }
    }

    fn parse_expression(&mut self) -> Result<ExprNode, TergelError> {
        self.parse_assignment()
    }

    fn parse_assignment(&mut self) -> Result<ExprNode, TergelError> {
        let left = self.parse_or()?;

        if self.check(TokenKind::Eq) {
            let span = self.current_span();
            self.advance();
            let value = self.parse_assignment()?;
            Ok(ExprNode::new(
                Expr::Assignment(AssignmentExpr {
                    target: Box::new(left),
                    op: AssignmentOp::Assign,
                    value: Box::new(value),
                }),
                span,
            ))
        } else if self.check(TokenKind::PlusEq) {
            let span = self.current_span();
            self.advance();
            let value = self.parse_assignment()?;
            Ok(ExprNode::new(
                Expr::Assignment(AssignmentExpr {
                    target: Box::new(left),
                    op: AssignmentOp::AddAssign,
                    value: Box::new(value),
                }),
                span,
            ))
        } else if self.check(TokenKind::MinusEq) {
            let span = self.current_span();
            self.advance();
            let value = self.parse_assignment()?;
            Ok(ExprNode::new(
                Expr::Assignment(AssignmentExpr {
                    target: Box::new(left),
                    op: AssignmentOp::SubAssign,
                    value: Box::new(value),
                }),
                span,
            ))
        } else {
            Ok(left)
        }
    }

    fn parse_or(&mut self) -> Result<ExprNode, TergelError> {
        let mut left = self.parse_and()?;

        while self.check(TokenKind::Or) {
            let span = self.current_span();
            self.advance();
            let right = self.parse_and()?;
            left = ExprNode::new(
                Expr::Binary(BinaryExpr {
                    left: Box::new(left),
                    op: BinaryOp::Or,
                    right: Box::new(right),
                }),
                span,
            );
        }

        Ok(left)
    }

    fn parse_and(&mut self) -> Result<ExprNode, TergelError> {
        let mut left = self.parse_equality()?;

        while self.check(TokenKind::And) {
            let span = self.current_span();
            self.advance();
            let right = self.parse_equality()?;
            left = ExprNode::new(
                Expr::Binary(BinaryExpr {
                    left: Box::new(left),
                    op: BinaryOp::And,
                    right: Box::new(right),
                }),
                span,
            );
        }

        Ok(left)
    }

    fn parse_equality(&mut self) -> Result<ExprNode, TergelError> {
        let mut left = self.parse_comparison()?;

        while self.check(TokenKind::EqEq) || self.check(TokenKind::Neq) {
            let span = self.current_span();
            let op = if self.check(TokenKind::EqEq) {
                self.advance();
                BinaryOp::Eq
            } else {
                self.advance();
                BinaryOp::Neq
            };
            let right = self.parse_comparison()?;
            left = ExprNode::new(
                Expr::Binary(BinaryExpr {
                    left: Box::new(left),
                    op,
                    right: Box::new(right),
                }),
                span,
            );
        }

        Ok(left)
    }

    fn parse_comparison(&mut self) -> Result<ExprNode, TergelError> {
        let mut left = self.parse_term()?;

        while self.check(TokenKind::Lt) || self.check(TokenKind::Gt) || self.check(TokenKind::Le) || self.check(TokenKind::Ge) {
            let span = self.current_span();
            let op = if self.check(TokenKind::Lt) {
                self.advance();
                BinaryOp::Lt
            } else if self.check(TokenKind::Gt) {
                self.advance();
                BinaryOp::Gt
            } else if self.check(TokenKind::Le) {
                self.advance();
                BinaryOp::Le
            } else {
                self.advance();
                BinaryOp::Ge
            };
            let right = self.parse_term()?;
            left = ExprNode::new(
                Expr::Binary(BinaryExpr {
                    left: Box::new(left),
                    op,
                    right: Box::new(right),
                }),
                span,
            );
        }

        Ok(left)
    }

    fn parse_term(&mut self) -> Result<ExprNode, TergelError> {
        let mut left = self.parse_factor()?;

        while self.check(TokenKind::Plus) || self.check(TokenKind::Minus) {
            let span = self.current_span();
            let op = if self.check(TokenKind::Plus) {
                self.advance();
                BinaryOp::Add
            } else {
                self.advance();
                BinaryOp::Sub
            };
            let right = self.parse_factor()?;
            left = ExprNode::new(
                Expr::Binary(BinaryExpr {
                    left: Box::new(left),
                    op,
                    right: Box::new(right),
                }),
                span,
            );
        }

        Ok(left)
    }

    fn parse_factor(&mut self) -> Result<ExprNode, TergelError> {
        let mut left = self.parse_unary()?;

        while self.check(TokenKind::Star) || self.check(TokenKind::Slash) || self.check(TokenKind::Percent) {
            let span = self.current_span();
            let op = if self.check(TokenKind::Star) {
                self.advance();
                BinaryOp::Mul
            } else if self.check(TokenKind::Slash) {
                self.advance();
                BinaryOp::Div
            } else {
                self.advance();
                BinaryOp::Mod
            };
            let right = self.parse_unary()?;
            left = ExprNode::new(
                Expr::Binary(BinaryExpr {
                    left: Box::new(left),
                    op,
                    right: Box::new(right),
                }),
                span,
            );
        }

        Ok(left)
    }

    fn parse_unary(&mut self) -> Result<ExprNode, TergelError> {
        if self.check(TokenKind::Minus) || self.check(TokenKind::Not) {
            let span = self.current_span();
            let op = if self.check(TokenKind::Minus) {
                self.advance();
                UnaryOp::Neg
            } else {
                self.advance();
                UnaryOp::Not
            };
            let operand = self.parse_unary()?;
            return Ok(ExprNode::new(
                Expr::Unary(UnaryExpr {
                    op,
                    operand: Box::new(operand),
                }),
                span,
            ));
        }

        self.parse_postfix()
    }

    fn parse_postfix(&mut self) -> Result<ExprNode, TergelError> {
        let mut expr = self.parse_primary()?;

        loop {
            if self.check(TokenKind::Dot) {
                self.advance();
                if let TokenKind::Ident(field) = &self.current().kind {
                    let field_name = field.clone();
                    self.advance();

                    if self.check(TokenKind::LParen) {
                        self.advance();
                        let mut args = Vec::new();
                        while !self.check(TokenKind::RParen) && !self.is_at_end() {
                            args.push(self.parse_expression()?);
                            if self.check(TokenKind::Comma) {
                                self.advance();
                            }
                        }
                        self.expect(TokenKind::RParen)?;

                        let span = expr.span;
                        expr = ExprNode::new(
                            Expr::MethodCall(MethodCallExpr {
                                receiver: Box::new(expr),
                                method: field_name,
                                args,
                            }),
                            span,
                        );
                    } else {
                        let span = expr.span;
                        expr = ExprNode::new(
                            Expr::FieldAccess(FieldAccessExpr {
                                target: Box::new(expr),
                                field: field_name,
                            }),
                            span,
                        );
                    }
                } else {
                    return self.err("Expected field name after '.'");
                }
            } else if self.check(TokenKind::LBracket) {
                self.advance();
                let index = self.parse_expression()?;
                self.expect(TokenKind::RBracket)?;

                let span = expr.span;
                expr = ExprNode::new(
                    Expr::Index(IndexExpr {
                        target: Box::new(expr),
                        index: Box::new(index),
                    }),
                    span,
                );
            } else if self.check(TokenKind::LParen) {
                self.advance();
                let mut args = Vec::new();
                while !self.check(TokenKind::RParen) && !self.is_at_end() {
                    args.push(self.parse_expression()?);
                    if self.check(TokenKind::Comma) {
                        self.advance();
                    }
                }
                self.expect(TokenKind::RParen)?;

                let span = expr.span;
                expr = ExprNode::new(
                    Expr::Call(CallExpr {
                        callee: Box::new(expr),
                        args,
                    }),
                    span,
                );
            } else if self.check(TokenKind::LAngle) {
                let span = self.current_span();
                self.advance();

                let mut utilities = Vec::new();
                let mut event_handlers = Vec::new();
                let mut children = Vec::new();

                while !self.check(TokenKind::RAngle) && !self.is_at_end() {
                    if self.check(TokenKind::UtilityKey) {
                        if let TokenKind::UtilityKey(key) = &self.current().kind {
                            let key_name = key.clone();
                            let util_span = self.current_span();
                            self.advance();

                            self.expect(TokenKind::Colon)?;

                            let value = self.parse_utility_value()?;
                            utilities.push(UtilityEntry {
                                key: key_name,
                                value,
                                span: util_span,
                            });
                        }
                    } else {
                        break;
                    }

                    if self.check(TokenKind::Comma) {
                        self.advance();
                    }
                }

                self.expect(TokenKind::RAngle)?;

                let mut tag_children = Vec::new();
                if self.check(TokenKind::LBrace) {
                    self.advance();
                    while !self.check(TokenKind::RBrace) && !self.is_at_end() {
                        if self.check(TokenKind::Ident) || self.check(TokenKind::UtilityKey) {
                            tag_children.push(self.parse_layout_tag()?);
                        } else {
                            let expr = self.parse_expression()?;
                            tag_children.push(expr);
                            if self.check(TokenKind::Semicolon) {
                                self.advance();
                            }
                        }
                    }
                    self.expect(TokenKind::RBrace)?;
                }

                children = tag_children;

                if let Expr::Ident(ident) = &expr.expr {
                    expr = ExprNode::new(
                        Expr::LayoutTag(LayoutTagExpr {
                            tag_name: ident.name.clone(),
                            utilities,
                            children,
                            event_handlers,
                        }),
                        span,
                    );
                }
            } else {
                break;
            }
        }

        Ok(expr)
    }

    fn parse_utility_value(&mut self) -> Result<UtilityValue, TergelError> {
        if self.check(TokenKind::If) {
            let expr = self.parse_if_expr()?;
            Ok(UtilityValue::Dynamic(ExprNode::new(expr, expr.span)))
        } else if self.check(TokenKind::LBrace) {
            let span = self.current_span();
            self.advance();
            let expr = self.parse_expression()?;
            self.expect(TokenKind::RBrace)?;
            Ok(UtilityValue::Dynamic(expr))
        } else if self.check(TokenKind::Ident) {
            if let TokenKind::Ident(val) = &self.current().kind {
                let value = val.clone();
                self.advance();
                Ok(UtilityValue::Static(value))
            } else {
                self.err("Expected utility value")
            }
        } else if self.check(TokenKind::UtilityValue) {
            if let TokenKind::UtilityValue(val) = &self.current().kind {
                let value = val.clone();
                self.advance();
                Ok(UtilityValue::Static(value))
            } else {
                self.err("Expected utility value")
            }
        } else if self.check(TokenKind::IntLiteral(_)) {
            if let TokenKind::IntLiteral(n) = &self.current().kind {
                let value = n.to_string();
                self.advance();
                Ok(UtilityValue::Static(value))
            } else {
                self.err("Expected utility value")
            }
        } else {
            let expr = self.parse_expression()?;
            Ok(UtilityValue::Dynamic(expr))
        }
    }

    fn parse_primary(&mut self) -> Result<ExprNode, TergelError> {
        let span = self.current_span();

        match &self.current().kind {
            TokenKind::IntLiteral(n) => {
                let val = *n;
                self.advance();
                Ok(ExprNode::new(Expr::Literal(Literal::Int(val)), span))
            }
            TokenKind::FloatLiteral(n) => {
                let val = *n;
                self.advance();
                Ok(ExprNode::new(Expr::Literal(Literal::Float(val)), span))
            }
            TokenKind::BoolLiteral(b) => {
                let val = *b;
                self.advance();
                Ok(ExprNode::new(Expr::Literal(Literal::Bool(val)), span))
            }
            TokenKind::CharLiteral(c) => {
                let val = *c;
                self.advance();
                Ok(ExprNode::new(Expr::Literal(Literal::Char(val)), span))
            }
            TokenKind::StringLiteral(s) => {
                let val = s.clone();
                self.advance();
                Ok(ExprNode::new(Expr::Literal(Literal::String(val)), span))
            }
            TokenKind::Ident(name) => {
                let n = name.clone();
                self.advance();
                Ok(ExprNode::new(Expr::Ident(IdentExpr { name: n }), span))
            }
            TokenKind::LAngle => {
                self.parse_layout_tag()
            }
            TokenKind::LParen => {
                self.advance();
                let expr = self.parse_expression()?;
                self.expect(TokenKind::RParen)?;
                Ok(expr)
            }
            TokenKind::LBrace => {
                self.parse_block()
            }
            TokenKind::If => {
                self.parse_if_expr()
            }
            TokenKind::For => {
                self.parse_for_expr()
            }
            TokenKind::While => {
                self.parse_while_expr()
            }
            TokenKind::Match => {
                self.parse_match_expr()
            }
            _ => self.err(&format!("Unexpected token: {}", self.current().kind)),
        }
    }

    fn parse_layout_tag(&mut self) -> Result<ExprNode, TergelError> {
        let span = self.current_span();
        self.expect(TokenKind::LAngle)?;

        let tag_name = if let TokenKind::Ident(name) = &self.current().kind {
            let n = name.clone();
            self.advance();
            n
        } else {
            return self.err("Expected tag name after '<'");
        };

        let mut utilities = Vec::new();
        let mut event_handlers = Vec::new();

        while !self.check(TokenKind::RAngle) && !self.is_at_end() {
            if self.check(TokenKind::UtilityKey) {
                if let TokenKind::UtilityKey(key) = &self.current().kind {
                    let key_name = key.clone();
                    let util_span = self.current_span();
                    self.advance();
                    self.expect(TokenKind::Colon)?;
                    let value = self.parse_utility_value()?;
                    utilities.push(UtilityEntry {
                        key: key_name,
                        value,
                        span: util_span,
                    });
                }
            } else {
                break;
            }

            if self.check(TokenKind::Comma) {
                self.advance();
            }
        }

        self.expect(TokenKind::RAngle)?;

        let mut children = Vec::new();
        if self.check(TokenKind::LBrace) {
            self.advance();
            while !self.check(TokenKind::RBrace) && !self.is_at_end() {
                if self.check(TokenKind::Ident) {
                    children.push(self.parse_layout_tag()?);
                } else {
                    let expr = self.parse_expression()?;
                    children.push(expr);
                    if self.check(TokenKind::Semicolon) {
                        self.advance();
                    }
                }
            }
            self.expect(TokenKind::RBrace)?;
        }

        Ok(ExprNode::new(
            Expr::LayoutTag(LayoutTagExpr {
                tag_name,
                utilities,
                children,
                event_handlers,
            }),
            span,
        ))
    }

    fn parse_if_expr(&mut self) -> Result<ExprNode, TergelError> {
        let span = self.current_span();
        self.expect(TokenKind::If)?;

        let condition = self.parse_expression()?;
        let then_branch = self.parse_block()?;

        let else_branch = if self.check(TokenKind::Else) {
            self.advance();
            if self.check(TokenKind::If) {
                Some(Box::new(self.parse_if_expr()?))
            } else {
                Some(Box::new(self.parse_block()?))
            }
        } else {
            None
        };

        Ok(ExprNode::new(
            Expr::If(IfExpr {
                condition: Box::new(condition),
                then_branch: Box::new(then_branch),
                else_branch,
            }),
            span,
        ))
    }

    fn parse_for_expr(&mut self) -> Result<ExprNode, TergelError> {
        let span = self.current_span();
        self.expect(TokenKind::For)?;

        let pattern = if let TokenKind::Ident(name) = &self.current().kind {
            let n = name.clone();
            self.advance();
            StmtPattern::Ident(n)
        } else {
            return self.err("Expected identifier in for loop");
        };

        self.expect(TokenKind::In)?;

        let iterable = self.parse_expression()?;
        let body = self.parse_block()?;

        Ok(ExprNode::new(
            Expr::ForLoop(ForLoopExpr {
                pattern,
                iterable: Box::new(iterable),
                body: Box::new(body),
            }),
            span,
        ))
    }

    fn parse_while_expr(&mut self) -> Result<ExprNode, TergelError> {
        let span = self.current_span();
        self.expect(TokenKind::While)?;

        let condition = self.parse_expression()?;
        let body = self.parse_block()?;

        Ok(ExprNode::new(
            Expr::WhileLoop(WhileLoopExpr {
                condition: Box::new(condition),
                body: Box::new(body),
            }),
            span,
        ))
    }

    fn parse_match_expr(&mut self) -> Result<ExprNode, TergelError> {
        let span = self.current_span();
        self.expect(TokenKind::Match)?;

        let scrutinee = self.parse_expression()?;

        self.expect(TokenKind::LBrace)?;

        let mut arms = Vec::new();
        while !self.check(TokenKind::RBrace) && !self.is_at_end() {
            let pattern = self.parse_pattern()?;

            let guard = if self.check(TokenKind::If) {
                self.advance();
                Some(Box::new(self.parse_expression()?))
            } else {
                None
            };

            self.expect(TokenKind::FatArrow)?;

            let body = self.parse_expression()?;

            if self.check(TokenKind::Comma) {
                self.advance();
            }

            arms.push(MatchArm {
                pattern,
                guard,
                body: Box::new(body),
            });
        }

        self.expect(TokenKind::RBrace)?;

        Ok(ExprNode::new(
            Expr::Match(MatchExpr {
                scrutinee: Box::new(scrutinee),
                arms,
            }),
            span,
        ))
    }

    fn parse_pattern(&mut self) -> Result<Pattern, TergelError> {
        if self.check(TokenKind::Ident) {
            if let TokenKind::Ident(name) = &self.current().kind {
                let n = name.clone();
                self.advance();
                if n == "_" {
                    Ok(Pattern::Wildcard)
                } else {
                    Ok(Pattern::Ident(n))
                }
            } else {
                self.err("Expected pattern")
            }
        } else {
            self.err("Expected pattern")
        }
    }

    fn parse_block(&mut self) -> Result<ExprNode, TergelError> {
        let span = self.current_span();
        self.expect(TokenKind::LBrace)?;

        let mut stmts = Vec::new();
        let mut tail_expr = None;

        while !self.check(TokenKind::RBrace) && !self.is_at_end() {
            if self.check(TokenKind::Let) {
                stmts.push(StmtNode {
                    stmt: Stmt::Let(self.parse_let()?),
                    span: self.current_span(),
                });
            } else if self.check(TokenKind::Return) {
                tail_expr = Some(Box::new(self.parse_return_expr()?));
                if self.check(TokenKind::Semicolon) {
                    self.advance();
                }
            } else {
                let expr = self.parse_expression()?;
                if self.check(TokenKind::Semicolon) {
                    self.advance();
                    stmts.push(StmtNode {
                        stmt: Stmt::Expr(expr),
                        span: self.current_span(),
                    });
                } else if !self.check(TokenKind::RBrace) {
                    tail_expr = Some(Box::new(expr));
                } else {
                    tail_expr = Some(Box::new(expr));
                }
            }
        }

        self.expect(TokenKind::RBrace)?;

        Ok(ExprNode::new(
            Expr::Block(BlockExpr { stmts, tail_expr }),
            span,
        ))
    }

    fn parse_ident(&mut self) -> Result<String, TergelError> {
        if let TokenKind::Ident(name) = &self.current().kind {
            let n = name.clone();
            self.advance();
            Ok(n)
        } else {
            self.err("Expected identifier")
        }
    }

    fn current(&self) -> &Token {
        if self.pos < self.tokens.len() {
            &self.tokens[self.pos]
        } else {
            &self.tokens[self.tokens.len() - 1]
        }
    }

    fn peek(&self) -> Option<&Token> {
        self.tokens.get(self.pos + 1)
    }

    fn advance(&mut self) {
        if !self.is_at_end() {
            self.pos += 1;
        }
    }

    fn is_at_end(&self) -> bool {
        self.pos >= self.tokens.len() || self.current().kind == TokenKind::Eof
    }

    fn check(&self, kind: TokenKind) -> bool {
        if self.is_at_end() {
            return false;
        }
        matches_current(self.current(), &kind)
    }

    fn expect(&mut self, kind: TokenKind) -> Result<(), TergelError> {
        if self.check(kind.clone()) {
            self.advance();
            Ok(())
        } else {
            self.err(&format!("Expected {:?}, found {:?}", kind, self.current().kind))
        }
    }

    fn expect_semicolon(&mut self) -> Result<(), TergelError> {
        self.expect(TokenKind::Semicolon)
    }

    fn current_span(&self) -> Span {
        self.current().span
    }

    fn err<T>(&self, message: &str) -> Result<T, TergelError> {
        Err(TergelError::Parse {
            message: message.to_string(),
            span: self.current_span(),
        })
    }
}

fn matches_current(token: &Token, kind: &TokenKind) -> bool {
    matches!((&token.kind, kind),
        (TokenKind::IntLiteral(_), TokenKind::IntLiteral(_)) |
        (TokenKind::FloatLiteral(_), TokenKind::FloatLiteral(_)) |
        (TokenKind::StringLiteral(_), TokenKind::StringLiteral(_)) |
        (TokenKind::CharLiteral(_), TokenKind::CharLiteral(_)) |
        (TokenKind::BoolLiteral(_), TokenKind::BoolLiteral(_)) |
        (TokenKind::Ident(_), TokenKind::Ident(_)) |
        (TokenKind::UtilityKey(_), TokenKind::UtilityKey(_)) |
        (TokenKind::UtilityValue(_), TokenKind::UtilityValue(_)) |
        (_, k) if std::mem::discriminant(&token.kind) == std::mem::discriminant(k)
    )
}
