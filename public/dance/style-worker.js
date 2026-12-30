// Runs the style model on its own thread, so guessing never makes the visuals stutter.
import { loadModel, StyleReader } from './style.js';
let reader;
loadModel(new URL(location.href).searchParams.get('model') ?? undefined).then((m) => { reader = new StyleReader(m); postMessage({ ready: true }); }, (e) => postMessage({ error: e.message }));
onmessage = ({ data: d }) => { if (!reader) return; if (d.reset) { reader.reset(); return; } const a = reader.update(d.t, d.marks, d.w, d.h); postMessage({ state: a.state, style: a.style, id: d.id }); };
