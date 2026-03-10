import type { Block, BlockId } from "./Block.js";
import type { Port } from "./Port.js";
interface Viewport {
    offsetX: number;
    offsetY: number;
    scale: number;
}
declare class WorkspaceImpl {
    private blocks;
    private viewport;
    constructor();
    private setupEventListeners;
    private onBlockAdded;
    private onPointerDown;
    private onWheel;
    private setSvgAttributes;
    getViewport(): Viewport;
    getBlock(id: BlockId): Block | undefined;
    getClosestAvailableConnection(block: Block): Port | undefined;
}
declare const Workspace: WorkspaceImpl;
export default Workspace;
//# sourceMappingURL=Workspace.d.ts.map