// Finds the body on its own thread, so waiting for it never holds up the visuals. Pictures come in, body points and a cutout go back.
// Google's library also tries to report how it is being used. That is switched off here: nothing about the person leaves the page.
const send = self.fetch.bind(self); self.fetch = (u, o) => /odml\.pa\.googleapis/.test(String(u?.url ?? u)) ? Promise.resolve(new Response('')) : send(u, o);
let pose;
onmessage = async ({ data: d }) => {
  try {
    if (d.start) {
      const { FilesetResolver, PoseLandmarker } = await import(`${d.cdn}/vision_bundle.mjs`), files = await FilesetResolver.forVisionTasks(`${d.cdn}/wasm`);
      const make = (delegate) => PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: d.model, delegate }, canvas: new OffscreenCanvas(1, 1), runningMode: 'VIDEO', numPoses: 1, outputSegmentationMasks: true });
      let by = 'GPU'; try { pose = await make('GPU'); } catch { by = 'CPU'; pose = await make('CPU'); }
      postMessage({ id: d.id, by }); return;
    }
    const found = pose.detectForVideo(d.picture, d.t), marks = found.landmarks[0], m = found.segmentationMasks?.[0]; d.picture.close();
    const mask = marks && m ? { data: m.getAsUint8Array().slice(), width: m.width, height: m.height } : null; found.close?.();
    postMessage({ id: d.id, marks, mask }, mask ? [mask.data.buffer] : []);
  } catch (e) { postMessage({ id: d.id, error: e.message || String(e) }); }
};
