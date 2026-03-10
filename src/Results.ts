import EventBus, { type Events } from "./EventBus.js";
import Interface from "./Interface.js";
import { Relation, RelationalError, type RelationGenerator, type RelationValue } from "./Relation.js";
import { createMathMLElement, forEachLimit } from "./util.js";
import VirtualTable from "./VirtualTable.js";

class ResultsImpl {
    private rowCountEl: HTMLElement;
    private lastTable: {
        vtable: VirtualTable;
        observer: IntersectionObserver;
        sentinel: HTMLElement;
    } | null;

    constructor() {
        this.rowCountEl = document.getElementById('results-row-count')!;
        this.lastTable = null;
        this.onBlockDoubleClicked = this.onBlockDoubleClicked.bind(this);

        this.attachEvents();
    }

    private attachEvents() {
        EventBus.on('blockDoubleClicked', this.onBlockDoubleClicked);

        window.addEventListener('keydown', e => {
            if (e.key === 'Escape') {
                this.destroyLastTable();
                this.clearInfo();
            }
        });
    }

    private destroyLastTable() {
        if (this.lastTable) {
            this.lastTable.vtable.destroy();
            this.lastTable.observer.disconnect();
            this.lastTable.sentinel.remove();

            this.rowCountEl.textContent = "";
            this.lastTable = null;
        }
    }

    private onBlockDoubleClicked(block: Events['blockDoubleClicked']) {
        this.destroyLastTable();

        try {
            const gen = block.getResults();

            this.createVirtualTable(gen);
            this.createRelationalAlgebra(gen);
        }
        catch (e) {
            if (e instanceof RelationalError) {
                this.createErrorMessage(e);
                return;
            }
            else {
                throw e;
            }
        }
    }

    private clearInfo() {
        Interface.resultsInfo.replaceChildren();
        Interface.resultsInfo.classList.remove('error');
    }

    private createRelationalAlgebra(gen: RelationGenerator) {
        this.clearInfo();
        const elements: MathMLElement[] = [];
        elements.push(gen.createMathML(elements, false));
        Interface.resultsInfo.append(...elements.map(el => createMathMLElement('math', el)));
    }

    private createErrorMessage(e: RelationalError) {
        console.error(e.message);

        Interface.resultsInfo.replaceChildren();
        Interface.resultsInfo.appendChild(createMathMLElement('math', createMathMLElement('mtext', e.message)));
        Interface.resultsInfo.classList.add('error');
        
        if (e.block) {
            EventBus.emit('blockEvaluationError', e.block);
        }
    }

    private createVirtualTable(gen: RelationGenerator) {
        const relation = new Relation(gen.schema);
        const attributeCount = relation.attributeCount;

        const it = gen[Symbol.iterator]();
        const ended = forEachLimit(
            it,
            100,
            (item) => relation.add(item)
        );

        this.updateRowCount(relation.size, ended);

        const vtable = new VirtualTable(Interface.resultsVirtualTable, {
            itemHeight: 24,
            columnHeaders: [...gen.schema.iterDisplayNames()],
            overscan: 8,
            margin: 8,
            itemCount: relation.size,
            renderItem: (el, i) => {
                const row = relation.get(i);

                if (!row) return;

                for (let j = 0; j < attributeCount; j++) {
                    el.children[j]!.textContent = row[j]!.toString();
                }
            }
        });

        vtable.init();

        this.lastTable = {
            vtable,
            observer: undefined!,
            sentinel: undefined!
        };

        this.createVirtualTableSentinel(vtable, relation, it);
    }

    private createVirtualTableSentinel(vtable: VirtualTable, relation: Relation, it: Iterator<RelationValue[]>) {
        const observer = new IntersectionObserver(entries => {
            if (entries[0] && entries[0].isIntersecting) {
                const ended = forEachLimit(
                    it,
                    20,
                    (item) => relation.add(item)
                );

                this.updateRowCount(relation.size, ended);
                vtable.updateItemCount(relation.size);
            }
        }, {
            root: Interface.resultsVirtualTable,
            rootMargin: "250px"
        });

        const sentinel = document.createElement('div');
        sentinel.style.height = '1px';

        Interface.resultsVirtualTable.appendChild(sentinel);
        observer.observe(sentinel);

        this.lastTable!.observer = observer;
        this.lastTable!.sentinel = sentinel;

        return observer;
    }

    private updateRowCount(count: number, ended: boolean) {
        this.rowCountEl.textContent = ended ? `Total de linhas: ${count}` : `Total de linhas: ${count}+`;
    }
}

const Results = new ResultsImpl();

export default Results;
