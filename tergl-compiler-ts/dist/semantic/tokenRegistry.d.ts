export declare enum TokenCategory {
    Color = "color",
    Spacing = "spacing",
    Typography = "typography",
    Layout = "layout",
    Border = "border",
    Effect = "effect",
    Transition = "transition",
    Transform = "transform",
    Interactive = "interactive"
}
export interface TokenValue {
    category: TokenCategory;
    values: string[];
}
export declare class DesignTokenRegistry {
    tokens: Map<string, TokenValue>;
    colors: string[];
    spacingScale: string[];
    fontSizes: string[];
    fontWeights: string[];
    borderRadii: string[];
    shadowValues: string[];
    constructor();
    private buildColorScale;
    validateUtility(key: string, value: string): string | null;
    isEventHandler(key: string): boolean;
    hasUtility(key: string): boolean;
}
//# sourceMappingURL=tokenRegistry.d.ts.map