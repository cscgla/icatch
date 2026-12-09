// worker.format "es": GazeCtl's tracker worker (src/worker.js) is a module worker that
// imports the SDK and loads the eye model on demand; Vite's default (iife) can't split it.
export default { server: { port: 5173 }, preview: { port: 4173 }, worker: { format: "es" } };
