use crate::error::{Span, TergelError};
use crate::tokens::{keyword_from_ident, Token, TokenKind};

pub struct Lexer {
    source: Vec<char>,
    pos: usize,
    line: usize,
    column: usize,
    file_id: usize,
    in_utility_block: bool,
}

impl Lexer {
    pub fn new(source: &str, file_id: usize) -> Self {
        Self {
            source: source.chars().collect(),
            pos: 0,
            line: 1,
            column: 1,
            file_id,
            in_utility_block: false,
        }
    }

    pub fn tokenize(&mut self) -> Result<Vec<Token>, TergelError> {
        let mut tokens = Vec::new();

        while self.pos < self.source.len() {
            let start = self.pos;
            let ch = self.source[self.pos];

            match ch {
                ' ' | '\t' | '\r' => {
                    self.advance();
                    continue;
                }
                '\n' => {
                    self.advance();
                    self.line += 1;
                    self.column = 1;
                    tokens.push(Token {
                        kind: TokenKind::Newline,
                        span: self.make_span(start),
                        lexeme: "\n".to_string(),
                    });
                    continue;
                }
                '/' if self.peek() == Some('/') => {
                    self.advance();
                    self.advance();
                    while self.pos < self.source.len() && self.source[self.pos] != '\n' {
                        self.advance();
                    }
                    continue;
                }
                '/' if self.peek() == Some('*') => {
                    self.advance();
                    self.advance();
                    while self.pos < self.source.len() {
                        if self.source[self.pos] == '*' && self.peek() == Some('/') {
                            self.advance();
                            self.advance();
                            break;
                        }
                        self.advance();
                    }
                    continue;
                }
                '"' => {
                    let string = self.read_string()?;
                    tokens.push(string);
                    continue;
                }
                '\'' => {
                    let ch = self.read_char_literal()?;
                    tokens.push(ch);
                    continue;
                }
                '0'..='9' => {
                    let num = self.read_number()?;
                    tokens.push(num);
                    continue;
                }
                '_' | 'a'..='z' | 'A'..='Z' => {
                    let ident = self.read_ident()?;
                    tokens.push(ident);
                    continue;
                }
                '+' if self.peek() == Some('=') => {
                    self.advance();
                    self.advance();
                    tokens.push(self.make_token(TokenKind::PlusEq, start));
                    continue;
                }
                '+' => {
                    self.advance();
                    tokens.push(self.make_token(TokenKind::Plus, start));
                    continue;
                }
                '-' if self.peek() == Some('>') => {
                    self.advance();
                    self.advance();
                    tokens.push(self.make_token(TokenKind::Arrow, start));
                    continue;
                }
                '-' if self.peek() == Some('=') => {
                    self.advance();
                    self.advance();
                    tokens.push(self.make_token(TokenKind::MinusEq, start));
                    continue;
                }
                '-' => {
                    self.advance();
                    tokens.push(self.make_token(TokenKind::Minus, start));
                    continue;
                }
                '*' if self.peek() == Some('=') => {
                    self.advance();
                    self.advance();
                    tokens.push(self.make_token(TokenKind::StarEq, start));
                    continue;
                }
                '*' => {
                    self.advance();
                    tokens.push(self.make_token(TokenKind::Star, start));
                    continue;
                }
                '/' if self.peek() == Some('=') => {
                    self.advance();
                    self.advance();
                    tokens.push(self.make_token(TokenKind::SlashEq, start));
                    continue;
                }
                '/' => {
                    self.advance();
                    tokens.push(self.make_token(TokenKind::Slash, start));
                    continue;
                }
                '%' => {
                    self.advance();
                    tokens.push(self.make_token(TokenKind::Percent, start));
                    continue;
                }
                '=' if self.peek() == Some('=') => {
                    self.advance();
                    self.advance();
                    tokens.push(self.make_token(TokenKind::EqEq, start));
                    continue;
                }
                '=' => {
                    self.advance();
                    tokens.push(self.make_token(TokenKind::Eq, start));
                    continue;
                }
                '!' if self.peek() == Some('=') => {
                    self.advance();
                    self.advance();
                    tokens.push(self.make_token(TokenKind::Neq, start));
                    continue;
                }
                '!' => {
                    self.advance();
                    tokens.push(self.make_token(TokenKind::Not, start));
                    continue;
                }
                '<' if self.peek() == Some('=') => {
                    self.advance();
                    self.advance();
                    tokens.push(self.make_token(TokenKind::Le, start));
                    continue;
                }
                '<' if self.peek() == Some('<') => {
                    self.advance();
                    self.advance();
                    tokens.push(self.make_token(TokenKind::LAngle, start));
                    continue;
                }
                '<' => {
                    self.advance();
                    self.in_utility_block = true;
                    tokens.push(self.make_token(TokenKind::LAngle, start));
                    continue;
                }
                '>' if self.peek() == Some('=') => {
                    self.advance();
                    self.advance();
                    tokens.push(self.make_token(TokenKind::Ge, start));
                    continue;
                }
                '>' if self.peek() == Some('>') => {
                    self.advance();
                    self.advance();
                    tokens.push(self.make_token(TokenKind::RAngle, start));
                    continue;
                }
                '>' => {
                    self.advance();
                    self.in_utility_block = false;
                    tokens.push(self.make_token(TokenKind::RAngle, start));
                    continue;
                }
                ':' if self.peek() == Some(':') => {
                    self.advance();
                    self.advance();
                    tokens.push(self.make_token(TokenKind::DoubleColon, start));
                    continue;
                }
                ':' => {
                    self.advance();
                    tokens.push(self.make_token(TokenKind::Colon, start));
                    continue;
                }
                ';' => {
                    self.advance();
                    tokens.push(self.make_token(TokenKind::Semicolon, start));
                    continue;
                }
                ',' => {
                    self.advance();
                    tokens.push(self.make_token(TokenKind::Comma, start));
                    continue;
                }
                '.' => {
                    self.advance();
                    tokens.push(self.make_token(TokenKind::Dot, start));
                    continue;
                }
                '?' => {
                    self.advance();
                    tokens.push(self.make_token(TokenKind::Question, start));
                    continue;
                }
                '@' => {
                    self.advance();
                    tokens.push(self.make_token(TokenKind::At, start));
                    continue;
                }
                '(' => {
                    self.advance();
                    tokens.push(self.make_token(TokenKind::LParen, start));
                    continue;
                }
                ')' => {
                    self.advance();
                    tokens.push(self.make_token(TokenKind::RParen, start));
                    continue;
                }
                '{' => {
                    self.advance();
                    tokens.push(self.make_token(TokenKind::LBrace, start));
                    continue;
                }
                '}' => {
                    self.advance();
                    tokens.push(self.make_token(TokenKind::RBrace, start));
                    continue;
                }
                '[' => {
                    self.advance();
                    tokens.push(self.make_token(TokenKind::LBracket, start));
                    continue;
                }
                ']' => {
                    self.advance();
                    tokens.push(self.make_token(TokenKind::RBracket, start));
                    continue;
                }
                _ => {
                    return Err(TergelError::Lexical {
                        message: format!("Unexpected character: '{}'", ch),
                        span: self.make_span(start),
                    });
                }
            }
        }

        tokens.push(Token {
            kind: TokenKind::Eof,
            span: self.make_span(self.pos),
            lexeme: String::new(),
        });

        Ok(tokens)
    }

    fn advance(&mut self) {
        if self.pos < self.source.len() {
            self.pos += 1;
            self.column += 1;
        }
    }

    fn peek(&self) -> Option<char> {
        self.source.get(self.pos + 1).copied()
    }

    fn peek2(&self) -> Option<char> {
        self.source.get(self.pos + 2).copied()
    }

    fn make_span(&self, start: usize) -> Span {
        Span::new(start, self.pos, self.file_id)
    }

    fn make_token(&self, kind: TokenKind, start: usize) -> Token {
        let lexeme: String = self.source[start..self.pos].iter().collect();
        Token {
            kind,
            span: self.make_span(start),
            lexeme,
        }
    }

    fn read_string(&mut self) -> Result<Token, TergelError> {
        let start = self.pos;
        self.advance(); // skip opening "

        let mut value = String::new();
        while self.pos < self.source.len() {
            let ch = self.source[self.pos];
            if ch == '"' {
                self.advance();
                return Ok(Token {
                    kind: TokenKind::StringLiteral(value),
                    span: self.make_span(start),
                    lexeme: self.source[start..self.pos].iter().collect(),
                });
            }
            if ch == '\\' {
                self.advance();
                if self.pos < self.source.len() {
                    let escaped = match self.source[self.pos] {
                        'n' => '\n',
                        't' => '\t',
                        'r' => '\r',
                        '\\' => '\\',
                        '"' => '"',
                        '\'' => '\'',
                        '{' => '{',
                        '}' => '}',
                        _ => self.source[self.pos],
                    };
                    value.push(escaped);
                    self.advance();
                }
            } else {
                value.push(ch);
                self.advance();
            }
        }

        Err(TergelError::Lexical {
            message: "Unterminated string literal".to_string(),
            span: self.make_span(start),
        })
    }

    fn read_char_literal(&mut self) -> Result<Token, TergelError> {
        let start = self.pos;
        self.advance(); // skip opening '

        if self.pos >= self.source.len() {
            return Err(TergelError::Lexical {
                message: "Unterminated char literal".to_string(),
                span: self.make_span(start),
            });
        }

        let ch = if self.source[self.pos] == '\\' {
            self.advance();
            if self.pos >= self.source.len() {
                return Err(TergelError::Lexical {
                    message: "Unterminated char literal".to_string(),
                    span: self.make_span(start),
                });
            }
            match self.source[self.pos] {
                'n' => '\n',
                't' => '\t',
                'r' => '\r',
                '\\' => '\\',
                '\'' => '\'',
                '"' => '"',
                _ => self.source[self.pos],
            }
        } else {
            self.source[self.pos]
        };

        self.advance();

        if self.pos >= self.source.len() || self.source[self.pos] != '\'' {
            return Err(TergelError::Lexical {
                message: "Unterminated char literal".to_string(),
                span: self.make_span(start),
            });
        }

        self.advance();

        Ok(Token {
            kind: TokenKind::CharLiteral(ch),
            span: self.make_span(start),
            lexeme: self.source[start..self.pos].iter().collect(),
        })
    }

    fn read_number(&mut self) -> Result<Token, TergelError> {
        let start = self.pos;
        let mut is_float = false;

        while self.pos < self.source.len() {
            let ch = self.source[self.pos];
            if ch.is_ascii_digit() {
                self.advance();
            } else if ch == '.' && self.peek().map_or(false, |p| p.is_ascii_digit()) {
                is_float = true;
                self.advance();
            } else if ch == '_' {
                self.advance();
            } else {
                break;
            }
        }

        let lexeme: String = self.source[start..self.pos].iter().collect();

        if is_float {
            let value: f64 = lexeme.parse().map_err(|_| TergelError::Lexical {
                message: format!("Invalid float literal: {}", lexeme),
                span: self.make_span(start),
            })?;
            Ok(Token {
                kind: TokenKind::FloatLiteral(value),
                span: self.make_span(start),
                lexeme,
            })
        } else {
            let value: i64 = lexeme.parse().map_err(|_| TergelError::Lexical {
                message: format!("Invalid integer literal: {}", lexeme),
                span: self.make_span(start),
            })?;
            Ok(Token {
                kind: TokenKind::IntLiteral(value),
                span: self.make_span(start),
                lexeme,
            })
        }
    }

    fn read_ident(&mut self) -> Result<Token, TergelError> {
        let start = self.pos;

        while self.pos < self.source.len() {
            let ch = self.source[self.pos];
            if ch.is_alphanumeric() || ch == '_' {
                self.advance();
            } else {
                break;
            }
        }

        let lexeme: String = self.source[start..self.pos].iter().collect();

        // Check if this is a utility key (inside < > blocks)
        if self.in_utility_block {
            // Check if next non-whitespace is ':'
            let mut temp_pos = self.pos;
            while temp_pos < self.source.len() && self.source[temp_pos].is_whitespace() {
                temp_pos += 1;
            }
            if temp_pos < self.source.len() && self.source[temp_pos] == ':' {
                return Ok(Token {
                    kind: TokenKind::UtilityKey(lexeme),
                    span: self.make_span(start),
                    lexeme,
                });
            }
        }

        // Check if it's a keyword
        if let Some(keyword) = keyword_from_ident(&lexeme) {
            return Ok(Token {
                kind: keyword,
                span: self.make_span(start),
                lexeme,
            });
        }

        Ok(Token {
            kind: TokenKind::Ident(lexeme.clone()),
            span: self.make_span(start),
            lexeme,
        })
    }
}
