import {useLayoutEffect,useRef} from 'react';

// Dec 15 visuels.js screen coordinates in the original device artwork.
const screens={
 surface:{src:'/product/ecran-cabinet.webp',x:.089,y:.034,w:.826,h:.87,radius:'1.4%',z:0},
 phone:{src:'/product/ecran-tva.webp',x:.051,y:.095,w:.898,h:.869,radius:'0 0 11% 11% / 0 0 6% 6%',z:2}
};

export function DeviceScreen({device}:{device:keyof typeof screens}){
 const ref=useRef<HTMLImageElement>(null);
 const screen=screens[device];
 useLayoutEffect(()=>{
   const image=ref.current;
   const figure=image?.parentElement;
   const frame=figure?.querySelector<HTMLImageElement>('.pv-hero-'+device);
   if(!image||!figure||!frame)return;
   function align(){
     if(!image||!frame||!figure||!image.naturalWidth)return;
     const area=figure.getBoundingClientRect();
     const bounds=frame.getBoundingClientRect();
     Object.assign(image.style,{
       left:bounds.x-area.x+screen.x*bounds.width+'px',
       top:bounds.y-area.y+screen.y*bounds.height+'px',
       width:screen.w*bounds.width+'px',height:screen.h*bounds.height+'px',
       visibility:'visible',
     });
   }
   const observer=new ResizeObserver(align);
   observer.observe(figure);
   observer.observe(frame);
   image.addEventListener('load',align);
   align();
   return ()=>{observer.disconnect();image.removeEventListener('load',align)};
 },[device,screen]);
 return <img ref={ref} alt="" decoding="async" aria-hidden="true" src={screen.src}
   style={{position:'absolute',pointerEvents:'none',objectFit:'fill',visibility:'hidden',borderRadius:screen.radius,zIndex:screen.z}}/>;
}
