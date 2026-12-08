import {modules,refs,practice,reading} from './curso.js';
import {state,activation,weight,attention,convolution,recurrence,diffusion,calibration} from './visual.js';

const icons = {
 network:'<rect x="9" y="9" width="6" height="6" rx="1"/><circle cx="4" cy="4" r="2"/><circle cx="20" cy="4" r="2"/><circle cx="4" cy="20" r="2"/><circle cx="20" cy="20" r="2"/><path d="m5.5 5.5 4 4m9-4-4 4m4 9-4-4m-9 4 4-4"/>',
 school:'<path d="m2 9 10-5 10 5-10 5Zm4 2v5c3 3 9 3 12 0v-5m4-2v7"/>',
 chart:'<path d="M4 4v16h16M8 15l4-4 3 2 5-7"/>',
 book:'<path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1v15"/>',
 volume:'<path d="M3 9h4l5-4v14l-5-4H3Zm12 0a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>',
 expand:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
 mic:'<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0m-7 7v3m-3 0h6"/>',
 left:'<path d="m15 6-6 6 6 6"/>',right:'<path d="m9 6 6 6-6 6"/>',
 layers:'<path d="m12 3 9 5-9 5-9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
 chat:'<path d="M20 11a7 7 0 0 1-7 7H9l-5 3v-5a7 7 0 0 1 5-12h4a7 7 0 0 1 7 7ZM8 11h8"/>',
 sliders:'<path d="M5 3v6m0 4v8m7-18v12m0 4v2m7-18v3m0 4v11M2 9h6m1 6h6m1-9h6"/>',
 check:'<path d="m5 12 4 4L19 6"/>',send:'<path d="m3 4 18 8-18 8 4-8Zm4 8h14"/>',
 play:'<path d="m8 4 12 8-12 8Z"/>',circle:'<circle cx="12" cy="12" r="6"/>'
};
const svg = name => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>';
const $ = sel => document.querySelector(sel);
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=svg(el.dataset.icon));
document.querySelectorAll('[data-i]').forEach(el=>el.insertAdjacentHTML('afterbegin',svg(el.dataset.i)));

const lessons=modules.flatMap(([module,,items],m)=>items.map(item=>({module,m,item})));
const saved = (()=>{try{return JSON.parse(localStorage.getItem('rnt-v1'))||{};}catch{return {};}})();
let index=Number.isInteger(saved.index) && lessons[saved.index] ? saved.index : 0;
const results = saved.results ?? {};
const history = new Map();
let tab='clase', page='aula', agent='Vivy', audio=false;
const lesson = () => lessons[index].item;
let project=typeof saved.project==='string'?saved.project:'';
function save(){try{localStorage.setItem('rnt-v1',JSON.stringify({index,results,project}));}catch{}}
function speak(text) {
 if(!audio || !window.speechSynthesis) return;
 speechSynthesis.cancel();
 const u=new SpeechSynthesisUtterance(text);
 u.lang='es';u.rate=.92;
 const voice=speechSynthesis.getVoices().find(v=>v.lang.startsWith('es'));
 if(voice)u.voice=voice;
 u.onstart=()=>$('#scene').classList.add('speaking');
 u.onend=u.onerror=()=>$('#scene').classList.remove('speaking');
 speechSynthesis.speak(u);
}
function showSpeaker(who){
 const names={Vivy:'Profe Vivy',Luna:'Luna',Mateo:'Mateo'};
 $('.speaker b').textContent=names[who]||'Profe Vivy';
 $('#speaker-state').textContent=who==='Vivy'?'· Docente':'· Estudiante';
 $('#scene').dataset.speaker=who;
 const actor=$('.actor-'+who);
 if(actor && !matchMedia('(prefers-reduced-motion: reduce)').matches){
   actor.getAnimations().forEach(a=>a.cancel());
   actor.animate([{opacity:1,transform:'translateY(0)'},{opacity:1,transform:'translateY(-1%) rotate(-.6deg)'},{opacity:1,transform:'translateY(0)'},{opacity:0}],{duration:1250});
 }
}
function add(who,text,say=false) {
 const msgs=history.get(index)||[];
 msgs.push([who,text]);history.set(index,msgs.slice(-35));
 renderMessages();
 if(who!=='Tú')showSpeaker(who);
 if(say)speak(text);
}
function renderMessages(){
 const target=$('#messages');target.replaceChildren();
 for(const [who,text] of history.get(index)||[]){
  const row=document.createElement('div');row.className='message';
  const avatar=document.createElement('span');avatar.className='avatar';avatar.textContent=who[0];
  const bubble=document.createElement('div');bubble.className='bubble';
  const name=document.createElement('b');name.textContent=who==='Vivy'?'Profe Vivy':who;
  bubble.append(name,document.createTextNode(text));row.append(avatar,bubble);target.append(row);
 }
 target.scrollTop=target.scrollHeight;
}
function renderRoute(){
 const completed=Object.values(results).filter(r=>r.correct).length;
 $('#percent').textContent=Math.round(completed/lessons.length*100)+' %';
 $('#progress').value=completed;
 $('#modules').innerHTML=modules.map(([name,num],m)=>
   '<details class="module '+(m===lessons[index].m?'current':'')+'" '+(m===lessons[index].m?'open':'')+'><summary><span class="mod-num">'+num+'</span>'+name+'<span class="chevron">'+svg('right')+'</span></summary>'+
   lessons.map(({m:mi,item},i)=>mi===m?'<button class="lesson-link '+(i===index?'active':'')+'" data-lesson="'+i+'" '+(i===index?'aria-current="step"':'')+'><span class="'+(results[i]?.correct?'done':'')+'">'+svg(results[i]?.correct?'check':i===index?'play':'circle')+'</span>'+item[0]+'</button>':'').join('')+'</details>').join('');
}
const boardLabels={
 red:['Entrada','Capa oculta','Salida'], activacion:['z','Activación f(z)'], descenso:['Parámetro','Pérdida'], filtro:['Entrada','Mapa de características'], secuencia:['Consulta','Pesos sobre los tokens'], recurrencia:['Estados ocultos en el tiempo'], difusion:['Señal con ruido'], calibracion:['Frecuencia observada','Confianza declarada']
};
const boardTitles=['¿Qué es una red neuronal?','Vectores y matrices','La neurona artificial','Funciones de activación','Pérdida del modelo','Descenso de gradiente','Retropropagación','Generalización','Filtros convolucionales','Secuencias y memoria','Mecanismo de atención','Modelos generativos','Transferencia','Optimización avanzada','Evaluación responsable','Proyecto integrador'];
function renderLesson(announce=false){
 const [title,,,,,,,mode]=lesson();
 Object.assign(state,{mode,x:1,w:1,b:0,step:0,rate:.15,activation:'relu',kernel:'bordes',sequence:1,memory:.65,noise:.45,confidence:.8});
 $('#board-title').textContent=boardTitles[index];
 $('#board-module').textContent=lessons[index].module;
 $('#board-labels').innerHTML=boardLabels[mode].map(v=>'<span>'+v+'</span>').join('');
 $('#scene').dataset.module=lessons[index].m;
 $('#lesson-title').textContent=title;
 $('#lesson-count').textContent='LECCIÓN '+String(index+1).padStart(2,'0')+' / '+lessons.length;
 $('#prev').disabled=index===0;$('#next').disabled=index===lessons.length-1;
 renderRoute();
 showSpeaker('Vivy');
 if(!history.has(index)) add('Vivy',index===0?'¡Hola! Soy la Profe Vivy. Hoy veremos cómo una red aprende a partir de ejemplos. ¿Empezamos?':'Hoy veremos '+title.toLowerCase()+'. Puedes pedirme una explicación, una pista o un ejemplo.');
 else renderMessages();
 renderStudy();save();
 if(announce)speak(lesson()[2]);
}
function choose(i){
 if(!lessons[i]) return;
 index=i;tab='clase';renderLesson(true);
}
const range=(key,label,min,max,step)=>'<label>'+label+' <output id="value-'+key+'">'+state[key]+'</output><input type="range" aria-label="'+label+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+state[key]+'" data-param="'+key+'"></label>';
function simHTML(){
 const explain={
 red:'Modifica la entrada, el peso y el sesgo. Observa cómo cambian la suma ponderada y la salida ReLU.',
 activacion:'Cambia la función y mueve z. El punto del tablero sigue el valor calculado.',
 descenso:'Minimiza L(w) = (w − 2)². Prueba una tasa de aprendizaje grande para observar la oscilación o la divergencia.',
 filtro:'Aplica un filtro 3 × 3 sin relleno. El tablero recorre las ventanas y muestra la salida 3 × 3.',
 recurrencia:'Explora hₜ = tanh(λ·hₜ₋₁ + xₜ). Ajusta λ para cambiar cuánto influye el estado anterior en una secuencia fija.',
 difusion:'Ajusta la fracción de varianza del ruido α. Cada punto calcula √(1 − α)·señal + √α·ruido con una muestra fija.',
 calibracion:'En un lote de 100 ejemplos se acertó en 60. Ajusta la confianza común y observa la brecha de calibración.',
 secuencia:'Selecciona de cuál de los cuatro tokens viene la consulta. El tablero muestra la distribución softmax de los productos punto.'
 };
 const controls={
 red:()=>range('x','Entrada',-5,5,.1)+range('w','Peso',-5,5,.1)+range('b','Sesgo',-5,5,.1),
 activacion:()=>range('x','Valor z',-5,5,.1)+'<label>Función<select data-param="activation"><option value="relu">ReLU</option><option value="sigmoide">Sigmoide</option></select></label>',
 descenso:()=>range('rate','Tasa de aprendizaje',.01,1.15,.01)+'<button class="action" data-step>Dar un paso</button><button class="outline" data-reset>Reiniciar</button>',
 filtro:()=>'<label>Filtro<select data-param="kernel"><option value="bordes">Bordes verticales</option><option value="promedio">Promedio</option></select></label>',
 secuencia:()=>range('sequence','Consulta',1,4,1),
 recurrencia:()=>range('memory','Memoria λ',0,1,.05),
 difusion:()=>range('noise','Ruido α',0,1,.05),
 calibracion:()=>range('confidence','Confianza',0,1,.05)
 };
 return '<h3>Laboratorio interactivo</h3><p>'+explain[state.mode]+'</p><div class="sim-controls">'+controls[state.mode]()+'</div><p class="sim-output" id="sim-output"></p>';
}
function simOutput(){
 const el=$('#sim-output');if(!el) return;
 const fmt=n=>n.toLocaleString('es',{maximumFractionDigits:3});
 const z=state.x*state.w+state.b;
 el.textContent={
 red:'z = '+fmt(z)+' · ReLU(z) = '+fmt(activation(z)),
 activacion:'f('+fmt(state.x)+') = '+fmt(activation(state.x)),
 descenso:'Paso '+state.step+' · w = '+fmt(weight())+' · Pérdida = '+fmt((weight()-2)**2),
 filtro:convolution().map(row=>'['+row.map(fmt).join(' · ')+']').join(' '),
 secuencia:attention().map(v=>fmt(v*100)+' %').join(' · '),
 recurrencia:'Estados: '+recurrence().map(fmt).join(' · '),
 difusion:'Señal resultante: '+diffusion().map(fmt).join(' · '),
 calibracion:'Brecha absoluta: '+fmt(calibration()*100)+' puntos porcentuales'
 }[state.mode];
}
function renderStudy(){
 document.querySelectorAll('[data-tab]').forEach(b=>{
  const current=b.dataset.tab===tab;b.classList.toggle('active',current);b.setAttribute('aria-pressed',current);
 });
 const [,subtitle,explain,example,prompt,choices,correct]=lesson();
 const el=$('#study-body');el.className='lesson-body';
 if(tab==='clase'){
  const [task,solution]=practice[index];
  const [,source]=refs[reading[index]];
  const activities='<details class="practice"><summary>Práctica guiada</summary><p>'+task+'</p><details><summary>Ver resolución</summary><p>'+solution+'</p></details></details>';
  const notebook=index===15?'<label class="project">Tu protocolo<textarea maxlength="2500" rows="5" placeholder="Problema, métrica, partición, línea base y análisis de errores…"></textarea><small>Se guarda en este navegador mientras escribes.</small></label>':'';
  el.innerHTML='<h3>'+subtitle+'</h3><p>'+explain+'</p><div class="callout"><strong>Ejemplo aplicado.</strong> '+example+'</div><button class="outline" data-follow="sim">'+svg('sliders')+' Experimentar en el tablero</button>'+activities+notebook+'<a class="reading" href="'+source+'" target="_blank" rel="noopener noreferrer">Lectura de referencia ↗</a>';
  if(notebook)el.querySelector('textarea').value=project;
 }else if(tab==='sim'){
  el.innerHTML=simHTML();
  el.querySelectorAll('select[data-param]').forEach(s=>s.value=state[s.dataset.param]);
  simOutput();
 }else{
  const result=results[index];
  el.innerHTML='<h3>Pregunta de comprobación</h3><p>'+prompt+'</p><div class="quiz-list">'+choices.map((c,i)=>'<button data-choice="'+i+'" class="'+(result?.last===i?(i===correct?'correct':'incorrect'):'')+'">'+c+'</button>').join('')+'</div><div id="feedback" role="status">'+(result?'<p>'+(result.last===correct?'Correcto. '+explain:'Revisa este ejemplo y vuelve a intentarlo. '+example)+'</p>':'')+'</div>';
 }
}
function goTab(to){tab=to;renderStudy();}
const norms=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const terms=[
 [/\bsesgo\b/,'En una neurona, el sesgo es el término b de z = w·x + b. Desplaza la respuesta incluso si las entradas valen cero. En evaluación, «sesgo» también puede referirse a errores sistemáticos.'],
 [/\bpesos?\b/,'Los pesos multiplican las entradas. Durante el entrenamiento se ajustan para reducir la pérdida. En el simulador puedes comparar un peso positivo, uno negativo y cero.'],
 [/\betiquetas?\b/,'La etiqueta es la respuesta conocida de un ejemplo supervisado. Puede ser una clase, como «girasol», o un valor numérico, como una temperatura.'],
 [/\bepocas?\b/,'Una época es un recorrido completo por los datos de entrenamiento. Con minilotes, puede incluir varias actualizaciones de parámetros.'],
 [/\bhiperparametros?\b/,'Un hiperparámetro configura el entrenamiento o la arquitectura, como la tasa de aprendizaje. Se suele elegir con validación. Un parámetro, como un peso, se aprende durante el entrenamiento.'],
 [/\bderivadas?\b/,'La derivada mide la pendiente local. Para f(x) = x², vale 2x. En x = 3, aumentar x un poco aumenta f(x) aproximadamente seis veces ese incremento.']
];
function answer(question){
 const [,subtitle,explain,example,prompt,choices,correct]=lesson();
 const q=norms(question);
 if(/pista|practica|pregunta|quiz|evalua/.test(q))return prompt+' Piensa en este ejemplo: '+example;
 if(/ejemplo|aplica|caso/.test(q))return example;
 if(/respuesta|correct/.test(q))return 'La respuesta es «'+choices[correct]+'». '+explain;
 if(/facil|simple|entiend|dificil/.test(q) || (results[index]?.attempts>=2 && !results[index]?.correct)) return 'Vamos paso a paso. Primero, observa este caso: '+example+' Después, prueba el simulador y cambia un solo control.';
 const term=terms.find(([pattern])=>pattern.test(q));
 if(term && /que|define|significa|explica|sirve/.test(q))return term[1];
 const scored=lessons.map(({item},i)=>[i,norms(item[0]+' '+item[1]).split(/[^a-z]+/).filter(w=>w.length>4&&q.includes(w)).length]).sort((a,b)=>b[1]-a[1]);
 if(scored[0][1] && scored[0][0]!==index) return lessons[scored[0][0]].item[2];
 if(/^(hola|buenas|gracias)[.!¡ ]*$/.test(q))return '¡Bienvenida al laboratorio! Podemos repasar '+subtitle.toLowerCase()+' o resolver una pregunta juntos.';
 if(scored[0][1] || /explica|concepto|tema|leccion|repasa|funciona/.test(q))return explain;
 return 'Puedo ayudarte con «'+lesson()[0]+'» y los demás temas de la ruta. Dime qué concepto quieres revisar o pide un ejemplo. Para empezar: '+example;
}
function debate(){
 const [,,,example,,choices,correct]=lesson();
 add('Luna','¿Cómo se aplica este tema a un caso concreto?');
 add('Mateo','Yo habría elegido «'+choices[(correct+1)%choices.length]+'». ¿Alguien puede revisar mi respuesta?');
 add('Vivy','Probemos con este caso. '+example+' La opción correcta es «'+choices[correct]+'». ¿Cómo se lo explicarías a Mateo?',true);
}
$('#ask').addEventListener('submit',e=>{
 e.preventDefault();
 const input=$('#question'),q=input.value.trim();if(!q)return;
 input.value='';add('Tú',q);
 if(agent==='Luna')add('Luna','Lo relacionaría con este caso. '+lesson()[3]+' ¿Qué parte del ejemplo cambiarías?',true);
 else if(agent==='Mateo') {
  add('Mateo','Mi primera respuesta sería «'+lesson()[5][(lesson()[6]+1)%3]+'». ¿Por qué podría fallar?');
  add('Vivy',answer(q),true);
 } else add('Vivy',answer(q),true);
});
$('#example').onclick=()=>add('Vivy',lesson()[3],true);
$('#debate').onclick=debate;
$('#prev').onclick=()=>choose(index-1);
$('#next').onclick=()=>choose(index+1);
let closeRoom=null;
$('#view3d').onclick=async()=>{
 const button=$('#view3d'), host=$('#scene');
 if(closeRoom){
  closeRoom();closeRoom=null;host.classList.remove('in-3d');
  button.setAttribute('aria-pressed','false');button.setAttribute('aria-label','Activar aula 3D');return;
 }
 button.disabled=true;
 try{
  const {openRoom}=await import('./room.js');
  closeRoom=openRoom(host);
  host.classList.add('in-3d');
  button.setAttribute('aria-pressed','true');button.setAttribute('aria-label','Volver a la vista cinematográfica');
 }catch{
  $('#voice-status').textContent='La vista interactiva necesita WebGL. Puedes continuar en la vista cinematográfica.';
 }finally{button.disabled=false;}
};
$('#expand').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await $('#frame').requestFullscreen();}
 catch{$('#voice-status').textContent='El navegador no permite pantalla completa.';}
};
$('#sound').onclick=()=>{
 if(!window.speechSynthesis){$('#voice-status').textContent='La narración no está disponible en este navegador.';return;}
 audio=!audio;$('#sound').innerHTML=svg('volume')+(audio?'Silenciar audio':'Activar audio');
 $('#sound').setAttribute('aria-pressed',audio);
 if(audio)speak(lesson()[2]);else{speechSynthesis.cancel();$('#scene').classList.remove('speaking');}
};
$('#mic').onclick=()=>{
 const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!Recognition){$('#voice-status').textContent='El dictado no está disponible en este navegador. Puedes escribir tu pregunta.';return;}
 const rec=new Recognition();
 rec.lang='es';rec.interimResults=false;
 const mic=$('#mic');mic.disabled=true;
 rec.onstart=()=>$('#voice-status').textContent='Escuchando…';
 rec.onresult=e=>{$('#question').value=e.results[0][0].transcript;$('#question').focus();$('#voice-status').textContent='Revisa la transcripción y envíala.';};
 rec.onerror=e=>{$('#voice-status').textContent=e.error==='not-allowed'?'Permite el acceso al micrófono para dictar.':'El dictado falló. Puedes escribir tu pregunta.';};
 rec.onend=()=>{mic.disabled=false;if($('#voice-status').textContent==='Escuchando…')$('#voice-status').textContent='Dictado finalizado.';};
 try{rec.start();}catch{mic.disabled=false;$('#voice-status').textContent='No se pudo iniciar el dictado.';}
};
function showPage(next){
 page=next;
 document.querySelectorAll('.nav').forEach(b=>{const current=b.dataset.page===page;b.classList.toggle('active',current);if(current)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
 $('#classroom').hidden=page!=='aula';
 const el=$('#other-page');el.hidden=page==='aula';el.className='page';
 if(page==='fuentes'){
  const journals=['Deep learning. MIT Press','Nature, 323','Nature, 521','Neural Computation, 9','Advances in Neural Information Processing Systems, 30','International Conference on Learning Representations','Advances in Neural Information Processing Systems, 33','Proceedings of Machine Learning Research, 70'];
  const citations=refs.map(([label,url],i)=>{
   const reviewed=i===0?label.replace('Deep learning. MIT Press','<em>Deep learning</em>. MIT Press'):label.replace(journals[i],'<em>'+journals[i]+'</em>');
   return [label,reviewed,url];
  }).sort(([a],[b])=>a.localeCompare(b,'es'));
  el.innerHTML='<div class="eyebrow">BIBLIOTECA DEL LABORATORIO</div><h1>Referencias</h1><p>Lecturas del curso en formato APA 7.</p><ul>'+citations.map(([,label,url])=>'<li>'+label+' <a href="'+url+'" target="_blank" rel="noopener noreferrer">Consultar fuente ↗</a></li>').join('')+'</ul>';
 }
 if(page==='progreso')el.innerHTML='<div class="eyebrow">RUTA DE APRENDIZAJE</div><h1>Mi progreso</h1><p>'+Object.values(results).filter(r=>r.correct).length+' de '+lessons.length+' evaluaciones superadas. El historial se guarda en este navegador.</p>'+modules.map(([name],m)=>'<h2>'+name+'</h2><ul>'+lessons.map(({m:mi,item},i)=>mi===m?'<li>'+item[0]+' · '+(results[i]?.correct?'Superada':results[i]?'En práctica':'Pendiente')+(results[i]?' · '+results[i].attempts+' intento(s)':'')+'</li>':'').join('')+'</ul>').join('')+'<button class="outline" data-page="aula">Volver al aula</button>';
 window.scrollTo(0,0);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.page)showPage(b.dataset.page);
 if(b.dataset.lesson!==undefined)choose(Number(b.dataset.lesson));
 if(b.dataset.tab||b.dataset.follow)goTab(b.dataset.tab||b.dataset.follow);
 if(b.dataset.agent){agent=b.dataset.agent;document.querySelectorAll('[data-agent]').forEach(a=>a.setAttribute('aria-pressed',a===b));showSpeaker(agent);}
 if(b.dataset.choice!==undefined){
  const last=Number(b.dataset.choice), previous=results[index], correct=last===lesson()[6];
  results[index]={attempts:(previous?.attempts||0)+1,correct:correct||previous?.correct||false,last};
  save();renderRoute();renderStudy();
  add('Vivy',correct?'¡Correcto! '+lesson()[2]:'Revisemos el razonamiento. '+lesson()[3],true);
  $('#feedback').setAttribute('tabindex','-1');$('#feedback').focus({preventScroll:true});
 }
 if(b.hasAttribute('data-step')){state.step++;simOutput();}
 if(b.hasAttribute('data-reset')){state.step=0;simOutput();}
});
$('#study-body').addEventListener('input',e=>{
 if(e.target.matches('.project textarea')){project=e.target.value;save();return;}
 const key=e.target.dataset.param;if(!key)return;
 state[key]=e.target.type==='range'?Number(e.target.value):e.target.value;
 const out=$('#value-'+key);if(out)out.textContent=state[key];
 simOutput();
});
renderLesson();
showPage('aula');
