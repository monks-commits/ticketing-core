(function(root){
 'use strict';
 const CITY='https://kr.vash-admin.com',OLD='https://vash-admin.com';
 const general=CITY+'/afisha/',oldPaths=['/afisha','/afisha/','/afisha/index.html','/afisha.html'];
 const valid=id=>typeof id==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,199}$/.test(id);
 const event=id=>valid(String(id||''))?CITY+'/event/?'+new URLSearchParams({id:'va-ticket:'+id}):'';
 function parse(raw){
  try{
   const u=new URL(raw);if(u.username||u.password||u.hash)return null;
   const p=u.searchParams,legacy=u.origin===OLD&&oldPaths.includes(u.pathname);
   if(legacy){
    const a=p.get('seance'),b=p.get('seance_id');
    if(p.getAll('seance').length>1||p.getAll('seance_id').length>1||p.has('id')||(a&&b&&a!==b))return null;
    if(p.has('seance')||p.has('seance_id'))return valid(a||b)?{type:'seance',id:a||b,url:u}:null;
    return {type:'storefront',id:'',url:u};
   }
   if(u.origin!==CITY)return null;
   if(['/afisha','/afisha/','/afisha/index.html'].includes(u.pathname)&&!p.has('seance')&&!p.has('seance_id')&&!p.has('id'))return {type:'storefront',id:'',url:u};
   if(['/event','/event/','/event/index.html'].includes(u.pathname)&&p.getAll('id').length===1&&!p.has('seance')&&!p.has('seance_id')){
    const id=p.get('id');if(id.startsWith('va-ticket:')&&valid(id.slice(10)))return {type:'seance',id:id.slice(10),url:u};
   }
   return null;
  }catch{return null;}
 }
 function canonical(raw){
  const match=parse(raw);if(!match)return String(raw||'');
  const u=new URL(match.type==='seance'?event(match.id):general);
  for(const [k,v] of match.url.searchParams)if(!['id','seance','seance_id'].includes(k))u.searchParams.append(k,v);
  return u.href;
 }
 function legacy(raw){
  const match=parse(raw);if(!match)return String(raw||'');
  const u=new URL(OLD+'/afisha');if(match.type==='seance')u.searchParams.set('seance',match.id);
  for(const [k,v] of match.url.searchParams)if(!['id','seance','seance_id'].includes(k))u.searchParams.append(k,v);
  return u.href;
 }
 function same(a,b,stripMarks=false){
  try{const x=new URL(canonical(a)),y=new URL(canonical(b));
   if(stripMarks)for(const k of ['utm_source','utm_medium','utm_campaign','utm_content','va_parent_campaign','campaign_id']){x.searchParams.delete(k);y.searchParams.delete(k);}
   x.searchParams.sort();y.searchParams.sort();return x.href===y.href;
  }catch{return false;}
 }
 function text(s){return String(s||'').replace(/https:\/\/vash-admin\.com\/afisha(?:\/index\.html|\.html|\/)?(?:\?[^\s<>"'\])}]+)?(?=$|[\s<>"'\])}.,!;])/gi,raw=>canonical(raw));}
 root.VA_KR_LINKS=Object.freeze({CITY,OLD,general,event,parse,canonical,legacy,same,text});
})(typeof window==='undefined'?globalThis:window);
