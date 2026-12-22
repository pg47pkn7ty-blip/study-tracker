// Minimal test helper. Works in Node and in the browser (tests/index.html).

const results = [];

export function test(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
  } catch (error) {
    results.push({ name, ok: false, message: error.message });
  }
}

export function equal(actual, expected, note = '') {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a !== b) throw new Error(`${note ? `${note}: ` : ''}expected ${b}, got ${a}`);
}

export function throws(fn, pattern) {
  try {
    fn();
  } catch (error) {
    if (pattern.test(error.message)) return;
    throw new Error(`wrong error: ${error.message}`);
  }
  throw new Error('expected an error, none was thrown');
}

export function report(title) {
  const failed = results.filter((r) => !r.ok);
  const lines = results.map((r) => (r.ok ? `ok    ${r.name}` : `FAIL  ${r.name}\n      ${r.message}`));
  lines.push(`${title}: ${results.length - failed.length} passed, ${failed.length} failed`, '');
  results.length = 0;
  const text = lines.join('\n');
  if (typeof document !== 'undefined') document.getElementById('out').textContent += `${text}\n`;
  else {
    console.log(text);
    if (failed.length) process.exitCode = 1;
  }
}
