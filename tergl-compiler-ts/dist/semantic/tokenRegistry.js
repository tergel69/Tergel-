"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DesignTokenRegistry = exports.TokenCategory = void 0;
var TokenCategory;
(function (TokenCategory) {
    TokenCategory["Color"] = "color";
    TokenCategory["Spacing"] = "spacing";
    TokenCategory["Typography"] = "typography";
    TokenCategory["Layout"] = "layout";
    TokenCategory["Border"] = "border";
    TokenCategory["Effect"] = "effect";
    TokenCategory["Transition"] = "transition";
    TokenCategory["Transform"] = "transform";
    TokenCategory["Interactive"] = "interactive";
})(TokenCategory || (exports.TokenCategory = TokenCategory = {}));
class DesignTokenRegistry {
    tokens = new Map();
    colors = [];
    spacingScale = [];
    fontSizes = [];
    fontWeights = [];
    borderRadii = [];
    shadowValues = [];
    constructor() {
        this.colors = this.buildColorScale();
        this.spacingScale = Array.from({ length: 97 }, (_, i) => i.toString());
        this.fontSizes = Array.from({ length: 87 }, (_, i) => (i + 10).toString());
        this.fontWeights = ['thin', 'light', 'normal', 'medium', 'semibold', 'bold', 'extrabold'];
        this.borderRadii = ['none', 'sm', 'md', 'lg', 'xl', '2xl', 'full'];
        this.shadowValues = ['none', 'sm', 'md', 'lg', 'xl', '2xl', 'inner'];
        const register = (key, category, values) => {
            this.tokens.set(key, { category, values });
        };
        register('bg', TokenCategory.Color, this.colors);
        register('color', TokenCategory.Color, this.colors);
        register('border_color', TokenCategory.Color, this.colors);
        register('pad', TokenCategory.Spacing, this.spacingScale);
        register('pad_x', TokenCategory.Spacing, this.spacingScale);
        register('pad_y', TokenCategory.Spacing, this.spacingScale);
        register('margin', TokenCategory.Spacing, this.spacingScale);
        register('margin_x', TokenCategory.Spacing, this.spacingScale);
        register('margin_y', TokenCategory.Spacing, this.spacingScale);
        register('gap', TokenCategory.Spacing, this.spacingScale);
        register('gap_x', TokenCategory.Spacing, this.spacingScale);
        register('gap_y', TokenCategory.Spacing, this.spacingScale);
        register('font', TokenCategory.Typography, this.fontSizes);
        register('weight', TokenCategory.Typography, this.fontWeights);
        register('style', TokenCategory.Typography, ['normal', 'italic']);
        register('tracking', TokenCategory.Typography, Array.from({ length: 21 }, (_, i) => (i - 10).toString()));
        register('rounded', TokenCategory.Border, this.borderRadii);
        register('border', TokenCategory.Border, Array.from({ length: 9 }, (_, i) => i.toString()));
        register('shadow', TokenCategory.Effect, this.shadowValues);
        register('opacity', TokenCategory.Effect, Array.from({ length: 101 }, (_, i) => i.toString()));
        register('flex', TokenCategory.Layout, ['row', 'col', 'row-reverse', 'col-reverse']);
        register('align', TokenCategory.Layout, ['start', 'end', 'center', 'space_between', 'space_around', 'stretch']);
        register('justify', TokenCategory.Layout, ['start', 'end', 'center', 'space_between', 'space_around', 'stretch']);
        register('width', TokenCategory.Layout, ['auto', 'full']);
        register('max_width', TokenCategory.Layout, []);
        register('margin_x', TokenCategory.Layout, ['auto']);
        register('height', TokenCategory.Layout, ['auto', 'full']);
        register('overflow', TokenCategory.Layout, ['visible', 'hidden', 'scroll', 'auto']);
        register('transition', TokenCategory.Transition, ['all', 'opacity', 'transform', 'width', 'height']);
        register('animate', TokenCategory.Transition, ['fade_in', 'fade_up', 'fade_down', 'zoom_in', 'scale_up', 'bounce_in', 'flip_in', 'slide_left', 'slide_right', 'slide_up', 'pulse', 'glow', 'shimmer', 'float']);
        register('duration', TokenCategory.Transition, []);
        register('delay', TokenCategory.Transition, []);
        register('transform', TokenCategory.Transform, ['rotate', 'scale', 'translate', 'skew']);
        register('hover', TokenCategory.Interactive, ['bg']);
        register('active', TokenCategory.Interactive, ['bg']);
        register('disabled', TokenCategory.Interactive, ['opacity']);
        register('on_click', TokenCategory.Interactive, []);
        register('on_change', TokenCategory.Interactive, []);
        register('on_key_down', TokenCategory.Interactive, []);
        register('content', TokenCategory.Typography, []);
        register('text', TokenCategory.Typography, []);
        register('placeholder', TokenCategory.Typography, []);
        register('title', TokenCategory.Layout, []);
        register('href', TokenCategory.Layout, []);
        register('to', TokenCategory.Layout, []);
        register('target', TokenCategory.Layout, ['_self', '_blank']);
        register('src', TokenCategory.Layout, []);
        register('alt', TokenCategory.Layout, []);
        register('icon', TokenCategory.Layout, ['mail', 'github', 'twitter', 'globe', 'phone', 'map', 'arrow_right', 'arrow_left', 'arrow_up', 'arrow_down', 'sparkles', 'home', 'contact', 'code', 'image', 'star', 'heart', 'check', 'x', 'plus', 'minus', 'search', 'settings', 'user', 'users', 'calendar', 'clock', 'shield', 'zap', 'rocket', 'chevron_right', 'chevron_left', 'external_link', 'play', 'pause', 'menu', 'info', 'alert', 'lock', 'unlock', 'eye', 'download', 'upload', 'cloud', 'database', 'terminal', 'package', 'book', 'lightbulb', 'megaphone', 'trophy', 'target', 'link', 'copy', 'edit', 'trash', 'folder', 'file', 'chat', 'send', 'bell', 'flag', 'gift', 'music', 'camera', 'video', 'mic', 'wifi', 'battery', 'sun', 'moon']);
        register('resizable', TokenCategory.Layout, ['true', 'false']);
    }
    buildColorScale() {
        const scales = ['slate', 'gray', 'zinc', 'neutral', 'stone', 'red', 'orange', 'amber', 'yellow', 'lime', 'green', 'emerald', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose'];
        const shades = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];
        const colors = ['white', 'black', 'transparent'];
        for (const scale of scales) {
            for (const shade of shades) {
                colors.push(`${scale}-${shade}`);
            }
        }
        return colors;
    }
    validateUtility(key, value) {
        const token = this.tokens.get(key);
        if (!token)
            return `Unknown utility key: '${key}'`;
        if (token.values.length === 0)
            return null;
        if (token.values.includes(value))
            return null;
        if (token.category === TokenCategory.Color && ['white', 'black', 'transparent'].includes(value))
            return null;
        if (token.category === TokenCategory.Spacing && /^\d+$/.test(value))
            return null;
        if (token.category === TokenCategory.Typography && key === 'font' && /^\d+$/.test(value))
            return null;
        if (token.category === TokenCategory.Effect && key === 'opacity' && /^\d+$/.test(value))
            return null;
        if (token.category === TokenCategory.Border && key === 'border' && /^\d+$/.test(value))
            return null;
        if (token.category === TokenCategory.Layout && (key === 'width' || key === 'height') && /^\d+$/.test(value))
            return null;
        if (token.category === TokenCategory.Transition && (key === 'duration' || key === 'delay') && /^\d+$/.test(value))
            return null;
        return `Invalid value '${value}' for utility '${key}'`;
    }
    isEventHandler(key) {
        return key.startsWith('on_');
    }
    hasUtility(key) {
        return this.tokens.has(key);
    }
}
exports.DesignTokenRegistry = DesignTokenRegistry;
//# sourceMappingURL=tokenRegistry.js.map