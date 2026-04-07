use crate::ast::types::PrimitiveType;
use indexmap::IndexMap;
use std::collections::HashMap;

#[derive(Debug, Clone)]
pub enum TokenCategory {
    Color,
    Spacing,
    Typography,
    Layout,
    Border,
    Effect,
    Transition,
    Transform,
    Interactive,
}

#[derive(Debug, Clone)]
pub struct TokenValue {
    pub category: TokenCategory,
    pub values: Vec<String>,
}

#[derive(Debug, Clone)]
pub struct DesignTokenRegistry {
    pub tokens: HashMap<String, TokenValue>,
    pub colors: Vec<String>,
    pub spacing_scale: Vec<String>,
    pub font_sizes: Vec<String>,
    pub font_weights: Vec<String>,
    pub border_radii: Vec<String>,
    pub shadow_values: Vec<String>,
}

impl DesignTokenRegistry {
    pub fn new() -> Self {
        let colors = Self::build_color_scale();
        let spacing_scale = (0..=96).map(|n| n.to_string()).collect();
        let font_sizes = (10..=96).map(|n| n.to_string()).collect();
        let font_weights = vec![
            "thin".to_string(),
            "light".to_string(),
            "normal".to_string(),
            "medium".to_string(),
            "semibold".to_string(),
            "bold".to_string(),
            "extrabold".to_string(),
        ];
        let border_radii = vec![
            "none".to_string(),
            "sm".to_string(),
            "md".to_string(),
            "lg".to_string(),
            "xl".to_string(),
            "2xl".to_string(),
            "full".to_string(),
        ];
        let shadow_values = vec![
            "none".to_string(),
            "sm".to_string(),
            "md".to_string(),
            "lg".to_string(),
            "xl".to_string(),
            "2xl".to_string(),
            "inner".to_string(),
        ];

        let mut tokens = HashMap::new();

        tokens.insert(
            "bg".to_string(),
            TokenValue {
                category: TokenCategory::Color,
                values: colors.clone(),
            },
        );
        tokens.insert(
            "color".to_string(),
            TokenValue {
                category: TokenCategory::Color,
                values: colors.clone(),
            },
        );
        tokens.insert(
            "border_color".to_string(),
            TokenValue {
                category: TokenCategory::Color,
                values: colors.clone(),
            },
        );
        tokens.insert(
            "pad".to_string(),
            TokenValue {
                category: TokenCategory::Spacing,
                values: spacing_scale.clone(),
            },
        );
        tokens.insert(
            "pad_x".to_string(),
            TokenValue {
                category: TokenCategory::Spacing,
                values: spacing_scale.clone(),
            },
        );
        tokens.insert(
            "pad_y".to_string(),
            TokenValue {
                category: TokenCategory::Spacing,
                values: spacing_scale.clone(),
            },
        );
        tokens.insert(
            "margin".to_string(),
            TokenValue {
                category: TokenCategory::Spacing,
                values: spacing_scale.clone(),
            },
        );
        tokens.insert(
            "margin_x".to_string(),
            TokenValue {
                category: TokenCategory::Spacing,
                values: spacing_scale.clone(),
            },
        );
        tokens.insert(
            "margin_y".to_string(),
            TokenValue {
                category: TokenCategory::Spacing,
                values: spacing_scale.clone(),
            },
        );
        tokens.insert(
            "gap".to_string(),
            TokenValue {
                category: TokenCategory::Spacing,
                values: spacing_scale.clone(),
            },
        );
        tokens.insert(
            "gap_x".to_string(),
            TokenValue {
                category: TokenCategory::Spacing,
                values: spacing_scale.clone(),
            },
        );
        tokens.insert(
            "gap_y".to_string(),
            TokenValue {
                category: TokenCategory::Spacing,
                values: spacing_scale.clone(),
            },
        );
        tokens.insert(
            "font".to_string(),
            TokenValue {
                category: TokenCategory::Typography,
                values: font_sizes.clone(),
            },
        );
        tokens.insert(
            "weight".to_string(),
            TokenValue {
                category: TokenCategory::Typography,
                values: font_weights.clone(),
            },
        );
        tokens.insert(
            "style".to_string(),
            TokenValue {
                category: TokenCategory::Typography,
                values: vec!["normal".to_string(), "italic".to_string()],
            },
        );
        tokens.insert(
            "tracking".to_string(),
            TokenValue {
                category: TokenCategory::Typography,
                values: (-10..=10).map(|n| n.to_string()).collect(),
            },
        );
        tokens.insert(
            "rounded".to_string(),
            TokenValue {
                category: TokenCategory::Border,
                values: border_radii.clone(),
            },
        );
        tokens.insert(
            "border".to_string(),
            TokenValue {
                category: TokenCategory::Border,
                values: (0..=8).map(|n| n.to_string()).collect(),
            },
        );
        tokens.insert(
            "shadow".to_string(),
            TokenValue {
                category: TokenCategory::Effect,
                values: shadow_values.clone(),
            },
        );
        tokens.insert(
            "opacity".to_string(),
            TokenValue {
                category: TokenCategory::Effect,
                values: (0..=100).map(|n| n.to_string()).collect(),
            },
        );
        tokens.insert(
            "flex".to_string(),
            TokenValue {
                category: TokenCategory::Layout,
                values: vec![
                    "row".to_string(),
                    "col".to_string(),
                    "row-reverse".to_string(),
                    "col-reverse".to_string(),
                ],
            },
        );
        tokens.insert(
            "align".to_string(),
            TokenValue {
                category: TokenCategory::Layout,
                values: vec![
                    "start".to_string(),
                    "end".to_string(),
                    "center".to_string(),
                    "space_between".to_string(),
                    "space_around".to_string(),
                    "stretch".to_string(),
                ],
            },
        );
        tokens.insert(
            "justify".to_string(),
            TokenValue {
                category: TokenCategory::Layout,
                values: vec![
                    "start".to_string(),
                    "end".to_string(),
                    "center".to_string(),
                    "space_between".to_string(),
                    "space_around".to_string(),
                    "stretch".to_string(),
                ],
            },
        );
        tokens.insert(
            "width".to_string(),
            TokenValue {
                category: TokenCategory::Layout,
                values: vec!["auto".to_string(), "full".to_string()],
            },
        );
        tokens.insert(
            "height".to_string(),
            TokenValue {
                category: TokenCategory::Layout,
                values: vec!["auto".to_string(), "full".to_string()],
            },
        );
        tokens.insert(
            "overflow".to_string(),
            TokenValue {
                category: TokenCategory::Layout,
                values: vec!["visible".to_string(), "hidden".to_string(), "scroll".to_string(), "auto".to_string()],
            },
        );
        tokens.insert(
            "transition".to_string(),
            TokenValue {
                category: TokenCategory::Transition,
                values: vec!["all".to_string(), "opacity".to_string(), "transform".to_string(), "width".to_string(), "height".to_string()],
            },
        );
        tokens.insert(
            "transform".to_string(),
            TokenValue {
                category: TokenCategory::Transform,
                values: vec!["rotate".to_string(), "scale".to_string(), "translate".to_string(), "skew".to_string()],
            },
        );
        tokens.insert(
            "hover".to_string(),
            TokenValue {
                category: TokenCategory::Interactive,
                values: vec!["bg".to_string()],
            },
        );
        tokens.insert(
            "active".to_string(),
            TokenValue {
                category: TokenCategory::Interactive,
                values: vec!["bg".to_string()],
            },
        );
        tokens.insert(
            "disabled".to_string(),
            TokenValue {
                category: TokenCategory::Interactive,
                values: vec!["opacity".to_string()],
            },
        );
        tokens.insert(
            "on_click".to_string(),
            TokenValue {
                category: TokenCategory::Interactive,
                values: vec![],
            },
        );
        tokens.insert(
            "on_change".to_string(),
            TokenValue {
                category: TokenCategory::Interactive,
                values: vec![],
            },
        );
        tokens.insert(
            "on_key_down".to_string(),
            TokenValue {
                category: TokenCategory::Interactive,
                values: vec![],
            },
        );
        tokens.insert(
            "content".to_string(),
            TokenValue {
                category: TokenCategory::Typography,
                values: vec![],
            },
        );
        tokens.insert(
            "text".to_string(),
            TokenValue {
                category: TokenCategory::Typography,
                values: vec![],
            },
        );
        tokens.insert(
            "placeholder".to_string(),
            TokenValue {
                category: TokenCategory::Typography,
                values: vec![],
            },
        );
        tokens.insert(
            "title".to_string(),
            TokenValue {
                category: TokenCategory::Layout,
                values: vec![],
            },
        );
        tokens.insert(
            "resizable".to_string(),
            TokenValue {
                category: TokenCategory::Layout,
                values: vec!["true".to_string(), "false".to_string()],
            },
        );

        Self {
            tokens,
            colors,
            spacing_scale,
            font_sizes,
            font_weights,
            border_radii,
            shadow_values,
        }
    }

    fn build_color_scale() -> Vec<String> {
        let scales = vec![
            "slate", "gray", "zinc", "neutral", "stone",
            "red", "orange", "amber", "yellow", "lime",
            "green", "emerald", "teal", "cyan", "sky",
            "blue", "indigo", "violet", "purple", "fuchsia",
            "pink", "rose",
        ];
        let shades = vec!["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"];

        let mut colors = Vec::new();
        colors.push("white".to_string());
        colors.push("black".to_string());
        colors.push("transparent".to_string());

        for scale in &scales {
            for shade in &shades {
                colors.push(format!("{}-{}", scale, shade));
            }
        }

        colors
    }

    pub fn validate_utility(&self, key: &str, value: &str) -> Result<(), String> {
        if let Some(token) = self.tokens.get(key) {
            if token.values.is_empty() {
                return Ok(());
            }
            if token.values.contains(&value.to_string()) {
                return Ok(());
            }
            if token.category == TokenCategory::Color {
                if value == "white" || value == "black" || value == "transparent" {
                    return Ok(());
                }
            }
            if token.category == TokenCategory::Spacing {
                if value.parse::<u32>().is_ok() {
                    return Ok(());
                }
            }
            if token.category == TokenCategory::Typography {
                if key == "font" && value.parse::<u32>().is_ok() {
                    return Ok(());
                }
            }
            if token.category == TokenCategory::Effect {
                if key == "opacity" && value.parse::<u32>().is_ok() {
                    return Ok(());
                }
            }
            if token.category == TokenCategory::Border {
                if key == "border" && value.parse::<u32>().is_ok() {
                    return Ok(());
                }
            }
            Err(format!("Invalid value '{}' for utility '{}'", value, key))
        } else {
            Err(format!("Unknown utility key: '{}'", key))
        }
    }

    pub fn is_event_handler(&self, key: &str) -> bool {
        key.starts_with("on_")
    }
}
