const display = document.getElementById('display');

/* ====== Utilidades ====== */
const isOperator = ch => ['+','-','×','x','*','÷','/'].includes(ch);
const precedence = op => (op === '+' || op === '-') ? 1 : 2;
const toOp = op => (op === '×' || op === 'x') ? '*' : (op === '÷' ? '/' : op);

function formatNumber(n) {
    if (!isFinite(n)) return 'Error';
    const s = Number(n).toFixed(10); // reduce ruido de flotantes
    return s.replace(/\.0+$/,'').replace(/(\.\d*?)0+$/,'$1');
}

function canAppendDot(expr) {
    // no permitir dos puntos en el mismo número
    const lastNum = expr.split(/(?=[+\-×x*/÷()])/).pop();
    return !lastNum.includes('.');
}

// Reemplaza el último operador por otro
function replaceLastOperator(expr, value) {
    return expr.replace(/[+\-×x*/÷]$/, value);
}

/* ====== Parser (Shunting-yard) ====== */
function tokenize(expr) {
    const tokens = [];
    let i = 0;

    while (i < expr.length) {
        const ch = expr[i];

        if (ch === ' ') { i++; continue; }

        if (/[0-9.]/.test(ch)) {
        let j = i + 1;
        let dotCount = (ch === '.') ? 1 : 0;
        while (j < expr.length && /[0-9.]/.test(expr[j])) {
            if (expr[j] === '.') dotCount++;
            if (dotCount > 1) break;
            j++;
        }
        tokens.push({ type: 'num', value: expr.slice(i, j) });
        i = j; continue;
        }

        if (isOperator(ch)) { tokens.push({ type: 'op', value: toOp(ch) }); i++; continue; }
        if (ch === '(')   { tokens.push({ type: 'lpar' }); i++; continue; }
        if (ch === ')')   { tokens.push({ type: 'rpar' }); i++; continue; }

        throw new Error('Carácter inválido');
    }

    // Manejo de negativo unario: -num al inicio, tras operador o tras '('
    for (let k = 0; k < tokens.length; k++) {
        if (tokens[k].type === 'op' && tokens[k].value === '-') {
        const prev = tokens[k - 1]?.type;
        const next = tokens[k + 1]?.type;
        if ((k === 0 || prev === 'op' || prev === 'lpar') && next === 'num') {
            tokens.splice(k, 2, { type: 'num', value: String(-Number(tokens[k + 1].value)) });
        }
        }
    }

    return tokens;
}

function toRPN(expr) {
    const tokens = tokenize(expr);
    const out = [];
    const ops = [];

    for (const t of tokens) {
        if (t.type === 'num') { out.push(t.value); continue; }

        if (t.type === 'op') {
        const o1 = t.value;
        while (ops.length) {
            const top = ops[ops.length - 1];
            if (top.type === 'op' && precedence(top.value) >= precedence(o1)) {
            out.push(ops.pop().value);
            } else break;
        }
        ops.push({ type: 'op', value: o1 });
        continue;
        }

        if (t.type === 'lpar') { ops.push(t); continue; }

        if (t.type === 'rpar') {
        while (ops.length && ops[ops.length - 1].type !== 'lpar') {
            out.push(ops.pop().value);
        }
        if (!ops.length) throw new Error('Paréntesis desbalanceados');
        ops.pop();
        }
    }

    while (ops.length) {
        const top = ops.pop();
        if (top.type === 'lpar') throw new Error('Paréntesis desbalanceados');
        out.push(top.value);
    }

    return out;
}

function evalRPN(rpn) {
    const st = [];

    for (const t of rpn) {
        if (!isNaN(t)) { st.push(Number(t)); continue; }

        const b = st.pop();
        const a = st.pop();
        if (a === undefined || b === undefined) throw new Error('Expresión inválida');

        let r = 0;
        if (t === '+') r = a + b;
        else if (t === '-') r = a - b;
        else if (t === '*') r = a * b;
        else if (t === '/') r = a / b;

        st.push(r);
    }

    if (st.length !== 1) throw new Error('Expresión inválida');
    return st[0];
}

function evaluate(expr) {
    // Normaliza símbolos bonitos a operadores
    const cleaned = expr
        .replace(/x/gi, '×')
        .replace(/\//g, '÷')
        .replace(/[×]/g, '*')
        .replace(/[÷]/g, '/');

    const rpn = toRPN(cleaned);
    const result = evalRPN(rpn);
    return formatNumber(result);
}

/* ====== Estado & UI ====== */
let expr = '0';
const setDisplay = v => (display.value = v);

function append(val) {
    // Normalización de entrada
    if (val === 'x') val = '×';
    if (val === '*') val = '×';
    if (val === '/') val = '÷';

    if (val === 'C') {
        expr = '0';
        return setDisplay(expr);
    }

    if (val === '⌫') {
        expr = expr.length > 1 ? expr.slice(0, -1) : '0';
        return setDisplay(expr);
    }

    if (val === '=') {
        try {
        expr = evaluate(expr);
        } catch {
        expr = 'Error';
        }
        return setDisplay(expr);
    }

    const last = expr.slice(-1);

    if (val === '.') {
        if (!canAppendDot(expr)) return;
        expr = (expr === '0' || /[+\-×÷(]$/.test(expr)) ? expr + '0.' : expr + '.';
        return setDisplay(expr);
    }

    if (isOperator(val)) {
        expr = isOperator(last) ? replaceLastOperator(expr, val) : expr + val;
        return setDisplay(expr);
    }

    if (val === '(') {
        expr = expr === '0' ? '(' : expr + '(';
        return setDisplay(expr);
    }

    if (val === ')') {
        expr += ')';
        return setDisplay(expr);
    }

    // números
    expr = /^0$/.test(expr) ? String(val) : expr + String(val);
    setDisplay(expr);
}

/* Eventos */
document
    .querySelectorAll('button[data-value]')
    .forEach(btn => btn.addEventListener('click', () => append(btn.dataset.value)));

window.addEventListener('keydown', e => {
    const k = e.key;
    if (k >= '0' && k <= '9') return append(k);
    if (k === '.') return append('.');
    if (k === '+' || k === '-') return append(k);
    if (k === '*') return append('×');
    if (k === '/') return append('÷');
    if (k === '(' || k === ')') return append(k);
    if (k === 'Enter' || k === '=') return append('=');
    if (k === 'Backspace') return append('⌫');
    if (k === 'Escape') return append('C');
});

// Inicializa display
setDisplay(expr);
