import { DENSITY_MAPS, AsciiOptions } from '../types';

export const getAsciiChar = (brightness: number, densityType: keyof typeof DENSITY_MAPS): string => {
  const charset = DENSITY_MAPS[densityType];
  const idx = Math.floor((brightness / 255) * (charset.length - 1));
  return charset[idx];
};

export const processFrame = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: AsciiOptions
): string[] => {
  const { contrast, brightness, density } = options;
  const frameData = ctx.getImageData(0, 0, width, height);
  const pixels = frameData.data;
  const output: string[] = [];
  
  const cFactor = (259 * (contrast * 255 + 255)) / (255 * (259 - contrast * 255));

  for (let y = 0; y < height; y++) {
    let line = "";
    for (let x = 0; x < width; x++) {
      const offset = (y * width + x) * 4;
      const r = pixels[offset];
      const g = pixels[offset + 1];
      const b = pixels[offset + 2];

      let lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      lum = cFactor * (lum - 128) + 128;
      lum = lum * brightness;
      lum = Math.max(0, Math.min(255, lum));

      line += getAsciiChar(lum, density);
    }
    output.push(line);
  }
  return output;
};

export const getFillStyle = (ctx: CanvasRenderingContext2D, width: number, height: number, mode: AsciiOptions['colorMode']) => {
  if (mode === 'matrix') return '#00ff41';
  if (mode === 'bw') return '#e0e0e0';
  if (mode === 'retro') return '#f0a030';
  if (mode === 'color') return '#e0e0e0';
  return '#00ff41';
};
