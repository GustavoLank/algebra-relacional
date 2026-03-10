interface VirtualTableOptions {
    itemHeight: number;
    itemCount: number;
    columnHeaders: string[];
    overscan?: number;
    margin?: number;
    renderItem: (el: HTMLElement, i: number) => void;
}

export default class VirtualTable {
    private container: HTMLElement;
    private itemHeight: number;
    private itemCount: number;
    private overscan: number;
    private visibleCount: number;
    private columnHeaders: string[];
    private margin: number;
    
    private scrollTop: number;
    private startIndex: number;
    private rowElements: HTMLElement[];
    private renderItem: (el: HTMLElement, i: number) => void;
    private animationFrameTicking: boolean;

    private phantom!: HTMLElement;
    private table!: HTMLElement;
    private tableBody!: HTMLElement;
    private tableHead!: HTMLElement;

    constructor(container: HTMLElement, options: VirtualTableOptions) {
        this.container = container;
        this.itemHeight = options.itemHeight;
        this.itemCount = options.itemCount;
        this.overscan = (options.overscan ?? 5);
        if (this.overscan < 0) this.overscan = 0;
        this.visibleCount = Math.ceil(container.clientHeight / this.itemHeight) + 2 * this.overscan;
        this.columnHeaders = options.columnHeaders;
        this.margin = options.margin ?? 0;

        this.scrollTop = 0;
        this.startIndex = 0;
        this.rowElements = [];        
        this.renderItem = options.renderItem;
        this.animationFrameTicking = false;

        this.onScroll = this.onScroll.bind(this);
        this.onResize = this.onResize.bind(this);
    }

    private calculatePhantomHeight() {
        return `${this.itemCount * this.itemHeight + 24 + 2*this.margin}px`;
    }

    private createBody() {
        for (let i = 0; i < this.visibleCount; i++) {
            this.pushRowElement();
        }
    }

    private pushRowElement() {
        const tr = document.createElement('tr');
        for (let i = 0; i < this.columnHeaders.length; i++) {
            const td = document.createElement('td');
            tr.appendChild(td);
        }
        this.tableBody.appendChild(tr);
        this.rowElements.push(tr);
    }

    private createHeader() {
        const tr = document.createElement('tr');
        for (const column of this.columnHeaders) {
            const th = document.createElement('th');
            th.textContent = column;
            tr.appendChild(th);
        }
        this.tableHead.appendChild(tr);
    }

    private attachEvents() {
        this.container.addEventListener('scroll', this.onScroll);
        window.addEventListener('resize', this.onResize);
    }

    private onScroll() {
        this.scrollTop = this.container.scrollTop;

        this.update();
    }

    private onResize() {
        const newVisibleCount = Math.ceil(this.container.clientHeight / this.itemHeight) + 2 * this.overscan;

        if (newVisibleCount > this.visibleCount) {
            for (let i = this.visibleCount; i < newVisibleCount; i++) {
                this.pushRowElement();
            }
            
            this.visibleCount = newVisibleCount;
            this.update(true);
        }
    }

    private render(force = false) {
        const firstVisible = Math.floor((this.scrollTop - this.margin - 24) / this.itemHeight);
        const newStart = Math.max(0, firstVisible - this.overscan);

        if (!force && newStart === this.startIndex) return;
        this.startIndex = newStart;

        if (this.startIndex > 0) {
            this.tableHead.style.visibility = 'hidden';
        }
        else {
            this.tableHead.style.visibility = 'visible';
        }

        const offsetY = this.startIndex * this.itemHeight;
        this.table.style.transform = `translate3d(0px, ${offsetY}px, 0px)`;

        for (let i = 0; i < this.rowElements.length; i++) {
            const itemIndex = this.startIndex + i;
            const el = this.rowElements[i]!;

            if (itemIndex >= this.itemCount) {
                el.style.display = 'none';
                continue;
            }

            el.style.display = '';
            this.renderItem(el, itemIndex);
        }
    }

    init() {
        this.container.replaceChildren();

        this.phantom = document.createElement('div');
        this.phantom.style.width = '100%';
        this.phantom.style.height = this.calculatePhantomHeight();

        this.table = document.createElement('table');
        this.table.id = 'results-table';
        this.table.style.position = 'absolute';
        this.table.style.top = '0';
        this.table.style.left = '0';
        this.table.style.width = `calc(100% - ${2 * this.margin}px)`;
        this.table.style.margin = `${this.margin}px`;

        this.tableBody = document.createElement('tbody');
        this.tableHead = document.createElement('thead');
        this.table.append(this.tableHead, this.tableBody);

        this.container.appendChild(this.phantom);
        this.container.appendChild(this.table);

        this.createHeader();
        this.createBody();
        this.attachEvents();

        this.update(true);
    }

    destroy() {
        this.phantom.remove();
        this.table.remove();
        this.container.removeEventListener('scroll', this.onScroll);
        window.removeEventListener('resize', this.onResize);
    }

    update(force = false) {
        if (!this.animationFrameTicking) {
            requestAnimationFrame(() => {
                this.render(force);
                this.animationFrameTicking = false;
            });
            this.animationFrameTicking = true;
        }
    }

    updateItemCount(newItemCount: number) {
        this.itemCount = newItemCount;
        this.phantom.style.height = this.calculatePhantomHeight();
        this.update();
    }
}
