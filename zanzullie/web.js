// Browser stand-in for the Android bridge: storage, notifications, calendar export and friends.
{
const mem={},st={get(k){try{return localStorage[k]||mem[k]||''}catch(e){return mem[k]||''}},put(k,v){mem[k]=v;try{localStorage[k]=v}catch(e){}}};
const inClaude=!!window.claude,canPush=()=>!inClaude&&'Notification'in window;
let sw=null;
if(!inClaude&&'serviceWorker'in navigator&&(location.protocol=='https:'||location.hostname=='127.0.0.1'))navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(r=>sw=r).catch(()=>{});

let ask=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;window.refresh&&refresh()});addEventListener('appinstalled',()=>{ask=null;window.refresh&&refresh()});

// ---- showing one ----
let ac;addEventListener('pointerdown',()=>{try{ac=ac||new AudioContext;ac.resume()}catch(e){}},{passive:true});
function chime(){if(!ac||ac.state!='running')return;[660,990].forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.13;o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.18,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.4);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.45)})}
function show(title,text,color,tag,link){
 if(canPush()&&Notification.permission=='granted'){const o={body:text,tag:tag||title,icon:'icon.png',dir:'rtl',lang:'he'};try{sw?sw.showNotification(title,o):new Notification(title,o)}catch(e){}}
 let box=document.getElementById('pops');if(!box){box=document.createElement('div');box.id='pops';box.setAttribute('role','alert');document.body.append(box)}
 const el=document.createElement('div');if(tag=='zan')el.className='her';
 const b=document.createElement('div'),s=document.createElement('strong'),p=document.createElement('p'),z=document.createElement('button'),x=document.createElement('button');
 s.textContent=title;p.textContent=text;z.textContent='עוד 10 דקות';x.textContent='סגור';b.append(s,p);if(link){const a=document.createElement('a');a.href=link;a.target='_blank';a.rel='noopener';a.textContent='לשלוח בוואטסאפ';b.append(a)}if(!/^f/.test(tag||'')||tag=='funny'||tag=='food'||tag=='friend')b.append(z);b.append(x);el.append(b);box.prepend(el);
 while(box.children.length>4)box.lastChild.remove();
 x.onclick=()=>el.remove();z.onclick=()=>{el.remove();setTimeout(()=>show(title,text,color,tag,link),6e5)};chime()}

// ---- schedule, while the page is open ----
const data=()=>{try{return JSON.parse(st.get('dnf'))}catch(e){return null}};
const lines=r=>{const m=r.msgs.filter(s=>s.trim()),n=(r.note||'').trim();return m.length||!n?m:[n]},withNote=(r,s)=>{const n=(r.note||'').trim();return n&&n!=s?s+'\n'+n:s};
const usable=r=>r.on&&lines(r).length;
let last=Date.now();const lastMsg={};
function tick(){const now=Date.now(),from=Math.max(last,now-36e5),d=data();last=now;if(!d)return;
 for(const r of d.items)if(usable(r))for(const t of r.times)for(const k of[0,-1]){const[h,m]=t.split(':'),n=new Date(now),x=new Date(n.getFullYear(),n.getMonth(),n.getDate()+k,h,m);
  if(x>from&&x<=now&&(r.date?ymd(x)==r.date:r.days.includes(x.getDay()))){let ms=lines(r);if(ms.length>1)ms=ms.filter(s=>s!=lastMsg[r.id]);const s=lastMsg[r.id]=ms[Math.floor(Math.random()*ms.length)];show(r.name||'zanzullie',withNote(r,s),r.color,r.id)}}
 if(d.zan&&d.zan.on)for(const x of zanTimes(d.zan,new Date(now)))if(x>from&&x<=now)show('zanzullie',zanLine(x),'','zan');
 for(const s of d.sends||[])if(s.at>from&&s.at<=now)show('הגיע הזמן לשלוח לחבר',s.text,'','s'+s.id,WA(s.text));
 due()}
const WA=t=>'https://wa.me/?text='+encodeURIComponent('zanzullie: '+t);
setInterval(tick,5000);document.addEventListener('visibilitychange',tick);

// ---- calendar file: works with the page closed ----
const two=n=>String(n).padStart(2,0),stamp=d=>`${d.getFullYear()}${two(d.getMonth()+1)}${two(d.getDate())}T${two(d.getHours())}${two(d.getMinutes())}00`;
const fold=l=>{const e=new TextEncoder;let out='',n=0;for(const c of l){const k=e.encode(c).length;if(n+k>73){out+='\r\n ';n=1}out+=c;n+=k}return out};
const txt=s=>s.replace(/[\\;,]/g,'\\$&').replace(/\r?\n/g,'\\n');
function ics(d,now=new Date){const tz=Intl.DateTimeFormat().resolvedOptions().timeZone,BY=['SU','MO','TU','WE','TH','FR','SA'],end=new Date(now.getTime()+60*864e5),L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//zanzullie//HE','CALSCALE:GREGORIAN','X-WR-CALNAME:zanzullie','X-WR-TIMEZONE:'+tz];let n=0,slot=0;
 const utc=x=>x.toISOString().replace(/[-:]|\.\d+/g,'');
 for(const r of d.items)if(usable(r)&&r.date){for(const t of r.times){const x=new Date(r.date+'T'+t);if(x<=now)continue;n++;L.push('BEGIN:VEVENT',`UID:${r.id}-${t.replace(':','')}@do-note-forget`,'DTSTAMP:'+utc(now),`DTSTART;TZID=${tz}:${stamp(x)}`,'DURATION:PT5M','SUMMARY:'+txt(lines(r)[0]),'DESCRIPTION:'+txt((r.note?r.note+'\n':'')+(r.name||'')),'TRANSP:TRANSPARENT','BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0M','DESCRIPTION:'+txt(r.name||'zanzullie'),'END:VALARM','END:VEVENT')}}else if(usable(r)&&r.days.length){const ms=lines(r),days=r.days.slice().sort(),v=Math.min(3,ms.length,days.length);
  for(const t of r.times)for(let i=0;i<v;i++){const mine=days.filter((_,k)=>k%v==i),[h,m]=t.split(':');let x;for(let k=0;k<8;k++){x=new Date(now.getFullYear(),now.getMonth(),now.getDate()+k,h,m);if(x>now&&mine.includes(x.getDay()))break}
   n++;L.push('BEGIN:VEVENT',`UID:${r.id}-${t.replace(':','')}-${i}@do-note-forget`,'DTSTAMP:'+utc(now),`DTSTART;TZID=${tz}:${stamp(x)}`,'DURATION:PT5M',`RRULE:FREQ=WEEKLY;UNTIL=${utc(end)};BYDAY=${mine.map(k=>BY[k]).join(',')}`,'SUMMARY:'+txt(ms[slot++%ms.length]),'DESCRIPTION:'+txt((r.note?r.note+'\n':'')+(r.name||'')+' · zanzullie: do note forget'),'TRANSP:TRANSPARENT','BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0M','DESCRIPTION:'+txt(r.name||'zanzullie'),'END:VALARM','END:VEVENT')}}
 if(d.zan&&d.zan.on)for(let k=0;k<7;k++){const day=new Date(now.getFullYear(),now.getMonth(),now.getDate()+k);zanAt(d.zan,day).forEach((m,i)=>{const x=new Date(day.getFullYear(),day.getMonth(),day.getDate(),0,m);if(x<=now)return;n++;L.push('BEGIN:VEVENT',`UID:zan-${k}-${i}@do-note-forget`,'DTSTAMP:'+utc(now),`DTSTART;TZID=${tz}:${stamp(x)}`,'DURATION:PT5M',`RRULE:FREQ=WEEKLY;UNTIL=${utc(end)};BYDAY=${BY[x.getDay()]}`,'SUMMARY:'+txt(zanLine(x)),'DESCRIPTION:zanzullie','TRANSP:TRANSPARENT','BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0M','DESCRIPTION:zanzullie','END:VALARM','END:VEVENT')})}
 for(const s of d.sends||[])if(s.at>now){n++;L.push('BEGIN:VEVENT',`UID:s${s.id}@do-note-forget`,'DTSTAMP:'+utc(now),`DTSTART;TZID=${tz}:${stamp(new Date(s.at))}`,'DURATION:PT5M','SUMMARY:'+txt('לשלוח לחבר: '+s.text),'DESCRIPTION:'+txt(WA(s.text)),'URL:'+WA(s.text),'TRANSP:TRANSPARENT','BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0M','DESCRIPTION:zanzullie','END:VALARM','END:VEVENT')}
 L.push('END:VCALENDAR');return{n,text:L.map(fold).join('\r\n')+'\r\n'}}
async function calendar(){const c=ics(data()||{items:[]});if(!c.n)return'empty';const filename='zanzullie.ics';
 if(inClaude){const dl=await claude.use('downloads');if(!dl)return'none';try{await dl.save({filename,data:new Blob([c.text],{type:'text/calendar'})})}catch(e){return'no'}return''}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([c.text],{type:'text/calendar'}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);return''}

// ---- the owner's reminders follow them between devices ----
let cloud=null,wait;
const push=()=>{if(!cloud)return;clearTimeout(wait);wait=setTimeout(async()=>{const j=st.get('dnf');try{await cloud.set({json:j,at:(JSON.parse(j).at)||0})}catch(e){cloud=null}},900)};
if(inClaude)(async()=>{const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db||!user)return;const id=await user.id();if(!id)return;
 const doc=db.doc(`data/users/${id}/main`);let ready=false;
 doc.onSnapshot(s=>{const r=s.exists?s.data():null,mine=data(),at=mine&&mine.at||0;
  if(r&&typeof r.json=='string'&&r.at>at){try{JSON.parse(r.json);st.put('dnf',r.json);window.adopt&&adopt()}catch(e){}}
  if(!s.metadata.fromCache&&!ready){ready=true;cloud=doc;if(at>(r&&r.at||0))push()}},()=>{})})().catch(()=>{});

// ---- friends: the same encrypted protocol as the Android app ----
const BASE='https://ntfy.sh/dnf',CODE=/dnf-([0-9a-f]{20})([0-9a-f]{32})/;
const hex=b=>Array.from(b,x=>x.toString(16).padStart(2,0)).join(''),un=s=>Uint8Array.from(s.match(/../g)||[],x=>parseInt(x,16)),rnd=n=>hex(crypto.getRandomValues(new Uint8Array(n)));
const K=(k,u)=>crypto.subtle.importKey('raw',un(k),'AES-GCM',false,[u]);
const seal=async(k,t)=>{const iv=crypto.getRandomValues(new Uint8Array(12));return hex(iv)+hex(new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await K(k,'encrypt'),new TextEncoder().encode(t))))};
const unseal=async(k,h)=>{const b=un(h);return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},await K(k,'decrypt'),b.slice(12)))};
const soc=()=>{let d={};try{d=JSON.parse(st.get('soc')||'{}')}catch(e){}for(const k of['friends','reqs','log','seen','later'])d[k]=d[k]||[];return d},put=d=>st.put('soc',JSON.stringify(d));
const by=t=>x=>x.topic==t,not=t=>x=>x.topic!=t,cut=(s,n)=>String(s||'').trim().slice(0,n);
const pkt=(d,t,tok,more)=>({t,n:rnd(8),from:d.topic,name:d.name,tok,...more});
const post=async(topic,key,p)=>{const r=await fetch(BASE+topic,{method:'POST',body:await seal(key,JSON.stringify(p))});if(!r.ok)throw 0};
const log=(d,topic,me,text,at,n)=>{d.log=[...d.log,{topic,me,text,n,at:at||Date.now()}].slice(-200)};
// Messages a friend scheduled wait here until their time.
function due(){const d=soc(),now=Date.now(),go=d.later.filter(x=>x.at<=now);if(!go.length)return;d.later=d.later.filter(x=>x.at>now);const out=[];for(const x of go){const f=d.friends.find(by(x.topic));if(!f)continue;log(d,x.topic,false,x.text,x.at,x.n);d.unread=(d.unread||0)+1;out.push([f.name,x.text])}put(d);out.forEach(s=>show(s[0],s[1],'','f'+s[1]));if(window.onSocial)onSocial('poll','')}
const act={
 async add(s){const m=CODE.exec(String(s).toLowerCase());if(!m)return'code';const[,topic,key]=m;let d=soc();if(topic==d.topic)return'self';if(d.reqs.some(by(topic)))return act.accept(topic);
  const f=d.friends.find(by(topic));if(f&&f.ok)return'already';const tok=f?f.tok:rnd(16);await post(topic,key,pkt(d,'hi',tok,{key:d.key}));d=soc();if(!d.friends.some(by(topic)))d.friends.push({topic,key,name:'',tok,ok:false});put(d);return''},
 async accept(topic){let d=soc();const r=d.reqs.find(by(topic));if(!r)return'';await post(topic,r.key,pkt(d,'ok',r.tok));d=soc();d.reqs=d.reqs.filter(not(topic));d.friends=[...d.friends.filter(not(topic)),{...r,ok:true}];put(d);return''},
 async unsend(topic,id){const me=soc(),f=me.friends.find(by(topic));if(f)await post(topic,f.key,pkt(me,'del',f.tok,{id}));const d=soc();d.log=d.log.filter(x=>x.topic!=topic||x.n!=id);put(d);return''},
 async send(topic,b){const k=b.indexOf('|'),at=+b.slice(0,k),text=cut(b.slice(k+1),240);let n=0,bad;if(!text)return 0;const me=soc();for(const f of me.friends)if(f.ok&&(!topic||f.topic==topic)){const p=pkt(me,'msg',f.tok,at?{text,at}:{text});try{await post(f.topic,f.key,p);n++}catch(e){bad=1;continue}const d=soc();log(d,f.topic,true,text,at,p.n);put(d)}if(!n&&bad)throw 0;return n}};
function handle(d,p){const{t,from,tok,key}=p,name=cut(p.name,30)||'מישהו';if(!/^[0-9a-f]{20}$/.test(from)||!/^[0-9a-f]{32}$/.test(tok))return;const f=d.friends.find(by(from));
 if(t=='hi'){if(!/^[0-9a-f]{32}$/.test(key)||from==d.topic)return;if(f){if(f.ok||key!=f.key)return;if(tok>f.tok)f.tok=tok;f.name=name;f.ok=true;return[name,'עכשיו אתם חברים. אפשר לשלוח התראות.']}
  if(d.reqs.some(by(from))||d.reqs.length>=30)return;d.reqs.push({topic:from,key,tok,name});d.unread=(d.unread||0)+1;return['בקשת חברות',name+' רוצה לשלוח לך התראות']}
 if(!f||tok!=f.tok)return;
 if(t=='ok'){if(f.ok)return;f.name=name;f.ok=true;return[name,'אישרו אותך! אפשר לשלוח התראות.']}
 if(t=='del'){d.later=d.later.filter(x=>x.topic!=from||x.n!=p.id);return}
 if(t=='msg'&&f.ok){const text=cut(p.text,240);if(!text)return;f.name=name;const now=Date.now();if(+p.at>now+5e3){if(p.at<now+400*864e5&&d.later.length<200)d.later.push({topic:from,n:p.n,text,at:+p.at});return}log(d,from,false,text,0,p.n);d.unread=(d.unread||0)+1;return[name,text]}}
let polling=false;
async function poll(){const me=soc();if(inClaude||polling||!me.topic)return;polling=true;try{
 const r=await fetch(`${BASE}${me.topic}/json?poll=1&since=${me.since||'all'}`);if(!r.ok)return;const got=[];
 for(const l of(await r.text()).split('\n'))if(l.trim()){const o=JSON.parse(l);if(o.event=='message'){let p=null;try{p=JSON.parse(await unseal(me.key,o.message))}catch(e){}got.push([o.time,p])}}
 if(!got.length)return;const d=soc(),out=[];let any=false;for(const[t,p]of got){d.since=Math.max(d.since||0,t);if(!p||!p.n||d.seen.includes(p.n))continue;d.seen=[...d.seen,p.n].slice(-200);any=true;const s=handle(d,p);if(s)out.push(s)}
 put(d);out.slice(0,8).forEach(s=>show(s[0],s[1],'#ff7eb0','f'+s[1]));if(any&&window.onSocial)onSocial('poll','')}catch(e){}finally{polling=false}}
setInterval(poll,15000);setTimeout(poll,500);

window.Native={web:true,inClaude,installed:()=>matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches||navigator.standalone===true,canInstall:()=>!!ask,async install(){const e=ask;ask=null;if(e){e.prompt();await e.userChoice}},calendar,ics:()=>ics(data()),seal,unseal,poll,
 load:()=>st.get('dnf'),save(j){st.put('dnf',j);push()},
 allowed:()=>!canPush()||Notification.permission!='default',
 askPermission(){if(canPush())Promise.resolve(Notification.requestPermission()).then(()=>window.refresh&&refresh()).catch(()=>{})},
 test:(t,m,c)=>show(t,m,c,'test'),social:()=>JSON.stringify(soc()),
 socialName(n){const d=soc();if(!d.topic){d.topic=rnd(10);d.key=rnd(16)}d.name=cut(n,30);put(d)},
 socialRead(){const d=soc();if(d.unread){d.unread=0;put(d)}},
 socialRemove(t){const d=soc();for(const k of['friends','reqs','log','later'])d[k]=d[k].filter(not(t));put(d)},
 socialDo(op,a,b){act[op](a,b).then(r=>onSocial(op,String(r)),()=>onSocial(op,'net'))},
 share(t){t+='\n'+location.href.split('#')[0];if(navigator.share)navigator.share({text:t}).catch(()=>{});else navigator.clipboard.writeText(t).then(()=>window.say('ההודעה הועתקה. אפשר להדביק אותה בצ׳אט.'),()=>window.say('ההעתקה נחסמה'))}};
}
