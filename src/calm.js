/** Does a long piece of work a few milliseconds at a time, so that the page goes on answering meanwhile. steps: a generator that yields wherever it may pause. */
export async function calmly(steps, ms = 7, rest = 3) {
  let t = performance.now();
  for (;;) { const s = steps.next(); if (s.done) return s.value; if (performance.now() - t > ms) { await new Promise((r) => setTimeout(r, rest)); t = performance.now(); } }
}
