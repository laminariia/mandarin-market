import { layer } from './pixels.mjs';

const ink = '#562e37', light = '#fff8c7', leaf = '#28473b';
const cache = new Map();

function stem({ box, line, poly }, x, y) {
  line(ink, x, y, x - 2, y - 5, 2);
  box('#c37a3c', x - 1, y - 4, 1, 2);
  poly(leaf, x,y+1, x+1,y-3, x+5,y-6, x+12,y-6, x+10,y-1, x+6,y+2, x+2,y+2);
  poly('#56a843', x+1,y, x+4,y-4, x+10,y-5, x+8,y-1, x+4,y+1);
  line('#c4ec59', x + 3, y - 2, x + 8, y - 4);
  line(leaf, x + 1, y + 1, x + 6, y - 1);
}

function orange(p) {
  const { oval, box } = p;
  oval(ink, 1, 5, 26, 22);
  oval('#ca4826', 2, 6, 24, 20);
  oval('#f87618', 2, 6, 23, 18);
  oval('#ff9d16', 3, 6, 20, 16);
  oval('#ffc32c', 4, 7, 15, 11);
  oval('#ffdb4f', 5, 8, 11, 6);
  box(light, 7, 10, 4, 2);
  box(light, 6, 11, 2, 3);
  box('#fff089', 5, 15, 2, 2);
  box('#ffb220', 11, 14, 8, 3);
  box('#f47518', 19, 13, 2, 2);
  box('#ffd85e', 18, 19, 2, 1);
  box('#da5121', 21, 17, 1, 2);
  box('#dd5920', 14, 21, 2, 1);
  box('#ce511a', 10, 7, 8, 2);
  stem(p, 13, 7);
}

function apple(p) {
  const { oval, box } = p;
  for (const [c, i] of [[ink,0], ['#b62846',1], ['#f33f3f',2]]) {
    oval(c, 1+i, 6+i, 16-i, 17-2*i);
    oval(c, 11, 6+i, 16-i, 17-2*i);
    oval(c, 4+i, 12, 12-i, 15-i);
    oval(c, 13, 11, 11-i, 16-i);
  }
  oval('#ff5b43', 3, 8, 13, 13);
  oval('#ff7960', 4, 8, 9, 8);
  box('#ff6752', 17, 9, 5, 3);
  box('#891f3a', 11, 8, 6, 2);
  box(light, 7, 10, 4, 2);
  box(light, 6, 11, 2, 4);
  box('#ffbb7a', 7, 17, 2, 2);
  stem(p, 13, 7);
}

function pear(p) {
  const { oval, box, poly } = p;
  for (const [c, i] of [[ink,0], ['#7baa34',1], ['#b6d733',2]]) {
    poly(c, 3+i,18, 8+i,9, 10+i,6+i, 17-i,6+i, 20-i,11, 25-i,18);
    oval(c, 3+i, 12, 22-i*2, 15-i);
    oval(c, 8+i, 5+i, 11-i*2, 12);
  }
  oval('#d8e845', 5, 13, 14, 11);
  oval('#e3ef5b', 8, 9, 7, 12);
  oval('#fff182', 6, 14, 8, 7);
  box('#fffada', 8, 15, 2, 4);
  box(light, 10, 13, 2, 3);
  box('#effa84', 13, 21, 2, 1);
  box('#6e9937', 18, 21);
  box('#6e9937', 20, 18);
  stem(p, 13, 6);
}

function grape(p) {
  const { oval, box } = p;
  for (const [x,y] of [[11,19], [6,14], [15,14], [3,8], [17,7], [10,6], [10,12]]) {
    oval('#3d2648', x-1,y-1, 10);
    oval('#6d3b99', x,y, 8);
    oval('#a459d4', x,y, 7,6);
    oval('#c786ef', x+1,y, 5,4);
    box('#fae3ff', x+2,y+1, 2,2);
  }
  stem(p, 12, 6);
}

function strawberry({ poly, box, line }) {
  poly(ink, 1,11, 3,7, 9,5, 22,6, 26,10, 25,16, 20,23, 15,27, 11,27, 5,20, 2,16);
  poly('#c32845', 2,11, 5,7, 20,7, 25,10, 24,16, 19,22, 14,26, 11,25, 4,17);
  poly('#ff4148', 3,11, 6,7, 20,7, 23,10, 21,16, 15,23, 11,23, 4,16);
  poly('#ff7562', 3,12, 7,8, 14,8, 9,17, 5,16);
  for (const [x,y] of [[6,13],[10,10],[14,13],[20,12],[10,16],[17,17],[13,21]]) {
    box('#ae2f41', x, y+1, 2, 2);
    box(light, x, y, 1, 2);
  }
  poly(leaf, 2,4, 10,3, 9,0, 14,1, 16,4, 24,2, 23,6, 20,7, 23,11, 16,9, 12,12, 10,8, 3,10, 6,7);
  poly('#63b342', 5,5, 11,5, 11,2, 16,5, 22,4, 18,7, 20,9, 15,7, 13,10, 11,6, 6,8);
  line('#cce865', 8,5, 14,6);
}

function watermelon({ poly, box }) {
  const slice = (c, a, b) => poly(c, 13,a, 15,a, 28-b,17, 25-b,22, 20,26-b, 8,26-b, 3+b,22, b,17);
  slice('#2b3c39', 2,0);
  slice('#1c8b58', 3,1);
  slice('#9ece49', 4,2);
  slice('#fff1aa', 4,3);
  poly('#cb2b43', 13,4, 15,4, 25,17, 20,21, 9,21, 3,17);
  poly('#ff4744', 13,4, 15,4, 23,16, 17,20, 10,20, 4,17);
  poly('#ff8171', 13,4, 15,4, 8,15, 5,16);
  box(light, 9, 12, 2, 2);
  for (const [x,y] of [[13,9],[8,16],[12,14],[16,13],[19,16],[14,18]]) box(ink, x,y, 1,2);
}

const fruits = { orange, apple, pear, grape, strawberry, watermelon };

export function drawFruit(ctx, id, x, y, size) {
  if (!Object.hasOwn(fruits, id)) return;
  if (!cache.has(id)) cache.set(id, layer(28, 28, fruits[id]));
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(cache.get(id), x, y, size, size);
  ctx.restore();
}
