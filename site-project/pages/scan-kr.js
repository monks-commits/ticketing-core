(()=>{
'use strict';
const $=id=>document.getElementById(id);
const video=$('video'), fields=['mode','venue','session','secret','gate'];
let stream=null,generation=0, busy=false, version=0;
function message(s,k='info'){$('result').textContent=s;$('result').dataset.kind=k}
function stop(){generation++;stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;video.hidden=true;$('stop').hidden=true;$('camera').disabled=busy}
function update(){
 version++;stop();$('code').value='';
 const preview=$('mode').value==='preview';
 $('context').textContent=(preview?'БЕЗ ПОГАШЕННЯ':'ВХІД')+' · '+$('venue').selectedOptions[0].textContent+' · '+$('session').value.trim();
 $('submit').textContent=preview?'Перевірити без погашення':'Погасити квиток';
 message('Очікуємо на квиток');
}
for(const id of fields)$(id).oninput=()=>{if(['mode','venue'].includes(id))$('secret').value='';update()};
$('code').oninput=()=>{if(!busy)message('Код ще не перевірено')};
function leave(){$('secret').value='';update()}
$('exit').onclick=leave;window.addEventListener('pagehide',leave);
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();message('Перевірте стан квитка перед входом')}});
$('stop').onclick=()=>{stop();message('Камеру вимкнено')};
function ready(){if(busy)return false;
 if(!$('session').value.trim()||!$('secret').value||!$('gate').value.trim()){message('Вкажіть сеанс, вхід і секрет','no');return false}return true}
function label(s){
 const b=/^L([ab])0-M(\d+)$/i.exec(s);
 if(b)return 'Ложа '+(b[1].toLowerCase()==='a'?'А':'Б')+', місце '+b[2];
 const m=/^([PB])(\d+)-M(\d+)$/i.exec(s);
 return m?(m[1].toUpperCase()==='P'?'Партер':'Балкон')+', ряд '+m[2]+', місце '+m[3]:s;
}
const reasons={early:'Ще рано',late:'Час входу минув',used:'Вже використано',other_session:'Інший сеанс',manual:'Зверніться до адміністратора',closed:'Сеанс закрито або скасовано',schedule:'Уточніть дату перенесення',invalid:'Квиток не підтверджено',denied:'Перевірте театр, секрет і режим',session:'Перевірте призначений сеанс',format:'Перевірте код і назву входу',eligible:'Квиток дійсний для входу зараз'};
async function scan(code){
 if(!ready())return;
 stop(); if(!code){message('Введіть код','no');return}
 const epoch=++version,mode=$('mode').value,preview=mode==='preview';
 busy=true; for(const id of [...fields,'code','submit','camera'])$(id).disabled=true;
 $('code').value='';message('Перевіряємо…');
 const c=new AbortController(),timer=setTimeout(()=>c.abort(),12000);
 try{
 const res=await fetch('https://fhusjlkneckbvnrdhbil.supabase.co/functions/v1/scan-ticket-kr-v2',{
  method:'POST',credentials:'omit',cache:'no-store',redirect:'error',signal:c.signal,
  headers:{'Content-Type':'application/json','x-scanner-secret':$('secret').value,apikey:'sb_publishable_nCCfptJOb8Lzy1uAwGBJzA_OJtDneTS'},
  body:JSON.stringify({qr_payload:code,checked_in_by:$('gate').value.trim(),venue_id:$('venue').value,seance_id:$('session').value.trim(),mode})});
 const d=await res.json();
 if(epoch!==version)return;
 const pass=!preview&&res.ok&&d.ok===true&&d.preview===false&&d.reason==='admitted';
 const detail=d.compensation?'Компенсація':(d.seat?label(String(d.seat)):'');
 const start=d.starts_at?new Date(d.starts_at).toLocaleString('uk-UA',{timeZone:'Europe/Kyiv'}):'';
 const reason=reasons[d.reason]||'Статус невідомий. Зверніться до адміністратора';
 const title=pass?'Пропустити':preview?'Без погашення · '+reason:'Не пропускати · '+reason;
 message([title,detail,start].filter(Boolean).join('\n'),pass?'yes':preview&&d.reason==='eligible'?'info':'no');
 if(pass)$('setup').open=false;
 }catch{if(epoch===version)message('Немає відповіді. Не пропускати до перевірки стану.','no')}
 finally{clearTimeout(timer);busy=false;for(const id of [...fields,'code','submit','camera'])$(id).disabled=false}
}
$('submit').onclick=()=>scan($('code').value.trim());
$('camera').onclick=async()=>{
 if(!ready())return;stop();const i=generation;message('Наведіть камеру на один код');
 $('camera').disabled=true;$('stop').hidden=false;
 try{
 const detector=new BarcodeDetector({formats:['qr_code']});
 const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}}});
 if(i!==generation){media.getTracks().forEach(t=>t.stop());return}
 stream=media;video.hidden=false;video.srcObject=media;await video.play();
 while(i===generation){
 const rows=await detector.detect(video);if(i!==generation)return;
 if(rows.length===1&&rows[0].rawValue){await scan(rows[0].rawValue.trim());return}
 if(rows.length>1)message('У кадрі має бути тільки один квиток','no');
 await new Promise(done=>setTimeout(done,150));
 }
 }catch{if(i===generation){stop();message('Камера або читання QR недоступні. Введіть код вручну.','no')}}
};
update();
})();
