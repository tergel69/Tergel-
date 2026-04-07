import { Module } from '../ast/module';
import { IrModule } from './irTypes';
export declare class IrBuilder {
    private module;
    private tempCounter;
    constructor();
    build(ast: Module): IrModule;
    private buildComponent;
    private buildFunction;
    private buildStmt;
    private buildExpr;
    private buildLiteral;
    private buildUtility;
    private buildUtilityValue;
    private buildMatchArm;
    private buildPattern;
    private buildEnumVariantData;
    private mapType;
    private genTemp;
}
//# sourceMappingURL=irBuilder.d.ts.map