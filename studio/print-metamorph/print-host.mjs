import { readFile } from "node:fs/promises";
const wasmBytes = await readFile("print.wasm");
let instance;
const imports = {
  env: {
    print(ptr, len) {
      const bytes = new Uint8Array(instance.exports.memory.buffer, ptr, len);
      process.stdout.write(bytes);
    }
  }
};
({ instance } = await WebAssembly.instantiate(wasmBytes, imports));
instance.exports.main();
