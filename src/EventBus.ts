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
        oldSurface: BlockSurface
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

class EventBusImpl {
    #listeners: Map<keyof Events, Array<EventCallback<any>>> = new Map();

    on<E extends keyof Events>(event: E, callback: EventCallback<Events[E]>) {
        if (this.#listeners.has(event)) {
            this.#listeners.get(event)!.push(callback);
        }
        else {
            this.#listeners.set(event, [callback]);
        }
    }

    off<E extends keyof Events>(event: E, callback: EventCallback<Events[E]>) {
        if (!this.#listeners.has(event)) return;

        const idx = this.#listeners.get(event)!.indexOf(callback);
        if (idx === -1) return;

        this.#listeners.get(event)!.splice(idx, 1);
    }

    emit<E extends keyof Events>(event: E, data: Events[E]) {
        if (!this.#listeners.has(event)) return;

        for (const callback of this.#listeners.get(event)!) {
            callback(data);
        }
    }
}

const EventBus = new EventBusImpl();

export default EventBus;
