// How zanzullie understands a message without an AI: topics, days and hours picked out of plain Hebrew. In Claude the same job is done by Claude (see ask() in index.html).
const pad2=n=>String(n).padStart(2,0),ymd=d=>`${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
const plusDays=(d,k)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+k);
const clock=m=>{m=((Math.round(m)%1440)+1440)%1440;return pad2(Math.floor(m/60))+':'+pad2(m%60)};
const DAYNAMES=['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'];
const HURT=/להתאבד|אובדני|לפגוע בעצמי|לחתוך את עצמי|לא רוצה לחיות|נמאס לי לחיות|אין טעם לחיות|לסיים את החיים|(?:רוצה|בא לי|עדיף לי) למות(?! מ)/;
const CARE='עצרתי עם הבדיחות. מה שכתבת חשוב לי, ומגיע לך שמישהו יהיה איתך עם זה עכשיו. אפשר להתקשר לער״ן, 1201, בכל שעה, או לפנות למישהו קרוב. אם יש סכנה מיידית: 101. יש מישהו לידך כרגע?';
function readTime(t){
 const m=/(?:בשעה|ב[-־]?|עד|לשעה)\s*(\d{1,2})(?::(\d{2}))?(?!\d|\s*(?:דקות|דק|ימים|שעות|אחוז|[./]\d))\s*(בבוקר|בצהריים|בצהרים|אחה"צ|אחה״צ|אחר הצהריים|בערב|בלילה)?/.exec(t);
 if(!m||+m[1]>23||+(m[2]||0)>59)return null;let h=+m[1];const p=m[3]||(/בבוקר/.test(t)?'בבוקר':/בערב/.test(t)?'בערב':'');
 if(h<12&&(/ערב|אחה|אחר/.test(p)||(/צהר/.test(p)&&h<6)||(/לילה/.test(p)&&h>6)||(!p&&h>0&&h<7)))h+=12;
 return h*60+ +(m[2]||0)}
function readDay(t,now){
 if(/כל (?:ה)?(?:יום|בוקר|ערב|לילה|הזמן)|יומיומי|תמיד/.test(t)&&!/כל יום (?:ראשון|שני|שלישי|רביעי|חמישי|שישי|שבת)/.test(t))return{days:[0,1,2,3,4,5,6]};
 const hit=DAYNAMES.map((n,i)=>new RegExp(`(?:יום|ימי|ב|ו)\\s*${n}|בשבת`).test(t)&&(i==6?/שבת/.test(t):new RegExp(`(?:יום|ימי|ו)\\s*${n}`).test(t))?i:-1).filter(i=>i>=0);
 if(hit.length&&(/כל יום|כל שבוע|בימי|ימי /.test(t)||hit.length>1))return{days:hit};
 if(/מחרתיים/.test(t))return{date:plusDays(now,2)};if(/מחר/.test(t))return{date:plusDays(now,1)};
 if(hit.length){let k=(hit[0]-now.getDay()+7)%7;if(!k&&!/היום/.test(t))k=7;return{date:plusDays(now,k)}}
 if(/היום|הערב|עוד מעט/.test(t))return{date:plusDays(now,0)};return null}
function guess(text,now,hours){
 const t=' '+String(text).replace(/\s+/g,' ').trim()+' ',{wake,sleep}=hours,at=readTime(t),d=readDay(t,now),out=[],say=[];
 if(HURT.test(t))return{say:CARE,ideas:[],care:true};
 const ALL7=[0,1,2,3,4,5,6],W5=[0,1,2,3,4],nowM=now.getHours()*60+now.getMinutes();
 const add=(name,cat,mins,when,msgs)=>{mins=[].concat(mins);const x={name,cat,times:[...new Set(mins.map(clock))].sort(),msgs};
  if(when instanceof Date){if(ymd(when)<ymd(now)||(ymd(when)==ymd(now)&&Math.max(...mins)<=nowM+2))return;x.date=ymd(when);if(x.date==ymd(now))x.times=x.times.filter(c=>+c.slice(0,2)*60+ +c.slice(3)>nowM+2)}else x.days=when;
  if(!out.some(o=>o.name==name))out.push(x)};
 const today=plusDays(now,0),soon=nowM>sleep-150?plusDays(now,1):today,rep=d&&d.days,on=d&&d.date;
 // The words after "remind me to", without the day and the hour.
 const asked=/(?:להזכיר לי|תזכיר(?:י)? לי|לזכור|לא לשכוח|תזכורת)\s+(?:ש|על\s+)?(.{2,60}?)(?=\s+(?:היום|מחר|מחרתיים|הערב|ביום|בימי|כל|בשעה|ב[-־]?\d|בבוקר|בערב|בצהריים)|[.,!?\n]|\s*$)/.exec(t);
 if(/סיימתי|הצלחתי|עברתי את|גמרתי|עבדתי קשה|קיבלתי את|סוף סוף/.test(t)){say.push('כל הכבוד! אני גאה בך על העבודה הקשה.');add('לחגוג משהו קטן','love',nowM<1170?1200:wake+240,nowM<1170?today:plusDays(now,1),['הגיע לך. עכשיו חוגגים, אפילו עם שוקולד.','עוד לא חגגת? זה חלק מהתהליך.'])}
 const done=say.length>0,part=/בבוקר/.test(t)?wake+60:/בצהר/.test(t)?780:/בערב|הערב/.test(t)?1200:/בלילה/.test(t)?sleep-45:null,when=at!=null?at:part;
 const ex=!done&&/מבחן|בחינה|בגרות|פסיכומטרי|מועד [אב]/.exec(t),due=!done&&/להגיש|הגשה|דדליין|מטלה|סמינריון/.test(t),ev=!done&&/משמרת|פגישה|ישיבה|ראיון|תור |רופא|רופאה|טיסה|חתונה|יום הולדת|יומולדת|מסיבה|הופעה|טקס|דייט/.exec(t);
 if(ex||due){const w=ex?'למבחן':'למטלה',E=on;say.push(ex?'מבחן. בסדר, מפרקים את זה לחתיכות קטנות.':'יש מה להגיש, ויש זמן אם מתחילים היום.');
  if(E){const n=Math.round((E-today)/864e5),pre=[];for(let k=Math.max(0,n-3);k<n&&pre.length<2;k++)pre.push(plusDays(now,k));pre.forEach((q,i)=>add(i?'עוד סיבוב '+w:'לשבת '+(ex?'ללמוד':'לעבוד')+' '+w,'study',1020,q,['25 דקות עבודה, 5 דקות הפסקה. לא להפך.','רק לפתוח את החומר. משם זה כבר קורה.']));
   if(n>0)add('ערב לפני: תיק ושינה','study',Math.min(sleep-90,1290),plusDays(now,n-1),['להכין הכול למחר ולישון. המוח מסדר את החומר בלילה.']);
   add(ex?'בהצלחה במבחן':'להגיש!','study',ex?(at!=null?Math.max(at-60,wake+10):wake+20):(at!=null?at-120:720),E,ex?['לנשום. עשית את העבודה, עכשיו רק מראים אותה.']:['היום מגישים. לא ב־23:59, בבקשה.'])}
  else add('לשבת ללמוד','study',at!=null?at:1020,rep||W5,['25 דקות עבודה, 5 דקות הפסקה. לא להפך.','לסדר את השולחן זה לא ללמוד. ניסיון יפה.'])}
 else if(ev){const w=ev[0].trim(),nm=/רופא|תור/.test(w)?'תור':w,E=on||soon;say.push('רשמתי. שלא נגיע בריצה.');if(at!=null)add(`${nm}: לצאת בזמן`,'daily',at-60,rep||E,[`עוד שעה: ${nm}. להתחיל להתארגן.`]);else add(`היום: ${nm}`,'daily',wake+30,rep||E,[`היום יש ${nm}. לבדוק שעה וכתובת.`]);if(on&&on>today)add(`מחר: ${nm}`,'daily',1200,plusDays(on,-1),[`מחר יש ${nm}. להכין היום מה שאפשר.`])}
 if(/כדור|כדורים|תרופה|תרופות|ויטמין/.test(t)){say.push('תרופות זה לא עליי לשכוח. וגם לא עליך.');add('לקחת את התרופה','body',at!=null?at:wake+30,rep||ALL7,['התרופה. עכשיו, לפני ששוכחים.','לקחת, לסמן, להמשיך.'])}
 if(/לשתות|מים/.test(t)){say.push('מים זה התחום שלי.');add('לשתות מים','body',spreadOut(wake,sleep-90,5),rep||ALL7,['כוס מים עכשיו. קפה לא נחשב.','שלוק אחד. טוב נו, שלושה.'])}
 if(/עייפ|לישון|שינה|נרדמ|לקום|להתעורר/.test(t)){say.push('שינה פותרת חצי מהדברים. את החצי השני נפתור מחר.');add('לסגור מסכים','daily',sleep-45,rep||ALL7,['מסך כבוי. גם אני הולך לישון.','עוד סרטון אחד זה אף פעם לא אחד.']);if(/לקום|להתעורר|בוקר/.test(t))add('לקום באמת','daily',at!=null&&at<720?at:wake,rep||ALL7,['רגליים על הרצפה. זה כל מה שצריך כרגע.'])}
 if(/אימון|להתאמן|חדר כושר|ריצה|לרוץ|ספורט|יוגה/.test(t)){say.push('לאימון הכי קשה להגיע. אחר כך זה סתם קשה.');add('אימון','body',at!=null?at:1080,rep||on||[0,2,4],['בגדי האימון שואלים אם הם סתם פיג׳מה.','הכי קשה זה לצאת מהבית.'])}
 if(/לחוצ|לחץ|עמוס|סטרס|מלא דברים|מלא משימות|לא מספיק|אין לי זמן|מוצפ|חרד/.test(t)){say.push('נשמע עמוס. לוקחים שלושה דברים, והשאר מחכים בתור.');const w=on||rep||soon;add('שלושה דברים להיום','daily',Math.max(wake+30,w instanceof Date&&ymd(w)==ymd(now)?nowM+15:0),w,['לבחור שלושה דברים. רק שלושה.']);add('הפסקה אמיתית','body',Math.max(810,w instanceof Date&&ymd(w)==ymd(now)?nowM+90:0),w,['לקום, לנשום, לשתות. העולם יחכה עשר דקות.']);add('מספיק להיום','love',Math.min(1200,sleep-120),w,['אני גאה בך על היום הזה. מה שלא נגמר יחכה למחר.'])}
 if(/להתרכז|ריכוז|דוחה|דחיי|מתעכב|נמרח|בטלפון/.test(t)){say.push('מתחילים קטן. עשרים וחמש דקות, בלי הטלפון. כן, גם בלעדיי.');add('25 דקות ריכוז','study',at!=null?at:Math.max(600,wake+90),rep||on||W5,['טלפון בצד, משימה אחת, 25 דקות.','אם זה נמרח, אפשר להתחיל מהחלק הכי קל.'])}
 const call=/להתקשר (?:ל|אל )([א-ת׳״'"]{2,14}(?: ו?[א-ת]{2,10})?)(?=\s|[.,!?])/.exec(t);
 if(call){const who=call[1].replace(/ (?:היום|מחר|ביום|כל|הערב).*$/,'');say.push(`שיחה ל${who}. זה לוקח חמש דקות ומרגיש כמו חצי יום טוב.`);add('להתקשר ל'+who,/אמא|אבא|סבתא|סבא|אח|אחות|הורים/.test(who)?'family':'friends',when!=null?when:1080,rep||on||soon,[`להתקשר ל${who}. עכשיו, לא ״אחר כך״.`])}
 for(const[re,name,cat,m,w,s]of[[/כביסה/,'כביסה','home',1020,[2,5],'הכביסה לא תצא מהמכונה לבד. ניסיתי.'],[/לנקות|ניקיון|לסדר|כלים/,'עשר דקות סדר','home',1050,[1,5],'עשר דקות סדר, שיר אחד או שלושה.'],[/קניות|סופר/,'קניות','home',1050,[4],'לבדוק מה חסר לפני שיוצאים.'],[/כלב|כלבה|חתול/,'חיית המחמד','home',[wake+30,sleep-240],ALL7,'יש מישהו עם פרווה שמחכה.'],[/לשלם|חשבון|חשבונות|ארנונה|שכירות/,'לשלם','home',1200,soon,'לשלם עכשיו, ולשכוח מזה עד הפעם הבאה.'],[/לאכול|אוכל|ארוחה/,'לאכול כמו שצריך','body',[wake+45,wake+330],ALL7,'הפסקת אוכל. בישיבה, לא מעל הכיור.']])
  if(re.test(t)&&!(asked&&re.test(asked[1]))){add(name,cat,when!=null&&!out.length?when:m,rep||on||w,[s]);say.push('על זה אני יכול לעזור.')}
 if(asked&&!out.length||(asked&&!/מבחן|כדור|תרופ|מים|להתקשר/.test(asked[1]))){const n=asked[1].trim().replace(/^ש/,'').slice(0,40);add(n,'daily',when!=null?when:Math.min(1140,sleep-60),rep||on||soon,[n+'. ביקשת שאזכיר, אז הנה.']);say.unshift('אין בעיה, זה עליי.')}
 if(!out.length&&!say.length)return{say:/^\s*(היי|הי|שלום|אהלן|מה קורה|מה נשמע|בוקר טוב|ערב טוב)/.test(t)?'היי! מה יש לך היום? אפשר לכתוב הכול ביחד, אני אסדר.':'עוד לא הבנתי על מה להזכיר. אפשר לכתוב לי מה קורה ומתי, למשל: ״מבחן ביום חמישי ב־10״ או ״יום עמוס היום״.',ideas:[]};
 return{say:[...new Set(say)].slice(0,2).join(' '),ideas:out.slice(0,4)}}
const spreadOut=(a,b,n)=>Array.from({length:n},(_,i)=>Math.round((a+(b-a)*(i+.5)/n)/15)*15);
// Whatever proposed it, a suggestion becomes a reminder only in this shape.
function tidyIdea(x,cats,now){if(!x||typeof x!='object')return null;const name=String(x.name||'').trim().slice(0,40),times=[...new Set((Array.isArray(x.times)?x.times:[]).map(String).filter(t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t)))].sort().slice(0,8),msgs=(Array.isArray(x.msgs)?x.msgs:[]).map(m=>String(m).trim().slice(0,240)).filter(Boolean).slice(0,4);
 if(!name||!times.length)return null;const o={name,cat:cats[x.cat]?x.cat:'daily',times,msgs:msgs.length?msgs:[name]};
 if(/^\d{4}-\d\d-\d\d$/.test(x.date||'')&&x.date>=ymd(now))o.date=x.date;else{const d=(Array.isArray(x.days)?x.days:[]).filter(k=>Number.isInteger(k)&&k>=0&&k<7);o.days=d.length?[...new Set(d)].sort():[0,1,2,3,4,5,6]}return o}
