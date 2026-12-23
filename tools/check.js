// Проверка генераторов заданий без браузера: node tools/check.js
// Запускает каждый генератор много раз и ловит задания, где правильного ответа нет среди вариантов,
// варианты повторяются или фразу нельзя собрать из плиток. Плюс отдельные проверки правил приложения.
const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const js=html.split('<script>').pop().split('</script>')[0];
// подменяемая дата: сдвиг в днях для проверки интервального повторения
const RealDate=Date;let shift=0;
globalThis.Date=class extends RealDate{constructor(...a){if(a.length)super(...a);else super(RealDate.now()+shift*864e5)}static now(){return RealDate.now()+shift*864e5}};
// озвучка: подменный speechSynthesis с греческим голосом (список голосов можно менять)
let VOICES=[{lang:'ru-RU',name:'ru'},{lang:'el-GR',name:'el'}],SPOKEN=[];
globalThis.speechSynthesis={getVoices:()=>VOICES,addEventListener(){},cancel(){},speak(u){SPOKEN.push(u)}};
globalThis.SpeechSynthesisUtterance=class{constructor(t){this.text=t}};
globalThis.localStorage={getItem:()=>null,setItem:()=>{}};
globalThis.window={};globalThis.addEventListener=()=>{};
const app={innerHTML:'',addEventListener:()=>{},appendChild:()=>{}};
globalThis.document={getElementById:()=>app,createElement:()=>({})};
// скрипт страницы обёрнут в { ... }: перед последней скобкой выносим наружу нужные объекты
const EXPORT=['G','start','render','app','UNITS','RULE','TILES','makeTQ','tlMatch','canBuild','WORDS','PROPER','variants','otr','settle','check','next','getCur:()=>cur','tx','gText','endMark','getP:()=>P','setP:x=>{P=x}','norm','onWrong','onRight','dueMis','build','weakSheet','SK','enc','dec','mergeP','pickVoice','say','exportSheet','importSheet','setCur:x=>{cur=x}','EXA','ORAL','xOpen','exClick','getEx:()=>ex','setEx:x=>{ex=x}','xScore','xN','noteOk','wAuto','wCount','xBank','VB','keepN','exam','UX','SECS','grNum','clock','mixUnits','home','getSecOpen:()=>secOpen','award','streak','dQuests','weekT','weekLv','monday','known','a2','ACH','meSheet','duelOpen','getFresh:()=>fresh','seeded','rankOf','shiftD','today','getSheet:()=>sheet','setSheet:x=>{sheet=x}','dLink','setDpend:x=>{dpend=x}','getDcome:()=>dcome','hashS'];
new Function(js.replace(/\n}\s*$/,'\n;globalThis.__T={'+EXPORT.join(',')+'};}'))();
const T=globalThis.__T;
let n=0,bad=0;const fail=(...a)=>{bad++;console.log(...a)};
const GR=/[\u0370-\u03ff\u1f00-\u1fff]/;
const noTr=new Set();
for(const u of Object.keys(T.G))for(let i=0;i<300;i++){const q=T.G[u]();n++;
 // у вариантов на греческом после ответа должен быть перевод (кроме «Как читается?», там варианты - транскрипция)
 if(q.t==='mc'&&q.tt!=='Как читается?')for(const o of q.o)if(GR.test(o)&&!T.otr(q,o))noTr.add(u+': '+o);
 if(q.t==='tl')for(const [w,t] of q.dz)if(!t)noTr.add(u+' ловушка: '+w);
 if(!q.sk||!T.SK[q.sk])fail('Задание без навыка',u,q.tt,q.p,q.sk);
 if(q.t==='mc'&&(!q.o.includes(q.a)||q.o.length<2||new Set(q.o).size!==q.o.length))fail('BAD mc',u,q.p,q.o,q.a);
 if(q.t==='tl'){
  if(!T.canBuild(q.full,q.tiles))fail('BAD tiles: фразу не собрать',u,q.p,q.tiles);
  if(!q.alts.includes(q.full))fail('BAD tl: показанный ответ не в списке допустимых',u,q.full);
  if(!T.tlMatch(q,T.WORDS(q.full)))fail('BAD tl: собранная фраза не засчитана',u,q.full);
  if(!/^[;.!]$/.test(T.endMark(q))||q.tiles.some(w=>/[;.!,]/.test(w)))fail('BAD tl: знак конца',q.full,q.tiles);
  for(const w of q.tiles)if(w[0]!==w[0].toLowerCase()&&!T.PROPER.has(w))fail('BAD tl: плитка с заглавной, а это не имя:',w,'в',q.full);
 }}
if(noTr.size)fail("Нет перевода:",[...noTr].slice(0,300).join(' | '),noTr.size>30?'… всего '+noTr.size:'');
const noRule=T.UNITS.filter(x=>!T.RULE[x[0]]).map(x=>x[0]);
if(noRule.length)fail('Темы без правила:',noRule);

// транскрипция: эталоны и отсутствие греческих букв
const A='\u0301';
const TXT={'ευχαριστώ':'эфхаристо'+A,'Πειραιάς':'Пирэа'+A+'с','δύο':'dhи'+A+'о','θέλω':'thэ'+A+'ло','αύριο':'а'+A+'врио','αυτός':'афто'+A+'с','Ευρώπη':'Эвро'+A+'пи',
 'δουλεύω':'dhулэ'+A+'во','μπάσκετ':'ба'+A+'скэт','Αγγλία':'Англи'+A+'я','τζατζίκι':'дзадзи'+A+'ки','Ρωσία':'Роси'+A+'я','έξι':'э'+A+'кси','είναι':'и'+A+'нэ',
 'Γεια σας, τι κάνετε;':'Я сас, ти ка'+A+'нэтэ?','Γιώργος':'Йо'+A+'ргос','οικογένεια':'икойэ'+A+'нья','Συγγνώμη':'Сигно'+A+'ми','πέντε':'пэ'+A+'ндэ','γυναίκα':'йинэ'+A+'ка','Με λένε Νίκο.':'Мэ лэ'+A+'нэ Ни'+A+'ко.'};
for(const [g,want] of Object.entries(TXT)){const got=T.tx(g);if(got!==want)fail('Транскрипция',g,'→',got,'ожидалось',want)}
const txAll=[];
for(const t of T.TILES)txAll.push(t[3]);
for(const u of Object.keys(T.G))for(let i=0;i<100;i++){const q=T.G[u]();const g=q.t==='tl'?q.full:T.gText(q);if(g)txAll.push(g);if(q.t==='mc')q.o.forEach(o=>GR.test(o)&&txAll.push(o));if(q.t==='tl')txAll.push(...q.tiles)}
for(const g of txAll){const r=T.tx(g);if(GR.test(r)){fail('В транскрипции греческие буквы:',g,'→',r);break}}
for(const [k,h] of Object.entries(T.RULE)){for(const m of h.matchAll(/<small class="tx">([^<]*)<\/small>/g))if(GR.test(m[1]))fail('Греческие буквы в транскрипции правила',k,m[1]);
 if(k!=='read'&&!h.includes('class="tx"'))fail('В правиле нет транскрипции:',k)}

// навыки: по каждому собирается тренировка
for(const k of Object.keys(T.SK)){const qs=T.build('sk:'+k);if(!qs.length)fail('Нет заданий для навыка',k);else if(qs.some(q=>q.sk!==k))fail('В тренировке чужой навык',k)}
// интервальное повторение: 1 день, 3, 7, уходит после трёх верных подряд
{T.setP(T.norm(null));const q=T.G.art();const P=()=>T.getP();
 T.onWrong(q);const ok=(c,m)=>{if(!c)fail('Повторение:',m)};
 ok(P().mis.length===1&&T.dueMis().length===0,'ошибка не должна быть к повторению сегодня');
 shift=1;ok(T.dueMis().length===1,'через 1 день должна вернуться');
 T.onRight(q);ok(T.dueMis().length===0,'после верного - не сегодня');T.onRight(q);ok(P().mis[0].ok===1,'повторный верный ответ в тот же день не считается');
 shift=3;ok(T.dueMis().length===0,'рано: интервал 3 дня');shift=4;ok(T.dueMis().length===1,'через 3 дня должна вернуться');
 T.onRight(q);shift=10;ok(T.dueMis().length===0,'рано: интервал 7 дней');shift=11;ok(T.dueMis().length===1,'через 7 дней должна вернуться');
 T.onRight(q);ok(P().mis.length===0,'после трёх верных подряд задание уходит');
 T.onWrong(q);shift=12;T.onRight(q);T.onWrong(q);ok(P().mis[0].ok===0&&P().mis[0].st===0,'ошибка сбрасывает серию');shift=0}
// старый формат прогресса загружается
{const old={xp:50,streak:3,last:'2026-12-01',day:'2026-12-01',dxp:5,lv:{read:2},mis:[
  {t:'mc',tt:'Какой артикль?',p:'___ πατέρας',s:'отец',o:['ο','η','το'],a:'ο',e:'',k:'Какой артикль?___ πατέραςο',u:'art'},
  {t:'tl',tt:'Соберите фразу',p:'Как тебя зовут?',tiles:['Πώς','σε','λένε','με','σας','πού'],a:['Πώς','σε','λένε'],full:'Πώς σε λένε;',e:'',k:'tlΠώς σε λένε;',u:'greet'}]};
 const p=T.norm(JSON.parse(JSON.stringify(old)));T.setP(p);
 if(p.xp!==50||p.lv.read!==2||p.mis.length!==2||!p.mis.every(x=>x.q&&x.due))fail('Старый прогресс не сконвертирован',JSON.stringify(p).slice(0,200));
 if(!p.mis[1].q.alts||p.mis[1].q.tiles.includes('Πώς'))fail('Старая сборка фразы не обновлена');
 T.start('mis');const c=T.getCur();if(!c||c.q.length!==2)fail('Старые ошибки не попали в повторение');else{T.render();c.tl=[0,1,2];T.check();T.render()}T.setCur(null)}
// слабые навыки чаще в смешанном уроке; экран «Слабые места»
{const p=T.norm(null);p.sk={'n-voc':[10,8],'read-x':[3,3]};T.setP(p);let hit=0,all=0;
 for(let i=0;i<40;i++)for(const q of T.build('mix')){all++;if(q.sk==='n-voc')hit++}
 if(hit/all<.15)fail('Слабый навык редко встречается в смешанном уроке:',hit,'из',all);
 const h=T.weakSheet();if(!h.includes('data-go="sk:n-voc"')||h.includes('read-x'))fail('Экран «Слабые места» неверный');
 T.setP(T.norm(null))}

// перенос прогресса: код и объединение
{const a=T.norm(null),b=T.norm(null);const q1=T.G.art(),q2=T.G.apose();
 Object.assign(a,{xp:100,lv:{read:3,greet:1},sk:{'a-os':[5,2]},last:'2026-12-20',streak:4});a.mis=[{q:q1,due:'2026-12-25',st:0,ok:0}];
 Object.assign(b,{xp:70,lv:{read:1,eimai:2},sk:{'a-os':[3,1],'p-n':[2,2]},last:'2026-12-22',streak:2});b.mis=[{q:q1,due:'2026-12-24',st:1,ok:1},{q:q2,due:'2026-12-26',st:0,ok:0}];
 const code=T.enc(b),back=T.dec(code);if(JSON.stringify(back)!==JSON.stringify(b)||!/^[A-Za-z0-9+/=]+$/.test(code))fail('Код прогресса не восстанавливается');
 const r=T.mergeP(a,back);
 if(r.xp!==100||r.lv.read!==3||r.lv.greet!==1||r.lv.eimai!==2)fail('Объединение: максимум очков и уровней',r.xp,r.lv);
 if(r.sk['a-os'][0]!==8||r.sk['a-os'][1]!==3||r.sk['p-n'][1]!==2)fail('Объединение: статистика не сложилась',r.sk);
 if(r.mis.length!==2||r.mis.find(x=>x.q.k===q1.k).due!=='2026-12-24')fail('Объединение: ошибки',r.mis.map(x=>x.due));
 if(r.last!=='2026-12-22'||r.streak!==2)fail('Объединение: серия дней');
 T.setP(a);if(!T.exportSheet().includes('id="xcode"')||!T.importSheet().includes('data-act="merge"'))fail('Экраны переноса');T.setP(T.norm(null))}

// кнопка «Послушать»: не до ответа, после - у ответа; без греческого голоса - скрыта и одна подсказка
{const run=u=>{T.start(u);T.render();const before=T.app.innerHTML.includes('data-act="say"');const c=T.getCur(),q=c.q[0];
  if(q.t==='mc')c.sel=0;else if(q.t==='tl')c.tl=[0];if(q.t==='m')T.settle(q,true,'');else T.check();T.render();const h=T.app.innerHTML;T.setCur(null);return{before,after:h.includes('data-act="say"'),hint:h.includes('class="e vh"'),q}};
 for(const u of ['read','greet','apose','verbA','work']){const r=run(u);if(r.before)fail('Кнопка «Послушать» видна до ответа',u);if(!r.after&&r.q.t!=='m')fail('Нет кнопки «Послушать» после ответа',u,r.q.tt)}
 T.start('read');const c=T.getCur();c.sel=0;T.check();T.say(c.fb.g);const sp=SPOKEN.pop();if(!sp||sp.lang!=='el-GR'||Math.abs(sp.rate-.9)>.05||sp.text!==c.q[0].p)fail('Озвучка: не тот голос, скорость или текст',sp);T.setCur(null);
 VOICES=[{lang:'ru-RU',name:'ru'}];T.pickVoice();const r1=run('greet'),r2=run('greet');
 if(r1.after||r2.after)fail('Кнопка видна без греческого голоса');if(!r1.hint||r2.hint)fail('Подсказка про голос должна показаться ровно один раз',r1.hint,r2.hint);
 VOICES=[{lang:'el-GR',name:'el'}];T.pickVoice();T.setP(T.norm(null))}

// равноценные варианты в сборке фраз
const tq=full=>{const t=T.TILES.find(x=>x[3]===full);if(!t)throw new Error('нет фразы '+full);return T.makeTQ(t,'talk')};
const accept=(full,seq,want)=>{const q=tq(full),got=!!T.tlMatch(q,seq.split(' '));if(got!==want)fail((want?'Не засчитан':'Засчитан неверный')+' ответ:',seq,'для',full)};
accept('Δε μιλάω ισπανικά καθόλου.','δεν μιλάω ισπανικά καθόλου',true);
accept('Δε μιλάω ισπανικά καθόλου.','δε μιλώ ισπανικά καθόλου',true);
accept('Δεν καταλαβαίνω.','δε καταλαβαίνω',false);
accept('Αυτοί μιλάνε αγγλικά.','αυτοί μιλούν αγγλικά',true);
accept('Μιλάω λίγο ελληνικά.','μιλώ λίγο ελληνικά',true);
accept('Τι γλώσσα μιλάει;','τι γλώσσα μιλά',true);
accept('Γεια σας, τι κάνετε;','γεια σας πώς είστε',true);
accept('Γεια σας, τι κάνετε;','γεια σας πώς κάνετε',false);
accept('Γεια σας, τι κάνετε;','γεια σας τι κάνετε',true);
for(const w of ['Με','Πώς','Είμαι','Τι','Ο','Δεν','Δε','Είναι','Ποια','Ποιος','Τη','Τον','Από','Γεια'])if(T.PROPER.has(w))fail('Служебное слово считается именем:',w);
for(const w of ['Νίκος','Ρωσία','Λεμεσό','Κύπρο','Πειραιά','Βέρα','Ελληνίδα'])if(!T.PROPER.has(w))fail('Имя не найдено среди имён собственных:',w);
if(!T.variants('Αυτοί μένουν στη Λεμεσό.').includes('Αυτοί μένουνε στη Λεμεσό.'))fail('Не засчитывается μένουνε');
if(T.endMark(tq('Τι θέλετε;'))!==';'||T.endMark(tq('Έχω μια κόρη.'))!=='.')fail('Неверный знак конца фразы');
{const q=tq('Γεια σας, τι κάνετε;');if(!q.tiles.some(w=>w.toLowerCase()==='είστε'))fail('В «Разговоре» нет плитки είστε для «Πώς είστε;»')}

// полный урок по каждой теме: случайные ответы, отрисовка после проверки и экран итогов
for(const x of T.UNITS){T.start(x[0]);T.render();let c,guard=0;
 while((c=T.getCur())&&!c.done&&guard++<60){const q=c.q[c.i];
  if(q.t==='mc')c.sel=Math.floor(Math.random()*q.o.length),T.check();
  else if(q.t==='tl'){c.tl=Math.random()<.5?q.tiles.map((_,i)=>i).filter(i=>T.WORDS(q.full).length>0&&i<2):[0];T.check()}
  else T.settle(q,Math.random()<.5,'');
  T.render();if(!/class="foot (ok|no)"/.test(T.app.innerHTML))fail('Нет отзыва после проверки',x[0],q.tt);
  T.next()}
 if(!T.getCur()||!T.getCur().done)fail('Урок не завершился',x[0]);T.render();T.setCur(null);T.render()}
// ---------- экзамен A2 ----------
// 1) только из пройденного: каждое греческое слово экзамена встречается в темах тренажёра (вне раздела экзамена) или в формах глаголов
{const outside=js.replace(/\/\* EXAM-START[\s\S]*?\/\* EXAM-END \*\//,'').replace(/\/\* UX-START[\s\S]*?\/\* UX-END \*\//,'');if(outside.length>js.length-50000)fail('Не найдены метки EXAM-START / EXAM-END или UX-START / UX-END');
 const low=w=>w.toLowerCase(),known=new Set((outside.match(/[\u0370-\u03ff\u1f00-\u1fff]+/g)||[]).map(low));
 for(const v of T.VB)v.f.forEach(f=>known.add(low(f)));
 // ударение на конце слова перед энклитикой (οικογένειά μου) - та же словоформа
 const ok=w=>{w=low(w);if(known.has(w))return true;const acc=[...w.normalize('NFD')].filter(c=>c==='\u0301').length;if(acc<2)return false;
  const d=w.normalize('NFD'),i=d.lastIndexOf('\u0301');return known.has((d.slice(0,i)+d.slice(i+1)).normalize('NFC'))};
 const strs=[];const walk=o=>{if(typeof o==='string')strs.push(o);else if(o&&typeof o==='object')Object.values(o).forEach(walk)};walk(T.EXA);walk(T.ORAL);
 const unk=new Set();for(const st of strs)for(const w of st.match(/[\u0370-\u03ff\u1f00-\u1fff]+/g)||[])if(!ok(w))unk.add(w);
 if(unk.size)fail('Экзамен: слова не из пройденного:',[...unk].join(', '));
 // 2) конечная ν: остаётся перед гласной и κ π τ ξ ψ (μπ ντ γκ τσ τζ), иначе отпадает
 const gr=strs.filter(x=>GR.test(x));
 for(const st of gr){const ws=st.split(/[\s,.;:!?«»()…·\-—]+/).filter(Boolean);for(let i=0;i<ws.length-1;i++){const w=low(ws[i]),nx=ws[i+1];if(!GR.test(nx))continue;
  if(['τη','στη','δε'].includes(w)&&T.keepN(nx))fail('Экзамен: нужна ν:',ws[i],nx,'в «'+st.slice(0,60)+'»');
  if(['την','στην','δεν'].includes(w)&&!T.keepN(nx))fail('Экзамен: лишняя ν:',ws[i],nx,'в «'+st.slice(0,60)+'»')}}
 // 3) структура: по 4 задания, 25 пунктов в чтении и в аудировании, как на экзамене
 const uniq=a=>new Set(a).size===a.length;
 T.EXA.forEach((x,vi)=>{for(const k of ['r','l']){const ts=x[k],sum=ts.reduce((a,t)=>a+T.xN(t),0);
  if(ts.length!==4||sum!==25)fail('Экзамен: в части',vi,k,'заданий',ts.length,'пунктов',sum);
  const want=k==='r'?['tf','match','mc','gap']:['pic','mc','tf','notes'];if(ts.map(t=>t.t).join()!==want.join())fail('Экзамен: порядок заданий',vi,k,ts.map(t=>t.t));
  ts.forEach((t,ti)=>{const at='вариант '+(vi+1)+' '+k+(ti+1);
   if(t.t==='tf'&&(t.items.length!==(k==='r'?7:6)||t.items.some(i=>typeof i[1]!=='boolean'||!i[2])||!t.items.some(i=>i[1])||!t.items.some(i=>!i[1])))fail('Экзамен: верно/неверно',at);
   if(t.t==='mc'){const no=k==='r'?4:3;for(const i of t.items)if(i[1].length!==no||!uniq(i[1])||!(i[2]>=0&&i[2]<no)||!i[3])fail('Экзамен: выбор ответа',at,i[0])}
   if(t.t==='match'&&(t.opts.length!==t.items.length+2||!uniq(t.items.map(i=>i[1]))||t.items.some(i=>!(i[1]>=0&&i[1]<t.opts.length)||!i[2])||t.opts.some(o=>!o[1])))fail('Экзамен: соотнесение',at);
   if(t.t==='gap'){const b=T.xBank(t);if((t.text.match(/\{\d\}/g)||[]).length!==t.ans.length||t.ans.length!==6||t.extra.length!==3||!uniq(b)||b.length!==9)fail('Экзамен: вставка слов',at,b)}
   if(t.t==='pic'&&(t.clips.length!==6||t.opts.length!==8||!uniq(t.clips.map(c=>c.a))||t.clips.some(c=>!c.ru||!c.lines.length)))fail('Экзамен: картинки',at);
   if(t.t==='notes'&&(t.items.length!==7||t.items.some(i=>!i[1].length)))fail('Экзамен: заметки',at);
   if((t.text||t.clip)&&!(t.ru||t.clip.ru))fail('Экзамен: нет перевода текста',at)})}
  for(const w of x.w)if(!w.model||!w.modelRu||!w.ck.length||!['sou','sas'].includes(w.ty))fail('Экзамен: письмо без образца или чек-листа',w.k)});
 // 4) заметки: без ударений, регистра и артиклей
 for(const [v,acc,want] of [['θεσσαλονικη',['Θεσσαλονίκη'],true],['στην Πάφο',['Πάφος','Πάφο'],true],['1',['ένα','1'],true],['Τουρκάλα',['Τουρκία'],false],['',['Άννα'],false],['η φοιτήτρια',['φοιτήτρια'],true]])
  if(T.noteOk(v,acc)!==want)fail('Заметки: сравнение',v,acc);
 // 5) прохождение чтения и аудирования: все верно - 25, все неверно - 0; разбор показывает текст и перевод
 const right=t=>Array.from({length:T.xN(t)},(_,i)=>t.t==='tf'||t.t==='match'?t.items[i][1]:t.t==='mc'?t.items[i][2]:t.t==='gap'?t.ans[i]:t.t==='pic'?t.clips[i].a:t.items[i][1][0]);
 const wrong=t=>Array.from({length:T.xN(t)},(_,i)=>t.t==='tf'?!t.items[i][1]:t.t==='match'?(t.items[i][1]+1)%t.opts.length:t.t==='mc'?(t.items[i][2]+1)%t.items[i][1].length:t.t==='gap'?t.extra[0]:t.t==='pic'?(t.clips[i].a+1)%8:'όχι');
 T.setP(T.norm(null));SPOKEN=[];
 T.EXA.forEach((x,vi)=>{for(const k of ['r','l']){
  T.xOpen(vi+':'+k);T.render();let e=T.getEx();if(!T.app.innerHTML.includes('data-xstep="1"'))fail('Экзамен: нет перехода к заданию 2',vi,k);
  if(k==='l'){const id=x.l[0].clips?'v'+(vi+1)+'-l-1-1':'';T.exClick({xplay:id});const sp=SPOKEN.slice(-2);if(!sp.length||sp[0].text!==x.l[0].clips[0].lines[0][1]||sp.some(u=>u.lang!=='el-GR'))fail('Экзамен: запись не озвучена',vi);
   if(sp.length===2&&sp[0].pitch===sp[1].pitch)fail('Экзамен: у двух говорящих одинаковый голос');if(e.pl[id]!==1)fail('Экзамен: не считается прослушивание')}
  e.a=e.ts.map(wrong);T.exClick({xcheck:'1'});if(T.xScore(e.ts,e.a).reduce((a,b)=>a+b,0)!==0)fail('Экзамен: неверные ответы засчитаны',vi,k,T.xScore(e.ts,e.a));
  T.xOpen(vi+':'+k);e=T.getEx();e.a=e.ts.map(right);const xp=T.getP().xp;T.exClick({xcheck:'1'});T.render();
  const key='v'+(vi+1)+'-'+k;if(T.getP().ex.best[key]!==25||!T.app.innerHTML.includes('25 / 25'))fail('Экзамен: все верные ответы не дали 25',key,T.getP().ex.best[key]);
  if(T.getP().xp<=xp)fail('Экзамен: нет очков за часть');
  for(let s=0;s<4;s++){T.exClick({xstep:String(s)});T.render();const h=T.app.innerHTML,t=e.ts[s];if(h.includes('class="xmk n"'))fail('Экзамен: верный ответ отмечен как ошибка',key,s+1);
   if((t.text||t.clip)&&!h.includes('class="xd"'))fail('Экзамен: в разборе нет текста',key,s+1)}}
  for(let wi=0;wi<x.w.length;wi++){const w=x.w[wi];T.xOpen(vi+':w'+wi);T.render();if(!T.app.innerHTML.includes('data-xw="'+w.k+'"'))fail('Экзамен: нет поля письма',w.k);
   const r=T.wAuto(w,w.model);if(r.some(z=>!z[0]))fail('Экзамен: образец не проходит самопроверку',w.k,r.filter(z=>!z[0]).map(z=>z[1]));
   T.getP().ex.w[w.k]=w.model;T.exClick({xauto:'1'});T.exClick({xmodel:'1'});T.render();if(!T.app.innerHTML.includes('class="xauto"'))fail('Экзамен: нет самопроверки',w.k)}});
 {const w=T.EXA[0].w[0];const r=T.wAuto(w,'Γεια σου! Πώς σας λένε? hello');if(r.filter(z=>!z[0]).length<3)fail('Экзамен: самопроверка не ловит «σας», «?» и латиницу',r)}
 // 6) устная часть: все экраны, таймер, озвучка вопросов
 {T.xOpen('oa');T.render();let e=T.getEx(),g=0;while(e.i<e.qs.length&&g++<10){T.exClick({xo:'next'});T.render();e=T.getEx()}
  if(!T.app.innerHTML.includes('data-xopen="oa"'))fail('Устная часть А не доходит до образцов');
  T.xOpen('ob');for(let j=0;j<T.ORAL.b.length;j++){T.exClick({xo:'b'+j});T.exClick({xo:'m'});T.exClick({xo:'t90'});T.render();if(!T.app.innerHTML.includes('id="tm"'))fail('Часть Б: нет таймера',j)}
  for(let j=0;j<T.ORAL.c.length;j++){T.exClick({xo:'c'+j});T.render();T.exClick({xo:'go'});const before=SPOKEN.length;let gg=0;while(T.getEx().i<T.ORAL.c[j].lines.length&&gg++<10){T.exClick({xo:'next'});T.render()}
   if(!T.app.innerHTML.includes('data-xo="c'+j+'"'))fail('Часть В не доходит до образца',j);if(SPOKEN.length<=before)fail('Часть В: собеседник не говорит',j)}
  T.exClick({act:'xhub'});T.render();if(!T.app.innerHTML.includes('data-xinfo="b1"'))fail('Экзамен: на главной экзамена нет B1')}
 // 7) прогресс: старый формат без экзамена, объединение лучших результатов и черновиков
 {const p=T.norm({xp:5});if(!p.ex||!p.ex.best||!p.ex.w||!p.ex.ck)fail('Старый прогресс: нет раздела экзамена');
  const a=T.norm({ex:{best:{'v1-r':12},w:{w1a:'Γεια σου'},ck:{}}}),b=T.norm({ex:{best:{'v1-r':20,'v2-l':7},w:{w1a:'другое',w2a:'Γεια σου, Μαρία!'},ck:{w2a:[0,2]}}});
  const r=T.mergeP(a,b);if(r.ex.best['v1-r']!==20||r.ex.best['v2-l']!==7||r.ex.w.w1a!=='Γεια σου'||r.ex.w.w2a!=='Γεια σου, Μαρία!'||r.ex.ck.w2a.join()!=='0,2')fail('Объединение экзамена',JSON.stringify(r.ex))}
 T.setEx(null);T.setP(T.norm(null));T.render();if(!T.app.innerHTML.includes('data-act="exam"'))fail('На главной нет кнопки экзамена')}

// ---------- темы уроков 6-20 ----------
{const low=w=>w.toLowerCase(),words=s=>(String(s).match(/[\u0370-\u03ff\u1f00-\u1fff]+/g)||[]).map(low);
 const base=js.replace(/\/\* EXAM-START[\s\S]*?\/\* EXAM-END \*\//,'').replace(/\/\* UX-START[\s\S]*?\/\* UX-END \*\//,'');
 const known=new Set(words(base));for(const v of T.VB)v.f.forEach(f=>known.add(low(f)));
 const ok=w=>{if(known.has(w)||(/ε$/.test(w)&&known.has(w.slice(0,-1))))return true;const d=w.normalize('NFD'),n=[...d].filter(c=>c==='\u0301').length;if(n<2)return false;const i=d.lastIndexOf('\u0301');return known.has((d.slice(0,i)+d.slice(i+1)).normalize('NFC'))};
 const strip=h=>h.replace(/<small class="tx">[^<]*<\/small>/g,' ').replace(/<[^>]+>/g,' ').replace(/-[\u0370-\u03ff\u1f00-\u1fff]+|[\u0370-\u03ff\u1f00-\u1fff]+-(?=[\s,:.;)]|$)/g,' ');// окончания вида -ου и приставка έ- - не слова
 const needN=(w,nx)=>{if(['τη','στη','δε','μη'].includes(low(w))&&T.keepN(nx))return 'нужна ν';if(['την','στην','δεν','μην'].includes(low(w))&&!T.keepN(nx))return 'лишняя ν';return ''};
 const order=T.UNITS.map(u=>u[0]);let prev=-1;
 for(const x of T.UX){const i=order.indexOf(x.u);if(i<=prev)fail('Темы UX не по порядку',x.u);prev=i;
  // 1) слова темы: введены в этой теме (v, w, формы глаголов) или раньше
  [...(x.v||[]),...(x.w||[])].forEach(([g])=>words(g).forEach(w=>known.add(w)));(x.cj||[]).forEach(c=>c[2].forEach(f=>words(f).forEach(w=>known.add(w))));
  const texts=[strip(T.RULE[x.u])],nT=[texts[0]];// nT - тексты для проверки ν (без вариантов, которые засчитываются в сборке)
  for(let k=0;k<300;k++){const q=T.G[x.u]();if(q.t==='mc'){texts.push(T.gText(q)||'',q.p);nT.push(T.gText(q)||'');q.o.forEach(o=>{if(!/такой формы нет|так не пишут/.test((q.ot||{})[o]||''))texts.push(o)})}else if(q.t==='tl'){texts.push(q.full,...q.tiles)}else if(q.t==='m')q.pairs.forEach(p=>texts.push(p[0]))}
  (x.tl||[]).forEach(t=>{texts.push(t[2],...t[1]);nT.push(t[2])});(x.f||[]).forEach(f=>{const ot=(f[6]||{}).ot||{};texts.push(f[0].replace('___',f[1]),...f[2].filter(o=>!/такой формы нет|так не пишут/.test(ot[o]||'')));nT.push(f[0].replace('___',f[1]))});
  const unk=new Set();texts.forEach(t=>words(t).forEach(w=>{if(!ok(w))unk.add(w)}));
  if(unk.size)fail('Тема '+x.u+': слова не из пройденного:',[...unk].join(', '));
  // 2) конечная ν
  const bad=new Set();nT.flatMap(t=>String(t).split(/[,.;:!?«»()…·—→]/)).forEach(t=>{const ws=t.split(/[\s\-]+/).filter(Boolean);for(let j=0;j<ws.length-1;j++){if(!GR.test(ws[j+1]))continue;const e=needN(ws[j],ws[j+1]);if(e)bad.add(e+': '+ws[j]+' '+ws[j+1])}});
  if(bad.size)fail('Тема '+x.u+':',[...bad].join(' | '));
  // 3) в словах темы нет двух одинаковых переводов или слов (иначе вопрос «Как сказать?» неоднозначен)
  if(x.v){const r=x.v.map(v=>v[1]),g=x.v.map(v=>v[0]);if(new Set(r).size!==r.length||new Set(g).size!==g.length)fail('Тема '+x.u+': повтор в словах',r.filter((y,j)=>r.indexOf(y)!==j),g.filter((y,j)=>g.indexOf(y)!==j))}
  // 4) пропуски: ответ не среди неверных, перевод и пояснение есть
  (x.f||[]).forEach(f=>{if(!f[0].includes('___')||f[2].includes(f[1])||!f[3]||!f[4])fail('Тема '+x.u+': пропуск',f[0])});
  (x.cj||[]).forEach(c=>{if(c[2].length!==6||c[3].length!==6)fail('Тема '+x.u+': спряжение',c[0])})}
 // числа и время
 for(const [n,w] of [[21,'είκοσι ένα'],[100,'εκατό'],[120,'εκατόν είκοσι'],[999,'εννιακόσια ενενήντα εννιά'],[1000,'χίλια'],[1500,'χίλια πεντακόσια'],[2000,'δύο χιλιάδες'],[3000,'τρεις χιλιάδες'],[4200,'τέσσερις χιλιάδες διακόσια'],[10000,'δέκα χιλιάδες'],[17,'δεκαεφτά']])
  if(T.grNum(n)!==w)fail('Число',n,T.grNum(n),'ожидалось',w);
 for(const [h,m,w] of [[3,0,'τρεις'],[3,15,'τρεις και τέταρτο'],[3,45,'τέσσερις παρά τέταρτο'],[1,30,'μία και μισή'],[12,40,'μία παρά είκοσι'],[12,5,'δώδεκα και πέντε'],[11,35,'δώδεκα παρά είκοσι πέντε']])
  if(T.clock(h,m)!==w)fail('Время',h+':'+m,T.clock(h,m),'ожидалось',w);
 // разделы: каждая тема ровно в одном разделе; открыт текущий; отметка «пройдено»; смешанный урок - из пройденного
 const inSec=T.SECS.flatMap(s=>s.u);if(inSec.length!==T.UNITS.length||T.UNITS.some(u=>inSec.filter(x=>x===u[0]).length!==1))fail('Разделы: темы не совпадают с UNITS');
 T.setP(T.norm(null));T.setCur(null);T.setEx(null);T.render();let h=T.app.innerHTML;
 const nodes=h=>(h.match(/class="node"/g)||[]).length;
 if(nodes(h)!==T.SECS[2].u.length||!h.includes('data-go="n100"')||h.includes('data-go="read"'))fail('Главная: открыт не текущий раздел',nodes(h));
 if((h.match(/class="sech"/g)||[]).length!==T.SECS.length)fail('Главная: не все разделы');
 for(let i=0;i<200;i++){const u=T.mixUnits().map(x=>x[0]);if(u.some(x=>['n100','pao','fut','rev7'].includes(x))||!u.includes('read')||!u.includes('words')){fail('Смешанный урок: темы не из пройденного',u.join());break}}
 for(const q of T.build('mix'))if(['n100','pao','time','shop'].includes(q.u))fail('Смешанный урок: задание из непройденной темы',q.u);
 {const p=T.getP();p.cls=['s3'];T.render();h=T.app.innerHTML;if(nodes(h)!==T.SECS[3].u.length||!h.includes('data-go="shop"'))fail('Главная: после отметки раздела 3 не открылся раздел 4');
  if(!T.mixUnits().some(u=>u[0]==='n100'))fail('Смешанный урок: отмеченный раздел не попал');
  p.cls=[];p.lv={fut:1};if(!T.mixUnits().some(u=>u[0]==='fut'))fail('Смешанный урок: начатая тема не попала');
  const o=T.norm({xp:3,lv:{read:1}});if(!Array.isArray(o.cls))fail('Старый прогресс: нет cls');
  const m=T.mergeP(T.norm({cls:['s3']}),T.norm({cls:['s4','s3']}));if(m.cls.sort().join()!=='s3,s4')fail('Объединение разделов',m.cls)}
 T.setP(T.norm(null));T.render()}

// ---------- мотивация ----------
{const P=()=>T.getP(),ok=(c,...m)=>{if(!c)fail('Мотивация:',...m)};
 const play=(u,right,seed)=>{T.start(u,seed);let c,g=0;while((c=T.getCur())&&!c.done&&g++<60){const q=c.q[c.i];
   if(q.t==='mc'){c.sel=right?q.o.indexOf(q.a):q.o.findIndex(o=>o!==q.a);T.check()}else if(q.t==='tl'){c.tl=right?T.WORDS(q.full).map(w=>{const i=q.tiles.findIndex((t,j)=>t.toLowerCase()===w.toLowerCase()&&!c.tl.includes(j));return i}):[0];T.check()}else T.settle(q,right,'');T.next()}return T.getCur()};
 // старый прогресс
 {const p=T.norm({xp:40,streak:4,last:'2026-12-20',day:'2026-12-20',dxp:12,lv:{read:1}});ok(p.goal===30&&p.days['2026-12-20'].x===12&&p.rec.streak===4&&p.fz===0&&typeof p.wd==='object','старый прогресс не дополнен',JSON.stringify(p).slice(0,160))}
 // урок без ошибок: бонус, золотая тема, медали, кольцо золотое
 T.setP(T.norm(null));let c=play('art',true);ok(c.perf&&c.xp===10+10+5+Math.floor(c.maxc/5),'очки за урок без ошибок',c.xp,c.maxc);
 ok(P().gold.art&&P().cnt.perf===1&&P().ach.first&&P().ach.perf1&&P().ach.gold1,'золотая тема и медали',JSON.stringify(P().ach));
 ok(c.fresh.some(f=>/золотой/.test(f))&&c.fresh.some(f=>/Новая медаль/.test(f)),'нет наград на экране итогов',c.fresh);T.render();ok(/Новая медаль/.test(T.app.innerHTML)&&/data-act="duel"/.test(T.app.innerHTML),'экран итогов: медали или дуэль');
 T.setCur(null);T.render();ok(T.app.innerHTML.includes('#ffd23f')&&T.app.innerHTML.includes('class="goals"')&&T.app.innerHTML.includes('data-act="me"'),'главная: золото, цели, успехи');
 ok(!T.getFresh().length,'награды показаны повторно');
 c=play('art',false);ok(!c.perf&&c.maxc===0&&c.xp===10,'урок с ошибками',c.xp);T.setCur(null);
 // задания дня: три, первое - очки; все выполнены - сундучок один раз
 {T.setP(T.norm(null));const q=T.dQuests();ok(q.length===3&&q[0].id==='xp'&&new Set(q.map(x=>x.id)).size===3,'задания дня',q.map(x=>x.id));
  const d=P().days[T.today()]={x:100,l:5,p:2,c:10,m:5,k:2,n:2};const xp=P().xp;T.award(1);ok(P().dq.ok===1&&P().xp===xp+16&&P().cnt.chest===1,'сундучок',P().xp-xp);T.award(1);ok(P().cnt.chest===1&&P().xp===xp+17,'сундучок дважды')}
 // серия и заморозки
 {T.setP(T.norm(null));const p=P(),t=T.today();p.last=T.shiftD(t,-3);p.streak=5;p.fz=2;ok(T.streak()===5,'серия с заморозками не видна');T.award(1);ok(p.streak===6&&p.fz===0,'заморозки не потрачены',p.streak,p.fz);
  p.last=T.shiftD(t,-3);p.streak=5;p.fz=1;ok(T.streak()===0,'серия видна без заморозок');T.award(1);ok(p.streak===1,'серия не сброшена');
  p.last=T.shiftD(t,-1);p.streak=2;p.fz=0;T.award(1);ok(p.streak===3,'обычная серия')}
 // неделя: цели, медаль, заморозка за золото, автоцель по прошлым неделям
 {T.setP(T.norm(null));const p=P(),m=T.monday();ok(T.weekT()[0].g===150,'цель недели по умолчанию');
  for(let i=1;i<=3;i++)p.days[T.shiftD(m,-7*i)]={x:300};p.wt={};ok(T.weekT()[0].g===330,'автоцель недели',T.weekT()[0].g);
  p.wgoal=100;for(let i=0;i<7;i++){const d=T.shiftD(m,i);if(d<=T.today())p.days[d]={x:30,p:1}}
  const want=T.weekT().filter(t=>t.v>=t.g).length;T.award(0);ok(p.wm[m]===want&&want>=1,'медаль недели',p.wm[m],want);if(want===3)ok(p.fz===1,'заморозка за золотую неделю')
  ok(T.meSheet().includes('Медали:')&&T.meSheet().includes('class="hm"'),'лист успехов')}
 // слова: выучено после верных ответов в два разных дня
 {T.setP(T.norm(null));const q=T.G.words();const w=q.tt==='Как переводится?'?q.p:q.a;const ans=x=>{T.start('words');const c=T.getCur();c.q[0]=x;c.sel=x.o.indexOf(x.a);T.check();T.setCur(null)};
  if(q.t==='mc'){ans(q);ok(T.known()===0,'слово выучено за один день');shift=1;ans(q);ok(T.known()===1,'слово не выучено за два дня',w);shift=0}}
 ok(T.a2().v>=0&&T.a2().v<=100,'шкала A2');ok(T.rankOf(0)===0&&T.rankOf(500)===2&&T.rankOf(99999)===5,'ранги');
 ok(new Set(T.ACH.map(a=>a[0])).size===T.ACH.length,'повтор id медалей');
 // дуэль: то же зерно - те же задания при любом прогрессе; вызов, ответ, подсчёт один раз
 {T.setP(T.norm(null));T.start('time',12345);const k1=T.getCur().q.map(q=>q.k).join();T.setP(T.norm({sk:{'n-voc':[9,9]},lv:{time:4}}));T.start('time',12345);const k2=T.getCur().q.map(q=>q.k).join();T.start('time',999);
  ok(k1===k2&&k1!==T.getCur().q.map(q=>q.k).join(),'дуэль: задания по зерну не совпадают');T.setCur(null);
  T.setP(T.norm(null));const me={ok:7,n:10,t:95,nm:'А'};T.setDpend({v:1,u:'time',s:12345,h:0,a:me});const link=T.dLink();const code=link.split('#duel=')[1];
  T.duelOpen(code);ok(T.getSheet().includes('data-act="duelgo"')&&T.getDcome().s===12345,'дуэль: вызов не открылся');
  const dd=T.getDcome();T.start(dd.u,dd.s);T.getCur().duel=dd;let c,g=0;while((c=T.getCur())&&!c.done&&g++<60){const q=c.q[c.i];if(q.t==='mc'){c.sel=q.o.indexOf(q.a);T.check()}else T.settle(q,true,'');T.next()}
  c=T.getCur();ok(c.dr===1&&P().cnt.duel===1&&P().cnt.duelw===1&&P().ach.duelw,'дуэль: победа не засчитана',c.dr,JSON.stringify(P().cnt));T.render();ok(T.app.innerHTML.includes('data-act="duelre"'),'дуэль: нет ответа');
  T.setDpend({v:1,u:'time',s:12345,h:c.qh,a:c.me,b:dd.a});const back=T.dLink().split('#duel=')[1];T.setCur(null);T.setP(T.norm(null));
  T.duelOpen(back);ok(/Соперник победил/.test(T.getSheet())&&P().cnt.duel===1&&!P().cnt.duelw,'дуэль: ответ у вызвавшего',T.getSheet().slice(0,60));T.duelOpen(back);ok(P().cnt.duel===1,'дуэль: ответ засчитан дважды');
  T.duelOpen('мусор');ok(/повреждена/.test(T.getSheet()),'дуэль: плохая ссылка');T.setSheet('')}
 // объединение прогресса
 {const a=T.norm({days:{'2026-12-20':{x:10,l:1}},ach:{first:'2026-12-20'},gold:{art:1},wm:{'2026-12-14':2},cnt:{perf:3},wd:{'ο πατέρας':['2026-12-20',1,1]},fz:1,rec:{combo:5}}),
  b=T.norm({days:{'2026-12-20':{x:30},'2026-12-21':{x:5}},ach:{first:'2026-12-19',perf1:'2026-12-21'},gold:{read:1},wm:{'2026-12-14':3},cnt:{perf:1,duel:2},wd:{'ο πατέρας':['2026-12-21',2,1]},fz:2,rec:{combo:9}});
  const r=T.mergeP(a,b);ok(r.days['2026-12-20'].x===30&&r.days['2026-12-20'].l===1&&r.days['2026-12-21'].x===5&&r.ach.first==='2026-12-19'&&r.ach.perf1&&r.gold.art&&r.gold.read&&r.wm['2026-12-14']===3&&r.cnt.perf===3&&r.cnt.duel===2&&r.wd['ο πατέρας'][1]===2&&r.fz===2&&r.rec.combo===9,'объединение мотивации',JSON.stringify(r).slice(0,300))}
 T.setP(T.norm(null));T.setCur(null);T.render()}
console.log('заданий:',n,'ошибок:',bad);process.exit(bad?1:0);
