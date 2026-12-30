import { drawFruit } from './fruit.mjs';

const ink = '#4b3236', rim = '#884431', wood = '#c76a37', honey = '#ef9d4b';
const teal = '#1f4a49';
const awnings = [
  ['#ad3f2a','#df5127','#ff7223','#ffa437','#ffcb59'],
  ['#8c2f42','#c7363d','#ec5944','#ff8960','#ffa86b'],
  ['#215850','#197963','#35a579','#6fca80','#b3dc77'],
];

function shop({ box, line, poly, oval }, store) {
  const tiles = [['#863629','#bd4730','#e86b37'],['#344563','#3d6692','#5a98b8'],['#8e4a36','#b55e35','#e69051']][store];
  box(ink, 29,39,174,113);
  box('#dd925b',31,40,170,109);
  box('#ffcc7b',31,40,159,107);
  box('#ffdfa1',33,44,154,96);
  for (let x=35;x<198;x+=16) {
    box('#edaf6e',x,48,1,93);
    box('#febe77',x+2,49,1,90);
  }
  // Shade under the broad tiled eaves.
  poly('#aa5962', 31,44,201,44,201,80,192,87,32,87);
  box(ink, 29,144,177,10);
  box(rim, 31,145,173,6);
  box('#ffca7f', 31,145,167,2);
  for (const x of [36,175]) {
    box(ink, x,76,21,68);
    box('#398077',x+2,78,17,64);
    box('#2c5656',x+4,81,13,51);
    box('#559dab',x+5,82,11,45);
    poly('#9fd3cf', x+5,93,x+16,82,x+16,89,x+5,100);
    poly('#81c5c6', x+5,104,x+16,93,x+16,95,x+5,106);
    box('#285856',x+4,101,12,2);
    box('#d38c37',x+15,118,3,3);
  }
  for(const x of [38,176]) {
    box(ink,x,17,18,14);
    box(rim,x+1,19,16,10);
    box(wood,x+1,19,11,9);
    box(ink,x-2,15,22,5);
    box('#ffd381',x-1,16,20,2);
  }
  poly(ink,19,40,36,21,195,21,211,40,211,47,19,47);
  for(let y=0;y<4;y++) {
    const start=36-y*4, w=158+y*8, top=23+y*5;
    box(tiles[0],start,top,w,5);
    for(let x=start;x<start+w-3;x+=9) {
      box(tiles[1],x,top,8,4);
      box(tiles[2],x+1,top,6,2);
      box('#ffcf7e',x+1,top,3);
    }
  }
  box(ink,19,42,192,6);
  box('#e49b5b',21,43,188,2);
  box('#ffe6a0',21,43,180);
  for(const x of [22,194]) {
    line(ink,x+7,47,x+7,60,2);
    oval(ink,x+1,56,14,18);
    oval('#e89135',x+3,57,10,14);
    oval('#fff1a0',x+4,58,7,9);
    box(ink,x+2,56,12,3);
    box(rim,x+6,58,2,13);
    box(ink,x+3,69,10,3);
  }
}

function shadeCloth({ box, poly, line, ctx }, store, stage) {
  const accent = awnings[store];
  const ivory = ['#a86348','#dd9964','#ffd394','#fff0bc','#fffad8'];
  const top = stage>1 ? 46 : 39;
  const left = 32, base = 66;
  poly(ink,left-2,base,53,top-2,182,top-2,205,base,205,73,30,73);
  for(let j=0;j<9;j++) {
    const x=left+j*19, u=55+j*14, [edge,deep,midtone,lit,sheen] = j%2 ? ivory : accent;
    poly(midtone,u,top,u+14,top,x+19,base,x,base);
    poly(lit,u,top,u+14,top,x+17,base-6,x+2,base-6);
    poly(sheen,u+1,top+1,u+14,top+1,u+14,top+4,u,top+4);
    line(deep,u+13,top+1,x+18,base-1);
    line(lit,u+1,top+6,x+2,base-2);
    box(ink,x-1,base,21,10);
    box(ink,x+1,base+8,17,4);
    box(ink,x+3,base+10,13,4);
    box(ink,x+6,base+13,7,2);
    box(edge,x,base,19,8);
    box(edge,x+2,base+8,15,2);
    box(edge,x+4,base+10,11,2);
    box(edge,x+7,base+11,5,2);
    box(midtone,x+1,base,17,7);
    box(midtone,x+3,base+7,13,2);
    box(midtone,x+5,base+9,9,2);
    box(lit,x+1,base,17,3);
    box(sheen,x+1,base,17);
    box(lit,x+3,base+4,3,3);
    box(lit,x+7,base+9,5);
  }
  // The cut-out mandarin is the shop's street sign.
  const y=27;
  for (const [c,d] of [[ink,0], [rim,2], ['#ffcc6c',4], ['#fff6ca',6]]) {
    const size = 37 - d;
    const l=99+d/2, t=y+d/2;
    poly(c,l,t+12,l+6,t+5,l+13,t+2,l+size-12,t+2,l+size-5,t+6,l+size,t+12,l+size,t+size-10,
      l+size-7,t+size-4,l+size-13,t+size-1,l+12,t+size-1,l+6,t+size-3,l,t+size-10);
  }
  drawFruit(ctx,'orange',102,y+3,31);
}

function post({ box }, x, width) {
  box(ink,x,58,width,96);
  box(rim,x+2,59,width-4,93);
  box(wood,x+2,68,width-6,81);
  box(honey,x+2,80,2,52);
  box('#ffcb72',x+2,84,1,15);
  box('#924231',x+5,105,1,10);
  box(ink,x-2,146,width+4,10);
  box('#1c625a',x,148,width,5);
  box('#8ac186',x,148,width-2);
  box('#ffce80',x+3,151,2,1);
}

export function building(p, stage, store) {
  const { box, poly, oval, line, ctx } = p;
  poly('#54417052',24,138,178,132,235,153,220,165,83,166,26,151);
  oval('#75505a75',39,148,174,15);
  if(stage>1) shop(p,store);
  const x = stage>1 ? 58 : 43, right = stage>1 ? 163 : 180;
  box(ink,x+6,62,right-x,71);
  box('#6e3933',x+9,64,right-x-4,66);
  for(let i=x+10;i<right;i+=8) {
    box('#98513a',i,80,6,43);
    box('#b15d3a',i+1,82,2,36);
  }
  box('#532f34',x+7,68,right-x,16);
  box('#334844',x+11,85,right-x-18,39);
  box('#315d52',x+13,87,right-x-22,30);
  box('#458072',x+15,88,right-x-26,3);
  // A shelf of juice bottles and jam.
  for(let i=0;i<5;i++) {
    const u=x+17+9*i,h=[10,13,9,13,8][i], y=102-h;
    box(ink,u,y+1,7,h);
    box(i%2 ? '#f0a335' : '#db5e38',u+1,y+1,5,h-2);
    box('#ffefac',u+1,y+4,5,3);
    box('#ffd66e',u+2,y,3,2);
    box('#fff8d5',u+1,y+2,2);
  }
  box(ink,x+11,102,59,5);
  box(honey,x+12,102,57,2);
  if(stage===1) {
    // A hanging basket to the right of the keeper.
    line(ink,165,79,158,94);
    line(ink,165,79,174,94);
    drawFruit(ctx,'orange',158,85,11);
    drawFruit(ctx,'pear',165,84,10);
    poly(ink,155,93,177,93,173,101,159,101);
    box(wood,158,94,16,3);
    box(honey,159,94,13);
    box(honey,160,97,11);
  }
  for (const x0 of [x,right]) post(p,x0,11);
  for (let i=0;i<6;i++) {
    const u=x+13+i*19, y=82+Math.round(Math.sin(Math.PI*i/5)*4);
    line('#543839',u-7,y-3,u+10,y-2);
    box('#ffca61',u,y-2,4,4);
    box('#fffad1',u+1,y-2,2,3);
  }
  shadeCloth(p,store,stage);
  if(stage===3) {
    const accent=awnings[store];
    for (const x of [17,199]) {
      box(ink,x-1,74,18,4);
      poly(ink,x,78,x+16,78,x+16,104,x+8,111,x,104);
      poly(accent[0],x+1,78,x+15,78,x+15,103,x+8,109,x+1,103);
      box(accent[2],x+2,79,11,22);
      box('#ffdc78',x+2,80,11,2);
      box('#ffdc78',x+2,99,11,2);
      oval('#fff6ce',x+1,83,14);
      drawFruit(ctx, ['orange','apple','pear'][store], x+2,83,12);
    }
  }
}

function crate({ box, line, ctx },x, y, w, kind) {
  box(ink,x,y,w,15);
  box(wood,x+1,y+1,w-2,12);
  box('#6e392d',x+2,y+2,w-4,9);
  const large = kind==='watermelon';
  const size=large?15:10;
  for (let row=0;row<2;row++) {
    for(let i=0;i<Math.floor((w-3)/(size-2));i++) {
      const px=x+2+i*(size-2)+2*(1-row);
      drawFruit(ctx,kind,px,y-size+4+row*5+(i%2),size);
    }
  }
  box(ink,x-1,y+6,w+2,11);
  box('#b55b33',x,y+7,w,9);
  box('#e49142',x,y+7,w-2,3);
  box('#ffa750',x,y+11,w-2,3);
  box('#ffdc83',x,y+7,w);
  box('#ffbe5a',x+2,y+11,w-3);
  line('#c56b33',x+6,y+12,x+11,y+12);
  for (const u of [x+1,x+w-5]) {
    box(rim,u,y+6,5,10);
    box('#ffbf66',u,y+6,3,9);
    box(ink,u+1,y+8);
    box(ink,u+1,y+13);
  }
}

export function counter(p, stage, store) {
  const { box, line, poly, oval } = p;
  const x = 43, w=149;
  box(ink,x,123,w,32);
  box(teal,x+2,128,w-4,25);
  for(let i=0;i<14;i++) {
    const u=x+4+i*10;
    box('#237668',u,130,9,21);
    box('#359780',u,133,8,17);
    box('#60b481',u+1,134,2,15);
    if(i%3) box('#297761',u+4,139+i%3,1,7);
  }
  box(ink,x,150,w,6);
  box(rim,x+2,151,w-4,3);
  box('#e6994b',x+2,151,w-4);
  box(ink,x-3,124,w+6,8);
  box(wood,x-1,125,w+2,5);
  box('#ffc470',x,125,w,2);
  box('#ffe498',x+2,125,w-9);
  // A scalloped garland on the painted counter.
  for(let i=0;i<7;i++) {
    const u=63+i*16, y=131 + Math.round(4*Math.sin(i/2));
    line('#26493f',u-8,y-1,u+8,y);
    poly(i%2 ? '#f76c3d' : '#fcdc79',u-5,y,u+6,y,u,y+8);
    line('#ffe598',u-4,y,u,y+6);
  }
  for(const [u,kind] of [[47,'apple'],[81,'pear'],[115,'orange'],[149,'grape']]) {
    crate(p,u,116,35,kind);
  }
  oval('#69405170',17,155,78,14);
  oval('#69405170',148,154,66,12);
  crate(p,23,142,36,'orange');
  crate(p,45,149,44,stage>1?'watermelon':'apple');
  if (stage>1) crate(p,25,126,35,'strawberry');
  crate(p,154,142,39,['pear','strawberry','watermelon'][store]);
  // A small metal watering can with flowers.
  const blooms=['#fff6b8','#ffac30','#fc7059'];
  for(let i=0;i<9;i++) {
    const u=186+i*3, v=138+Math.round(Math.cos(i*1.6)*6);
    line('#2b5941',197,151,u,v,2);
    oval('#3d873b',u-3,v-1,8,5);
    oval(blooms[i%3],u-1,v-3,5);
    box('#dc6e23',u+1,v-1);
  }
  poly(ink,187,148,207,148,204,163,190,163);
  poly('#a64e35',189,149,205,149,202,161,191,161);
  box('#e47939',191,150,8,10);
  box('#ffac4f',192,151,3,7);
  box(ink,186,146,22,6);
  box('#ef8845',187,147,20,3);
  box('#ffc065',188,147,17);
}
