import { v4 as uuidv4 } from "uuid";

export { uuidv4 };

export function createSvgElement<T extends SVGElement>(tag: string, classes = ''): T {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag) as T;
    for (const c of classes.split(' ')) {
        if (c) el.classList.add(c);
    }
    return el;
}

export function createMathMLElement<T extends MathMLElement>(tag: string, content?: string | Element | Iterable<Element>): T {
    const el = document.createElementNS('http://www.w3.org/1998/Math/MathML', tag) as T;
    if (typeof content === 'string') {
        el.textContent = content;
    }
    else if (content instanceof Element) {
        el.append(content);
    }
    else if (content !== undefined) {
        el.append(...content);
    }
    return el;
}

export const getTextWidth = (() => {
    let canvasContext: CanvasRenderingContext2D | null = null;

    return (el: Element) => {
        if (!canvasContext) {
            const computeCanvas = document.createElement('canvas');
            computeCanvas.className = 'compute-canvas';
            document.body.appendChild(computeCanvas);
            canvasContext = computeCanvas.getContext('2d');
        }
        
        const text = el.textContent;
        const style = window.getComputedStyle(el);
        
        if (text && canvasContext) {
            canvasContext.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
            return canvasContext.measureText(text).width;
        }

        return 0;
    }
})();

const REGEX_ID_START = /[$_\p{ID_Start}]/u;
const REGEX_ID_CONTINUE = /[$_\p{ID_Continue}]/u;

export function isIdentifierStart(c: string) {
    return REGEX_ID_START.test(c);
}

export function isIdentifier(c: string) {
    return REGEX_ID_CONTINUE.test(c);
}

export function isValidIdentifier(s: string) {
    if (s.length === 0 || !isIdentifierStart(s[0]!)) return false;
    for (let i = 0; i < s.length; i++) {
        if (!isIdentifier(s[i]!)) return false;
    }
    return true;
}

export function distance(x1: number, y1: number, x2: number, y2: number) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return Math.hypot(dx, dy);
}

export function squareDistance(x1: number, y1: number, x2: number, y2: number) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return dx*dx + dy*dy;
}

export function clamp(value: number, min: number, max: number) {
    return Math.min(Math.max(value, min), max);
}

export function caseInsensitiveEquals(a: string, b: string) {
    return a.localeCompare(b, undefined, { sensitivity: 'accent' }) === 0;
}

export function areSetsEqual<T>(a: Set<T>, b: Set<T>) {
    if (a.size !== b.size) return false;
    for (const value of a) {
        if (!b.has(value)) return false;
    }
    return true;
}

// Applies a function to every value in an iterator,
// limiting to `n` values.
//
// Returns true if the iterator ended, false if the limit was reached
export function forEachLimit<T>(
    it: Iterator<T>,
    n: number,
    cb: (item: T, index: number) => void
) {
    for (let i = 0; i < n; i++) {
        const { value, done } = it.next();
        
        if (done) return true;
        
        cb(value, i);
    }

    return false;
}
