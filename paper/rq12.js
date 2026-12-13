import {study} from './rqdata.js'

const NS='http://www.w3.org/2000/svg',B='#0070e0',K='#141414',fin=Number.isFinite
const h=(t,a={},...c)=>{const e=document.createElement(t);for(const k in a)typeof a[k]=='function'?e.addEventListener(k,a[k]):e.setAttribute(k,a[k]);e.append(...c.filter(x=>x!=null));return e}
const s=(t,a={},x)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(x!=null)e.textContent=x;return e}
const f=v=>fin(v)?(v<0?'−':'+')+Math.abs(v).toFixed(3):'not reported'
const fp=p=>fin(p)?(p<.001?'below 0.001':p.toFixed(3)):'not reported'
const ok=u=>{try{const x=new URL(u,location.href);return/^https?:$/.test(x.protocol)?x.href:null}catch{return null}}
const D={music:'MUSIC','greatest-hits':'Greatest Hits','epic-kitchens':'EPIC-Kitchens',ego4dsounds:'Ego4D Sounds','epic-contact':'EPIC-Contact'}
const MAIN=['music','greatest-hits','epic-kitchens','ego4dsounds'],SINGLE=['music','ego4dsounds']
const NM={eat:'EAT',sslam:'SSLAM',vjepa:'V-JEPA',qwen:'Qwen'}
const COLS=[['Sound–Sight',a=>a+'->vjepa'],['Sound–Text',a=>a+'->qwen'],['Sight–Text',()=>'vjepa->qwen']]
// ponytail: fixed illustrative permutations, fixed points allowed on purpose
const PW=[[0,1,2,3,4,5],[1,2,0,5,3,4],[0,2,1,4,3,5],[2,1,0,3,5,4]]
const PG=[[0,1,2,3,4,5],[3,0,5,1,2,4],[1,4,2,5,0,3],[5,3,1,0,4,2]]
const rows=Array.isArray(study?.rows)?study.rows:[]
const MX=Math.max(.05,...rows.map(r=>r.cka).filter(fin))
const st={audio:'eat',ds:'greatest-hits',col:0,step:0}
const row=(d,c)=>rows.find(r=>r.dataset==d&&r.pair==COLS[c][1](st.audio))
const pn=c=>COLS[c][1](st.audio).split('->').map(x=>NM[x]).join(' → ')

const q=new URLSearchParams(location.search),qd=q.get('dataset'),qp=q.get('pair')
if(MAIN.includes(qd))st.ds=qd
if(['eat->vjepa','sslam->vjepa','eat->qwen','sslam->qwen','vjepa->qwen'].includes(qp)){const[a,b]=qp.split('->');if(a=='vjepa')st.col=2;else{st.audio=a;st.col=b=='qwen'?1:0}}

let root=document.getElementById('rq-study')
if(!root){const sec=h('section',{class:'rs-band',id:'findings'},root=h('div',{class:'rs-wrap',id:'rq-study'}))
const hero=['.rs-hero','#hero','.hero','header'].map(x=>document.querySelector(x)).find(Boolean)
hero?hero.after(sec):(document.querySelector('main')||document.body).prepend(sec)}

const CSS=`#findings{scroll-margin-top:68px}#rq-study section.rq-q h3{margin:0}#rq-study section.rq-q{margin-top:22px}@media (max-width:600px){
#regimes code{white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;max-width:100%}
#geometry label:has(select),#rotation label:has(select),#anchors label:has(select),#explorer label:has(select),#anchors div:has(>label>select){display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-width:0;max-width:100%;box-sizing:border-box;overflow-wrap:anywhere}
#geo-pair-sel,#ch3-pair-sel,#ac-pair-sel,#mq-pair-sel,#mq-clip-select,#nb-query-select{display:block;flex:1 1 100%;width:100%;min-width:0;max-width:100%;box-sizing:border-box;white-space:normal;overflow-wrap:anywhere;text-overflow:ellipsis}
#rq-study .rq-x:has(table:not(.rq-t)){overflow-x:auto;max-width:100%;-webkit-overflow-scrolling:touch}

#rq-study .rq-q:first-of-type{margin-top:0}

}

#rq-study{--k:#141414;--b:#0070e0;--r:#e2e2e2;color:var(--k);background:#fff;max-width:1150px;margin:0 auto;padding:0px 20px 18px;font-variant-numeric:tabular-nums}
#rq-study *{box-sizing:border-box}
#rq-study .rq-q{border-top:1px solid var(--k);padding-top:14px;margin-top:48px}
#rq-study .rq-ey{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--b);margin:0}
#rq-study h2{font-size:clamp(26px,4.2vw,40px);font-weight:500;line-height:1.12;letter-spacing:-.01em;margin:8px 0 16px;max-width:39ch}
#rq-study h3{font-size:18px;font-weight:500;margin:40px 0 4px}
#rq-study p,#rq-study li{line-height:1.55;max-width:84ch}
#rq-study .rq-lead{font-size:18px}
#rq-study .rq-m{color:var(--muted,#6b6b6b);font-size:13px}
#rq-study .rq-x{overflow-x:auto;border-top:1px solid var(--r)}
#rq-study table{border-collapse:collapse;width:100%;min-width:320px}
#rq-study th,#rq-study td{padding:6px 3px;border-bottom:1px solid var(--r);text-align:left;font-size:13px;font-weight:400;vertical-align:middle}
#rq-study thead th{vertical-align:bottom}
#rq-study .rq-c{width:100%;min-height:44px;border:2px solid transparent;font:inherit;color:var(--k);cursor:pointer}
#rq-study .rq-c.rq-w{color:#fff}
#rq-study .rq-c[aria-pressed=true]{border-color:var(--k);box-shadow:inset 0 0 0 2px #fff}
#rq-study sup{font-size:9px;margin-left:2px}
#rq-study .rq-seg{display:flex;align-items:center;gap:6px;margin:4px 0 12px}
#rq-study .rq-btn{font:inherit;font-size:13px;padding:6px 14px;min-height:36px;border:1px solid var(--k);background:#fff;color:var(--k);cursor:pointer}
#rq-study .rq-btn[aria-pressed=true]{background:var(--k);color:#fff}
#rq-study :focus-visible{outline:2px solid var(--b);outline-offset:2px}
#rq-study .rq-g{display:grid;gap:28px;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));margin-top:16px}
#rq-study figure{margin:0}
#rq-study svg{display:block;width:100%;height:auto;overflow:visible}
#rq-study svg text{font-size:12px;fill:var(--k);font-family:inherit}
#rq-study .rq-ln{animation:rq-in .6s ease}
@keyframes rq-in{from{opacity:0}}
@media(prefers-reduced-motion:reduce){#rq-study .rq-ln{animation:none}}
#rq-study .rq-tag{display:inline-block;font-size:11px;letter-spacing:.06em;text-transform:uppercase;border:1px solid currentColor;padding:1px 6px;margin:0 0 8px;color:var(--muted,#6b6b6b)}
#rq-study th .rq-tag{margin:2px 0 0;display:table}
#rq-study .rq-ctl{display:flex;gap:6px;margin-top:8px}
#rq-study .rq-tr{position:relative;height:12px;border-bottom:1px solid var(--r);margin:2px 6px 4px}
#rq-study .rq-tr i{position:absolute;top:2px;width:9px;height:9px;margin-left:-4.5px;border-radius:50%}
#rq-study .rq-dm{background:var(--b)}
#rq-study .rq-dw{background:#fff;border:1.5px solid var(--k)}
#rq-study a{color:var(--b)}
#rq-study .rq-f a{display:block;color:inherit;text-decoration:none}
#rq-study .rq-f a:hover span{color:var(--b)}
#rq-study .rq-f img{display:block;width:100%;border:1px solid var(--r);margin-bottom:8px}
#rq-study .rq-st{padding-left:18px;font-size:14px}`

let tm=null
const stop=()=>{clearInterval(tm);tm=null}
const segs=[],cells=[],nTd={},thS=[]
const seg=()=>h('div',{class:'rq-seg',role:'group','aria-label':'Audio model'},h('span',{class:'rq-m','aria-hidden':'true'},'Audio model'),...['eat','sslam'].map(a=>{const b=h('button',{type:'button',class:'rq-btn',click:()=>{st.audio=a;upd()}},NM[a]);segs.push([b,a]);return b}))

const tbl=h('table',{},h('thead',{},h('tr',{},h('th',{scope:'col'},'Dataset'),h('th',{scope:'col'},'n',h('br'),h('span',{class:'rq-m'},'held out')),...COLS.map((c,i)=>h('th',{scope:'col'},c[0],h('br'),thS[i]=h('span',{class:'rq-m'}))))),
 h('tbody',{},...MAIN.map(d=>h('tr',{},h('th',{scope:'row'},D[d]),nTd[d]=h('td'),...COLS.map((_,c)=>{const b=h('button',{type:'button',class:'rq-c',click:()=>{Object.assign(st,{ds:d,col:c,step:0});upd()}});cells.push([b,d,c]);return h('td',{},b)})))))

const sv=s('svg',{viewBox:'0 0 360 132',role:'img'}),nl=s('svg',{viewBox:'0 0 360 80',role:'img'})
const cap=h('p',{class:'rq-m'}),note=h('p',{class:'rq-m'}),ttl=h('p',{class:'rq-ey'}),stx=h('ul',{class:'rq-st'})
const cmp=h('div',{class:'rq-x',tabindex:0,role:'region','aria-label':'Repeated recording comparison'})
const mv=d=>()=>{stop();st.step=(st.step+d)%4;sch()}
const pb=h('button',{type:'button',class:'rq-btn',click:()=>{tm?stop():tm=setInterval(()=>{st.step=(st.step+1)%4;sch()},1800);sch()}})

function sch(){
 const one=SINGLE.includes(st.ds),P=(one?PG:PW)[st.step],X=i=>one?30+i*60:[40,90,140,220,270,320][i],G=one?P.map((_,i)=>[i]):[[0,1,2],[3,4,5]],fx=P.filter((t,i)=>t==i).length
 sv.replaceChildren(...G.flatMap((g,j)=>[s('rect',{x:X(g[0])-24,y:22,width:X(g.at(-1))-X(g[0])+48,height:102,fill:'none',stroke:'#cfcfcf'}),s('text',{x:X(g[0])-20,y:16},one?'R'+(j+1):'Recording '+'AB'[j])]),
  ...P.map((t,i)=>s('line',{class:'rq-ln',x1:X(i),y1:46,x2:X(t),y2:100,stroke:t==i?B:K,'stroke-width':t==i?2.2:1.2,'stroke-dasharray':t==i?'none':'4 3'})),
  ...P.flatMap((_,i)=>[s('circle',{cx:X(i),cy:40,r:7,fill:B}),s('rect',{x:X(i)-7,y:100,width:14,height:14,fill:K})]))
 const t=`Step ${st.step+1} of 4. `+(st.step?(one?'Global shuffle, links may cross recordings':'Within-recording shuffle, links stay inside their recording')+(fx?` and ${fx} of 6 stay fixed, which a permutation allows`:'')+'.':'Matched. Each link connects two views of the same event.')
 cap.textContent=t;sv.setAttribute('aria-label','Simulated schematic. '+t)
 cap.setAttribute('aria-live',tm?'off':'polite');pb.textContent=tm?'Pause':'Play'
}

function rq2(){
 const r=row(st.ds,st.col),one=SINGLE.includes(st.ds),c=r?.cka,w=one?null:r?.within
 ttl.textContent=`Selected · ${D[st.ds]} · ${COLS[st.col][0]} · ${pn(st.col)}`
 note.textContent=one?`${D[st.ds]} has one clip per recording, so nothing can be shuffled within a recording. Schematic only.`:'Pairs are shuffled only among events of the same recording. Shuffled pairs can still share the object or actor, so the gap cannot isolate physical contact. A small gap does not mean the modalities fail to align.'
 const vs=[0,c,w].filter(fin),lo=Math.min(...vs),hi=Math.max(...vs,.05),pd=(hi-lo)*.12,X=v=>20+(v-lo+pd)/(hi-lo+2*pd)*320,
  lab=(v,y,t)=>s('text',{x:X(v),y,'text-anchor':X(v)<80?'start':X(v)>280?'end':'middle'},t)
 nl.replaceChildren(s('line',{x1:20,x2:340,y1:38,y2:38,stroke:'#bbb'}),s('line',{x1:X(0),x2:X(0),y1:31,y2:45,stroke:K}),lab(0,76,'0 · chance level'),
  ...(fin(c)&&fin(w)?[s('line',{x1:X(w),x2:X(c),y1:38,y2:38,stroke:B,'stroke-width':6,opacity:.25})]:[]),
  ...(fin(c)?[s('circle',{cx:X(c),cy:38,r:6,fill:B}),lab(c,22,'matched '+f(c))]:[]),
  ...(fin(w)?[s('circle',{cx:X(w),cy:38,r:5,fill:'#fff',stroke:K,'stroke-width':1.5}),lab(w,60,'within mean '+f(w))]:[]))
 nl.setAttribute('aria-label',`Measured. Matched ${f(c)}`+(one?'':`, within-recording mean ${f(w)}`))
 const L=t=>h('li',{},t)
 stx.replaceChildren(...(r?[L(`Matched CKA ${f(c)} on ${r.n??'an unreported number of'} held-out clips`),...(one?[]:[L(`Within-recording shuffle mean ${f(w)}, difference ${f(fin(w)?c-w:null)}`),L(`Within-recording p after Holm correction across ten tests ${fp(r.wp)}`),L(`The mean covers all ${r.n??'n/a'} clips. `+(fin(r.movable)?`${r.movable} are eligible to move. Singleton recordings and groups with identical features on either side stay fixed.`:'Movable count not reported.'))])]:[L('No result is reported for this cell.')]))
}

function cmpR(){
 const dot=(v,k)=>fin(v)?h('i',{class:k,style:`left:${Math.min(1,Math.max(0,v/MX))*100}%`}):null
 cmp.replaceChildren(h('table',{},h('thead',{},h('tr',{},h('th',{scope:'col'},'Dataset'),...COLS.map((x,i)=>h('th',{scope:'col'},x[0],h('br'),h('span',{class:'rq-m'},pn(i)))))),
  h('tbody',{},...['greatest-hits','epic-kitchens','epic-contact'].map(d=>h('tr',{},h('th',{scope:'row'},D[d],d=='epic-contact'?h('span',{class:'rq-tag'},'Supplement'):null),...COLS.map((_,i)=>{const r=row(d,i);return h('td',{},...(r?[h('div',{class:'rq-tr','aria-hidden':'true'},dot(r.cka,'rq-dm'),dot(r.within,'rq-dw')),`${f(r.cka)} → ${f(r.within)}`,h('br'),h('span',{class:'rq-m'},`${d=='epic-contact'?'raw':'Holm'} p ${fp(r.wp)}`)]:['no data']))}))))))
}

function upd(){
 segs.forEach(([b,a])=>b.setAttribute('aria-pressed',a==st.audio))
 thS.forEach((e,i)=>e.textContent=pn(i))
 for(const d of MAIN){const ns=[...new Set(COLS.map((_,c)=>row(d,c)?.n).filter(fin))];nTd[d].textContent=ns.length?ns.join(' / '):'n/a'}
 for(const[b,d,c]of cells){const r=row(d,c),v=r?.cka,a=fin(v)?.06+.84*Math.max(0,v)/MX:0,sig=fin(r?.p)&&r.p<.05
  b.style.background=a?`rgba(0,78,160,${a.toFixed(2)})`:'#fff'
  b.classList.toggle('rq-w',a>.53)
  b.setAttribute('aria-pressed',d==st.ds&&c==st.col)
  b.setAttribute('aria-label',`${D[d]} ${COLS[c][0]} ${pn(c)} CKA ${r?f(v):'no data'}${sig?' Holm significant':''}`)
  b.replaceChildren(r?f(v):'no data',...(sig?[h('sup',{'aria-hidden':'true'},'◆')]:[]))}
 rq2();sch();cmpR()
}

const fig=(study?.figures||[]).slice(0,2).map(g=>{const pdf=ok(g.pdf),png=ok(g.png);return h('figure',{class:'rq-f'},pdf?h('a',{href:pdf,download:''},png?h('img',{src:png,alt:'',loading:'eager'}):null,h('span',{},g.title+' · vector PDF')):h('p',{},g.title+' · PDF not available'))})
const dl=(study?.downloads||[]).map(d=>{const u=ok(d.url);return h('li',{},u?h('a',{href:u,download:''},d.title):d.title+' · link not available')})

root.replaceChildren(h('style',{},CSS),
 h('div',{class:'rq-q'},h('p',{class:'rq-ey'},'RQ1 · Cross-modal alignment'),h('h2',{},'What do sight, sound and language share?'),h('p',{class:'rq-lead'},study?.rq1||'Summary not reported.'),seg(),h('div',{class:'rq-x'},tbl),
  h('p',{class:'rq-m'},'Centered kernel alignment (CKA) shows whether two frozen encoders group held-out clips similarly. No mapping is fit, so chance sits near zero. Darker blue means stronger alignment, on one scale shared by every cell.'),
  h('p',{class:'rq-m'},'Select a cell to see its recording control below. MUSIC and Greatest Hits use class labels. EPIC and Ego4D use narrations.')),
 h('div',{class:'rq-q'},h('p',{class:'rq-ey'},'RQ2 · Event specificity'),h('h2',{},'What survives a change of event?'),h('p',{class:'rq-lead'},study?.rq2||'Summary not reported.'),ttl,note,
  h('div',{class:'rq-g'},
   h('figure',{},h('p',{class:'rq-tag'},'Simulated schematic · not raw trials'),sv,h('div',{class:'rq-ctl'},pb,h('button',{type:'button',class:'rq-btn',click:mv(3)},'Back'),h('button',{type:'button',class:'rq-btn',click:mv(1)},'Next')),cap,
    h('p',{class:'rq-m'},'Circles mark first-modality clips and squares mark second-modality clips. Solid blue links are matched pairs, dashed links are shuffled.')),
   h('figure',{},h('p',{class:'rq-tag'},'Measured'),nl,stx)),
  h('h3',{},'Greatest Hits, EPIC-Kitchens and EPIC-Contact side by side'),
  h('p',{class:'rq-m'},'Each cell reads matched → within-recording mean, with the filled dot matched and the open dot shuffled on the RQ1 scale. All datasets are shown for the selected encoder.'),
  seg(),cmp,
  h('p',{class:'rq-m'},'EPIC-Contact is a separate-protocol supplement of 505 heldout clips from 41 videos and 6 heldout people. Audio and video share the same variable window length, which could explain part of their agreement. Its p values are raw, from 200 shuffles versus 1000 for the core tests.')),
 h('div',{class:'rq-q'},h('p',{class:'rq-ey'},'Downloads'),h('h2',{},'Figures and tables'),h('div',{class:'rq-g'},...fig),h('ul',{class:'rq-st'},...dl)))

upd()

;(async()=>{
const host=document.getElementById('rq-study');
if(!host)return;
const old=document.getElementById('rq-noise');
if(old)old.remove();
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
const rm=window.matchMedia('(prefers-reduced-motion: reduce)');

const css=`
#rq-noise{box-sizing:border-box;max-width:1150px;min-width:0;margin:2.5rem auto;padding:1.1rem 0 0;border-top:1px solid #141414;background:#fff;color:#141414;font:inherit}
#rq-noise *{box-sizing:border-box}
#rq-noise h3{margin:0 0 .5rem;font-size:clamp(1.25rem,2.6vw,1.65rem);font-weight:600;line-height:1.2}
#rq-noise p{margin:0 0 .6rem;max-width:72ch;font-size:.95rem}
#rq-noise .rq-ctl{display:flex;flex-wrap:wrap;gap:.7rem 1.1rem;align-items:flex-end;margin:1rem 0 .8rem;padding:.7rem 0;border-top:1px solid #141414;border-bottom:1px solid #141414}
#rq-noise label{display:flex;flex-direction:column;gap:.15rem;font-size:.7rem;letter-spacing:.06em;text-transform:uppercase}
#rq-noise select,#rq-noise button{font:inherit;font-size:.9rem;color:#141414;background:#fff;border:1px solid #141414;border-radius:0;padding:.3rem .6rem;cursor:pointer}
#rq-noise .rq-btns{display:flex;gap:.4rem;margin-left:auto}
#rq-noise .rq-play{background:#006ac9;border-color:#006ac9;color:#fff;min-width:5rem}
#rq-noise :focus-visible{outline:2px solid #006ac9;outline-offset:2px}
#rq-noise .rq-scene{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:.2rem 1rem}
#rq-noise .rq-snr{font-size:1.6rem;font-weight:600;font-variant-numeric:tabular-nums}
#rq-noise .rq-note{font-size:.8rem;color:#4a4a4a}
#rq-noise input[type=range]{display:block;width:100%;margin:.5rem 0 0;accent-color:#006ac9;cursor:pointer}
#rq-noise .rq-ticks{display:flex;justify-content:space-between;padding:0 2px}
#rq-noise .rq-ticks button{border:0;padding:.15rem .1rem;font-size:.72rem;color:#4a4a4a;background:none}
#rq-noise .rq-ticks button[aria-current=true]{color:#141414;font-weight:700;text-decoration:underline}
#rq-noise .rq-row{display:grid;grid-template-columns:minmax(74px,150px) 1fr minmax(58px,92px);gap:.6rem;align-items:center;padding:.4rem 0;border-top:1px solid #dcdcdc}
#rq-noise .rq-axis{border-top:1px solid #141414;margin-top:.8rem;padding:.2rem 0;font-size:.7rem;color:#4a4a4a}
#rq-noise .rq-axis .rq-ax{position:relative;height:1.1rem}
#rq-noise .rq-axis span{position:absolute;transform:translateX(-50%);font-variant-numeric:tabular-nums}
#rq-noise .rq-name{font-size:.88rem;line-height:1.2}
#rq-noise .rq-sub{display:block;font-size:.68rem;color:#4a4a4a}
#rq-noise .rq-track{position:relative;height:24px;border-left:1px solid #141414;background:repeating-linear-gradient(90deg,#e4e4e4 0,#e4e4e4 1px,transparent 1px 19.2308%)}
#rq-noise .rq-track:after{content:"";position:absolute;top:-2px;bottom:-2px;left:96.1538%;border-left:1px dashed #141414}
#rq-noise .rq-bar{position:absolute;left:0;top:4px;bottom:4px;width:0;background:#006ac9;transition:width .7s cubic-bezier(.3,.7,.2,1)}
#rq-noise .rq-bar.lang,#rq-noise .rq-sw.lang{background-color:#b5502a;background-image:repeating-linear-gradient(135deg,rgba(255,255,255,.4) 0 2px,transparent 2px 6px)}
#rq-noise .rq-clean{position:absolute;top:0;bottom:0;width:2px;margin-left:-1px;background:#141414;transition:left .3s}
#rq-noise .rq-val{text-align:right;font-variant-numeric:tabular-nums;font-size:.92rem;font-weight:600;line-height:1.15}
#rq-noise .rq-val small{display:block;font-weight:400;font-size:.68rem;color:#4a4a4a}
#rq-noise .rq-leg{display:flex;flex-wrap:wrap;gap:.3rem 1.2rem;margin:.7rem 0 0;padding-top:.6rem;border-top:1px solid #141414;font-size:.78rem}
#rq-noise .rq-leg span{display:inline-flex;align-items:center;gap:.4rem}
#rq-noise .rq-sw{display:inline-block;width:16px;height:10px;background:#006ac9}
#rq-noise .rq-ln{display:inline-block;width:2px;height:14px;background:#141414}
#rq-noise .rq-ln.d{width:0;background:none;border-left:1px dashed #141414}
#rq-noise .rq-cap{margin:1.2rem 0 0;padding-top:.6rem;border-top:1px solid #141414;max-width:78ch;font-size:.85rem}
#rq-noise .rq-cap b{font-variant:small-caps;letter-spacing:.04em}
@media (max-width:520px){#rq-noise .rq-row{grid-template-columns:minmax(70px,92px) 1fr 54px;gap:.4rem}#rq-noise .rq-name{font-size:.78rem}#rq-noise .rq-btns{margin-left:0}}
@media (prefers-reduced-motion:reduce){#rq-noise .rq-bar,#rq-noise .rq-clean{transition:none}}
`;
const root=el('section');
root.id='rq-noise';
root.appendChild(el('style',null,css));
root.appendChild(el('h3',null,'How much does background noise hurt retrieval?'));
root.appendChild(el('p',null,'A paired map is fit on clean data, then tested after adding EPIC ambience to the audio. Each point is the mean across three mixes. FOSCTTM is the fraction of candidates closer than the true match, so 0 is perfect retrieval and 0.5 is chance. Lower is better.'));
var f=host.querySelector('.rq-f'),q=f&&f.closest('.rq-q');host.insertBefore(root,q&&q.parentNode===host?q:null);

let rows;
try{
  const r=await fetch('./rq12/rq12_noise_foscttm.csv');
  if(!r.ok)throw new Error(r.status);
  const L=(await r.text()).trim().split(/\r?\n/);
  const H=L.shift().split(',').map(s=>s.trim());
  rows=L.filter(Boolean).map(l=>{const c=l.split(',');const o={};H.forEach((h,k)=>o[h]=(c[k]||'').trim());return o;});
}catch(e){
  root.appendChild(el('p','rq-note','The noise data could not be loaded.'));
  return;
}

const SNR=['inf','+20','+10','+5','0','-5'];
const SN=['Clean','+20 dB','+10 dB','+5 dB','0 dB','\u22125 dB'];
const norm=s=>{s=s.toLowerCase().replace(/\s|db/g,'').replace('\u2212','-');return /^\d+$/.test(s)&&s!=='0'?'+'+s:s;};
const D=new Map(),meta={},dsets=[],tgts=[];
rows.forEach(o=>{
  D.set([o.dataset,o.target,o.encoder,norm(o.snr_label)].join('|'),parseFloat(o.foscttm_xy_mean));
  if(!meta[o.encoder])meta[o.encoder]={label:o.encoder_label||o.encoder,lang:/^(true|1|yes|y)$/i.test(o.language_supervised)};
  if(!dsets.includes(o.dataset))dsets.push(o.dataset);
  if(!tgts.includes(o.target))tgts.push(o.target);
});
const encs=['eat','sslam','eat_large','clap','dasheng_tokenizer'].filter(e=>meta[e]);
const dName=d=>d.replace(/[-_]/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
const tName=t=>({vjepa:'V-JEPA',qwen:'Qwen'}[t]||t);

const ctl=el('div','rq-ctl');
const mkSel=(txt,vals,fmt)=>{const l=el('label',null,txt);const s=el('select');vals.forEach(v=>{const o=el('option',null,fmt(v));o.value=v;s.appendChild(o);});l.appendChild(s);ctl.appendChild(l);return s;};
const selD=mkSel('Dataset',dsets,dName);if(!/music/i.test(new URLSearchParams(location.search).get('dataset')||''))selD.value='greatest-hits';
const selT=mkSel('Target',tgts,tName);
const btns=el('div','rq-btns');
const play=el('button','rq-play','Play');
play.type='button';
const replay=el('button',null,'Replay');
replay.type='button';
btns.append(play,replay);
ctl.appendChild(btns);
root.appendChild(ctl);

const scene=el('div','rq-scene');
const snrOut=el('div','rq-snr');
const note=el('div','rq-note');
scene.append(snrOut,note);
root.appendChild(scene);
const range=el('input');
range.type='range';range.min=0;range.max=5;range.step=1;range.value=4;
range.setAttribute('aria-label','Signal-to-noise ratio, clean to \u22125 dB');
root.appendChild(range);
const ticks=el('div','rq-ticks');
const tb=SN.map((s,k)=>{const b=el('button',null,s);b.type='button';b.onclick=()=>{stop();set(k);};ticks.appendChild(b);return b;});
root.appendChild(ticks);

const axis=el('div','rq-row rq-axis');
const ax=el('div','rq-ax');
[0,.1,.2,.3,.4,.5].forEach(v=>{const s=el('span',null,v===.5?'0.5 chance':String(v));s.style.left=(v/.52*100)+'%';if(v===.5)s.style.transform='translateX(-80%)';ax.appendChild(s);});
axis.append(el('div'),ax,el('div'));
root.appendChild(axis);

const R=encs.map(e=>{
  const row=el('div','rq-row');
  const nm=el('div','rq-name',meta[e].label);
  nm.appendChild(el('span','rq-sub',meta[e].lang?'language-aligned':'unimodal'));
  const tr=el('div','rq-track');
  tr.setAttribute('aria-hidden','true');
  const bar=el('div','rq-bar'+(meta[e].lang?' lang':''));
  const cl=el('div','rq-clean');
  tr.append(bar,cl);
  const val=el('div','rq-val');
  row.append(nm,tr,val);
  root.appendChild(row);
  return {e,bar,cl,val};
});

const leg=el('div','rq-leg');
const lg=(sw,t)=>{const s=el('span');s.append(sw,document.createTextNode(t));leg.appendChild(s);};
lg(el('i','rq-sw'),'Unimodal audio encoder (EAT, SSLAM, EAT large)');
const sl=el('i','rq-sw lang');
lg(sl,'Language-aligned (CLAP, Dasheng tokenizer)');
lg(el('i','rq-ln'),'Same encoder, clean');
lg(el('i','rq-ln d'),'Chance (0.5)');
root.appendChild(leg);

const cap=el('p','rq-cap');
cap.append(el('b',null,'Separate intervention. '),document.createTextNode('At 0 dB on Greatest Hits, reusing a background within each recording raises EAT\u2013video CKA from 0.015 to 0.085. Within-recording retrieval stays near chance (0.495 vs 0.498) when the map is refit with noisy audio.'));
root.appendChild(cap);

let i=4,timer=null;
const pct=v=>Math.max(0,Math.min(1,v/.52))*100+'%';
function render(){
  const d=selD.value,t=selT.value;
  R.forEach(r=>{
    const v=D.get([d,t,r.e,SNR[i]].join('|')),c=D.get([d,t,r.e,'inf'].join('|'));
    const ok=Number.isFinite(v);
    r.bar.style.width=ok?pct(v):'0%';
    r.cl.style.left=Number.isFinite(c)?pct(c):'0%';
    r.cl.style.display=Number.isFinite(c)?'':'none';
    r.val.textContent=ok?v.toFixed(3):'n/a';
    if(ok&&Number.isFinite(c)){const s=el('small',null,i?(v-c>=0?'+':'\u2212')+Math.abs(v-c).toFixed(3):'reference');r.val.appendChild(s);}
  });
}
function set(n){
  i=n;range.value=n;
  range.setAttribute('aria-valuetext',SN[n]);
  snrOut.textContent=n?'SNR '+SN[n]:'Clean';
  note.textContent=n?'EPIC ambience added to the audio':'No added noise';
  tb.forEach((b,k)=>k===n?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'));
  render();
}
function stop(){clearTimeout(timer);timer=null;play.textContent='Play';}
function step(){
  set(i+1);
  if(i>=5)stop();else timer=setTimeout(step,rm.matches?1400:1000);
}
function start(){
  play.textContent='Pause';
  timer=setTimeout(step,rm.matches?1000:600);
}
play.onclick=()=>{
  if(timer){stop();return;}
  if(i>=5)set(0);
  start();
};
replay.onclick=()=>{stop();set(0);start();};
range.oninput=()=>{stop();set(+range.value);};
selD.onchange=selT.onchange=render;
set(4);
})();

;(()=>{
const R=document.getElementById('rq-study');if(!R)return;
const qs=R.querySelectorAll('.rq-q'),last=qs[qs.length-1];if(!last)return;
const S=document.createElement('style');
S.textContent='#rq-study .rq-t{border-collapse:collapse;font-size:.86em;margin:.4em 0;width:100%}#rq-study .rq-t th,#rq-study .rq-t td{padding:.22em .6em;text-align:right;border-bottom:1px solid rgba(128,128,128,.25);white-space:nowrap}#rq-study .rq-t th:first-child,#rq-study .rq-t td:first-child{text-align:left}#rq-study .rq-t thead th{border-bottom:1.5px solid currentColor;font-weight:600}#rq-study .rq-d summary{cursor:pointer;font-size:.92em;margin:.3em 0}#rq-study .rq-d .rq-m{margin:.3em 0}';
R.appendChild(S);
const T=(h,rows)=>'<div class="rq-x"><table class="rq-t"><thead><tr>'+h.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const sec=(title,take,sum,body,note)=>{
const s=document.createElement('section');s.className='rq-q';
s.innerHTML='<h3>'+title+'</h3><p class="rq-m">'+take+'</p><details class="rq-d"><summary>'+sum+'</summary>'+body+'<p class="rq-m">'+note+'</p></details>';
last.parentNode.insertBefore(s,last)};
sec('Do all three modalities share the same neighbors?','Only EAT on EPIC clears the 5% Holm threshold across four tests (3.86% matched versus 2.57% shuffled).','Show table',T(['Corpus','EAT','SSLAM'],[['Music','14.25','14.44'],['Greatest Hits','14.73 vs 14.21 (p .440)','16.00 vs 15.00 (p .245)'],['EPIC','3.86 vs 2.57 (p .040)','3.25 vs 3.05 (p .440)'],['Ego4D','5.80','4.60']]),'Each value is the percent of top-10 neighbors shared across audio, sight, and text at once. EAT and SSLAM are each paired with fixed V-JEPA for sight and Qwen for text. Matched overlap is compared with a within-recording audio shuffle that keeps sight and text fixed, using 1999 draws. Ties count as fractions. Singleton groups cannot be shuffled, so Music and Ego4D have no within comparison. The p values are Holm adjusted across the four tests. Rankings across corpora are not meaningful because n differs.'),sec('Greatest Hits class preference',
'For the same material, EAT ranks a matching action higher 63% of the time. Across actions, V-JEPA ranks a matching material higher 79% of the time.',
'Same-label ranking by cosine, n = 63 across 23 recordings',
T(['Check','EAT','SSLAM','V-JEPA'],[
['Action at fixed material','.627 [.548, .708]','.638 [.573, .702]','.480 [.417, .541]'],
['Material across actions','.599 [.536, .659]','.596 [.539, .655]','.794 [.736, .849]']]),
'Values give the probability that a same-label train clip outranks an other-label clip by cosine, with chance at .5. Entries are mean class preference with bootstrap 95% intervals conditioned on the gallery. Text encoders are excluded because labels are verbalized.');
sec('Signal timing',
'Motion and audio change line up at the same moment more than at nearby moments only in Greatest Hits. In the other corpora the 95% intervals include zero.',
'Video change against audio spectral flux, lag-corrected correlation',
T(['Corpus','n','Δ correlation','95% CI'],[
['Greatest Hits','63/23','.223','[.075, .371]'],
['EPIC','83/37','.015','[−.084, .119]'],
['Ego4D sounds','49/49','−.059','[−.129, .006]'],
['MUSIC','40/40','−.015','[−.083, .050]']]),
'Δ correlation is the correlation at zero lag minus the mean correlation at ±320 ms. Video change is a camera-translation-compensated motion proxy. n gives clips / recordings. No learned embeddings or contact timestamps are used. Intervals are bootstrap 95% across recordings. One Ego4D sounds cut is excluded.');
sec('Does the narration describe one event?','On EPIC, events with a single overlapping narration show a larger paired gain than events with multiple narrations. This is descriptive only.','Show details',T(['Narration','Paired minus mismatched [95% CI]','n','Recordings'],[['Single overlapping','+.061 [.032,.095]','46/49','27'],['Multiple','+.013 [−.030,.063]','32/34','19']]),'Pearson correlation between the EAT and Qwen similarity profiles against the paired training anchors, on EPIC. Mismatch is the mean over the other events of the same recording, in both directions. n is eligible / total. Sensitivity only, with no significance test for the subgroup difference.'),
sec('Pooled stress test',
'Matched events show higher CKA than other events from the same source in every pair, though the gaps are small.',
'Matched against other event within source, CKA by encoder pair',
T(['Dataset','Encoder pair','Matched → other','Gap','5–95% range'],[
['Ego4D union 51,376','EAT × V-JEPA','.128 → .106','+.022','[.008, .037]'],
['Ego4D union 51,376','EAT × MPNet','.074 → .063','+.011','[.002, .021]'],
['Ego4D union 51,376','V-JEPA × MPNet','.137 → .109','+.027','[.016, .038]'],
['EPIC 50,000','EAT × Qwen','.018 → .001','+.017','[.008, .030]']]),
'Each corpus uses 128 draws of 192 eligible recordings with two events each, pooled across recordings. Ranges describe draw variability and are not confidence intervals. Text encoders differ across corpora and event windows may overlap.');
})();

;(function(){
var W=document.getElementById('rq-study');if(!W)return;
var N=document.getElementById('rq-noise');
var h=function(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
var st=h('style');
st.textContent='#replication{min-width:0;max-width:100%;box-sizing:border-box;overflow-wrap:break-word;scroll-margin-top:88px;line-height:1.55}'+
'#replication p{max-width:68ch}'+
'#replication h2,#replication h3{line-height:1.25;text-wrap:balance}'+
'#replication *{box-sizing:border-box}'+
'#replication .rqrp-seg{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}'+
'#replication button{font:inherit;font-size:.9em;color:#111;background:#fff;border:1px solid #1f5fbf;border-radius:6px;padding:6px 10px;cursor:pointer;max-width:100%}'+
'#replication button[aria-pressed=true]{background:#1f5fbf;color:#fff}'+
'#replication button.rqrp-swap{border-color:#d97a00}'+
'#replication button.rqrp-swap[aria-pressed=true]{background:#f5a623;color:#000}'+
'#replication button:focus-visible{outline:3px solid #f5a623;outline-offset:2px}'+
'#replication .rqrp-row{margin:12px 0 4px}'+
'#replication .rqrp-name{font-weight:600;color:#000;font-size:.92em}'+
'#replication .rqrp-track{position:relative;height:16px;background:#e9eff9;border-radius:4px;margin:6px 0 4px}'+
'#replication .rqrp-bar{height:100%;width:0;background:#1f5fbf;border-radius:4px;transition:width .6s ease}'+
'#replication .rqrp-tick{position:absolute;top:-4px;bottom:-4px;width:3px;margin-left:-1px;background:#e07b00;border-radius:1px}'+
'#replication .rqrp-lab{color:#000;font-size:.82em;margin:0}'+
'#replication .rqrp-small{font-size:.85em;margin:6px 0}'+
'#replication .rqrp-box{border-left:3px solid #f5a623;padding:2px 10px;margin:12px 0}#replication .rqrp-box h3{margin-top:4px}'+
'#replication .rqrp-tw{overflow-x:auto;max-width:100%}'+
'#replication table{border-collapse:collapse;font-size:.82em;width:100%;min-width:640px;overflow-wrap:normal;word-break:normal}'+
'#replication th,#replication td{text-align:left;padding:4px 8px;border-bottom:1px solid #d5dbe6;vertical-align:top}'+
'#replication details{margin:12px 0}'+
'#replication img{display:block;width:100%;height:auto}'+
'.rqrp-jump{font-size:.85em;margin:4px 0}'+
'@media (prefers-reduced-motion:reduce){#replication .rqrp-bar{transition:none}}';
document.head.appendChild(st);

var sec=h('div','rq-q');sec.id='replication';
sec.appendChild(h('div','rq-ey','Supplementary replication'));
sec.appendChild(h('h2',0,'Does agreement survive an event swap?'));
sec.appendChild(h('p','rqrp-box rqrp-small','On Ego4D, shuffling events within each recording barely changes EAT × V-JEPA agreement (0.557 to 0.547). In the EPIC video pilot, the same encoders match 80.5% of event pairs correctly overall and 53.9% when lengths differ by at most 5%.'));
sec.appendChild(h('p',0,'This supplementary, large-scale held-out study uses independently pretrained EAT, V-JEPA and MPNet encoders, with language-supervised CLAP as a comparator. We shuffle events within the same recording and measure how much agreement remains.'));
var ctl=h('div'),out=h('div'),stat=h('p','rqrp-small');
stat.setAttribute('aria-live','polite');
sec.append(ctl,stat,out);
sec.appendChild(h('h3',0,'Definition'));
sec.appendChild(h('p','rqrp-small','We use paired training events as landmarks to match two held-out events from one recording. We score the correct assignment against the swap, with ties worth half and chance at 50%. We average recordings within each participant, then weight participants equally. The 95% participant bootstrap requires at least eight participants. EPIC pairs have a gap of at least 50 ms.'));
sec.appendChild(h('h3',0,'Data note'));
var dn=h('p','rqrp-small','Each corpus has 10,000 held-out events before filtering. These pilot rows are the original first-shard analysis, retained separately. See Stricter controls for updated video coverage. EPIC uses real narration only. All exactly repeated audio or video rows in any available encoder are excluded. In the pilot, 493 shared events were affected for CLAP and vision. CLAP × vision CKA fell from 0.852 to 0.229 on the narrated subset after exclusion. The cause is unknown, so treat the pilot with care.');
sec.appendChild(dn);
var d=h('details'),sm=h('summary',0,'Preview the replication report');
var a1=h('a',0);a1.href='./rq12/replication.pdf';
var im=h('img');im.src='./rq12/replication.png';im.alt='First page of the replication report';im.loading='lazy';
a1.appendChild(im);d.append(sm,a1);sec.appendChild(d);
var lk=h('p','rqrp-small'),a2=h('a',0,'Download the figure (PDF)'),a3=h('a',0,'Read the methods and results (Markdown)');
a2.href='./rq12/replication.pdf';a3.href='./rq12/replication.md';
lk.append(a2,' or ',a3);sec.appendChild(lk);
if(N)N.before(sec);else W.appendChild(sec);

var first=W.querySelector('.rq-q'),h2=first&&first.querySelector('h2');
if(h2){var jp=h('p','rqrp-jump'),ja=h('a',0,'Jump to the event-swap replication');ja.href='#replication';jp.appendChild(ja);h2.after(jp)}

var P=function(t){var r=t.trim().split(/\r?\n/).map(function(l){return l.split(',')}),k=r.shift();
return r.map(function(a){var o={};k.forEach(function(c,i){o[c]=a[i]});return o})};
var G=function(u){return fetch(u).then(function(r){if(!r.ok)throw new Error(u+' returned HTTP '+r.status);return r.text()}).then(P)};
var NM={eat:'EAT',clap:'CLAP',vjepa:'V-JEPA',mpnet:'MPNet'};
var nm=function(k){return k.split('~').map(function(s){return NM[s]}).join(' × ')};
var pct=function(v,d){return (v*100).toFixed(d==null?1:d)+'%'},f3=function(v){return (+v).toFixed(3)};
var cur={co:'ego',en:'eat',swap:false,sets:[]};

function seg(label,key,opts,fn){
var g=h('div','rqrp-seg');g.setAttribute('role','group');g.setAttribute('aria-label',label);
opts.forEach(function(o){var b=h('button',0,o[1]);b.type='button';b.dataset.k=key;b.dataset.v=o[0];
b.onclick=function(){cur[key]=o[0];fn()};g.appendChild(b)});return g}

function go(D){
var C=D[0],S=D[1],NB=D[2];
function render(){
sec.querySelectorAll('button[data-k]').forEach(function(b){b.setAttribute('aria-pressed',String(cur[b.dataset.k]===b.dataset.v))});
out.replaceChildren();cur.sets=[];
var co=cur.co,en=cur.en;
var keys=co==='epic'?[en+'~mpnet']:[en+'~vjepa',en+'~mpnet','vjepa~mpnet'];
keys.forEach(function(k){
var r=C.find(function(x){return x.cohort===co&&x.pair===k});
var row=h('div','rqrp-row');row.appendChild(h('div','rqrp-name',nm(k)));
if(!r){row.appendChild(h('p','rqrp-lab','No CKA row found for this pair.'));out.appendChild(row);return}
var tr=h('div','rqrp-track'),bar=h('div','rqrp-bar'),tk=h('div','rqrp-tick');
var m=+r.cka,w=+r.within,cl=function(v){return Math.max(0,Math.min(1,v))*100+'%'};
tk.style.left=cl(w);tk.title='Shuffled within recording '+f3(w);
tr.append(bar,tk);
row.append(tr,h('p','rqrp-lab','matched '+f3(m)+' · shuffled '+f3(w)+' · gap '+f3(r.gap)));
row.appendChild(h('p','rqrp-lab',Number(r.n).toLocaleString('en-US')+' events from '+r.recs+' recordings'));
out.appendChild(row);
cur.sets.push(function(){bar.style.width=cl(cur.swap?w:m)});
});
var sw=h('button','rqrp-swap','Swap events');sw.type='button';
sw.setAttribute('aria-pressed',String(cur.swap));
var up=function(){stat.textContent=cur.swap?'Bars show shuffled events within the same recording.':'Bars show matched observed events.';sw.setAttribute('aria-pressed',String(cur.swap))};
sw.onclick=function(){cur.swap=!cur.swap;up();cur.sets.forEach(function(f){f()})};
out.prepend(sw);up();
requestAnimationFrame(function(){requestAnimationFrame(function(){cur.sets.forEach(function(f){f()})})});
out.appendChild(h('p','rqrp-small','The blue bar shows the matched CKA, or the shuffled CKA once you swap events. The orange tick always marks the shuffled value, which is the exact expected U-centered linear CKA after shuffling events within each recording. Agreement that remains after the shuffle reflects shared recording context. The gap does not identify a causal effect.'));
if(co!=='epic'){
var q=NB.find(function(x){return x.cohort===co&&x.audio===en&&x.text==='mpnet'});
var bx=h('div','rqrp-box');
bx.appendChild(h('h3',0,'Top-10 three-way overlap'));
bx.appendChild(h('p','rqrp-small',q?'The observed fraction is shared edges divided by ten per event, and only audio is shuffled against fixed video and text. Observed overlap is '+pct(q.observed,3)+' versus '+pct(q.within_mean,3)+' after within-recording shuffles (Holm p '+q.holm_p+'). About '+pct(q.cross_observed/q.observed,3)+' of observed overlap lies outside the recording.':'No neighbor row found for this selection.'));
out.appendChild(bx)}
out.appendChild(h('h3',0,'Same-recording swap test'));out.appendChild(h('p',0,(co==='ego'?'Chance is 50%. Event pairs from the same recording may overlap.':'Matching event lengths tests whether duration helps distinguish the events. Each restriction changes which pairs qualify.')));
var cs=co==='ego'?['all']:['all','dur05','dur05_class'],rows=[];
keys.forEach(function(k){cs.forEach(function(c){var r=S.find(function(x){return x.cohort===co&&x.pair===k&&x.condition===c});if(r)rows.push(r)})});
var wrap=h('div','rqrp-tw'),t=h('table'),hd=h('tr');
['Pair','Condition','Correct rate','95% CI','Pairs','Participants'].forEach(function(x){hd.appendChild(h('th',0,x))});
t.appendChild(h('thead')).appendChild(hd);
var tb=h('tbody');
rows.forEach(function(r){var tr=h('tr');
[nm(r.pair),r.condition==='all'?'All':r.condition==='dur05'?'Duration ratio ≤1.05':'Same class and ratio ≤1.05',pct(r.mean),r.lo===''||r.hi===''?'descriptive':pct(r.lo)+' to '+pct(r.hi),Number(r.n_pairs).toLocaleString('en-US'),r.n_clusters].forEach(function(x){tr.appendChild(h('td',0,x))});tb.appendChild(tr)});
if(!rows.length){var e=h('tr'),c=h('td',0,'No rows found.');c.colSpan=6;e.appendChild(c);tb.appendChild(e)}
t.appendChild(tb);wrap.appendChild(t);out.appendChild(wrap);
}
ctl.append(seg('Cohort','co',[['ego','Ego4D'],['shard','EPIC video pilot'],['epic','EPIC audio + text']],render),
seg('Audio encoder','en',[['eat','EAT'],['clap','CLAP']],render));
render();
}
G('./rq12/qc_cka.csv').then(function(a){return Promise.all([a,G('./rq12/qc_strict.csv'),G('./rq12/qc_neighbors.csv')])})
.then(go).catch(function(e){var p=h('p','rqrp-small','Could not load replication data. '+e.message);p.setAttribute('role','alert');out.replaceChildren(p)})
.then(function(){if(location.hash==='#replication')sec.scrollIntoView()});
})();

;(function(){
const D=document,R=D.getElementById('replication');
if(!R)return;
const L={pilot:'EPIC pilot',partial:'EPIC subset',full:'EPIC',ego:'Ego4D',epic:'EPIC'},
P=['eat~vjepa','clap~vjepa','vjepa~mpnet'],C=['all','other_recording','other_participant'],
T=['Recording and participant','Event duration','Reference transfer'],B='#165eb8',O='#bf5700',
E=(t,c,x,p)=>{const e=D.createElement(t);if(c)e.className=c;if(x!=null&&x!==0)e.textContent=x;if(p)p.append(e);return e},
pc=v=>(v*100).toFixed(4)+'%',p1=v=>(v*100).toFixed(1)+'%',hp=v=>(+v).toFixed(3),PL={'eat~vjepa':'EAT × V-JEPA','clap~vjepa':'CLAP × V-JEPA','vjepa~mpnet':'V-JEPA × MPNet'},CL={all:'All candidates',other_recording:'Other recordings',other_participant:'Other participants'},
csv=t=>{const l=t.trim().split(/\r?\n/),h=l[0].split(',');return l.slice(1).map(r=>{const c=r.split(',');return Object.fromEntries(h.map((k,i)=>[k,c[i]]))})},
st={v:0,ds:'ego',au:'eat',tc:'',pr:'all'},q=[];
let d;
const sec=E('div','rq-q');sec.id='boundaries';
E('style',0,`#boundaries{scroll-margin-top:5rem;border-top:1px solid #d9dee5;padding:1.2rem 0;font-variant-numeric:tabular-nums;max-width:100%}
#boundaries *{box-sizing:border-box;min-width:0}
#boundaries .bd-t{display:flex;flex-wrap:wrap;gap:.3rem;margin:.8rem 0}
#boundaries .bd-t button{font:inherit;font-size:.85rem;padding:.35rem .7rem;background:#fff;border:1px solid ${B};color:${B};cursor:pointer}
#boundaries .bd-t button[aria-selected=true]{background:${B};color:#fff}
#boundaries :focus-visible{outline:2px solid ${O};outline-offset:2px}
#boundaries .bd-c{display:flex;flex-wrap:wrap;gap:.6rem 1rem;font-size:.85rem}
#boundaries select{font:inherit;margin-left:.3rem;max-width:100%}
#boundaries .bd-g{border-top:1px solid #d9dee5;padding:.6rem 0}
#boundaries strong{display:block}
#boundaries .bd-r{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.1rem .6rem;align-items:center;font-size:.85rem;margin:.2rem 0}
#boundaries .bd-r>span:first-child{grid-column:1/-1}
#boundaries .bd-k{position:relative;height:.6rem;background:#eef1f5}
#boundaries .bd-f{height:100%;width:0;transition:width .6s ease}
#boundaries .bd-n{white-space:nowrap}
#boundaries .bd-m{font-size:.8rem;color:#444;margin:.2rem 0}
#boundaries .bd-x{position:absolute;top:-2px;bottom:-2px;left:50%;border-left:1px dashed #333}
#boundaries img{max-width:100%;height:auto}
@media(prefers-reduced-motion:reduce){#boundaries .bd-f{transition:none}}`,sec);
E('div','rq-ey','Stricter controls',sec);
E('h2',0,'Does agreement travel beyond the recording?',sec);
E('p',0,'Only 6 of 9,672 Ego4DSounds queries share a top-ten neighbor across EAT, V-JEPA and text when the neighbor must come from another recording. All test participants come from one site.',sec);
E('p','bd-m','The exploratory EPIC analysis covers 7,358 events in 85 recordings from seven people. All 1,296 retained test events with archived comparisons passed the CLAP and V-JEPA checks. Some training references failed, and 6,062 retained events lack an archived comparison. See the audit in the Markdown report.',sec);
const tl=E('div','bd-t',0,sec),ct=E('div','bd-c',0,sec),body=E('div',0,0,sec),ft=E('p','bd-m',0,sec);
tl.setAttribute('role','tablist');body.setAttribute('role','tabpanel');
E('p','bd-m','Loading…',body);
[['PDF','./rq12/boundaries.pdf'],['Markdown','./rq12/boundaries.md']].forEach(([t,h])=>{const a=E('a',0,t,ft);a.href=h;ft.append(' ')});
const dt=E('details',0,0,sec);E('summary',0,'Figure',dt);
const im=E('img',0,0,dt);im.src='./rq12/boundaries.png';im.alt='Figure summarizing the stricter controls';
R.before(sec);
const j=D.querySelector('.rqrp-jump a');
if(j){const a=E('a',j.className,'Stricter controls');a.href='#boundaries';a.style.fontSize='.85em';j.after(' ',a)}
const tb=T.map((t,i)=>{const b=E('button',0,t,tl);b.type='button';b.setAttribute('role','tab');b.onclick=()=>go(i);
b.onkeydown=e=>{const x={ArrowRight:1,ArrowLeft:2}[e.key];if(x){e.preventDefault();go((i+x)%3);tb[(i+x)%3].focus()}};return b});
const go=i=>{st.v=i;draw()},
sel=(t,o,k)=>{const l=E('label',0,t,ct),s=E('select',0,0,l);o.forEach(([v,x])=>{E('option',0,x,s).value=v});s.value=st[k];s.onchange=()=>{st[k]=s.value;draw()}},
bar=(p,t,v,m,c,x)=>{const r=E('div','bd-r',0,p);E('span',0,t,r);const k=E('div','bd-k',0,r),f=E('div','bd-f',0,k);f.style.background=c;E('span','bd-n',x,r);q.push(()=>f.style.width=Math.max(0,Math.min(100,v/m*100))+'%');return k},
none=e=>E('p','bd-m','No row in file.',e);
function draw(){
if(!d)return;
tb.forEach((b,i)=>{b.setAttribute('aria-selected',i==st.v);b.tabIndex=i==st.v?0:-1});
ct.textContent='';body.textContent='';q.length=0;
const {o,u,s}=d,v=st.v,cs=[...new Set(s.filter(r=>r.cohort!='ego').map(r=>r.cohort))],el=L[cs[0]]||'EPIC';let n;
E('h3',0,T[v],body);
if(v==0){
sel('Dataset',[['ego','Ego4D'],['epic',el]],'ds');sel('Audio',[['eat','EAT'],['clap','CLAP']],'au');
const rs=C.map(c=>o.find(r=>r.cohort==st.ds&&r.audio==st.au&&r.candidate==c)),
m=Math.max(1e-9,...rs.flatMap(r=>r?[+r.observed,+r.within_mean]:[]));
const r0=rs.find(Boolean);E('p',0,`Overlap is the share of top-10 neighbor slots that audio, vision and text have in common. It is compared with the same measure after audio correspondence indices are shuffled within each recording.`,body);if(r0)E('p','bd-m',`${st.ds=='ego'?'Ego4D':el}: ${r0.n} queries · ${r0.recordings} recordings · ${r0.participants} participants`,body);
rs.forEach((r,i)=>{const e=E('div','bd-g',0,body);E('strong',0,CL[C[i]],e);
if(!r)return none(e);
bar(e,'Observed',+r.observed,m,B,pc(r.observed));bar(e,'Within-recording shuffle mean',+r.within_mean,m,O,pc(r.within_mean));
E('p','bd-m',`Queries with a shared neighbor ${r.support_queries}/${r.n}, recordings with one ${r.support_recs}/${r.recordings} · Holm p ${hp(r.holm_p)}`,e)});

n='Audio correspondence indices are shuffled within each recording over 1999 draws. V-JEPA vision and MPNet text stay fixed. Rows restrict candidates before ranking. Bars share one scale. This is not evidence of shared meaning.'
}else if(v==1){
sel('Pairs',[['all','All pairs'],['dur05','Duration ratio ≤1.05'],['dur01','Duration ratio ≤1.01'],['dur05_class','Same sound class, ratio ≤1.05'],['dur05_class_far','Same class, ratio ≤1.05, gap ≥10 s']],'pr');const f=(a,p)=>u.find(r=>r.cohort!='ego'&&r.condition==st.pr&&r.analysis==a&&r.pair==p);
P.forEach(p=>{const a=f('raw',p),b=f('residual',p),e=E('div','bd-g',0,body);E('strong',0,PL[p],e);
if(!a||!b)return none(e);
[[a,'Raw',B],[b,'Duration corrected',O]].forEach(([r,t,c])=>bar(e,t,+r.mean,1,c,p1(r.mean)).append(E('i','bd-x')));
const dp=(b.mean-a.mean)*100;E('p','bd-m',`Share of times the correct pair beats a swapped pair from the same recording. 50% is chance. Correction changes it by ${dp>0?'+':''}${dp.toFixed(1)} percentage points. ${a.n_pairs} pairs · ${a.n_events} events · ${a.n_recordings} recordings · ${a.n_clusters} clusters · ties ${p1(a.tie_fraction)} raw, ${p1(b.tie_fraction)} corrected`,e);E('p','bd-m',a.lo&&a.hi&&b.lo&&b.hi?`95% participant-bootstrap intervals, conditional on reference draws. Raw ${p1(a.lo)} to ${p1(a.hi)}. Duration corrected ${p1(b.lo)} to ${p1(b.hi)}.`:'Fewer than eight participants. Descriptive only.',e);
});
n='Corrected reduces a duration component, fit on training data from annotated event lengths, in audio and vision. Text is unchanged. Dashed line marks 50% chance. Pairs need a minimum gap of 50 ms. Raw and duration corrected rows use the same pairs for each setting. Changing the filter may change which participants are included. Each fit uses paired training landmarks 5×256. Descriptive only.'
}else{
const tcs=[cs[0],s.some(r=>r.cohort=='ego')&&'ego'].filter(Boolean);
if(!tcs.includes(st.tc))st.tc=tcs[0];
sel('Test cohort',tcs.map(c=>[c,c=='ego'?'Ego4D':el]),'tc');
const f=(p,t)=>s.find(r=>r.cohort==st.tc&&r.condition=='all'&&r.pair==p&&r.type==t);
P.forEach(p=>{const l=f(p,'local'),t=f(p,'transfer'),b=f(p,'local_broken'),e=E('div','bd-g',0,body);E('strong',0,PL[p],e);
if(!l||!t)return none(e);
bar(e,'Local references',+l.mean,1,B,p1(l.mean));bar(e,'Transfer references from other corpus',+t.mean,1,O,p1(t.mean));
E('p','bd-m',`Transfer p05–95 range ${p1(t.p05)} to ${p1(t.p95)}. Local broken pairing ${b?p1(b.mean):'not in file'}. ${l.n_repeats} repeats · ${l.n_pairs} pairs · ${l.n_recordings} recordings · ${l.n_participants} participants`,e);
E('p','bd-m',`Transfer ${+t.mean<+l.mean?'falls below':'matches or exceeds'} local references.`,e)});
n='Each of 20 repeats draws 5×256 paired training landmarks. The range shows spread across draws and is not a confidence interval.'
}
E('p','bd-m',n,body);const ca=E('a',0,'Results table (CSV)',E('p','bd-m',0,body));ca.href='./rq12/'+['outsider','duration_swap','stability'][v]+'.csv';
E('p','bd-m',`${el} is descriptive with ${(x=>x?`n = ${x.n} queries from ${x.participants} participants`:'the available rows')(o.find(r=>r.cohort=='epic'&&r.audio=='eat'&&r.candidate=='all'))} and uses real narration. Exact repeated audio and vision rows are excluded from every test. QC exclusions are restricted to the filtered test cohort. CLAP is language-supervised.`,body);
requestAnimationFrame(()=>requestAnimationFrame(()=>q.forEach(f=>f())))
}
Promise.all(['outsider','duration_swap','stability'].map(n=>fetch('./rq12/'+n+'.csv').then(r=>{if(!r.ok)throw 0;return r.text()}).then(csv)))
.then(a=>{d={o:a[0],u:a[1],s:a[2]};draw();if(location.hash==='#boundaries')requestAnimationFrame(()=>sec.scrollIntoView())})
.catch(()=>{body.textContent='The result files could not be loaded.'});
})();

;(function () {
  var host = document.querySelector('#boundaries');
  if (!host) return;

  function el(tag, css, text) {
    var e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (text) e.textContent = text;
    return e;
  }
  function link(href, text) {
    var a = el('a', 'color:#0b57d0;text-decoration:underline;', text);
    a.href = href;
    return a;
  }

  var p = 'margin:0.8em 0;line-height:1.6;';
  var d = el('details', 'margin:1.5em 0;padding:0.8em 1.2em;background:#fff;border:1px solid #d9dde3;border-radius:8px;font-family:system-ui,-apple-system,"Segoe UI",Helvetica,Arial,sans-serif;font-size:1rem;color:#1f2328;');
  d.appendChild(el('summary', 'cursor:pointer;font-weight:600;line-height:1.5;', 'Do the same layers maximize agreement and retrieval?'));

  var box = el('div', 'margin-top:0.6em;');
  box.appendChild(el('p', p, 'On 512 EPIC test events, EAT-base and V-JEPA align most strongly at layers 5 and 9. Paired retrieval peaks at layers 11 and 11. Both choices were made on this test set, so the comparison is exploratory.'));

  var fig = el('figure', 'margin:1em 0;');
  var a = link('./rq12/layer_summary.pdf');
  var img = el('img', 'width:100%;height:auto;display:block;');
  img.src = './rq12/layer_summary.png';
  img.alt = 'Layer summary figure';
  a.appendChild(img);
  fig.appendChild(a);
  box.appendChild(fig);

  box.appendChild(el('p', p, 'FOSCTTM is the fraction of incorrect matches ranked ahead of the true match. Lower is better.'));
  box.appendChild(el('p', p, 'Across the same 512 events, switching from verb labels to multi-clause text reduces this error from 32.2% to 26.8% for V-JEPA × MPNet and from 43.6% to 41.3% for EAT-large × MPNet. Unique texts rise from 105 to 475, so this changes more than linguistic detail.'));

  var f = el('p', p);
  f.appendChild(link('./rq12/layer_summary.csv', 'layer_summary.csv'));
  f.appendChild(document.createTextNode(' · '));
  f.appendChild(link('./rq12/text_variants.csv', 'text_variants.csv'));
  box.appendChild(f);

  d.appendChild(box);
  host.appendChild(d);
})();

(() => {
  const host = document.getElementById('boundaries');
  if (!host) return;
  const E = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const A = (h, x) => { const a = E('a', '', x); a.href = h; return a; };
  const parse = t => { const [h, ...r] = t.trim().split(/\r?\n/).map(l => l.split(',')); return r.map(c => Object.fromEntries(h.map((k, i) => [k, c[i]]))); };
  const get = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.text(); }).then(parse);
  const num = (r, k, s = 1) => (r && r[k] !== undefined && r[k] !== '' && Number.isFinite(+r[k])) ? +r[k] * s : NaN;
  const pc = v => Number.isFinite(v) ? v.toFixed(1) + '%' : 'not available';
  const pp = v => Number.isFinite(v) ? (v >= 0 ? '+' : '') + v.toFixed(1) : 'n/a';
  const URLS = ['./rq12/rematch.csv', './rq12/holdout_rematch.csv', './rq12/rematch_quality.csv'];

  const css = E('style', '', `
#landmarks{scroll-margin-top:5.5rem;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;background:#fff;color:#1a1a1a;margin:2rem 0;padding:1rem 0;line-height:1.5}
#landmarks h2{font-size:1.35rem;margin:0 0 .5rem}
#landmarks a{color:#0b4fa8}
#landmarks .lm-ctl{display:flex;flex-wrap:wrap;gap:1rem;margin:1rem 0}
#landmarks .lm-ctl label{display:flex;flex-direction:column;font-size:.9rem;font-weight:600;gap:.25rem}
#landmarks select{font:inherit;padding:.3rem .5rem;border:1px solid #595959;border-radius:4px;background:#fff;color:#1a1a1a}
#landmarks .lm-grid{display:grid;grid-template-columns:1fr 1fr;gap:1rem}
@media (max-width:700px){#landmarks .lm-grid{grid-template-columns:1fr}}
#landmarks .lm-card{border:1px solid #c8c8c8;border-radius:6px;padding:.8rem;background:#fff}
#landmarks h3{font-size:1.05rem;margin:0 0 .5rem}
#landmarks .lm-row{display:grid;grid-template-columns:7.5rem 1fr 4.5rem;align-items:center;gap:.5rem;font-size:.9rem;margin:.3rem 0}
#landmarks .lm-track{position:relative;height:16px;background:#ececec;border-radius:3px}
#landmarks .lm-track::after{content:"";position:absolute;left:50%;top:-3px;bottom:-3px;width:2px;background:#1a1a1a}
#landmarks .lm-bar{height:100%;width:0;border-radius:3px;transition:width .7s ease}
#landmarks .lm-a{background:#1f5fbf}
#landmarks .lm-d{background:#b34700}
#landmarks .lm-r{background:#6b6b6b}
#landmarks .lm-val{text-align:right;font-variant-numeric:tabular-nums;font-weight:600}
#landmarks .lm-axis{display:flex;justify-content:space-between;font-size:.75rem;color:#4d4d4d;margin:0 4.5rem 0 8rem}
@media (max-width:520px){#landmarks .lm-axis{display:grid;grid-template-columns:1fr auto 1fr;align-items:start;font-size:.69rem;margin:0 3.8rem 0 6.4rem}
#landmarks .lm-axis span:nth-child(2){text-align:center;width:2.6rem}
#landmarks .lm-axis span:last-child{text-align:right}
#landmarks .lm-row{grid-template-columns:6rem 1fr 3.4rem;gap:.4rem}}
#landmarks .lm-small{font-size:.85rem;color:#333;margin:.5rem 0 0}
#landmarks figure{margin:1rem 0}
#landmarks img{max-width:100%;height:auto;border:1px solid #c8c8c8}
@media (prefers-reduced-motion:reduce){#landmarks .lm-bar{transition:none}}`);

  const sec = E('section'); sec.id = 'landmarks';
  sec.append(css, E('h2', '', 'Can the wrong event still be a useful reference?'));
  sec.append(
    E('p', '', 'In 64 EPIC recordings outside the pilot, EAT and V-JEPA paired two sounds with two videos correctly 78.8% of the time. Wrong references matched by length reached 77.7%, versus 50.4% for random costs. When the two test events differed in length by at most 5%, the scores were 58.5%, 49.3% and 50.4%.'),
    E('p', '', 'Within each draw, all three methods use the same 256 training examples and hold the audio references fixed. Each video is linked either to its correct audio (aligned) or to another participant\u2019s audio. That link comes from the minimum total absolute log-duration difference (matched by length) or from random costs. All methods score the same pairs from within a recording. Chance is 50%.'));

  const mk = (label, opts) => {
    const s = E('select'); opts.forEach(([v, t]) => s.append(new Option(t, v)));
    const l = E('label', '', label); l.append(s); return [l, s];
  };
  const [bl, bank] = mk('Test recordings', [['hold', 'Outside pilot'], ['pooled', 'Pooled']]);
  const [cl, cond] = mk('Test pair restriction', [['all', 'All eligible pairs'], ['dur05', '\u22645%'], ['dur01', '\u22641%'], ['dur05_class', '\u22645% same class']]);
  const ctl = E('div', 'lm-ctl'); ctl.append(bl, cl);
  const out = E('div'); out.setAttribute('aria-live', 'polite');
  const note = E('p', 'lm-small');
  const foot = E('p', 'lm-small', 'These exploratory comparisons reuse seven participants and a training bank. Each participant counts equally. The range shows variation across 20 groups of five draws. Nine groups used no known discrepant references and gave a similar pattern. See the extraction audit for coverage.');

  foot.append(' ', A('./rq12/boundaries.md', 'Protocol and audit'));
  const fig = E('details');
  fig.append(E('summary', '', 'Print-ready figures and source files'));
  [['event_geometry', 'Event geometry. Whiskers are leave-one-participant-out ranges.'],
   ['duration_pairs', 'Duration pairs. This figure uses the initial 5 draws on all recordings and does not show the 20 group results above.']].forEach(([n, c]) => {
    const f = E('figure'), a = A(`./rq12/${n}.pdf`); const i = E('img'); i.src = `./rq12/${n}.png`; i.alt = c; i.loading = 'lazy';
    a.append(i); f.append(a, E('figcaption', 'lm-small', c + ' '), E('p', 'lm-small'));
    f.lastChild.append(A(`./rq12/${n}.png`, 'PNG'), ' and ', A(`./rq12/${n}.pdf`, 'PDF'));
    fig.append(f);
  });
  const src = E('p', 'lm-small', 'Source data ');
  [...URLS, './rq12/participant.csv'].forEach((u, i) => { if (i) src.append(' and '); src.append(A(u, u.split('/').pop())); });
  fig.append(src);
  sec.append(ctl, out, note, foot, fig);
  host.append(sec);

  const intro = host.querySelector('p') || host.insertBefore(E('p'), host.firstChild);
  intro.append(' See also ', A('#landmarks', 'Can the wrong event still be a useful reference?'), '.');

  let D = null;
  const card = (rows, pair, title, sc) => {
    const L = v => rows.find(r => r.kind === 'level' && r.pair === pair && r.condition === cond.value && r.variant === v);
    const df = rows.find(r => r.kind === 'diff' && r.pair === pair && r.condition === cond.value && r.variant === 'aligned-duration');
    const c = E('div', 'lm-card'); c.append(E('h3', '', title));
    if (!L('aligned') && !df) { c.append(E('p', '', 'No data for this choice.')); return c; }
    [['aligned', 'Aligned', 'lm-a'], ['duration', 'Matched by length', 'lm-d'], ['random', 'Random', 'lm-r']].forEach(([v, t, k]) => {
      const m = num(L(v), 'mean', sc), row = E('div', 'lm-row'), tr = E('div', 'lm-track'), b = E('div', 'lm-bar ' + k);
      tr.append(b); tr.setAttribute('role', 'img'); tr.setAttribute('aria-label', `${t} ${pc(m)}`);
      row.append(E('span', '', t), tr, E('span', 'lm-val', pc(m)));
      requestAnimationFrame(() => requestAnimationFrame(() => { b.style.width = Number.isFinite(m) ? Math.max(0, Math.min(100, m)) + '%' : '0'; }));
      c.append(row);
    });
    const ax = E('div', 'lm-axis'); ['0%', '50% chance', '100%'].forEach(x => ax.append(E('span', '', x))); c.append(ax);
    const a = L('aligned');
    c.append(E('p', 'lm-small', `Aligned minus matched by length ${pp(num(df, 'mean', sc))} points, with a 5th to 95th percentile range of ${pp(num(df, 'p05', sc))} to ${pp(num(df, 'p95', sc))}.`),
      E('p', 'lm-small', `${a ? Number(a.n_pairs).toLocaleString('en-US') : 'n/a'} pairs, ${a ? a.n_recordings : 'n/a'} recordings, ${a ? a.n_participants : 'n/a'} participants.`));
    return c;
  };
  const render = () => {
    const rows = bank.value === 'pooled' ? D[0] : D[1];
    // ponytail: assumes means are fractions unless any level mean exceeds 1.5, then percent
    const sc = rows.some(r => r.kind === 'level' && +r.mean > 1.5) ? 1 : 100;
    const g = E('div', 'lm-grid');
    g.append(card(rows, 'eat~vjepa', 'EAT vs V-JEPA', sc), card(rows, 'clap~vjepa', 'CLAP vs V-JEPA', sc));
    out.replaceChildren(g);
    const q = ['duration', 'random'].map(v => D[2].find(r => r.variant === v));
    const fr = q.map(r => { const f = num(r, 'frac_le_1.05'); return Number.isFinite(f) ? (f > 1 ? f : f * 100) : NaN; });
    const same = q.map(r => num(r, 'n_same_person'));
    const ok = same.every(n => n === 0);
    note.textContent = `Training rematch fraction within 5% is ${pc(fr[0])} for matched by length and ${pc(fr[1])} for random. ` +
      (ok ? 'Verified zero same-person training matches in both controls.' : 'Check needed because same-person training matches were not confirmed as zero in both controls.');
  };
  [bank, cond].forEach(s => s.addEventListener('change', () => D && render()));
  out.textContent = 'Loading data\u2026';
  Promise.all(URLS.map(get)).then(d => { D = d; render(); if (location.hash === '#landmarks') sec.scrollIntoView(); })
    .catch(e => { out.textContent = `Data could not be loaded (${e.message}). The source links below may still work.`; });
})();
