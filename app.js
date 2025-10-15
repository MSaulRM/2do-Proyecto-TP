const display = document.getElementById('display');

// Reemplaza el último operador por otro
function replaceLastOperator(expr, value) {
    return expr.replace(/[+\-×x*/÷]$/, value);
}

// Tokeniza la expresión en números, operadores y paréntesis
function tokenize(expr) {
    const tokens = [];
    let i = 0;

    while (i < expr.length) {
        const ch = expr[i];

        if (ch === ' ') {
        i++;
        continue;
        }

        if (/[0-9.]/.test(ch)) {
        let j = i + 1;
        while (j < expr.length && /[0-9.]/.test(expr[j])) j++;
        tokens.push({ type: 'num', value: expr.slice(i, j) });
        i = j;
        continue;
        }

        if (isOperator(ch)) {
        tokens.push({ type: 'op', value: toOp(ch) });
        i++;
        continue;
        }

        if (ch === '(') {
        tokens.push({ type: 'lpar' });
        i++;
        continue;
        }

        if (ch === ')') {
        tokens.push({ type: 'rpar' });
        i++;
        continue;
        }

        throw new Error('Carácter inválido');
    }

    // Detecta números negativos unarios
    for (let k = 0; k < tokens.length; k++) {
        if (tokens[k].type === 'op' && tokens[k].value === '-') {
        const prev = tokens[k - 1]?.type;
        const next = tokens[k + 1]?.type;

        if ((k === 0 || prev === 'op' || prev === 'lpar') && next === 'num') {
            tokens.splice(k, 2, {
            type: 'num',
            value: String(-Number(tokens[k + 1].value))
            });
        }
        }
    }

    return tokens;
}

// Convierte una expresión infija en notación polaca inversa (RPN)
function toRPN(expr) {
    const tokens = tokenize(expr);
    const out = [];
    const ops = [];

    for (const t of tokens) {
        if (t.type === 'num') {
        out.push(t.value);
        continue;
        }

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

        if (t.type === 'lpar') {
        ops.push(t);
        continue;
        }

        if (t.type === 'rpar') {
        while (ops.length && ops[ops.length - 1].type !== 'lpar') {
            out.push(ops.pop().value);
        }
        ops.pop();
        }
    }

    while (ops.length) out.push(ops.pop().value);
    return out;
}

// Evalúa una expresión en notación RPN
function evalRPN(rpn) {
    const st = [];

    for (const t of rpn) {
        if (!isNaN(t)) {
        st.push(Number(t));
        continue;
        }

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

    return st[0];
}

// Evalúa la expresión completa
function evaluate(expr) {
    const cleaned = expr
        .replace(/x/gi, '×')
        .replace(/\//g, '÷')
        .replace(/[×]/g, '*')
        .replace(/[÷]/g, '/');

    const rpn = toRPN(cleaned);
    const result = evalRPN(rpn);
    return formatNumber(result);
}

// Estado inicial
let expr = '0';
const setDisplay = v => (display.value = v);

// Añade un valor según el botón presionado
function append(val) {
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

    expr = /^0$/.test(expr) ? String(val) : expr + String(val);
    setDisplay(expr);
}

// Eventos de botones
document.querySelectorAll('button[data-value]').forEach(btn =>
    btn.addEventListener('click', () => append(btn.dataset.value))
);

// Soporte de teclado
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

setDisplay(expr);
