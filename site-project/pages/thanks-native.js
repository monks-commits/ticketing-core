(()=>{
'use strict';
const id=new URLSearchParams(location.search).get('order_id')||'';
const el=x=>document.getElementById(x);
const btn=el('check');
const say=(title,note)=>{el('state').textContent=title;el('note').textContent=note};
const unverified=()=>say('Не вдалося перевірити оплату','Відкрийте початкову вкладку замовлення та перевірте пошту. Якщо гроші списано, не сплачуйте повторно. Зверніться до підтримки.');
let timer,attempt=0;
async function check(){
 clearTimeout(timer);
 btn.disabled=true;
 el('info').hidden=true;
 document.body.dataset.status='checking';
 say('Перевіряємо оплату…','Якщо кошти списано, не повторюйте оплату.');
 const controller=new AbortController();
 const deadline=setTimeout(()=>controller.abort(),12000);
 try{
  if(!/^ORD-[A-Za-z0-9-]{12,100}$/.test(id))return unverified();
  const token=sessionStorage.getItem('va:paid-order-proof:v1:'+id);
  const seance=sessionStorage.getItem('va:paid-order-seance:v1:'+id);
  if(!seance||!/^[a-f0-9]{64}$/.test(token||''))return unverified();
  const res=await fetch('https://fhusjlkneckbvnrdhbil.supabase.co/functions/v1/va-native-order-status-v1',{
    method:'POST',cache:'no-store',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',
    headers:{'Content-Type':'application/json',apikey:'sb_publishable_nCCfptJOb8Lzy1uAwGBJzA_OJtDneTS'},
    body:JSON.stringify({order_id:id,hold_token:token}),signal:controller.signal});
  if(!res.ok)return unverified();
  const o=await res.json();
  if(o.ok!==true||o.order_id!==id||o.venue_id!=='shevchenko'||o.seance_id!==seance||o.currency!=='UAH'||!Number.isFinite(Number(o.amount))||Number(o.amount)<=0)return unverified();
  if(!['paid','created','payment_review','cancelled','failed','refunded'].includes(o.status))return unverified();
  el('order').textContent=id;
  el('amount').textContent=Number(o.amount).toFixed(2)+' грн';
  el('caption').textContent=o.status==='paid'?'Сума оплати':'Сума замовлення';
  el('info').hidden=false;
  document.body.dataset.status=o.status;
  if(o.status==='paid'){
    say('Оплату підтверджено','Дякуємо! Квитки надійдуть на електронну пошту. Перевірте також папку «Спам». Якщо листа немає, повідомте підтримці номер замовлення.');
    btn.hidden=true;
  }else if(o.status==='created'){
    const retry=attempt++<3;
    say('Очікуємо підтвердження',retry?'Перевіримо статус автоматично за 5 секунд. Не повторюйте оплату.':'Перевірте пошту та статус замовлення трохи пізніше. Не повторюйте оплату.');
    if(retry)timer=setTimeout(check,5000);
  }else if(o.status==='payment_review')say('Платіж на перевірці','Не повторюйте оплату. Повідомте підтримці номер замовлення.');
  else if(o.status==='refunded')say('Повернення коштів','Повернення зафіксовано. Уточніть зарахування в банку.');
  else say('Оплату не підтверджено','Якщо кошти списано, повідомте підтримці номер замовлення.');
 }catch{unverified()}finally{clearTimeout(deadline);btn.disabled=false}
}
btn.addEventListener('click',()=>{attempt=0;check()});
check();
})();
