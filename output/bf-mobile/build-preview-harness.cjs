const fs=require('fs'),{JSDOM}=require('../../cronox-backend/node_modules/jsdom');
const d=new JSDOM(fs.readFileSync('cronox-front/admin.html','utf8')).window.document;
const section=d.querySelector('#section-key-screen');section.hidden=false;
const scripts=[...d.scripts].map(e=>e.getAttribute('src')).filter(s=>s&&(/key-screen-time|admin-black-friday/.test(s)));
fs.writeFileSync('output/bf-mobile/preview-harness.html','<!doctype html><html><head><link rel="stylesheet" href="/assets/admin-black-friday.css?v=1"></head><body>'+section.outerHTML+'<script>window.CRONOX_API={API_BASE:"",getCsrfHeaders:async()=>({})};</script>'+scripts.map(s=>'<script src="/'+s+'"></script>').join('')+'</body></html>');
