const canvas = document.querySelector('#board-canvas');
const ctx = canvas.getContext('2d');
const colors = ['#63dcff', '#aa82ff', '#66eac2'];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
export const state = {mode:'red', x:1, w:1, b:0, step:0, rate:.15, activation:'relu', kernel:'bordes', sequence:1, memory:.65, noise:.45, confidence:.8};
export function activation(z) {
  return state.activation === 'sigmoide' ? 1 / (1 + Math.exp(-z)) : Math.max(0,z);
}
export const weight = () => 2 - 5 * (1 - 2 * state.rate) ** state.step;
export const pixels = [[0,0,1,1,1],[0,0,1,1,1],[0,1,1,1,0],[0,0,1,1,0],[0,0,0,0,0]];
const kernels = {bordes:[[-1,0,1],[-1,0,1],[-1,0,1]], promedio:Array.from({length:3},()=>[1/9,1/9,1/9])};
export function convolution() {
  return pixels.slice(0,3).map((_,y)=>pixels.slice(0,3).map((_,x)=>
    kernels[state.kernel].reduce((sum,row,j)=>sum+row.reduce((n,k,i)=>n+k*pixels[y+j][x+i],0),0)));
}
export function attention() {
  const tokens = [1,.2,-.5,.7];
  const scores = tokens.map(t=>Math.exp(t*tokens[state.sequence-1]));
  return scores.map(s=>s/scores.reduce((a,b)=>a+b,0));
}
export function recurrence() {
  let h=0;
  return [.4,.9,-.3,.55,.15].map(x=>(h=Math.tanh(state.memory*h+x)));
}
export function diffusion() {
  const signal=[.15,.3,.75,.9,.45,.2], noise=[-.5,.9,-.65,.15,-.9,.75];
  return signal.map((value,i)=>Math.sqrt(1-state.noise)*value+Math.sqrt(state.noise)*noise[i]);
}
export function calibration() {
  return Math.abs(state.confidence-.6);
}
const dot = (x,y,r,color,glow=7) => {
  ctx.shadowBlur=glow; ctx.shadowColor=color; ctx.fillStyle=color;
  ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
  ctx.shadowBlur=0;
};
function graph(t) {
  const nodes = [[27,65,103],[20,50,80,110],[42,89]];
  const xs=[78,240,402];
  for(let c=0;c<2;c++) for(const y of nodes[c]) for(const to of nodes[c+1]) {
    ctx.strokeStyle=c ? '#765fe65e' : '#50bcfa60'; ctx.lineWidth=1.15;
    ctx.beginPath();ctx.moveTo(xs[c],y);ctx.lineTo(xs[c+1],to);ctx.stroke();
    const p=(t/1900+(y+to)/135+c*.34)%1;
    if(p<.92 && (c===0 || activation(state.x*state.w+state.b)>0))
      dot(xs[c]+(xs[c+1]-xs[c])*p,y+(to-y)*p,1.8,colors[c],5);
  }
  nodes.forEach((ys,c)=>ys.forEach(y=>{
    dot(xs[c],y,9,colors[c],14);
    dot(xs[c],y,6,'#161942',0);
    dot(xs[c],y,3.2,colors[c],5);
  }));
}
function axes(t) {
  const gradient = state.mode==='descenso';
  ctx.strokeStyle='#64628d';ctx.lineWidth=1;ctx.beginPath();
  ctx.moveTo(45,112);ctx.lineTo(435,112);ctx.moveTo(240,12);ctx.lineTo(240,114);ctx.stroke();
  const start=gradient?-3:-5;
  const fx=gradient? x=>112-(x-2)**2*3.7 : x=>104-activation(x)*(state.activation==='relu'?17:82);
  const coord=x=>45+(x-start)/(5-start)*390;
  ctx.strokeStyle=colors[1];ctx.lineWidth=2.4;ctx.beginPath();
  for(let n=0;n<=100;n++){const x=start+(5-start)*n/100;ctx.lineTo(coord(x),fx(x));}
  ctx.stroke();
  const x=gradient?weight():state.x;
  dot(coord(x),fx(x),5+Math.sin(t/320),colors[0],14);
}
function filter(t) {
  const cell=20;
  function matrix(grid,left,top){
    grid.forEach((row,y)=>row.forEach((n,x)=>{
      ctx.fillStyle=n===0?'#22234a':n<0?'#9567dc':n<.6?'#387eaa':'#5bc9ea';
      ctx.fillRect(left+x*cell,top+y*cell,cell-2,cell-2);
    }));
  }
  matrix(pixels,75,12);matrix(convolution(),340,33);
  const p=Math.floor(t/700)%9;
  ctx.strokeStyle=colors[1];ctx.lineWidth=2;
  ctx.strokeRect(74+(p%3)*cell,11+Math.floor(p/3)*cell,60,60);
  ctx.strokeRect(339+(p%3)*cell,32+Math.floor(p/3)*cell,20,20);
  ctx.fillStyle='#a5a1e1';ctx.font='24px system-ui';ctx.fillText('→',228,70);
}
function sequence(t) {
  attention().forEach((val,i)=>{
    const x=96+i*96;
    ctx.strokeStyle=colors[1];ctx.globalAlpha=.35+val;ctx.lineWidth=val*10;
    ctx.beginPath();ctx.moveTo(240,20);ctx.quadraticCurveTo(x,28,x,91);ctx.stroke();
    ctx.globalAlpha=1;dot(x,91,7,i+1===state.sequence?colors[2]:colors[0]);
    dot(x,40+(t/22+i*13)%45,1.7,colors[0]);
    ctx.font='12px system-ui';ctx.fillStyle='#e0d7ff';ctx.textAlign='center';
    ctx.fillText((val*100).toFixed(0)+' %',x,115);
  });
  dot(240,20,7,colors[1]);
}
function scalarPlot(t) {
  const mode=state.mode;
  const values=mode==='recurrencia'?recurrence():mode==='difusion'?diffusion():[.6,state.confidence];
  const y=v=>80-v*55;
  ctx.strokeStyle='#6f6d94';ctx.lineWidth=1;ctx.beginPath();
  ctx.moveTo(48,y(0));ctx.lineTo(432,y(0));ctx.stroke();
  const point=Math.floor(t/650)%values.length;
  values.forEach((v,i)=>{
    const x=65+i*350/(values.length-1);
    const color=colors[i%colors.length];
    ctx.fillStyle=color;
    ctx.globalAlpha=i===point?.85:.45;
    ctx.fillRect(x-12,Math.min(y(0),y(v)),24,Math.abs(y(v)-y(0)));
    ctx.globalAlpha=1;
    dot(x,y(v),i===point?5:3,color);
    ctx.textAlign='center';ctx.font='12px system-ui';ctx.fillText(v.toFixed(2),x,y(v)+(v>=0?-9:16));
  });
}
new ResizeObserver(()=>{
  const w=canvas.clientWidth,h=canvas.clientHeight;
  canvas.width=Math.max(1,w*devicePixelRatio);
  canvas.height=Math.max(1,h*devicePixelRatio);
}).observe(canvas);
function frame(ms) {
  ctx.setTransform(canvas.width/480,0,0,canvas.height/126,0,0);
  ctx.clearRect(0,0,480,126);
  const t=reduce.matches?0:ms;
  if(state.mode==='red') graph(t);
  else if(state.mode==='filtro') filter(t);
  else if(state.mode==='secuencia') sequence(t);
  else if(['recurrencia','difusion','calibracion'].includes(state.mode)) scalarPlot(t);
  else axes(t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
