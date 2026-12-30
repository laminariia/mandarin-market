import { drawFruit } from './fruit.mjs';
import { layer } from './pixels.mjs';

const ink='#362c39', cream='#fff4d9';
const skins=[
  ['#ad5351','#e38a5e','#ffbd81','#ffdaa0','#f37658'],
  ['#713939','#a6543b','#ca734e','#ef9f68','#cc5040'],
  ['#843a3f','#c4704d','#ed9964','#ffc18c','#df674b'],
];
const people=[
  // Skin, hair, sunlit hair, shirt, shaded shirt, waistband, pants
  [0,'#363449','#525273','#ffb627','#e26b29','#395573','#537da0'],
  [1,'#482738','#784046','#dc4260','#a32f48','#a12e49','#ef5c62'],
  [0,'#b4b1b8','#f2e3cd','#fff7db','#d7b79e','#28445f','#446685'],
  [0,'#ac3d29','#ef6a2a','#58c794','#26877a','#345373','#5289aa'],
  [1,'#312635','#593248','#8f75cb','#634797','#36445e','#4c6782'],
  [2,'#674035','#a35636','#4aa8aa','#267c8a','#904433','#d06338'],
  [0,'#683636','#ad5030','#fff3d4','#e19b70','#174f4e','#289378'],
];

function outfit({ box, oval, line, poly, ctx }, id, stride, pose) {
  const [tone,,,shirt,shade,belt,pants]=people[id];
  const [edge,,skin,light]=skins[tone];
  for (const [u,k] of [[12,-stride],[22,stride]]) {
    poly(ink,u-1,39,u+8,39,u+k+7,53,u+k-2,53);
    line(pants,u+1,41,u+k,49,5);
    box(belt,u+k-1,46,7,3);
    box(cream,u+k,49,5,3);
    box(ink,u+k-4,51,11,5);
    box(ink,u+k-5,53,12,3);
    box('#82483d',u+k-3,52,9,3);
    box('#cf7446',u+k-3,52,5,2);
    box(cream,u+k-4,54,10);
  }
  if(id===0||id===4) {
    oval(ink,23,26,13,20);
    box(ink,25,30,11,15);
    box(belt,27,29,7,14);
    box(pants,30,32,5,10);
    box('#ffca69',31,35,3,2);
  }
  oval(ink,8,27,22,18);
  box(ink,9,30,21,15);
  box(ink,10,39,19,8);
  box(belt,11,39,17,6);
  box(pants,12,40,9,5);
  oval(shade,9,27,19,16);
  box(shade,10,30,18,11);
  box(shirt,10,29,14,11);
  box(shirt,11,28,12,4);
  box(cream,13,28,7,2);
  box(cream,14,30,4);
  if(id===2) {
    for(let i=0;i<3;i++) box('#47739a',10,32+i*3,16,2);
  }
  if(id===1 || id===5) {
    poly(ink,10,35,28,35,33,48,5,48);
    poly(pants,11,35,27,35,31,46,7,46);
    box(cream,10,36,17,2);
    box(cream,8,44,21);
    line(shade,21,38,23,45,2);
  }
  if(id===3 || id===6) {
    box(belt,10,33,16,9);
    box(pants,11,33,11,9);
    box(pants,12,29,3,6);
    box(pants,20,29,3,6);
    box('#ffbd39',12,33,2,2);
    box('#ffbd39',20,33,2,2);
    box(belt,13,36,6,3);
  }
  if(id===0||id===4) line(belt,23,29,26,39,3);
  // Bent arm with a sleeve and small hand.
  oval(ink,20,29,10,12);
  box(ink,16,37,11,7);
  box(edge,17,37,10,5);
  box(skin,17,38,8,4);
  box(light,17,38,4,2);
  oval(shade,21,30,8,8);
  oval(shirt,21,30,6,7);
  box(cream,21,35,7,2);
  if(pose==='pay' || id===6) {
    line(ink,12,30,1,28,7);
    line(shade,11,31,6,30,5);
    line(shirt,10,31,5,30,3);
    oval(ink,-2,26,10,9);
    oval(skin,-1,27,8,7);
    box(light,0,27,5,3);
    if(id===6) drawFruit(ctx,'orange',-5,17,12);
    else {
      oval('#743835',-3,19,10);
      oval('#f59921',-2,20,8);
      oval('#ffd84e',-2,20,7);
      box(cream,0,21,2,4);
      box('#fff8d9',-1,18,1,3);
      box('#fff8d9',-2,19,3);
    }
  }
  if(id===1||id===5||pose==='sale') {
    line(ink,13,44,16,39);
    line(ink,21,44,18,39);
    poly(ink,8,42,24,42,25,53,7,53);
    box('#cb743b',9,43,14,9);
    box('#f5ae56',10,43,10,8);
    box('#ffda79',10,44,10,2);
    box('#ad5b35',12,43,1,7);
    box('#ad5b35',19,43,1,7);
    box(skin,16,39,4,3);
  }
}

function head({ box, line, oval, poly }, id, blink) {
  const [tone,hair,gloss]=people[id];
  const [edge,shadow,skin,light,blush]=skins[tone];
  if(id===1||id===3) {
    oval(ink,22,1,15,16);
    oval(hair,23,2,13,13);
    oval(gloss,25,3,8,6);
    if(id===3) {
      oval(ink,26,9,12,22);
      oval(hair,28,10,9,19);
      oval(gloss,30,12,6,13);
    }
    box('#ffca47',26,6,6,5);
  }
  oval(ink,5,2,28,27);
  oval(hair,6,3,26,23);
  oval(gloss,7,4,22,15);
  oval(ink,5,9,25,20);
  oval(edge,6,10,23,18);
  oval(shadow,6,9,21,18);
  oval(skin,6,10,19,16);
  box(skin,7,14,16,8);
  box(light,7,15,3,5);
  box(light,10,23,3,2);
  oval(ink,24,16,7,8);
  oval(skin,24,17,6,6);
  box(shadow,26,19,2,2);
  for(const x of [9,18]) {
    box(hair,x,14,4);
    if(blink) box(ink,x,19,4);
    else {
      box(cream,x,16,4,5);
      box(ink,x,16,3,5);
      box('#fffaf1',x+1,16);
      box('#975653',x+1,20);
    }
    box(blush,x+(x===9?-2:1),21,4,2);
  }
  box(shadow,13,21,2);
  box(ink,13,23,4);
  box(edge,14,24,2);
  if (id===2) {
    for(const x of [6,16]) {
      box(ink,x,15,9);
      box(ink,x,16,1,5);
      box(ink,x+8,16,1,5);
      box(ink,x+1,21,7);
    }
    box(ink,14,17,3);
    box(cream,11,22,8,2);
  }
  oval(hair,6,4,24,10);
  poly(hair,6,9,29,8,29,16,25,20,23,17,21,11,18,13,14,13,16,10,11,13,6,14);
  oval(gloss,8,4,18,6);
  box(gloss,8,8,5,3);
  box('#ffffff50',10,6,7,2);
  box('#ffffff40',19,6,3,2);
  if(id===4) {
    for(const [x,y] of [[3,5],[6,1],[13,0],[20,1],[25,4],[25,8]]) {
      oval(ink,x,y,10,10);
      oval(hair,x+1,y+1,8,8);
      oval(gloss,x+2,y+2,5,3);
    }
    box(ink,6,16,21,2);
    for(const x of [6,16]) {
      oval('#343048',x,15,9,7);
      box('#729cbb',x+2,16,4,2);
      box('#a2cbe0',x+2,17,2,2);
    }
  }
  if(id===1) {
    box('#fff199',26,22,3,3);
    box('#ffdd4f',13,9,2,5);
    box('#ffdd4f',17,8,2,4);
  }
  if(id===5) {
    oval(ink,6,0,25,14);
    oval('#fdc058',7,1,23,11);
    box('#ffdf84',11,2,13,3);
    box('#b64b3a',7,7,23,4);
    oval(ink,0,9,37,6);
    oval('#ffcc59',1,10,35,4);
    box('#fff4ab',6,10,20,2);
  }
  if(id===6) {
    oval(ink,5,0,28,13);
    oval('#157060',6,1,26,11);
    oval('#30a97c',8,1,20,9);
    box('#84db88',12,2,9,2);
    box(ink,0,8,25,5);
    box('#30a97c',1,9,23,2);
    oval('#f9822c',19,4,5);
    box(cream,20,5,2);
    box('#8bce67',22,3,3,2);
  }
}

const heads=new Map();
const outfits=new Map();

export function person(p, x, y, id, t, walking, pose) {
  const { ctx, oval }=p;
  const phase=t*17+id;
  const stride=walking ? Math.round(Math.sin(phase)*4) : 0;
  if(id!==6) {
    oval('#58406240',x-16,y-3,41,7);
    oval('#69435363',x-11,y-3,25,5);
  }
  ctx.save();
  ctx.translate(x-20,y-56);
  if(id===6) {
    ctx.translate(40,0);
    ctx.scale(-1,1);
  }
  const bodyKey=id*3+(pose==='pay'?1:pose==='sale'?2:0);
  if (walking) outfit(p,id,stride,pose==='sale' ? pose : '');
  else {
    if(!outfits.has(bodyKey)) outfits.set(bodyKey,layer(46,56,sprite=>{
      sprite.ctx.translate(6,0);
      outfit(sprite,id,0,pose);
    }));
    ctx.drawImage(outfits.get(bodyKey),-6,0);
  }
  const nod=walking ? Math.round(-Math.abs(Math.cos(phase))*2) : Math.round(Math.sin(t*2+id*3)*.65);
  const blink=(t*1.1 + id*2.35 + .5)%4.4 < .13;
  const headKey=id*2+Number(blink);
  if(!heads.has(headKey)) heads.set(headKey,layer(40,34,sprite=>head(sprite,id,blink)));
  ctx.drawImage(heads.get(headKey),0,nod);
  ctx.restore();
}

export function cat({ ctx, box, line, oval, poly },x,y,t) {
  const fur = '#fa913a', tip = '#a85437';
  ctx.save();
  ctx.translate(x,y);
  oval('#6940515e',-5,-3,34,6);
  const wag=Math.round(Math.sin(t*2)*3);
  for(const [color,d] of [[ink,0],[fur,1]]) {
    line(color,14+d,-4+d,23+d,-4+d,5-d*2);
    line(color,23+d,-4+d,26+d,-10+wag+d,5-d*2);
    line(color,26+d,-10+wag+d,24+d,-14+wag+d,5-d*2);
  }
  box(cream,25,-13+wag,3,3);
  oval(ink,0,-18,20,19);
  oval(fur,1,-17,18,17);
  oval(cream,2,-13,10,13);
  box(ink,4,-3,1,3);
  box(ink,10,-3,1,3);
  box(tip,14,-7,4,2);
  poly(ink,-2,-26,4,-22,10,-22,16,-26,16,-13,11,-9,3,-9,-2,-13);
  poly(fur,-1,-24,4,-21,10,-21,15,-24,15,-14,10,-10,3,-10,-1,-14);
  box('#f06451',0,-22,2,3);
  box('#f06451',12,-22,2,3);
  box(tip,5,-21,2,4);
  box(tip,8,-21,2,3);
  oval(cream,2,-15,9,5);
  box(ink,2,-17,2,3);
  box(ink,10,-17,2,3);
  box(ink,6,-14,2);
  box('#d74338',2,-10,11,2);
  box('#ffe770',6,-9,3,3);
  ctx.restore();
}
