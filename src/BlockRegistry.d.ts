import { type RelationGenerator } from "./Relation.js";
interface BlockTypeInfo {
    id: string;
    label: string;
    colors: {
        fill: string;
        input?: string;
        dark?: {
            fill: string;
            input?: string;
        };
    };
    ports: string[];
    textInputCount: number;
    fn: (ports: Map<string, RelationGenerator>, textInputs: string[]) => RelationGenerator;
}
interface BlockWidthCache {
    label: number;
    block: number;
}
declare class BlockRegistryImpl {
    registry: Map<string, BlockTypeInfo>;
    widthCache: Map<string, BlockWidthCache>;
    constructor();
    private getBlockWidthData;
    get(id: string): BlockTypeInfo;
    register(info: BlockTypeInfo): void;
    getBlockLabelWidth(id: string): number;
    getBlockWidth(id: string): number;
    getBlockHeight(id: string): number;
    getTotalBlockHeight(id: string): number;
    init(): void;
}
declare const BlockRegistry: BlockRegistryImpl;
export { type BlockTypeInfo, BlockRegistry };
export default BlockRegistry;
//# sourceMappingURL=BlockRegistry.d.ts.map