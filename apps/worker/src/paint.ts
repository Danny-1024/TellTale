import { Resvg, initWasm } from '@resvg/resvg-wasm';
import module from '@resvg/resvg-wasm/index_bg.wasm';
import { font } from '../.generated/artwork';

// 使用打包的 Wasm 和 Nunito 字体，渲染过程既不访问外部图片也不加载系统字体。
let initialized: Promise<void> | undefined;
export async function paint(source: string, width: number, height: number) {
  await (initialized ??= initWasm(module));
  const svg = new Resvg(source, {
    font: {
      fontBuffers: [Uint8Array.from(atob(font), (c) => c.charCodeAt(0))],
      defaultFontFamily: 'Nunito',
    },
  });
  try {
    const output = svg.render();
    try {
      if (output.width !== width || output.height !== height)
        throw new Error('ARTWORK_DIMENSION_MISMATCH');
      return new Uint8Array(output.asPng());
    } finally {
      output.free();
    }
  } finally {
    svg.free();
  }
}
