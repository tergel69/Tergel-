use crate::ast::types::Type;
use indexmap::IndexMap;

#[derive(Debug, Clone)]
pub struct Scope {
    parent: Option<Box<Scope>>,
    variables: IndexMap<String, Type>,
}

impl Scope {
    pub fn new() -> Self {
        Self {
            parent: None,
            variables: IndexMap::new(),
        }
    }

    pub fn child(&self) -> Self {
        Self {
            parent: Some(Box::new(self.clone())),
            variables: IndexMap::new(),
        }
    }

    pub fn insert(&mut self, name: String, ty: Type) {
        self.variables.insert(name, ty);
    }

    pub fn lookup(&self, name: &str) -> Option<Type> {
        if let Some(ty) = self.variables.get(name) {
            return Some(ty.clone());
        }
        if let Some(parent) = &self.parent {
            return parent.lookup(name);
        }
        None
    }

    pub fn contains(&self, name: &str) -> bool {
        self.variables.contains_key(name) || self.parent.as_ref().map_or(false, |p| p.contains(name))
    }
}
