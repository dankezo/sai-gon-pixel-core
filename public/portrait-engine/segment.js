// All input and inference stay inside this dedicated worker.
self.onmessage = async ({ data: { pixels, files } }) => {
  try {
    importScripts(files["ort.wasm.min.js"]);
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.wasmPaths = {
      mjs: files["ort-wasm-simd-threaded.mjs"],
      wasm: files["ort-wasm-simd-threaded.wasm"],
    };
    const session = await ort.InferenceSession.create(files["selfie.onnx"], {
      executionProviders: ["wasm"],
    });
    const plane = 256 * 256,
      rgb = new Float32Array(3 * plane);
    for (let i = 0; i < plane; i++) {
      for (let c = 0; c < 3; c++) rgb[c * plane + i] = pixels[4 * i + c] / 255;
    }
    const { alphas } = await session.run({
      pixel_values: new ort.Tensor("float32", rgb, [1, 3, 256, 256]),
    });
    const mask = Uint8ClampedArray.from(alphas.data, (x) => x * 255);
    await session.release();
    self.postMessage({ mask }, [mask.buffer]);
  } catch (error) {
    self.postMessage({ error: String(error) });
  }
};
