const symbols = { '+': '+', '-': '−', '*': '×', '/': '÷' };
const rounded = value => {
  if (!Number.isFinite(value)) throw new Error('Результат слишком большой');
  return Number(value.toPrecision(12));
};
export class Calculator {
  constructor() { this.history = []; this.clear(); }
  clear() { this.input = '0'; this.left = null; this.operator = null; this.fresh = true; this.error = ''; this.expression = ''; this.repeat = null; }
  get value() { return Number(this.input); }
  digit(digit) {
    if (this.error) this.clear();
    if (this.fresh) { this.input = digit; this.fresh = false; if (!this.operator) this.expression = ''; }
    else if (this.input.replace(/[-.]/g, '').length < 12) this.input = this.input === '0' ? digit : this.input + digit;
    this.repeat = null;
  }
  decimal() {
    if (this.error) this.clear();
    if (this.fresh) { this.input = '0.'; this.fresh = false; if (!this.operator) this.expression = ''; }
    else if (!this.input.includes('.')) this.input += '.';
    this.repeat = null;
  }
  sign() { if (this.error) return; if (this.value !== 0) this.input = this.input.startsWith('-') ? this.input.slice(1) : '-' + this.input; this.repeat = null; }
  backspace() {
    if (this.error) { this.clear(); return; }
    if (this.fresh) return;
    this.input = this.input.slice(0, -1);
    if (this.input === '' || this.input === '-') this.input = '0';
    this.repeat = null;
  }
  percent() {
    if (this.error) return;
    const value = this.operator && ['+', '-'].includes(this.operator) ? this.left * this.value / 100 : this.value / 100;
    this.input = String(rounded(value)); this.fresh = false; this.repeat = null;
  }
  compute(left, operator, right) {
    if (operator === '/' && right === 0) throw new Error('На ноль делить нельзя');
    return rounded(operator === '+' ? left + right : operator === '-' ? left - right : operator === '*' ? left * right : left / right);
  }
  choose(operator) {
    if (this.error) return;
    if (this.operator && !this.fresh) this.input = String(this.compute(this.left, this.operator, this.value));
    this.left = this.value; this.operator = operator; this.fresh = true; this.repeat = null;
    this.expression = `${format(this.left)} ${symbols[operator]}`;
  }
  equals() {
    if (this.error) return;
    let left = this.left, operator = this.operator, right = this.value;
    if (!operator) {
      if (!this.repeat) return;
      left = this.value; ({ operator, right } = this.repeat);
    }
    const result = this.compute(left, operator, right);
    const expression = `${format(left)} ${symbols[operator]} ${format(right)}`;
    this.history.unshift({ expression, result }); this.history.length = Math.min(this.history.length, 6);
    this.expression = expression + ' ='; this.input = String(result); this.left = null; this.operator = null; this.fresh = true; this.repeat = { operator, right };
  }
  restore(value) { this.clear(); this.input = String(value); }
  act(action, value) {
    try {
      if (action === 'digit') this.digit(value);
      else if (action === 'operator') this.choose(value);
      else if (['clear', 'decimal', 'sign', 'percent', 'backspace', 'equals'].includes(action)) this[action]();
    } catch (error) { this.error = error.message; this.operator = null; this.left = null; this.fresh = true; this.repeat = null; }
  }
}
export function format(value) { return String(value).replace('.', ','); }
if (typeof document !== 'undefined') {
  const calc = new Calculator();
  const display = document.querySelector('#display'), expression = document.querySelector('#expression');
  const history = document.querySelector('#history'), clearHistory = document.querySelector('#clear-history');
  function render() {
    const text = calc.error || format(calc.input);
    display.textContent = text; display.classList.toggle('compact', text.length > 12);
    expression.textContent = calc.expression;
    document.querySelectorAll('[data-op]').forEach(button => button.classList.toggle('active', button.dataset.op === calc.operator));
    history.replaceChildren();
    calc.history.forEach(item => {
      const li = document.createElement('li'), button = document.createElement('button');
      button.className = 'history-item'; button.setAttribute('aria-label', `Продолжить с результата ${format(item.result)}`);
      const label = document.createElement('span'), result = document.createElement('strong');
      label.textContent = item.expression + ' ='; result.textContent = format(item.result);
      button.append(label, result); li.append(button); history.append(li);
      button.addEventListener('click', () => { calc.restore(item.result); render(); });
    });
    document.querySelector('#empty').hidden = calc.history.length > 0;
    clearHistory.disabled = calc.history.length === 0;
  }
  document.querySelector('.keys').addEventListener('click', event => {
    const button = event.target.closest('button'); if (!button) return;
    const action = button.dataset.digit !== undefined ? 'digit' : button.dataset.op ? 'operator' : button.dataset.action;
    calc.act(action, button.dataset.digit ?? button.dataset.op); render();
  });
  clearHistory.addEventListener('click', () => { calc.history = []; render(); });
  document.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.target.closest('input,textarea,[contenteditable=true]')) return;
    if ((event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLButtonElement) return;
    let action, value;
    if (/^\d$/.test(event.key)) { action = 'digit'; value = event.key; }
    else if (['+', '-', '*', '/'].includes(event.key)) { action = 'operator'; value = event.key; }
    else action = { '.': 'decimal', ',': 'decimal', Enter: 'equals', '=': 'equals', Escape: 'clear', Delete: 'clear', Backspace: 'backspace', '%': 'percent' }[event.key];
    if (!action) return;
    event.preventDefault(); calc.act(action, value); render();
  });
  render();
}
