const foam = '#faffec';
const shade = '#26425a';

function clouds({ oval, box }, x, y, w) {
  for (const [color, dy] of [['#d3eff3',3], ['#ffffed',0]]) {
    oval(color, x, y+dy-3, w, 6);
    for (const [u, v, r] of [[.11,-.08,.24],[.24,-.15,.31],[.44,-.1,.29],[.64,-.05,.2]]) {
      oval(color, x+w*u, y+dy+v*w, Math.round(w*r), Math.round(w*-v)+1);
    }
  }
  box('#e6f9fa', x-7, y+5, w*.5);
  box(foam, x+w-7, y, w*.25);
}

function coast(p, rand, store) {
  const { box, oval, poly, line } = p;
  const skies = ['#52b9ed','#70cdf3','#8adef6','#a8e7f7','#c8f1ef','#e1f7e9'];
  skies.forEach((c,i) => box(c, 0, i*12, 400, 12));
  clouds(p, 26, 34, 86);
  clouds(p, 117, 18, 68);
  clouds(p, 177, 42, 102);
  clouds(p, 275, 24, 53);
  clouds(p, 340, 39, 67);
  box(foam, 250, 33, 17);
  box(foam, 292, 15, 11);
  box(foam, 199, 31, 16);
  poly('#8fbddf', 0,42, 75,58, 112,40, 155,52, 175,46, 187,51, 194,48, 203,49,
    218,54, 227,52, 245,45, 256,47, 271,56, 287,53, 302,44, 315,41, 338,53, 361,43, 400,51, 400,74, 0,74);
  poly('#75a9ce', 0,45, 97,55, 134,46, 191,58, 213,55, 234,61, 261,54, 275,60,
    296,57, 310,48, 332,55, 357,40, 400,51, 400,72, 0,72);
  poly('#568cb1', 0,47, 87,48, 144,58, 171,56, 195,58, 212,61, 224,66, 244,68,
    243,72, 268,72, 280,64, 296,62, 311,57, 344,62, 378,48, 400,47, 400,73, 0,73);
  for (let i=0; i<36; i++) {
    const x = rand(2) ? 160 + rand(78) : 278 + rand(58);
    const y = 63 + rand(7), w = 3 + rand(5);
    box(rand(3) ? '#f5e6ca' : '#f6c393', x,y,w,71-y);
    box('#c37365', x-1,y-1,w+1);
    box('#8babbd',x+w-2,y,2,71-y);
    box('#658eae',x+1,y+1);
  }
  box('#498cb4',0,70,400,2);
  box('#358fbc',0,72,400,34);
  box('#37a9d2',0,76,400,30);
  box('#42c2d6',0,84,400,22);
  box('#4aced4',0,95,400,11);
  for (let i=0;i<230;i++) {
    const y = 72+rand(33);
    box(['#67d6e0','#8ce3e0','#259cc1','#7adddc'][rand(4)], rand(400), y, 2+rand(13));
  }
  for (let i=0;i<52;i++) box(foam, 245+rand(58)+rand(50), 73+rand(30), 1+rand(6));
  // An offshore breakwater and the whitewashed beacon.
  poly('#3e728f', 296,82, 301,78, 310,77, 312,73, 322,71, 330,67, 357,67, 368,72, 382,76,
    400,75, 400,84, 357,84, 349,82, 336,84);
  for (let i=0;i<18;i++) {
    const x=307+rand(72), y=68+Math.round(Math.abs(x-345)/4)+rand(3);
    oval('#3e728f',x,y,9+rand(8),5);
    oval('#79a4a8',x,y-1,8+rand(6),3);
  }
  oval('#427765',311,67,67,8);
  oval('#89b750',319,66,54,5);
  for (let i=0;i<9;i++) {
    const x=318+rand(53), h=4+rand(10);
    oval('#386b61',x,69-h,5,h);
    oval('#6ea344',x,69-h,3,h-2);
  }
  box('#94b2c4', 344,58,14,10);
  box('#fff4d9', 343,58,11,10);
  box('#4a718b', 346,62,3,6);
  poly('#be5044',340,58,345,53,355,53,360,58);
  const red = ['#e9543f','#487ebe','#ed7c34'][store];
  poly('#457696',327,70,331,36,343,36,347,70);
  poly('#afcbd5',329,69,332,36,342,36,346,69);
  poly('#fff9dc',329,69,332,37,339,37,341,69);
  poly('#b64346',328,59,330,50,345,50,346,59);
  poly(red,329,59,330,50,340,50,341,59);
  box(shade, 334,63,3,7);
  box(shade, 335,43,2,4);
  box(shade, 335,52,2,3);
  box('#f69c57', 336,52,1,2);
  box(shade,329,36,16,3);
  box('#fcf6d2',330,36,11);
  box(shade,331,28,12,8);
  box('#fee9a4',332,29,8,6);
  box('#fffde5',333,30,3,4);
  box('#e48446',338,30,2,5);
  for (const x of [328,332,337,341,345]) box(shade,x,33,1,4);
  box(shade,328,33,18);
  box(shade,336,19,1,7);
  oval('#f07043',335,19,3,3);
  poly(shade,328,29,329,26,336,22,339,22,346,28,346,29);
  poly(red,329,27,336,23,338,23,344,27);
  line('#ffe4a0',332,26,336,24);
  box('#b7f4e3',302,83,31);
  box(foam,316,84,9);
  box(foam,345,84,19);
}

function sail({ box, poly, line }, x, y, h, color) {
  const w=Math.round(h*.46);
  box('#277fa7',x-w-2,y+2,w*2+5,2);
  box(foam,x-w-6,y+2,w+5);
  line('#385778',x,y-h,x,y);
  poly('#fff9e2',x-1,y-h+1,x-1,y-4,x-w,y-4);
  poly('#c0ecf0',x-1,y-h+2,x-1,y-4,x-4,y-4);
  poly(color,x+2,y-h+4,x+w,y-4,x+2,y-4);
  poly('#ffeac4',x+2,y-h+10,x+w-2,y-6,x+2,y-6);
  box(color,x+1,y-h,4,2);
  poly('#3b5571',x-w-2,y-2,x+w+3,y-2,x+w-2,y+2,x-w+1,y+2);
  box('#fffadf',x-w-2,y-2,w*2+4);
}

export function waves(p, t) {
  const { box } = p;
  for (let i=0;i<30;i++) {
    const f=t*1.6+i*7;
    const x=218+(i*29)%139+Math.sin(f)*3;
    const y=76+(i*17)%27;
    box(i%3 ? '#d9ffee' : '#127da8',x,y,Math.round((1+Math.sin(f)) * 3));
    if (i%6===0 && Math.sin(f)>.52) box(foam,x+2,y-1,1,3);
  }
  sail(p, 245+Math.round(Math.sin(.16*t)*4), 93+Math.round(Math.sin(t*1.8)*.8), 27,'#f68e53');
  sail(p, 287+Math.round(Math.sin(.24*t+3)*5), 83+Math.round(Math.cos(t*1.7)*.7), 16,'#f9d35b');
  for (const [x,y,a] of [[230,17,1],[244,12,0],[259,22,0]]) {
    const up = Math.sin(t*2+x) > .3 ? 1 : 0;
    const u=x+Math.sin(t*.3)*4, v=y+Math.sin(t*.6)*2;
    box('#426481',u,v,2);
    box('#426481',u-2,v-1,2);
    box('#426481',u+2,v-1,2);
    box('#426481',u-4-a,v-1-up,2+a);
    box('#426481',u+4,v-1-up,2+a);
  }
}

function pier({ box, line, poly, oval }, rand) {
  box('#daa98b',0,109,400,91);
  for (let row=0,y=118; y<200; row++) {
    const h = 6+row, w=19+row*3;
    for (let x=-(row%2)*w/2; x<400; x+=w) {
      const tile=['#f5d399','#f5d6a5','#f8dbac','#f3cd95','#f8d7a2'][rand(5)];
      box(tile,x+1,y,w-1,h-1);
      box('#ffe6b8',x+2,y, w-3);
      box('#f0c08e',x+w-1,y+1, 1,h-2);
      if (rand(3)) {
        const u=x+2+rand(w-8), v=y+1+rand(h-3);
        box('#efbd8d',u,v,rand(4)+1);
        box('#ffedbd',u-2,v+1,4);
      }
    }
    y+=h;
  }
  poly('#66588d42',0,119,400,119,400,124,0,124);
  box('#9e7475',0,108,400,12);
  box('#f7cb92',0,110,400,8);
  box('#ba7762',0,110,400,2);
  box('#ffedbf',0,107,400,3);
  box('#975d54',0,106,400);
  for(let x=0;x<400;x+=23) {
    box('#dd9e75',x,111,1,7);
    box('#cd866e',x+11,115,3);
    box('#f7c37a',x+1,108);
  }
  for(let x=8;x<411;x+=39) {
    for(let i=0;i<39;i++) {
      const depth=Math.round(6*Math.sin(i*Math.PI/39));
      box('#285368',x+i,98+depth,1,2);
    }
    box('#26495d',x-3,95,7,13);
    box('#436676',x-2,96,4,10);
    box('#84a59e',x-2,96,1,9);
    box('#25475a',x-4,94,9,3);
    box('#6e8886',x-3,94,7,1);
    box('#ffe5a0',x-3,97,5,1);
    box('#2c4554',x-4,106,9,2);
    line('#bd8467',x+4,107,x+8,109);
  }
  oval('#62537c4a',-66,128,172,26);
  oval('#62537c46',355,136,96,19);
  // Broken shade falls across the two outer edges of the promenade.
  for (const [x,y,dir] of [[0,151,1],[399,157,-1],[398,183,-1],[12,183,1]]) {
    oval('#60547c36',x-24,y-6,50,11);
    for(let i=0;i<15;i++) {
      const u=x+dir*rand(49), v=y-8+rand(18);
      oval('#6650782b',u,v,4+rand(14),2+rand(3));
    }
  }
}

const leaves = ['#214d4a','#266450','#328052','#5eaa44','#94c641','#c1dc56'];
function branch({ oval, box }, rand, x,y,w,h, dot) {
  oval(leaves[0],x,y,w,h);
  oval(leaves[1],x+1,y,w-3,h-4);
  for (let i=0;i<w*h/15;i++) {
    const a=rand(360)*Math.PI/180, r=Math.sqrt(rand(100)/100);
    const u=Math.cos(a)*r, v=Math.sin(a)*r;
    const px=x+w*(u+1)*.5, py=y+h*(v+1)*.5;
    const shade=Math.max(0, Math.min(4, Math.floor(2.4 - v*1.6 - u*.7 + rand(3)*.65)));
    oval(leaves[shade],px-3,py-2,6+rand(5),4+rand(3));
    if (rand(3)===0) {
      box(leaves[shade+1],px-2,py-2,3,2);
      box(leaves[shade+1],px+1,py-3,2);
    }
  }
  for (let i=0; dot && i<w/9; i++) {
    const px=x+rand(w-4), py=y+h/4+rand(Math.floor(h/2));
    oval('#3b563c',px-1,py,6,6);
    oval(dot,px,py,4,5);
    box('#fff0a5',px+1,py,2,2);
    box('#9ccc4a',px+2,py-1,3);
  }
}

function tree(p, rand, x, y) {
  const { poly, line, box } = p;
  poly('#4d383d',x-16,y,x-9,y-9,x-3,y-43,x-22,y-66,x-23,y-87,x-16,y-84,x-13,y-68,x-2,y-58,
    x-2,y-83,x+7,y-86,x+6,y-49,x+19,y-61,x+25,y-77,x+31,y-72,x+25,y-55,x+8,y-38,x+10,y-9,x+19,y);
  poly('#875241',x-12,y-2,x-6,y-11,x,y-45,x-19,y-67,x-18,y-72,x+1,y-53,x+5,y-64,x+3,y-42,
    x+24,y-62,x+20,y-54,x+6,y-39,x+5,y-22,x+7,y-6,x+12,y-2);
  line('#c57a46',x-2,y-39,x-7,y-6,2);
  line('#ac6846',x+4,y-15,x+5,y-29,2);
  box('#563e3c',x+1,y-12,2,6);
  for(const [u,v,w,h] of [[-45,-100,55,43],[-15,-101,57,38],[-34,-135,45,56],[-12,-118,55,38],[11,-125,40,34]]) {
    branch(p,rand,x+u,y+v,w,h,'#fa8626');
  }
}

export function port(p, store) {
  let seed = 456 + store;
  function rand(n) {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return Math.floor(seed / 4294967296 * n);
  }
  coast(p,rand,store);
  pier(p,rand);
  tree(p,rand,16,136);
  tree(p,rand,402,137);
  branch(p,rand,-15,112,62,38,'#ffb235');
  branch(p,rand,367,110,52,32,'#f97560');
  branch(p,rand,381,99,36,26);
  branch(p,rand,-7,179,35,32,'#f7f6d0');
  branch(p,rand,12,190,49,32);
  branch(p,rand,348,192,50,21,'#ffd64b');
  branch(p,rand,375,180,36,27,'#f58068');
}

export function breeze({ line, box }, t) {
  for (const [x,y] of [[4,74],[16,57],[29,40],[35,65],[372,64],[387,33],[394,82],[374,121],[11,128],[385,189]]) {
    const k=Math.round(Math.sin(x+t*2)*1.3);
    line(leaves[1],x,y,x+7+k,y-4+k);
    box(leaves[4],x+1,y-4+k,4,2);
    box(leaves[5],x+3,y-5+k,3);
    box(leaves[3],x+7+k,y-6+k,3,2);
  }
}
