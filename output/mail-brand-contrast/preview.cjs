const fs=require('fs'),path=require('path');
const {renderMail}=require('../../cronox-backend/dist/email/managed/mail-renderer');
const {mailPreviewData}=require('../../cronox-backend/dist/email/managed/welcome-design');
const {composeGlobalMailFooter}=require('../../cronox-backend/dist/email/mail-global-footer');
const {brandDocument,withMailBrandContrast}=require('../../cronox-backend/dist/email/mail-brand-contrast');
const inv=JSON.parse(fs.readFileSync(__dirname+'/after.private.json'));
const hash=require('crypto').createHash;
let drafts=0,pubs=0;
const change=s=>JSON.stringify(brandDocument(s.document))!==JSON.stringify(s.document)||withMailBrandContrast(s.html)!==s.html;
for(const t of inv.templates)if(change(t))drafts++;
for(const p of inv.publications)if(change(p.version.snapshot))pubs++;
console.log(JSON.stringify({drafts,pubs,allPublications:inv.publications.length}));
for(const purpose of ['ORDER_CONFIRMATION','PASSWORD_SETUP_EXISTING_ACCOUNT','PASSWORD_SETUP_NEW_ACCOUNT'])for(let circle=1;circle<=5;circle++){
 const p=inv.publications.find(p=>p.purpose===purpose+':CIRCLE_'+circle);if(!p)continue;
 const s=p.version.snapshot;
 const r=renderMail(brandDocument(s.document),s.subject,s.preheader,s.purpose,mailPreviewData(purpose,circle),undefined,true);
 const final=composeGlobalMailFooter(r.html,r.text,{purpose:s.purpose,preferenceUrl:'https://cronox.es/preferencias-correo'});
 fs.writeFileSync(__dirname+`/${purpose}-${circle}.html`,final.html);
}
for(const h of ['#ffffff','#111111'])for(const f of ['#ffffff','#111111']){
 const image='<img src="https://cronox.es/assets/mail/order-confirmation/logo-dark.png" width="148" alt="CRONOX" style="display:block;width:148px;height:auto;">';
 const html=withMailBrandContrast(`<html><head><title>Contraste por zona</title></head><body style="margin:0;background:#777777;"><table role="presentation" width="100%" style="max-width:640px;margin:auto;"><tr><td bgcolor="${h}" style="padding:32px;">${image}<p style="color:${h==='#ffffff'?'#000000':'#ffffff'}">Cabecera</p></td></tr><tr><td bgcolor="${f}" style="padding:32px;">${image}<p style="color:${f==='#ffffff'?'#000000':'#ffffff'}">Pie</p>${['instagram','tiktok','youtube'].map(x=>`<img alt="${x}" width="20" height="20" src="https://cronox.es/assets/mail/global-footer/${x}-light.png" style="display:inline-block;margin:8px;">`).join('')}</td></tr></table></body></html>`);
 fs.writeFileSync(__dirname+`/zones-${h.slice(1)}-${f.slice(1)}.html`,html);
}

const manifest=[];
for(const [index,p] of inv.publications.entries()){
 const s=p.version.snapshot;
 const match=/:CIRCLE_([1-5])$/.exec(p.purpose)||/:CIRCLE_([1-5])$/.exec(p.purpose.replace('CIRCLE_','CIRCLE_'));
 const circle=match?Number(match[1]):s.publicationCircle||s.campaignCircle||s.document.orderCircle||1;
 try{
 const r=renderMail(brandDocument(s.document),s.subject,s.preheader,s.purpose,mailPreviewData(s.purpose,circle),undefined,true);
 const final=composeGlobalMailFooter(r.html,r.text,{purpose:s.purpose,preferenceUrl:'https://cronox.es/preferencias-correo'});
 const file='active-'+index+'.html';fs.writeFileSync(__dirname+'/'+file,final.html);
 manifest.push({index,slot:p.purpose,sender:p.senderKey,circle,file});
 }catch(e){manifest.push({index,slot:p.purpose,error:e.message});}
}
fs.writeFileSync(__dirname+'/manifest.json',JSON.stringify(manifest));
console.log(JSON.stringify({rendered:manifest.filter(x=>!x.error).length,errors:manifest.filter(x=>x.error)}));
