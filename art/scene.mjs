import { pixels, layer } from './pixels.mjs';
import { port, waves, breeze } from './port.mjs';
import { building, counter } from './market.mjs';
import { person, cat } from './people.mjs';

const width = 400, height = 200;

function celebrate({ box, oval }, action, progress) {
  if(action==='sale') {
    for(let i=0;i<3;i++) {
      const x=184+i*11, y=105-Math.sin(progress*Math.PI)*29+i%2*5;
      const w=2+Math.round(Math.abs(Math.cos(progress*8+i))*8);
      oval('#874033',x-w/2,y,w+2,13);
      oval('#ffc53d',x+1-w/2,y+1,w,10);
      box('#fff5ae',x,y+2,2,6);
    }
  } else if(action==='upgrade' || action==='supply') {
    for(let i=0;i<18;i++) {
      const x=24+(i*29)%178+Math.sin(i)*progress*18;
      const y=(action==='supply'?149:72)-55*Math.sin(progress*Math.PI)+Math.cos(i*13)*24;
      const s=1+Math.round(2*Math.sin(progress*Math.PI));
      const c=['#fffcea','#ffb627','#ff6f32'][i%3];
      box(c,x-s,y,2*s+1);
      box(c,x,y-s,1,2*s+1);
    }
  }
}

export function mountScene(canvas) {
  canvas.width=width;
  canvas.height=height;
  canvas.style.imageRendering='pixelated';
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  const p=pixels(ctx);
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let state={ stage:1, store:0, buyer:0, queue:3, day:1 };
  let background, front, animation, frame, last=0, time=0;

  function paint() {
    ctx.drawImage(background,0,0);
    waves(p,time+state.day*2);
    breeze(p,time);
    person(p,136,133,6,time,0);
    ctx.drawImage(front,0,0);
    cat(p,102,171,time);
    const progress=animation ? Math.min(1,(time-animation.start)/.8) : 1;
    const advance=animation?.action==='sale' || animation?.action==='skip';
    const offset=advance ? Math.round((1-progress)**2*42) : 0;
    for(let i=state.queue-1; i>=0; i--) {
      const id=(state.buyer+i)%6;
      person(p,[234,277,318,357][i]+offset,172-i*5,id,time,offset,i===0 ? 'pay' : '');
    }
    if (advance && progress<1) {
      person(p,234-Math.round(104*progress),172+Math.round(23*progress),animation.buyer,time,1,animation.action);
    }
    if (progress<1) celebrate(p,animation.action,progress);
    else animation=null;
  }

  function tick(now) {
    if (now-last>=66) {
      time+=Math.min(.12,(now-last)/1000);
      last=now;
      paint();
    }
    frame=requestAnimationFrame(tick);
  }

  function resume() {
    cancelAnimationFrame(frame);
    animation=null;
    last=performance.now();
    paint();
    if(!motion.matches && !document.hidden) frame=requestAnimationFrame(tick);
  }

  function update(next) {
    const changed=!background || (next.stage!=null && next.stage!==state.stage)
      || (next.store!=null && next.store!==state.store);
    if(!motion.matches && !document.hidden && next.action) {
      animation={action:next.action,start:time,buyer:state.buyer};
    } else if(changed) animation=null;
    state={...state,...next};
    if(changed) {
      background=layer(width,height, p=>{
        port(p,state.store);
        building(p,state.stage,state.store);
      });
      front=layer(width,height,p=>counter(p,state.stage,state.store));
    }
    paint();
  }

  update({});
  document.addEventListener('visibilitychange',resume);
  motion.addEventListener('change',resume);
  if(!motion.matches && !document.hidden) frame=requestAnimationFrame(tick);
  return {
    update,
    destroy() {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange',resume);
      motion.removeEventListener('change',resume);
    }
  };
}
