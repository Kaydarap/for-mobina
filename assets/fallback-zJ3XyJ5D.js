import{g as N,a as R,p as W,H as L,h as P}from"./sprites-CPtGBkM-.js";const q="M12 21s-7.5-4.6-10-9.2C.3 8.5 2 4 6.2 4c2.3 0 3.8 1.4 5.8 3.6C14 5.4 15.5 4 17.8 4 22 4 23.7 8.5 22 11.8 19.5 16.4 12 21 12 21z";function j(d,{RM:i=!1,onLayout:M}={}){const r=document.createElement("div");r.className="fb",r.innerHTML=`
    <style>
      .fb, .fb canvas { position:absolute; inset:0; width:100%; height:100%; }
      .fb .halo { position:absolute; left:50%; top:46%; width:120vmin; height:120vmin; margin:-60vmin 0 0 -60vmin; border-radius:50%;
        background: radial-gradient(circle, rgba(255,150,180,.45), rgba(230,60,110,.14) 40%, transparent 68%); opacity:0; transition: opacity 2.4s ease .6s, transform 1.6s ease; }
      .fb.on .halo { opacity:1; }
      .fb.gone .halo { opacity:.6; transform: scale(1.25); }
      .fb .h { position:absolute; left:50%; top:46%; width:min(64vw, 46vh); aspect-ratio: 24 / 19; transform: translate(-50%,-50%) scale(.5); opacity:0;
        filter: drop-shadow(0 0 24px rgba(255,80,130,.55)) drop-shadow(0 18px 30px rgba(40,0,10,.5));
        transition: transform 3s cubic-bezier(.16,1,.3,1), opacity 2.4s ease; }
      .fb .h svg { width:100%; height:100%; display:block; overflow:visible; }
      .fb.on .h { transform: translate(-50%,-50%) scale(1); opacity:1; }
      .fb.on .h svg { animation: fbBeat 1.25s ease-in-out 3s infinite; transform-origin: 50% 55%; }
      .fb.pop .h { transition: transform .45s cubic-bezier(.3,1.6,.5,1); transform: translate(-50%,-50%) scale(1.2); }
      .fb.gone .h { transition: transform .7s cubic-bezier(.5,0,.9,.3), opacity .6s ease; transform: translate(-50%,-50%) scale(0) rotate(30deg); opacity:0; }
      @keyframes fbBeat { 8% { transform: scale(1.05) } 18% { transform: scale(1) } 27% { transform: scale(1.03) } 40% { transform: scale(1) } }
      @media (prefers-reduced-motion: reduce) {
        .fb .h { transform: translate(-50%,-50%) scale(1); transition: opacity 1.2s ease; }
        .fb.on .h svg { animation: none; }
        .fb.pop .h { transform: translate(-50%,-50%) scale(1); }
        .fb.gone .h { transform: translate(-50%,-50%) scale(1); transition: opacity .8s ease; }
      }
    </style>
    <div class="halo"></div>
    <canvas></canvas>
    <div class="h"><svg viewBox="0 3 24 19" aria-hidden="true">
      <defs>
        <radialGradient id="fbR" cx="38%" cy="34%" r="75%">
          <stop offset="0" stop-color="#ff6d8f"/><stop offset=".45" stop-color="#c3133d"/><stop offset="1" stop-color="#5a0418"/>
        </radialGradient>
        <radialGradient id="fbS" cx="50%" cy="50%" r="50%">
          <stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <path d="${q}" fill="url(#fbR)"/>
      <path d="${q}" fill="none" stroke="#ff9fb7" stroke-opacity=".45" stroke-width=".25"/>
      <ellipse cx="7" cy="8" rx="2.6" ry="1.2" transform="rotate(-35 7 8)" fill="url(#fbS)"/>
      <ellipse cx="16.8" cy="7" rx="1" ry=".5" transform="rotate(20 16.8 7)" fill="url(#fbS)" opacity=".7"/>
    </svg></div>`,d.appendChild(r);const g=r.querySelector("canvas"),o=g.getContext("2d"),x=r.querySelector(".h"),w=Math.min(window.devicePixelRatio||1,2);let h=1,f=1;const m={hearts:L.map(e=>P(96,[_(e),e])),petal:W(96),gold:R(48),glint:N(64)};function C(){h=d.clientWidth||innerWidth,f=d.clientHeight||innerHeight,g.width=Math.round(h*w),g.height=Math.round(f*w);const e=x.getBoundingClientRect(),n=Math.min(h*.64,f*.46)*(19/24);M&&M({heartBottom:f*.46+n/2+6||e.bottom})}C();const H=new ResizeObserver(C);H.observe(d);let b=[],T=[],z=[],k=0,S=0,F=!0,p=0,A="intro",v=0;function B(){z=Array.from({length:i?18:40},()=>({x:Math.random(),y:Math.random(),s:6+Math.random()*14,p:Math.random()*10,sp:.8+Math.random()*2}))}function E(){T=Array.from({length:i?8:18},(e,n)=>({x:Math.random(),y:Math.random(),s:10+Math.random()*16,sp:i?.004:.02+Math.random()*.025,seed:Math.random()*10,img:m.hearts[n%m.hearts.length]}))}B(),E();function G(){const e=h/2,n=f*.46,t=Math.min(h,f),a=i?.25:1,s=(l,c)=>{for(let y=0;y<Math.round(l*a);y++)b.push(c(y))},u=()=>{const l=Math.random()*Math.PI*2,c=(.35+Math.random()*.9)*t*(i?.5:1.25);return[Math.cos(l)*c,Math.sin(l)*c-t*.08]};s(46,l=>{const[c,y]=u();return{kind:"heart",img:m.hearts[l%m.hearts.length],x:e,y:n,vx:c,vy:y,g:-t*.05,s:t*(.04+Math.random()*.06),r:Math.random()*6,vr:(Math.random()-.5)*2,life:5+Math.random()*2.5,age:0}}),s(38,()=>{const[l,c]=u();return{kind:"petal",img:m.petal,x:e,y:n,vx:l,vy:c,g:t*.07,s:t*(.05+Math.random()*.05),r:Math.random()*6,vr:(Math.random()-.5)*3,f:Math.random()*6,vf:2+Math.random()*3,life:5+Math.random()*2,age:0}}),s(140,()=>{const[l,c]=u();return{kind:"gold",img:m.gold,x:e,y:n,vx:l*1.2,vy:c*1.2,g:t*.01,s:t*(.01+Math.random()*.025),life:2.5+Math.random()*2,age:0}})}function $(e){v+=e,o.setTransform(w,0,0,w,0,0),o.clearRect(0,0,h,f),o.globalCompositeOperation="lighter";const n=A==="intro"?Math.min(1,Math.max(0,(v-1.2)/2)):.8;for(const t of z){const a=Math.pow(.5+.5*Math.sin(v*t.sp+t.p),4)*n;if(a<.02)continue;o.globalAlpha=a;const s=t.s*(.6+.6*a);o.drawImage(m.glint,t.x*h-s/2,t.y*f-s/2,s,s)}if(o.globalCompositeOperation="source-over",p>0)for(const t of T){t.y-=t.sp*e,t.y<-.05&&(t.y=1.05,t.x=Math.random());const a=Math.min(1,t.y/.2,(1.05-t.y)/.25);o.globalAlpha=Math.max(0,a)*p*.55;const s=t.x*h+Math.sin(v*.5+t.seed)*12;o.drawImage(t.img,s-t.s/2,t.y*f-t.s/2,t.s,t.s)}for(let t=b.length-1;t>=0;t--){const a=b[t];if(a.age+=e,a.age>a.life){b.splice(t,1);continue}const s=Math.exp(-2.1*e);a.vx*=s,a.vy*=s,a.vy+=a.g*e,a.x+=a.vx*e+(a.kind==="petal"?Math.sin(a.age*1.4+a.r)*12*e:0),a.y+=a.vy*e;const u=Math.min(1,a.age/.08)*(1-Math.max(0,(a.age-a.life*.5)/(a.life*.5)));o.globalCompositeOperation=a.kind==="gold"?"lighter":"source-over",o.globalAlpha=Math.max(0,u),o.save(),o.translate(a.x,a.y),a.vr&&o.rotate(a.r+a.age*a.vr),a.kind==="petal"&&o.scale(Math.max(.18,Math.abs(Math.cos(a.f+a.age*a.vf))),1),o.drawImage(a.img,-a.s/2,-a.s/2,a.s,a.s),o.restore()}o.globalAlpha=1,o.globalCompositeOperation="source-over"}function I(e){if(!F)return;k=requestAnimationFrame(I);const n=Math.min((e-(S||e))/1e3,1/20);S=e,A==="reveal"&&(p=Math.min(1,p+n/2.5)),$(n)}const O=[];return{intro(){A="intro",v=0,b=[],p=0,O.splice(0).forEach(clearTimeout),r.className="fb",r.offsetWidth,requestAnimationFrame(()=>r.classList.add("on")),k||(S=0,k=requestAnimationFrame(I))},reveal({skip:e=!1}={}){if(A="reveal",e){r.className="fb on gone",p=1;return}r.classList.add("pop"),O.push(setTimeout(()=>{G(),r.classList.add("gone")},i?150:420))},destroy(){F=!1,cancelAnimationFrame(k),H.disconnect(),r.remove()}}}function _(d){const i=parseInt(d.slice(1),16),M=i>>16&255,r=i>>8&255,g=i&255,o=x=>Math.round(x+(255-x)*.55);return`rgb(${o(M)},${o(r)},${o(g)})`}export{j as createFallback};
