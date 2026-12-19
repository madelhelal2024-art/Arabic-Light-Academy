// Usage: node seed.js <base> <adminEmail> <adminPassword> [shots]
// Creates the Juz 'Amma volume (if missing) and Lesson 01 An-Nas in each of the four books.
const {chromium}=require('playwright');const fs=require('fs');
const [base,email,pw,shots]=process.argv.slice(2);
(async()=>{const b=await chromium.launch();const c=await b.newContext({baseURL:base});const p=await c.newPage();
if(process.env.SHARE)await p.goto('/?_vercel_share='+process.env.SHARE);
await p.goto('/login');await p.locator('[name=email]').fill(email);await p.locator('[name=password]').fill(pw);
await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.waitForURL(/\/lms\/admin/,{timeout:30000});
const H={Origin:new URL(base).origin,'X-Academy':'1'};
const act=async d=>{const r=await p.request.post('/api/academy',{headers:H,data:d});const j=await r.json();if(r.status()!==200)throw new Error(d.action+': '+JSON.stringify(j));return j;};
const rows=async()=>(await (await p.request.get('/api/academy')).json()).rows;
let vol=(await rows()).find(r=>r.kind==='book'&&r.format==='series'&&r.title==="Qur'anic Arabic · Juz 'Amma");
if(!vol){const cu=await p.request.post('/api/academy',{headers:H,multipart:{file:{name:'juz-amma-cover.jpg',mimeType:'image/jpeg',buffer:fs.readFileSync(__dirname+'/out/volume-cover.jpg')}}});
  if(cu.status()!==200)throw new Error('cover '+cu.status()+' '+await cu.text());
  await act({action:'saveBook',cover:(await cu.json()).fileId,title:"Qur'anic Arabic · Juz 'Amma",titleAr:'عربية القرآن · جزء عمّ',bookSeries:"Qur'anic Arabic",part:"Juz 'Amma",series:true,amount:'30',status:'Published',
  body:"Four interactive books for every surah of Juz 'Amma: the Student Book, the Workbook, the Grammar Book and the Iʿrāb Book. Lesson 01, Surah An-Nās, is open as a free preview."});
  vol=(await rows()).find(r=>r.kind==='book'&&r.format==='series'&&r.title==="Qur'anic Arabic · Juz 'Amma");}
console.log('volume',vol.id,vol.shelves.map(s=>s.en).join(' | '));
const books=[['student','Student Book'],['workbook','Workbook'],['grammar','Grammar Book'],['irab',"I'rab Book"]];
const have=(await rows()).filter(r=>r.kind==='readlesson'&&r.ref===vol.id);
const ids=[];
for(const [f] of books){const shelf=vol.shelves.findIndex(s=>s.en.toLowerCase().startsWith(f==='irab'?'i':f));
  if(shelf<0)throw new Error('no shelf for '+f);
  const old=have.find(r=>r.unitIndex===shelf&&r.position===1);
  const up=await p.request.post('/api/academy',{headers:H,multipart:{file:{name:'lesson-01-an-nas-'+f+'.html',mimeType:'text/html',buffer:fs.readFileSync(__dirname+'/out/'+f+'.html')}}});
  if(up.status()!==200)throw new Error('upload '+f+' '+up.status()+' '+await up.text());
  const fileId=(await up.json()).fileId;
  await act({action:'saveReadLesson',...(old?{id:old.id}:{}),book:vol.id,shelf,title:'Surah An-Nās',titleAr:'سورة الناس',position:1,preview:true,status:'Published',file:fileId});
  if(!have.find(r=>r.unitIndex===shelf&&r.position===2))await act({action:'saveReadLesson',book:vol.id,shelf,title:'Surah Al-Falaq',titleAr:'سورة الفلق',position:2,status:'Coming soon'});
}
const ls=(await rows()).filter(r=>r.kind==='readlesson'&&r.ref===vol.id&&r.position===1).sort((a,b)=>a.unitIndex-b.unitIndex);
console.log('lessons',ls.map(l=>l.unitIndex+':'+l.id).join(' '));
if(shots){const vc=await b.newContext({viewport:{width:1366,height:900}});const v=await vc.newPage();if(process.env.SHARE)await v.goto(base+'/?_vercel_share='+process.env.SHARE);
  await v.goto(base+'/library/'+vol.id);await v.waitForTimeout(800);await v.screenshot({path:shots+'-volume.png',fullPage:true});
  await v.goto(base+'/library/'+vol.id+'/book/0');await v.screenshot({path:shots+'-shelf.png'});
  await v.goto(base+'/library/read/'+ls[0].id);await v.waitForTimeout(1500);await v.screenshot({path:shots+'-reader.png'});}
await b.close();})().catch(e=>{console.error(e);process.exit(1);});
