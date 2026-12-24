// Bingoläsaren: körs i fliken med TV4 Play. Läser spelnummer och listan med dragna nummer ur bilden
// och skickar dem till Bingokollen. Ljudet används bara när ingen lista syns i bild.
(()=>{
if(window.__bingo){window.__bingo.stopp();}
const kod=window.BINGOKOD||(()=>{try{return localStorage.bingokod}catch{}})();try{if(kod)localStorage.bingokod=kod}catch{}
const API='https://rzlkklgesnqckcfdjxgs.supabase.co/rest/v1/',KEY='sb_publishable_dTaMN23SMojKNH_b5MUgxw_pnbvS-FG',L='BINGO';
const T=window.__bingo={spel:0,spelT:0,lista:[],listT:0,logg:[],fel:'',live:null,torr:!!window.BINGOTORR};
const log=s=>{T.logg.unshift(new Date().toLocaleTimeString('sv')+' '+s);T.logg.length=Math.min(T.logg.length,300)};
const box=document.createElement('div');box.style.cssText='position:fixed;left:10px;top:60px;z-index:2147483647;background:#b5122f;color:#fff;font:600 15px/1.4 system-ui;padding:10px 14px;border-radius:10px;max-width:300px;pointer-events:none';document.documentElement.append(box);
const vid=()=>[...document.querySelectorAll('video')].filter(v=>v.videoWidth&&v.readyState>1).sort((a,b)=>b.offsetWidth*b.offsetHeight-a.offsetWidth*a.offsetHeight||b.duration-a.duration)[0];
let W,stopp=false;
async function motor(){if(!window.Tesseract)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js';s.onload=ok;s.onerror=()=>no(Error('Tesseract laddades inte'));document.head.append(s)});W=await Tesseract.createWorker('eng',1)}
// klipper ut en del av bilden och gör ljus text svart på vitt
function klipp(v,x,y,w,h,gr=150){const z=1500/v.videoWidth,c=document.createElement('canvas');c.width=1500*w+40;c.height=Math.round(v.videoHeight*z*h)+40;const k=c.getContext('2d',{willReadFrequently:true});k.fillStyle='#000';k.fillRect(0,0,c.width,c.height);k.imageSmoothingQuality='high';k.drawImage(v,x*v.videoWidth,y*v.videoHeight,w*v.videoWidth,h*v.videoHeight,20,20,c.width-40,c.height-40);
  const d=k.getImageData(0,0,c.width,c.height),a=d.data;let n=0;for(let i=0;i<a.length;i+=4){const m=Math.min(a[i],a[i+1],a[i+2])>gr;n+=m;a[i]=a[i+1]=a[i+2]=m?0:255}k.putImageData(d,0,0);return{c,del:n/(a.length/4)}}
const las=async(c,wl,psm)=>{await W.setParameters({tessedit_char_whitelist:wl,tessedit_pageseg_mode:psm});return(await W.recognize(c)).data.text};
// nummer i ordning, fram till första tecknet som inte är ett tvåsiffrigt nummer 1–75
function tolka(t,min){const o=[];for(const q of t.trim().split(/\s+/)){if(!/^\d\d$/.test(q)||+q<1||+q>75||o.includes(+q))break;o.push(+q)}return o.length>=min?o:null}
let varv=0,spelF=0,tF=-9;const rost_={},krock={};
// Varje plats i listan röstas fram: minst två olika bildrutor och klar majoritet
function facit(g){const o=[],seen=new Set();for(const m of rost_[g]||[]){const e=[...m].sort((a,b)=>b[1]-a[1]);if(!e[0]||e[0][1]<2||(e[1]&&e[0][1]<e[1][1]*2)||seen.has(e[0][0]))continue;seen.add(e[0][0]);o.push(e[0][0])}return o}
async function bild(){const v=vid();if(!v||Math.abs(v.currentTime-tF)<.4)return;const ti=v.currentTime;varv++;
  let g=0;const s=klipp(v,.035,.085,.095,.075);if(s.del>.01&&s.del<.6)g=+((await las(s.c,'Spel12345 ','7')).match(/pe[l1]\s*([1-5])\s*$/)||[])[1]||0;
  if(!g&&varv%3===0){const q=klipp(v,0,.06,.25,.13);if(q.del<.6)g=+((await las(q.c,'','6')).match(/spel\s*([1-5])\b/i)||[])[1]||0}
  if(g){if(g===spelF||g===T.spel){if(T.spel!==g)log('spel '+g);T.spel=g;T.spelT=Date.now()}spelF=g}
  if(Date.now()-T.spelT>9000||(g&&g!==T.spel))return;g=T.spel;
  const a=klipp(v,.30,.79,.67,.135);let l=a.del>.003&&a.del<.35?tolka(await las(a.c,'0123456789 ','6'),1):null;
  // annan grafik än vanligt: leta i hela nederdelen, kräv minst tre nummer på en rad
  if(!l&&varv%3===0){const b=klipp(v,.02,.70,.96,.29);if(b.del<.4)for(const r of(await las(b.c,'0123456789 ','11')).split(/\n+/)){l=tolka(r,3);if(l)break}}
  if(!l)return;tF=ti;const f=facit(g),fel=l.filter((n,i)=>f[i]&&f[i]!==n).length;
  if(l.length>1&&fel>l.length/2){if((krock[g]=(krock[g]||0)+1)<4)return;log('ny lista i spel '+g);rost_[g]=[];for(const k of[...skickat])if(k[0]==g)skickat.delete(k);op('clear',g)}krock[g]=0;
  const V=rost_[g]??=[];l.forEach((n,i)=>{const m=V[i]??=new Map();m.set(n,(m.get(n)||0)+1)});
  const ny=facit(g);if(!ny.length)return;T.lista=ny;T.listT=Date.now();const n=g+':'+ny;if(n!==T.sist){T.sist=n;log('bild spel '+g+': '+ny.join(' '))}synk(g,ny)}
// skickar
const skickat=new Set();let ko=[],jobb=false;
async function rpc(op,g,n){const r=await fetch(API+'rpc/bingo_skriv',{method:'POST',headers:{apikey:KEY,'content-type':'application/json'},body:JSON.stringify({p_kod:kod,p_op:op,p_spel:g??null,p_nr:n??null})});if(r.status===401||r.status===403)throw Error('Värdkoden godkändes inte');if(!r.ok&&r.status!==400)throw Error('Nätfel '+r.status);if(r.ok)T.live=await r.json();T.fel=''}
async function tom(){if(jobb||T.torr)return;jobb=true;try{while(ko.length){await rpc(...ko[0]);ko.shift()}}catch(e){T.fel=e.message}jobb=false}
const op=(...a)=>{ko.push(a);tom()};
function byt(g){if(T.g!==g){T.g=g;op('cur',g)}}
function lagg(g,n,kalla){const k=g+'-'+n;if(skickat.has(k))return;skickat.add(k);op('add',g,n);log(kalla+' + '+L[Math.floor((n-1)/15)]+n+' (spel '+g+')')}
function synk(g,l){byt(g);const S=new Set(l);for(const k of[...skickat]){const[a,n]=k.split('-').map(Number);if(a===g&&!S.has(n)){skickat.delete(k);op('del',g,n);log('rättat bort '+n)}}for(const n of l)lagg(g,n,'bild')}
// ljud som reserv
const U={en:1,ett:1,'två':2,tre:3,fyra:4,fem:5,sex:6,sju:7,'åtta':8,nio:9},TT={tio:10,elva:11,tolv:12,tretton:13,fjorton:14,femton:15,sexton:16,sjutton:17,arton:18,nitton:19},Z={tjugo:20,trettio:30,fyrtio:40,femtio:50,sextio:60,sjuttio:70},O={...U,...TT,...Z};for(const z in Z)for(const u in U)O[z+u]=Z[z]+U[u];
const N={bertil:0,bertill:0,ivar:1,iver:1,niklas:2,nicklas:2,niclas:2,gustav:3,gustaf:3,olof:4,olov:4,olle:4};
function tal(s){const w=s.toLowerCase().replace(/\bi var\b/g,'ivar').split(/[^a-zåäö0-9]+/).filter(Boolean),o=[];w.forEach((x,i)=>{if(!(x in N))return;const y=w[i+1];let n=/^\d{1,2}$/.test(y)?+y:O[y];if(n>=20&&n%10===0&&U[w[i+2]]&&!/\d/.test(y))n+=U[w[i+2]];if(n>=1&&n<=75&&Math.floor((n-1)/15)===N[x])o.push(n)});return o}
let R,Rv;function rost(){const v=vid(),SR=window.webkitSpeechRecognition;if(!v||!SR||stopp)return;try{const t=v.captureStream().getAudioTracks()[0];if(!t)return;Rv=v;R=new SR();R.lang='sv-SE';R.continuous=true;R.interimResults=false;
  R.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal){const s=e.results[i][0].transcript;T.hord=s;const l=tal(s);if(!l.length)continue;const g=T.live?.cur;if(T.listT||!g){log('ljud (används ej): '+s);continue}for(const n of l)lagg(g,n,'ljud')}};
  R.onend=()=>{R=null};R.onerror=()=>{};R.start(t)}catch(e){R=null}}
// taktgivare i worker så att den inte bromsas i bakgrunden
// TV4 Play pausar efter några timmar och frågar "Vill du fortsätta titta?". Svara ja, och bara på den frågan
let fortsT=0;function fortsatt(){if(Date.now()-fortsT<4000)return;for(const b of[...document.querySelectorAll('button,[role=button]')].filter(e=>/^ja,?\s*forts[aä]tt/i.test((e.textContent||'').trim())&&e.getClientRects().length)){
  let p=b;for(let i=0;i<8&&p&&p!==document.body&&p.textContent.length<200;i++,p=p.parentElement)if(/vill du forts[aä]tta titta/i.test(p.textContent||'')){fortsT=Date.now();log('TV4 frågade "Vill du fortsätta titta?", svarade ja');b.click();return}}}
let upptagen=false,n=0;async function takt(){if(stopp)return;n++;if(n%3===0)fortsatt();if(!R&&n%3===0)rost();if(ko.length&&n%5===0)tom();if(n%15===1)op('puls');
  box.textContent=T.fel?'Bingoläsaren: '+T.fel:!W?'Bingoläsaren startar …':Date.now()-T.listT<20000?`Bingoläsaren: spel ${T.spel}, ${T.lista.length} nummer, senast ${T.lista[T.lista.length-1]}`:'Bingoläsaren är igång. Väntar på bingo.';
  if(upptagen||!W)return;upptagen=true;try{await bild()}catch(e){log('fel '+e.message)}upptagen=false}
let wk,url;try{url=URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),700)']));wk=new Worker(url);wk.onmessage=takt;wk.onerror=()=>{wk=null;T.iv??=setInterval(takt,700)}}catch{T.iv=setInterval(takt,700)}
T.stopp=()=>{stopp=true;wk?.terminate();clearInterval(T.iv);try{R?.abort()}catch{}box.remove();W?.terminate()};T.tal=tal;T.tolka=tolka;
if(!kod){T.fel='Ingen värdkod';return}
navigator.wakeLock?.request('screen').catch(()=>{});motor().then(()=>log('startad')).catch(e=>T.fel=e.message);
})();
