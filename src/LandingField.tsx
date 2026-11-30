import {useEffect,useRef} from 'react';

export default function LandingField(){
  const field=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas=field.current;
    const stage=canvas?.parentElement;
    const context=canvas?.getContext('2d');
    if(!canvas||!stage||!context)return;
    const motion=matchMedia('(prefers-reduced-motion: no-preference)');
    let width=0,height=0,frame=0,visible=true;
    const cursor={x:.76,y:.55,strength:0};
    const target={...cursor};
    const lineCount=23;

    function paint(){
      frame=0;
      cursor.x+=(target.x-cursor.x)*.16;
      cursor.y+=(target.y-cursor.y)*.16;
      cursor.strength+=(target.strength-cursor.strength)*.13;
      context!.clearRect(0,0,width,height);
      for(let row=0;row<lineCount;row++){
        const ratio=row/(lineCount-1);
        const base=height*(.28+ratio*.84);
        const bright=row%5===0;
        context!.beginPath();
        for(let column=0;column<=52;column++){
          const u=column/52;
          const x=u*width;
          const bend=Math.sin(u*5.3+ratio*2.85)*height*(.028+ratio*.12);
          const dx=(u-cursor.x)*2.5;
          const dy=(base/height-cursor.y)*3.6;
          const force=Math.exp(-3.2*(dx*dx+dy*dy))*cursor.strength;
          const displacedY=base+bend-force*height*(.11+Math.sin(row*.63)*.044);
          if(column===0)context!.moveTo(x,displacedY);
          else context!.lineTo(x+force*Math.sin(ratio*6.2)*28,displacedY);
        }
        context!.strokeStyle=bright?`rgba(116,170,255,${.17+cursor.strength*.22})`:`rgba(51,117,242,${.105+ratio*.13})`;
        context!.lineWidth=bright?1.1:.65;
        context!.stroke();
      }
      const unsettled=Math.abs(cursor.x-target.x)+Math.abs(cursor.y-target.y)+Math.abs(cursor.strength-target.strength);
      if(visible&&unsettled>.003)schedule();
    }

    function schedule(){if(!frame)frame=requestAnimationFrame(paint);}
    function resize(){
      width=stage!.clientWidth;height=stage!.clientHeight;
      if(!width||!height)return;
      const scale=Math.min(devicePixelRatio,1.6);
      canvas!.width=Math.round(width*scale);canvas!.height=Math.round(height*scale);
      context!.setTransform(scale,0,0,scale,0,0);
      schedule();
    }
    function cool(){target.strength=0;if(!motion.matches)cursor.strength=0;schedule();}
    function pointer(event:PointerEvent){
      if(!motion.matches||event.pointerType!=='mouse'||!visible)return;
      const bounds=stage!.getBoundingClientRect();
      target.x=(event.clientX-bounds.left)/bounds.width;
      target.y=(event.clientY-bounds.top)/bounds.height;
      target.strength=1;schedule();
    }

    const size=new ResizeObserver(resize);
    const visibility=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)schedule();});
    size.observe(stage);visibility.observe(stage);resize();
    stage.addEventListener('pointermove',pointer,{passive:true});
    stage.addEventListener('pointerleave',cool);
    motion.addEventListener('change',cool);
    return()=>{cancelAnimationFrame(frame);size.disconnect();visibility.disconnect();stage.removeEventListener('pointermove',pointer);stage.removeEventListener('pointerleave',cool);motion.removeEventListener('change',cool);};
  },[]);
  return <canvas className="tv-relay-field" ref={field} aria-hidden="true"/>;
}
