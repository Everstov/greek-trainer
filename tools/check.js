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
const EXPORT=['G','start','render','app','UNITS','RULE','TILES','makeTQ','tlMatch','canBuild','WORDS','PROPER','variants','otr','settle','check','next','getCur:()=>cur','tx','gText','endMark','getP:()=>P','setP:x=>{P=x}','norm','onWrong','onRight','dueMis','build','weakSheet','SK','enc','dec','mergeP','pickVoice','say','exportSheet','importSheet','setCur:x=>{cur=x}'];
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
if(noTr.size)fail('Нет перевода:',[...noTr].slice(0,30).join(' | '),noTr.size>30?'… всего '+noTr.size:'');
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
console.log('заданий:',n,'ошибок:',bad);process.exit(bad?1:0);
