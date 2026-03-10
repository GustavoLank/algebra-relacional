interface VirtualTableOptions {
    itemHeight: number;
    itemCount: number;
    columnHeaders: string[];
    overscan?: number;
    margin?: number;
    renderItem: (el: HTMLElement, i: number) => void;
}
export default class VirtualTable {
    private container;
    private itemHeight;
    private itemCount;
    private overscan;
    private visibleCount;
    private columnHeaders;
    private margin;
    private scrollTop;
    private startIndex;
    private rowElements;
    private renderItem;
    private animationFrameTicking;
    private phantom;
    private table;
    private tableBody;
    private tableHead;
    constructor(container: HTMLElement, options: VirtualTableOptions);
    private calculatePhantomHeight;
    private createBody;
    private pushRowElement;
    private createHeader;
    private attachEvents;
    private onScroll;
    private onResize;
    private render;
    init(): void;
    destroy(): void;
    update(force?: boolean): void;
    updateItemCount(newItemCount: number): void;
}
export {};
//# sourceMappingURL=VirtualTable.d.ts.map