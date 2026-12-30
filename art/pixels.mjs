// All primitives land on the same integer grid, including sloping roofs and sails.
export function pixels(ctx) {
  function box(color, x, y, w = 1, h = 1) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function oval(color, x, y, w, h = w) {
    for (let k = 0; k < h; k++) {
      const dy = (2 * k + 1) / h - 1;
      const inset = Math.round(w / 2 * (1 - Math.sqrt(1 - dy * dy)));
      box(color, x + inset, y + k, w - inset * 2);
    }
  }
  function line(color, x, y, endX, endY, width = 1) {
    const n = Math.max(1, Math.abs(endX - x), Math.abs(endY - y));
    for (let i = 0; i <= n; i++) {
      box(color, x + (endX - x) * i / n, y + (endY - y) * i / n, width, width);
    }
  }
  function poly(color, ...points) {
    const ys = points.filter((_, i) => i % 2);
    const bottom = Math.max(...ys);
    for (let y = Math.min(...ys); y < bottom; y++) {
      const xs = [];
      for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
        const [x1, y1, x2, y2] = [points[i], points[i+1], points[j], points[j+1]];
        if ((y1 > y) !== (y2 > y)) {
          xs.push(Math.round(x1 + (x2 - x1) * (y + 0.5 - y1) / (y2 - y1)));
        }
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i < xs.length; i += 2) box(color, xs[i], y, xs[i+1] - xs[i]);
    }
  }
  return { ctx, box, oval, line, poly };
}

export function layer(width, height, paint) {
  const image = document.createElement('canvas');
  image.width = width;
  image.height = height;
  const ctx = image.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  paint(pixels(ctx));
  return image;
}
