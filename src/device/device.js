/** Python on this device. ask(action, more) answers with what worker.js returns. */
export function openDevice() {
  const worker = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });
  const waiting = new Map();
  let last = 0;
  worker.onmessage = ({ data: { id, value, error } }) => {
    const { resolve, reject } = waiting.get(id);
    waiting.delete(id);
    if (error) reject(new Error(error)); else resolve(value);
  };
  worker.onerror = (e) => {
    waiting.forEach(({ reject }) => reject(new Error(e.message || "Python could not start in this browser.")));
    waiting.clear();
  };
  return {
    ask: (action, more) => new Promise((resolve, reject) => { waiting.set(++last, { resolve, reject }); worker.postMessage({ id: last, action, ...more }); }),
    close: () => worker.terminate(),
  };
}
