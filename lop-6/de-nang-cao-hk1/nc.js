/* Đề HK1 nâng cao Khối 6 (tạo từ tt.js của Đề thi thử HK1 bằng build.py): 1 đề, làm xong câu nào hiện đáp án + giải thích câu đó, không giới hạn thời gian.
   - Từng unit lưu bài riêng trên máy, nộp riêng (điểm gửi về Google Sheet).
   - Đang làm: toàn màn hình, đếm số lần thoát, ẩn nút tải Word. */
(function(){
const SHEET_URL="https://script.google.com/macros/s/AKfycbyZBexnoZ-kT_YjZiG0OZ9-74SyB_RgHx3_Kf12a25uA_3xFv9bqDxPEyUbmDuvrASG5Q/exec";
const $=id=>document.getElementById(id), L="ABCDEFGH", KEY="nc-lop6-hk1";
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const und=s=>esc(s).replace(/\^\^(.+?)\^\^/g,"<u>$1</u>");
const fresh=()=>({a:{},c:{},o:{},g:{},start:null,done:false,sent:false,exits:0,log:[]});
let S={}, cur=1, student=null, warned=false, armed=0;
try{S=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
try{student=JSON.parse(localStorage.getItem("student"))}catch(e){}
DC.forEach(u=>S[u.n]=Object.assign(fresh(),S[u.n]));
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const h=(location.hash.match(/^#de-(\d)$/)||[])[1]; if(h) cur=+h; else if(S.cur) cur=S.cur;
const st=()=>S[cur], unit=()=>DC.find(u=>u.n===cur);

/* So đáp án: bỏ qua hoa/thường, dấu câu, viết tắt */
function norm(s){return String(s||"").toLowerCase().replace(/[’‘`´]/g,"'").replace(/(\d)\s*([ap])\.?\s?m\b\.?/g,"$1 $2m")
  .replace(/can't\b/g,"cannot").replace(/won't\b/g,"will not").replace(/n't\b/g," not").replace(/'m\b/g," am").replace(/'re\b/g," are").replace(/\b(what|it|there|he|she|that)'s\b/g,"$1 is")
  .replace(/[.!?,;:"“”]+/g," ").replace(/\s+/g," ").trim()}

/* Danh sách câu của từng unit, mỗi câu có khoá riêng */
const Q={};
DC.forEach(u=>{u.th.forEach(t=>t.qs.forEach((q,i)=>reg(q,"t"+t.t+"-"+i,u.n,true)));u.ex.forEach(x=>x.qs.forEach((q,i)=>{reg(q,"p"+u.n+"b"+x.n+"-"+i,u.n,false);q.no=q.gn?String(q.gn):x.n+"."+(i+1);q.marked=x.marked;q.idx=i;q.listen=x.listen}))});
function reg(q,k,u,tr){q.k=k;q.u=u;q.tr=tr;q.pts=q.pts||0;q.n=(q.t==="g"||q.t==="p")?q.a.length:1;Q[k]=q}
function ok(q,i,a){a=a||{};
  if(q.t==="g") return q.a[i].some(x=>norm(x)===norm(a[i]));
  if(q.t==="p") return a[i]===q.a[i];
  if(q.t==="m") return a[0]===q.a;
  if(q.t==="e") return a[0]===q.bad&&q.a.some(x=>norm(x)===norm(a[1]));
  if(q.t==="w"){const pre=q.pre&&!q.pre.startsWith("(")?norm(q.pre)+" ":"",v=norm(a[0]);return !!v&&q.a.some(x=>v===norm(x)||v===norm(pre+norm(x)))}
  return false}
const filled=(q,i,a)=>{a=a||{};if(q.t==="e")return a[0]!=null&&!!String(a[1]||"").trim();return a[i]!=null&&String(a[i]).trim()!==""};
const shown=(q,i)=>S[q.u].done||!!(S[q.u].c[q.k]||{})[i];

/* ---------- Vẽ ---------- */
function gapHTML(q,i){const v=(S[q.u].a[q.k]||{})[i]||"",sh=shown(q,i),r=sh&&ok(q,i,S[q.u].a[q.k]);
  if(q.o&&q.per) return `<span class="mgap${sh?(r?" ok":" no"):""}">${v?esc(v):"&nbsp;"}</span>${sh&&!r?`<span class="fix">${esc(q.a[i][0])}</span>`:""}`;
  const small=q.a[i].every(x=>x.length<6);
  return `<input class="gap${small?" s":""}${sh?(r?" ok":" no"):""}" data-k="${q.k}" data-i="${i}" value="${esc(v)}" ${sh?"disabled":""} aria-label="Ô trống ${i+1}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">${sh&&!r?`<span class="fix">${esc(q.a[i][0])}</span>`:""}`}
function body(q){const a=S[q.u].a[q.k]||{},all=shown(q,0),dis=all?"disabled":"";
  const no=`<b class="no">${q.gn?"Câu "+q.gn:(+q.k.split("-")[1])+1}.</b> `;
  const btn=`<span class="need" role="status"></span>`;
  if(q.t==="g"){let i=0;const put=s=>(q.per?s:und(s)).replace(/___/g,()=>(q.per?`<small>(${q.gn+i})</small>`:"")+gapHTML(q,i++));
    if(q.per){const left=[...Array(q.n).keys()].some(j=>!shown(q,j));if(q.o){const sa=S[q.u].a[q.k]||{};return `<div class="pass">${q.q.map(p=>`<p>${put(p)}</p>`).join("")}</div><div class="mcrows">${q.o.map((os,i)=>{const sh=shown(q,i);return `<div class="mcrow"><b class="mcn">(${q.gn+i})</b><div class="opts four">${os.map((o,j)=>`<button class="opt${sh?(o===q.a[i][0]?" correct":o===sa[i]?" wrong":""):""}" data-mc="${q.k}" data-i="${i}" data-v="${esc(o)}" ${sh?"disabled":""}><b>${L[j]}.</b> ${esc(o)}</button>`).join("")}</div></div>`}).join("")}</div>`}
      return `<div class="pass">${q.q.map(p=>`<p>${put(p)}</p>`).join("")}</div>${left?`<div class="in-row">${btn}</div>`:""}`}
    return `<div class="q-head">${no}${put(q.q)}</div>${all?"":`<div class="in-row">${btn}</div>`}`}
  if(q.t==="p"){let i=0;return `<div class="q-head">${no}${esc(q.q).replace(/\(([^)]*\/[^)]*)\)/g,(m,g)=>{const j=i++;return g.split(" / ").map(o=>`<button class="ch${all?(o===q.a[j]?" ok":o===a[j]?" no":""):o===a[j]?" pick":""}" data-p="${q.k}" data-i="${j}" data-v="${o}" ${dis}>${o}</button>`).join(" ")})}</div>`}
  if(q.t==="m"){return `${q.q?`<div class="q-head">${no}${und(q.q).replace(/___/g,"______")}</div>`:`<div class="q-head">${no}</div>`}<div class="opts ${q.listen?"lis":q.o.every(o=>o.length<18)&&q.o.length>2?"four":q.o.some(o=>o.length>30)?"one":""}">${q.o.map((o,j)=>`<button class="opt${all?(j===q.a?" correct":j===a[0]?" wrong":""):""}" data-m="${q.k}" data-v="${j}" ${dis}>${q.o.length>2&&!q.listen?`<b>${L[j]}.</b> `:""}${und(o)}</button>`).join("")}</div>`}
  if(q.t==="e"){const seg=q.marked?q.q.split(/\^\^/).map((s,j)=>j%2?[s,1]:[s,0]):q.q.split(/(\^\^.+?\^\^|\s+)/).filter(Boolean).map(s=>/^\s+$/.test(s)?[s,0]:[s.replace(/\^\^/g,""),1]);
    return `<div class="q-head ${q.marked?"mark":""}">${no}${seg.map(([s,b])=>{if(!b)return esc(s);const v=/\.m\.$/.test(s)?s:s.replace(/[.?!]$/,"");return `<button class="wd${all?(v===q.bad?(a[0]===q.bad?" ok":" no"):""):v===a[0]?" pick":""}" data-e="${q.k}" data-v="${esc(v)}" ${dis}>${esc(v)}</button>${esc(s.slice(v.length))}`}).join("")}</div>
    <div class="in-row"><span>Sửa thành:</span><input class="gap${all?(ok(q,0,a)?" ok":" no"):""}" data-k="${q.k}" data-i="1" value="${esc(a[1]||"")}" ${dis} aria-label="Từ đúng" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">${all?"":btn}</div>`}
  if(q.t==="w"){const used=S[q.u].a[q.k+"~"]||[];
    return `${q.q?`<div class="q-head">${no}${und(q.q)}</div>`:`<div class="q-head">${no}${all?"":"Bấm từng cụm theo đúng thứ tự, hoặc tự gõ."}</div>`}${q.chips&&!all?`<div class="chips">${q.chips.map((c,j)=>`<button class="chip${used.includes(j)?" used":""}" data-c="${q.k}" data-j="${j}">${esc(c)}</button>`).join("")}${a[0]?`<button class="later" style="margin:0" data-clr="${q.k}">Xoá, xếp lại</button>`:""}</div>`:""}
    <div class="in-row"><span class="prefix">→ ${esc(q.pre)}</span><input class="line-in" data-k="${q.k}" data-i="0" value="${esc(a[0]||"")}" ${dis} aria-label="Câu trả lời" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">${all?"":btn}</div>`}
  const v=a[0]||"";return `<div class="cols"><div><b>Câu hỏi gợi ý</b><ul>${q.hint.map(x=>`<li>${x}</li>`).join("")}</ul></div><div><b>Tự soát trước khi nộp</b><ul>${q.chk.map(x=>`<li>${x}</li>`).join("")}</ul></div></div><textarea data-k="${q.k}" data-i="0" ${S[q.u].done?"disabled":""} aria-label="Bài viết">${esc(v)}</textarea><div class="wc">${wc(v)} từ (yêu cầu 80–100 từ)</div>`}
const wc=s=>(String(s||"").match(/[A-Za-zÀ-ỹ0-9'’-]+/g)||[]).length;
function ansText(q){if(q.t==="g")return q.a.map(x=>x[0]).join(" … ");if(q.t==="p")return q.a.join(" … ");if(q.t==="m")return (q.o.length>2?L[q.a]+". ":"")+q.o[q.a];if(q.t==="e")return `${q.bad} → ${q.a[0]}`;
  let s=(q.pre&&!q.pre.startsWith("(")?q.pre+" ":"")+q.a[0];if(!/[.?!]$/.test(s))s+=/^(Where|When|What|How)/.test(s)?"?":".";return s}
function qHTML(q){const a=S[q.u].a[q.k];let cls="q",fb="";
  if(q.t==="x"){if(S[q.u].done)fb=`<div class="fb wait"><b>✍️ Bài viết cô sẽ chấm sau.</b><div class="ex"><b>Bài mẫu:</b> ${esc(q.ex)}</div></div>`}
  else if(q.per){const d=[...Array(q.n).keys()].filter(i=>shown(q,i));if(d.length)fb=`<div class="fb"><b>Đúng ${d.filter(i=>ok(q,i,a)).length}/${d.length} chỗ đã kiểm tra</b><ul class="ex">${d.map(i=>`<li value="${q.gn+i}">(${q.gn+i}) ${ok(q,i,a)?"✓":"✗"} <b>${esc(q.a[i][0])}</b>: ${q.ex[i]}</li>`).join("")}</ul></div>`}
  else if(shown(q,0)){const r=[...Array(q.n).keys()].every(i=>ok(q,i,a)),em=![...Array(q.n).keys()].some(i=>filled(q,i,a));cls+=r?" q-ok":" q-bad";
    fb=`<div class="fb ${r?"ok":"bad"}"><b>${r?"✓ Đúng rồi!":`✗ ${em?"Em chưa làm câu này":"Chưa đúng"}. Đáp án: ${esc(ansText(q))}`}</b><div class="ex">💡 ${q.ex}</div>${q.say?`<button class="say" data-say="${q.k}">🔊 Nghe đọc 4 từ</button>`:""}</div>`}
  return `<div class="${cls}" id="q-${q.k}">${body(q)}${fb}</div>`}
/* ---------- Game từ vựng: Anh → Việt, 4 lựa chọn; đang chơi thì ẩn bảng từ, chơi xong mới hiện bài tập ---------- */
let G=null;
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function gNew(){const x=unit().ex.find(e=>e.n===G.n),w=x.voc[G.ord[G.i]],others=shuf([...new Set(x.voc.map(v=>v[1]).filter(v=>v!==w[1]))]).slice(0,3);G.opts=shuf([w[1],...others]);G.ans=w[1];G.word=w[0];G.pick=null}
function gameHTML(x,run){const done=S[cur].g[x.n];
  if(!run) return done?`<div class="game gdone">🎮 Game từ vựng: em đúng <b>${done}</b> từ. <button class="pill" data-gstart="${x.n}">Chơi lại</button></div>`
    :`<div class="game"><div class="gt">🎮 Trò chơi từ vựng</div><div>Học xong bảng từ ở trên rồi bấm <b>Chơi</b>. Trong lúc chơi, bảng từ sẽ được ẩn đi. Mỗi câu có 1 từ tiếng Anh, em chọn nghĩa tiếng Việt đúng trong 4 đáp án (${x.voc.length} từ). Chơi xong thì làm bài tập ngay bên dưới.</div><button class="big" data-gstart="${x.n}" style="background:var(--c);margin-top:12px">🎮 Chơi</button></div>`;
  const N=G.ord.length;return `<div class="game run"><div class="gbar"><span>Câu ${G.i+1}/${N}</span><span>Đúng: <b>${G.r}</b></span></div><div class="gbarline"><i style="width:${G.i/N*100}%"></i></div>
   <div class="gword">${esc(G.word)}</div><div class="gq">nghĩa là gì?</div>
   <div class="gopts">${G.opts.map((o,j)=>`<button class="opt${G.pick!=null?(o===G.ans?" correct":j===G.pick?" wrong":""):""}" data-gopt="${j}" ${G.pick!=null?"disabled":""}>${esc(o)}</button>`).join("")}</div>
   ${G.pick!=null?`<div class="gfb ${G.opts[G.pick]===G.ans?"ok":"no"}">${G.opts[G.pick]===G.ans?"✓ Đúng rồi!":`✗ Chưa đúng: <b>${esc(G.word)}</b> = <b>${esc(G.ans)}</b>`}</div>`:""}</div>`}
function gStart(n){const x=unit().ex.find(e=>e.n===n);G={u:cur,n,ord:shuf([...x.voc.keys()]),i:0,r:0};gNew();render();$("bai-"+n).scrollIntoView({block:"start"})}
function gPick(j){if(!G||G.pick!=null)return;G.pick=j;if(G.opts[j]===G.ans)G.r++;render();
  setTimeout(()=>{if(!G)return;G.i++;if(G.i>=G.ord.length){const n=G.n;S[cur].g[n]=G.r+"/"+G.ord.length;save();G=null;render();$("bai-"+n).scrollIntoView({block:"start"});return}gNew();render()},G.opts[j]===G.ans?900:1800)}
function passage(x){let s=x.passage;x.qs.forEach((q,i)=>{const v=(S[cur].a[q.k]||{})[0];s=s.replace(`{${i}}`,`<small>(${q.gn+i})</small> ${shown(q,0)?`<span class="fix">${esc(q.o[q.a])}</span>`:"______"}`)});return s}
function render(){const u=unit(),s=st();document.documentElement.style.setProperty("--c",u.c);document.documentElement.style.setProperty("--tint",u.tint);
  $("tabs").innerHTML=DC.map(t=>{const sc=score(t.n);return `<button class="tab" role="tab" id="tab-${t.n}" aria-controls="main" data-tab="${t.n}" aria-selected="${t.n===cur}" style="--c:${t.c}">${t.icon} ${t.name}${S[t.n].done?`<small>✓ ${sc.r}/${sc.n}</small>`:sc.d?`<small>${sc.d}/${sc.n}</small>`:""}</button>`}).join("");
  $("main").innerHTML=`<div class="dc"><div class="uhead"><span class="ic">${u.icon}</span><div style="flex:1;min-width:220px"><h1>${u.name}</h1><div class="sub">${esc(u.sub)}</div></div></div>
  <div class="flash">📝 Không giới hạn thời gian. Làm xong câu nào sẽ thấy ngay đáp án và giải thích câu đó. Làm hết thì bấm <b>Nộp bài</b> ở cuối trang.</div>
  <div id="result" class="result ${s.done?"":"hidden"}"></div>
  ${u.ex.map(x=>{const ph=x.part?`<h2 class="part">${esc(x.part)}</h2>`:"";const gm=x.voc&&!s.done,run=gm&&G&&G.u===cur&&G.n===x.n,open=true;return `${ph}<div class="ext" id="bai-${x.n}">Bài ${x.n}. ${esc(x.title)}${x.hint?`<small>${esc(x.hint)}</small>`:""}</div>
   ${run||!x.th?"":`<details class="th" open><summary>💡 Lý thuyết dễ nhớ</summary><div class="thb">${x.th}</div></details>`}
   ${gm?gameHTML(x,run):""}
   ${open?`
   ${x.audio?`<div class="audio">🎧 <b>Bài nghe</b> (nghe 2 lần)<br><audio controls preload="none" src="${x.audio}"></audio></div>`:""}
   ${x.pics?`<div class="pics">${x.pics.map(p=>`<div><span>${p[0]}</span><b>${p[1]}</b>${p[2]}</div>`).join("")}</div>`:""}
   ${x.read?`<div class="q pass reading">${x.read.map(p=>`<p>${p}</p>`).join("")}</div>`:""}
   ${x.box?`<div class="wbox">${x.box.map(w=>`<button class="chip" data-box="${x.qs[0].k}" data-v="${w}">${w}</button>`).join("")}</div>`:""}
   <div class="${x.grid||x.listen?"grid":""}">${x.qs.map(qHTML).join("")}</div>`:""}`}).join("")}
  <div id="warn" class="warnbox hidden" role="alert"></div>
  <div class="submitbar">${s.done?"":`<button class="big" id="submitBtn" style="background:${u.c}">📤 Nộp bài</button>`}<button class="pill" id="resetBtn">Làm lại đề này</button></div></div>`;
  if(s.done) showScore();sync()}
function redraw(q){const el=$("q-"+q.k);if(el)el.outerHTML=qHTML(q);const x=unit().ex.find(x=>x.passage&&x.qs.includes(q));if(x)$("pass-"+x.n).innerHTML=passage(x);tabCount()}
function tabCount(){const t=$("tab-"+cur),sc=score(cur);let s=t.querySelector("small");if(!s){s=document.createElement("small");t.append(s)}s.textContent=(st().done?"✓ "+sc.r:sc.d)+"/"+sc.n}
/* Điểm: chỉ tính phần Bài tập, mỗi chỗ trống / mỗi câu 1 điểm */
function score(n){let r=0,N=0,d=0,w=[],p=0;Object.values(Q).forEach(q=>{if(q.u!==n||q.tr||q.t==="x")return;for(let i=0;i<q.n;i++){N++;if((S[n].c[q.k]||{})[i])d++;if(shown(q,i)&&ok(q,i,S[n].a[q.k])){r++;p+=q.pts}else w.push(q.gn+i)}});return{r,n:N,d,w,p:Math.round(p*100)/100}}
function showScore(){const c=score(cur),b=$("result");b.innerHTML=`<div class="score">${String(c.p).replace(".",",")} / 9 điểm</div><div>Bài viết (1 điểm) cô Châu chấm sau.</div><div>Em đúng ${c.r} / ${c.n} câu. ${c.w.length?`Các câu cần xem lại: ${c.w.join(", ")}.`:"Đúng hết rồi, giỏi quá!"} Đáp án và giải thích ở ngay dưới từng câu.</div><div>Số lần thoát khỏi bài: <b class="${st().exits?"exits":""}">${st().exits}</b></div>`;b.classList.remove("hidden")}

/* ---------- Làm bài ---------- */
function ready(){if(st().done)return false;if(st().start)return true;if(student&&fsEl()){st().start=Date.now();save();sync();return true}ask();return false}
function set(k,i,v){const a=st().a;(a[k]=a[k]||{})[i]=v;save()}
function check(k){const q=Q[k],a=st().a[k],need=$("q-"+k).querySelector(".need")||{};
  const idx=[...Array(q.n).keys()],miss=idx.filter(i=>!filled(q,i,a));
  if(q.per?miss.length===q.n||idx.every(i=>shown(q,i)||!filled(q,i,a)):miss.length){need.textContent=q.t==="e"?(a&&a[0]!=null?"Em gõ từ đúng vào ô nhé.":"Em bấm vào từ sai trong câu trước nhé."):"Em điền vào chỗ trống trước nhé.";return}
  const c=st().c[k]=st().c[k]||{};idx.forEach(i=>{if(!q.per||filled(q,i,a))c[i]=true});save();redraw(q);if(q.say)say(k)}
/* Câu phát âm: hiện đáp án xong tự đọc 4 từ (mỗi từ cách 1 giây, đọc 2 lượt) */
const player=new Audio();
function say(k){const q=Q[k];document.querySelectorAll(".say.on").forEach(b=>b.classList.remove("on"));player.pause();player.src=q.say;player.currentTime=0;player.play().catch(()=>{});const b=document.querySelector(`[data-say="${k}"]`);if(b)b.classList.add("on")}
player.addEventListener("ended",()=>document.querySelectorAll(".say.on").forEach(b=>b.classList.remove("on")));
document.addEventListener("click",e=>{const t=e.target,b=s=>t.closest(s);let x;
  if(x=b("[data-tab]")){go(+x.dataset.tab);return}
  if(b("[data-jump]")){e.preventDefault();$("bai-tap").scrollIntoView({behavior:"smooth"});return}
  if(x=b("[data-say]")){say(x.dataset.say);return}
  if(x=b("[data-gstart]")){if(ready())gStart(+x.dataset.gstart);return}
  if(x=b("[data-gopt]")){gPick(+x.dataset.gopt);return}
  if(x=b("[data-go]")){if(ready())check(x.dataset.go);return}
  if(x=b("[data-p]")){if(!ready())return;const q=Q[x.dataset.p];set(q.k,x.dataset.i,x.dataset.v);if([...Array(q.n).keys()].every(i=>filled(q,i,st().a[q.k])))check(q.k);else redraw(q);return}
  if(x=b("[data-mc]")){if(!ready())return;const q=Q[x.dataset.mc],i=x.dataset.i;set(q.k,i,x.dataset.v);const c=st().c[q.k]=st().c[q.k]||{};c[i]=true;save();redraw(q);return}
  if(x=b("[data-m]")){if(!ready())return;set(x.dataset.m,0,+x.dataset.v);check(x.dataset.m);return}
  if(x=b("[data-e]")){if(!ready())return;set(x.dataset.e,0,x.dataset.v);redraw(Q[x.dataset.e]);const f=$("q-"+x.dataset.e).querySelector("input");f.focus({preventScroll:true});return}
  if(x=b("[data-c]")){if(!ready())return;const k=x.dataset.c,j=+x.dataset.j,us=st().a[k+"~"]=st().a[k+"~"]||[];if(us.includes(j))return;us.push(j);set(k,0,(((st().a[k]||{})[0]||"")+" "+Q[k].chips[j]).trim());redraw(Q[k]);return}
  if(x=b("[data-clr]")){delete st().a[x.dataset.clr+"~"];set(x.dataset.clr,0,"");redraw(Q[x.dataset.clr]);return}
  if(x=b("[data-box]")){if(!ready())return;const f=[...$("q-"+x.dataset.box).querySelectorAll("input:not(:disabled)")];const i=(last&&f.includes(last)&&!last.value)?last:f.find(y=>!y.value);if(i){i.value=x.dataset.v;set(x.dataset.box,i.dataset.i,i.value)}return}
  if(b("#submitBtn")){submit();return}
  if(b("#resetBtn")){if(Date.now()-armed>4000){armed=Date.now();b("#resetBtn").textContent="Bấm lần nữa để xoá bài làm";return}S[cur]=fresh();armed=0;warned=false;save();render();scrollTo(0,0)}});
let last=null,downQ=null;
/* Không còn nút Kiểm tra: gõ xong, rời sang câu khác là tự chấm câu đó */
let pend=null;
document.addEventListener("pointerdown",e=>{downQ=e.target.closest&&e.target.closest(".q");if(pend&&downQ!==$("q-"+pend)){const k=pend;pend=null;auto(k)}},true);
function auto(k){const q=Q[k];if(!q||!st().start||st().done)return;const a=st().a[k],idx=[...Array(q.n).keys()];
  if(q.per?idx.some(i=>!shown(q,i)&&filled(q,i,a)):(!shown(q,0)&&idx.every(i=>filled(q,i,a))))check(k)}
document.addEventListener("focusout",e=>{const f=e.target;if(!f.dataset||!f.dataset.k||f.tagName!=="INPUT")return;const qel=f.closest(".q"),k=f.dataset.k;
  setTimeout(()=>{if(qel&&(qel.contains(document.activeElement)||(downQ&&downQ===qel&&document.activeElement===document.body))){pend=k;return}pend=null;auto(k)},120)});
document.addEventListener("focusin",e=>{if(e.target.matches("input.gap"))last=e.target});
document.addEventListener("input",e=>{const f=e.target;if(!f.dataset||!f.dataset.k)return;if(!ready()){f.value=(st().a[f.dataset.k]||{})[f.dataset.i]||"";f.blur();return}
  set(f.dataset.k,f.dataset.i,f.value);if(f.dataset.i==="0"&&!f.value&&st().a[f.dataset.k+"~"]){delete st().a[f.dataset.k+"~"];save();$("q-"+f.dataset.k).querySelectorAll(".chip").forEach(c=>c.classList.remove("used"))}
  if(f.tagName==="TEXTAREA")f.nextElementSibling.textContent=`${wc(f.value)} từ (yêu cầu 80–100 từ)`});
document.addEventListener("keydown",e=>{const f=e.target;if(e.key!=="Enter"||f.tagName!=="INPUT"||!f.dataset.k)return;e.preventDefault();if(!ready())return;const q=Q[f.dataset.k];
  const all=[...$("q-"+q.k).querySelectorAll("input:not(:disabled)")],nx=all.find(y=>!y.value);if(nx&&nx!==f){nx.focus();return}check(q.k)});
function go(n){if(n===cur)return;G=null;cur=S.cur=n;warned=false;save();history.replaceState(null,"","#de-"+n);render();sync();scrollTo(0,0);$("tab-"+n).scrollIntoView({block:"nearest",inline:"center"});$("tab-"+n).focus({preventScroll:true})}
function submit(){if(!ready())return;const c=score(cur),left=c.n-c.d;
  if(left&&!warned){warned=true;const w=$("warn");w.classList.remove("hidden");w.textContent=`Em còn ${left} chỗ chưa làm. Làm tiếp nhé, hoặc bấm "Nộp bài" lần nữa để nộp luôn.`;return}
  const done=score(cur).d;st().done=true;save();render();send(done);$("result").scrollIntoView({behavior:"smooth",block:"center"})}
function send(done){const s=st();if(s.sent)return;const c=score(cur);s.sent=true;save();
  const es=Object.values(Q).filter(q=>q.u===cur&&q.t==="x").map(q=>(s.a[q.k]||{})[0]||"(bỏ trống)").join("\n");
  fetch(SHEET_URL,{method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({name:student?student.name:"(chưa nhập tên)",grade:"6",part:"Đề HK1 nâng cao · "+String(c.p).replace(".",",")+"/9 điểm (chưa tính bài viết)",score:c.r,total:c.n,done,wrong:c.w.join(", "),writing:es,exits:s.exits,exitLog:s.log.join("; ")})}).catch(()=>{})}

/* ---------- Tên, toàn màn hình, đếm lần thoát ---------- */
const root=document.documentElement,fsEl=()=>document.fullscreenElement||document.webkitFullscreenElement,canFs=!!(root.requestFullscreen||root.webkitRequestFullscreen);
function enter(){try{const r=(root.requestFullscreen||root.webkitRequestFullscreen).call(root);if(r&&r.catch)r.catch(()=>{})}catch(e){}}
const active=()=>st().start&&!st().done;
function sync(){$("who").textContent=student?"👤 "+student.name:"👤 Nhập tên";document.querySelectorAll(".dl-word").forEach(a=>a.classList.toggle("hidden",!!active()));$("stop").classList.toggle("hidden",!active())}
function ask(){$("nameIn").value=student?student.name:"";$("nameErr").textContent=st().exits?`Em đã thoát khỏi bài ${st().exits} lần.`:"";$("nameGo").textContent=st().start?"Tiếp tục làm bài →":"Bắt đầu làm bài →";$("later").classList.toggle("hidden",!!active());$("modal").classList.remove("hidden");$("nameIn").focus()}
$("who").onclick=ask;$("later").onclick=()=>$("modal").classList.add("hidden");
$("nameGo").onclick=()=>{const n=$("nameIn").value.trim().replace(/\s+/g," ");if(n.length<2){$("nameErr").textContent="Em nhập họ và tên nhé.";return}
  student={name:n,grade:(student&&student.grade)||"6"};try{localStorage.setItem("student",JSON.stringify(student))}catch(e){}
  $("modal").classList.add("hidden");if(!st().start&&!st().done)st().start=Date.now();save();sync();if(!st().done&&canFs)enter()};
$("nameIn").addEventListener("keydown",e=>{if(e.key==="Enter")$("nameGo").click()});
let lx=0;
function out(why){if(!active())return;const n=Date.now();if(n-lx<1500)return;lx=n;const s=st(),t=new Date();s.lastExit=n;s.exits++;s.log.push(String(t.getHours()).padStart(2,"0")+":"+String(t.getMinutes()).padStart(2,"0")+" "+why);save();
  $("exitMsg").innerHTML=`Đây là lần thoát thứ <b class="exits">${s.exits}</b>.`;$("exitBox").classList.remove("hidden")}
/* Kết thúc bài làm: nộp luôn phần đang làm (câu chưa làm tính sai), thoát toàn màn hình, hết theo dõi thoát */
let stopArm=null;
function stopNow(fromExit){const s=st();if(!s.start||s.done)return;
  if(!fromExit&&!stopArm){const b=$("stop");b.textContent="Bấm lần nữa để kết thúc";stopArm=setTimeout(()=>{stopArm=null;b.textContent="⏹ Kết thúc bài làm"},3000);return}
  clearTimeout(stopArm);stopArm=null;$("stop").textContent="⏹ Kết thúc bài làm";
  const t=new Date();if(fromExit&&s.exits>0){s.exits--;s.log.pop()}s.log.push(String(t.getHours()).padStart(2,"0")+":"+String(t.getMinutes()).padStart(2,"0")+" bấm Kết thúc bài làm");
  $("exitBox").classList.add("hidden");s.done=true;save();
  if(fsEl())try{(document.exitFullscreen||document.webkitExitFullscreen).call(document)}catch(e){}
  render();send(score(cur).d);sync();const r=$("result");if(r)r.scrollIntoView({behavior:"smooth",block:"center"})}
$("stop").onclick=()=>stopNow(false);$("stopX").onclick=()=>stopNow(true);
$("backFs").onclick=()=>{$("exitBox").classList.add("hidden");if(canFs)enter()};
["fullscreenchange","webkitfullscreenchange"].forEach(v=>document.addEventListener(v,()=>{if(!fsEl())out("thoát toàn màn hình")}));
document.addEventListener("visibilitychange",()=>{if(document.hidden)out("chuyển tab/ứng dụng")});
/* ---------- Tải Word có mật khẩu (file mã hoá AES-GCM, khoá từ mật khẩu) ---------- */
const docName=()=>"De-nang-cao-HK1-Tieng-Anh-6.docx";
$("dlBtn").onclick=()=>{$("pwIn").value="";$("pwErr").textContent="";$("pwBox").classList.remove("hidden");$("pwIn").focus()};
$("pwNo").onclick=()=>$("pwBox").classList.add("hidden");
$("pwIn").addEventListener("keydown",e=>{if(e.key==="Enter")$("pwGo").click()});
$("pwGo").onclick=async()=>{const pw=$("pwIn").value;if(!pw){$("pwErr").textContent="Em nhập mật khẩu nhé.";return}
  $("pwGo").disabled=true;$("pwErr").textContent="Đang mở file…";
  try{const buf=new Uint8Array(await (await fetch(docName()+".enc")).arrayBuffer()),C=crypto.subtle;
    const base=await C.importKey("raw",new TextEncoder().encode(pw),"PBKDF2",false,["deriveKey"]);
    const key=await C.deriveKey({name:"PBKDF2",salt:buf.slice(0,16),iterations:200000,hash:"SHA-256"},base,{name:"AES-GCM",length:256},false,["decrypt"]);
    let out;try{out=await C.decrypt({name:"AES-GCM",iv:buf.slice(16,28)},key,buf.slice(28))}catch(e){$("pwErr").textContent="Sai mật khẩu rồi, em hỏi lại cô Châu nhé.";return}
    const u=URL.createObjectURL(new Blob([out],{type:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"})),l=document.createElement("a");
    l.href=u;l.download=docName();document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);$("pwBox").classList.add("hidden")}
  catch(e){$("pwErr").textContent="Không tải được file, em thử lại nhé."}finally{$("pwGo").disabled=false}};
render();
if(active()){if(!(st().lastExit&&Date.now()-st().lastExit<10000)){out("tải lại / mở lại trang");$("exitBox").classList.add("hidden")}ask()}
})();
