import type { Port } from "./Port.js";
import type { Block, BlockSurface } from "./Block.js";
import type { BlockTypeInfo } from "./BlockRegistry.js";
type EventCallback<D> = (data: D) => void;
export type Events = {
    'blockTypeRegistered': BlockTypeInfo;
    'blockAdded': Block;
    'blockRemoved': Block;
    'blockMoved': Block;
    'connectionChanged': {
        port: Port;
        oldConnectedBlock: Block | null;
    };
    'blockSelected': Block;
    'blockDeselected': Block;
    'blockSurfaceChanged': {
        block: Block;
        oldSurface: BlockSurface;
    };
    'blockDoubleClicked': Block;
    'blockTextInputStarted': {
        block: Block;
        index: number;
    };
    'blockTextInputChanged': {
        block: Block;
        index: number;
    };
    'blockEvaluationError': Block;
};
declare class EventBusImpl {
    #private;
    on<E extends keyof Events>(event: E, callback: EventCallback<Events[E]>): void;
    off<E extends keyof Events>(event: E, callback: EventCallback<Events[E]>): void;
    emit<E extends keyof Events>(event: E, data: Events[E]): void;
}
declare const EventBus: EventBusImpl;
export default EventBus;
//# sourceMappingURL=EventBus.d.ts.map