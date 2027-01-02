/* Bộ chấm dùng chung cho Kho đề thi các khối (Khối 7 cũng nạp file này; khối lấy từ EXAM.grade, mặc định 8). Mỗi trang đề khai báo biến EXAM rồi nạp file này.
   Làm xong câu nào hiện đáp án + giải thích câu đó, và câu đó khóa lại.
   Loại câu: mcq (A–D), tf (True/False), text (điền/viết lại câu, chấm theo acc; có near thì sai 1 chữ cái vẫn được near điểm),
   fix (bấm vào từ gạch chân bị sai rồi viết từ đúng, mỗi bước nửa số điểm), essay (cô chấm tay, hiện bài mẫu).
   Phần có inline:true thì các câu text được viết thẳng vào chỗ trống ${G(n)} trong passage, giải thích hiện ngay dưới đoạn văn.
   Toàn màn hình (giống đề Khối 6): bấm "Bắt đầu làm bài" là vào toàn màn hình. Mỗi lần thoát, chuyển tab/ứng dụng hoặc
   tải lại trang khi chưa nộp đều được đếm và gửi về Sheet. Nút tải đề Word ẩn trong lúc làm bài. Hộp cảnh báo do file này tự chèn.
   EXAM.auto:true → bỏ nút Kiểm tra: viết xong, chuyển sang câu khác (hoặc Enter) là hiện đáp án.
   EXAM.docEnc:"ten.docx" → nút tải Word phải nhập mật khẩu, tải từ file mã hóa ten.docx.enc (tạo bằng encdoc.py).
   Khi bấm "Nộp bài", kết quả và bài viết được gửi về Google Sheet của cô. */
(function(){
const SHEET_URL = "https://script.google.com/macros/s/AKfycbyZBexnoZ-kT_YjZiG0OZ9-74SyB_RgHx3_Kf12a25uA_3xFv9bqDxPEyUbmDuvrASG5Q/exec";
const L = "ABCD";
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const vn = x => (Math.round(x*100)/100).toString().replace(".",",");
const KEY = "exam-" + EXAM.id;
const GRADE = EXAM.grade || "8";
const QS = EXAM.parts.flatMap(p=>p.sections.flatMap(s=>s.qs));
const byN = n => QS.find(q=>q.n===+n);
QS.forEach(q=>{ q.type = q.type || "mcq"; q.pts = q.pts || 0.25; if(q.type==="tf") q.o = ["True (Đúng)","False (Sai)"]; });
const fresh = () => ({ans:{}, done:{}, start:null, submitted:false, exits:0, log:[]});
let st = fresh();
try { Object.assign(st, JSON.parse(localStorage.getItem(KEY)) || {}); } catch(e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch(e) {} };
let student = null;
try { student = JSON.parse(localStorage.getItem("student")); } catch(e) {}

/* So đáp án viết: bỏ qua hoa/thường, dấu câu, khoảng trắng thừa, dạng viết tắt */
const norm = s => String(s||"").toLowerCase().replace(/[’‘`´]/g,"'").replace(/n't\b/g," not").replace(/[.!?,;:"“”]+/g," ").replace(/\s+/g," ").trim();
const words = s => (String(s||"").trim().match(/[A-Za-zÀ-ỹ0-9'’-]+/g)||[]).length;
const match = (q,v) => q.acc.some(a=>a instanceof RegExp ? a.test(norm(v)) : norm(a)===norm(v));
/* Hai từ chỉ lệch nhau 1 chữ cái (thừa, thiếu, sai hoặc đảo 2 chữ liền nhau) */
function near1(a,b){
  if(a===b) return true;
  if(Math.abs(a.length-b.length)>1) return false;
  let i = 0; while(i<a.length && a[i]===b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1)===y.slice(1) || x.slice(1)===y || x===y.slice(1) || (x.length>1 && x[0]===y[1] && x[1]===y[0] && x.slice(2)===y.slice(2));
}
/* Điểm của câu: câu fix được nửa điểm mỗi bước, câu nghe điền từ có near được điểm một phần */
function earn(q){
  const v = st.ans[q.n];
  if(q.type==="fix") return v ? ((v.o===q.a?1:0) + (match(q,v.t)?1:0)) * q.pts/2 : 0;
  if(q.type==="text") return match(q,v) ? q.pts : q.near && norm(v) && near1(norm(v),norm(q.ans)) ? q.near : 0;
  return v===q.a ? q.pts : 0;
}
const right = q => earn(q) >= q.pts - 1e-9;
const shown = q => !!st.done[q.n] || st.submitted;

function qHTML(q, layout){
  const d = shown(q), v = st.ans[q.n], lock = d ? "disabled" : "";
  let cls = "q c"+(q.n%4), body, fb = "", stem = q.q||"";
  if(q.type==="mcq" || q.type==="tf"){
    body = `<div class="opts ${q.layout||layout||""}">` + q.o.map((t,j)=>
      `<button class="opt${d ? (j===q.a?" correct":j===v?" wrong":"") : ""}" data-n="${q.n}" data-o="${j}" ${lock}>${q.type==="mcq"?`<b>${L[j]}.</b> `:""}${t}</button>`).join("") + `</div>`;
  } else if(q.type==="text"){
    body = `<div class="in-row"><span class="prefix">${q.prefix||"→"}</span><input class="line-in" data-n="${q.n}" aria-label="Câu ${q.n}" value="${esc(v||"")}" ${lock} autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${q.ph||"Viết câu trả lời…"}">${q.suffix?`<span class="prefix">${q.suffix}</span>`:""}${d?"":`<button class="btn-check" data-check="${q.n}">Kiểm tra</button>`}</div><div class="need" id="need-${q.n}"></div>`;
  } else if(q.type==="fix"){
    const w = v || {};
    let k = 0;
    stem = q.q.replace(/<u>(.+?)<\/u>/g, (_,t)=>{ const j = k++; return `<button class="wpick${d ? (j===q.a?" correct":j===w.o?" wrong":"") : j===w.o?" picked":""}" data-n="${q.n}" data-o="${j}" aria-pressed="${j===w.o}" ${lock}>${t}</button>`; });
    body = `<div class="in-row"><span class="prefix">${w.o===undefined?"Sửa lại:":`Sửa “${q.o[w.o]}” thành:`}</span><input class="line-in" data-n="${q.n}" aria-label="Câu ${q.n}, sửa lại" value="${esc(w.t||"")}" ${lock} autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Viết từ đúng…">${d?"":`<button class="btn-check" data-check="${q.n}">Kiểm tra</button>`}</div><div class="need" id="need-${q.n}"></div>`;
  } else {
    body = `<textarea data-n="${q.n}" aria-label="Câu ${q.n}" ${lock} placeholder="Viết đoạn văn của em ở đây…">${esc(v||"")}</textarea><div class="wc" id="wc-${q.n}">${words(v)} từ (yêu cầu ${q.words})</div>${d?"":`<button class="btn-check" data-check="${q.n}">Viết xong, xem bài mẫu</button>`}<div class="need" id="need-${q.n}"></div>`;
  }
  if(d){
    if(q.type==="essay"){
      cls = "q q-wait";
      fb = `<div class="fb wait"><b>✍️ Câu này cô sẽ chấm (tối đa ${vn(q.pts)} điểm).</b> Em so bài của mình với bài mẫu và bảng tiêu chí nhé.<div class="ex">${q.ex}</div></div>`;
    } else if(right(q)){
      cls = "q q-ok";
      fb = `<div class="fb ok"><b>✓ Đúng rồi! +${vn(q.pts)} điểm</b><div class="ex">💡 ${q.ex}</div></div>`;
    } else if(st.done[q.n] && earn(q)){
      cls = "q q-ok";
      fb = `<div class="fb ok"><b>½ Đúng một phần: +${vn(earn(q))}/${vn(q.pts)} điểm. Đáp án: <span class="key">${q.type==="fix"?`${q.o[q.a]} → ${q.ans}`:q.ans}</span></b><div class="ex">💡 ${q.ex}</div></div>`;
    } else {
      cls = "q q-bad";
      const key = q.type==="fix" ? `${q.o[q.a]} → ${q.ans}` : q.type==="mcq" ? `${L[q.a]}. ${q.o[q.a]}` : q.type==="tf" ? q.o[q.a] : q.ans;
      fb = `<div class="fb bad"><b>✗ ${st.done[q.n]?"Chưa đúng":"Em chưa làm câu này"}. Đáp án: <span class="key">${key}</span></b><div class="ex">💡 ${q.ex}${q.type==="text"&&q.open?"<br><i>Nếu em viết khác mẫu mà nghĩ câu vẫn đúng, em hỏi cô nhé.</i>":""}</div></div>`;
    }
  }
  return `<div class="${cls}" id="q-${q.n}"><div class="q-head">Câu ${q.n}.${q.type==="essay"||q.open?` <span class="pts">(${vn(q.pts)} điểm)</span>`:""} <span class="stem">${stem}</span></div>${body}<div aria-live="polite">${fb}</div></div>`;
}
/* Phần viết thẳng vào đoạn văn: mỗi câu chỉ còn một dòng đáp án + giải thích, hiện sau khi kiểm tra */
function inlineFb(q){
  if(!shown(q)) return `<div class="need" id="need-${q.n}"></div>`;
  const e = earn(q), v = String(st.ans[q.n]||"").trim(), ok = right(q);
  return `<div class="gfb ${st.done[q.n]&&e?"ok":"bad"}" id="q-${q.n}"><b>(${q.n}) ${ok&&st.done[q.n]?"✓":st.done[q.n]&&e?"Gần đúng.":"✗"} ${ok||!v?"":`<s>${esc(v)}</s> → `}<span class="key">${q.ans}</span>${st.done[q.n]&&e?` +${vn(e)} điểm`:""}</b><div>💡 ${q.ex}</div></div>`;
}
const secOf = n => EXAM.parts.flatMap(p=>p.sections).find(s=>s.qs.some(q=>q.n===n));
let si = 0;
function render(){
  si = 0;
  $("exam").innerHTML = EXAM.parts.map(p=>`<div class="part">${p.title}</div>` + p.sections.map(s=>
    `<div class="sec s${si++%5}"><h2>${s.title}</h2><div class="inst">${s.inst||""}</div>` +
    (s.audio?`<div class="audio">🎧 <b>${s.audio.label}</b><br><small>Em đọc trước các câu hỏi trong 30 giây rồi mới bấm nghe. Bài phát 2 lượt, giữa hai lượt nghỉ 30 giây.</small><audio controls preload="metadata" src="${s.audio.src}"></audio></div>`:"") +
    (s.script?`<div class="script-slot" data-qs="${s.qs.map(q=>q.n)}"></div>`:"") +
    (s.passage?`<div class="passage">${s.passage}</div>`:"") + (s.inline?`<div class="gall"><button class="btn-check" data-checkall="${s.qs.map(q=>q.n)}">Kiểm tra các câu đã viết</button><small>Viết xong một chỗ, em bấm ✓ bên cạnh để xem đáp án ngay.</small></div><div aria-live="polite">${s.qs.map(q=>`<div id="w-${q.n}">${inlineFb(q)}</div>`).join("")}</div>`:"") + `</div>` +
    (s.inline?"":s.qs.map(q=>`<div id="w-${q.n}">${qHTML(q,s.layout)}</div>`).join(""))).join("")).join("");
  sync();
}
/* Vẽ lại đúng 1 câu để không làm dừng bài nghe đang phát */
function redraw(n){
  const s = secOf(n);
  $("w-"+n).innerHTML = s.inline ? inlineFb(byN(n)) : qHTML(byN(n), s.layout); sync();
}
function sync(){
  /* Điền đáp án vào chỗ trống trong bài đọc sau khi làm câu đó */
  document.querySelectorAll(".gap").forEach(g=>{ const q = byN(g.dataset.gap), d = shown(q);
    if(secOf(q.n).inline){
      const v = String(st.ans[q.n]||"").trim();
      if(d){ g.className = "gap done"+(st.done[q.n]&&earn(q)?"":" bad"); g.innerHTML = right(q)&&v ? esc(v) : `${v?`<s>${esc(v)}</s> `:""}${q.ans}`; }
      else if(!g.querySelector("input")){ g.className = "gap in"; g.innerHTML = `<input class="gap-in" data-n="${q.n}" aria-label="Câu ${q.n}" value="${esc(v)}" placeholder="(${q.n})" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"><button class="gap-ok" data-check="${q.n}" aria-label="Kiểm tra câu ${q.n}">✓</button>`; }
      return;
    }
    g.classList.toggle("done", d); g.textContent = d ? (q.o ? q.o[q.a] : q.ans) : `(${q.n})`; });
  /* Lời thoại chỉ mở khi đã làm hết các câu của bài nghe đó */
  document.querySelectorAll("[data-checkall]").forEach(b=>b.parentNode.classList.toggle("hidden", b.dataset.checkall.split(",").every(n=>shown(byN(n)))));
  document.querySelectorAll(".script-slot").forEach(el=>{
    const ns = el.dataset.qs.split(","), ok = ns.every(n=>shown(byN(n)));
    if(ok && !el.innerHTML) el.innerHTML = `<details class="script"><summary>📄 Xem lời bài nghe</summary>${EXAM.parts.flatMap(p=>p.sections).find(s=>s.script && s.qs[0].n===+ns[0]).script}</details>`;
    if(!ok) el.innerHTML = "";
  });
  const t = totals();
  $("prog").textContent = `Đã làm ${t.done}/${QS.length} · ${vn(t.pts)} điểm`;
  $("submitBtn").classList.toggle("hidden", st.submitted);
  $("topSubmit").textContent = st.submitted ? "✓ Xem điểm" : "📤 Nộp bài";
  if(st.submitted) showScore(false);
}
function totals(){
  const auto = QS.filter(q=>q.type!=="essay"), ok = auto.filter(q=>st.done[q.n] && right(q)), got = auto.filter(q=>st.done[q.n]);
  return {done: QS.filter(q=>st.done[q.n]).length, pts: got.reduce((m,q)=>m+earn(q),0), max: auto.reduce((m,q)=>m+q.pts,0),
    pend: QS.filter(q=>q.type==="essay").reduce((m,q)=>m+q.pts,0), wrong: auto.filter(q=>!ok.includes(q)).map(q=>q.n)};
}
function showScore(scroll){
  const t = totals(), r = $("result");
  r.classList.remove("hidden");
  r.innerHTML = `<div class="score">Điểm: ${vn(t.pts)} / ${vn(t.max)}</div><table>` + EXAM.parts.map(p=>{
    const qs = p.sections.flatMap(s=>s.qs).filter(q=>q.type!=="essay"), ok = qs.filter(q=>st.done[q.n] && right(q));
    if(!qs.length) return "";
    return `<tr><td>${p.short}</td><td><b>${vn(qs.filter(q=>st.done[q.n]).reduce((m,q)=>m+earn(q),0))} / ${vn(qs.reduce((m,q)=>m+q.pts,0))}</b> (đúng ${ok.length}/${qs.length} câu)</td></tr>`; }).join("") +
    (t.pend?`<tr><td>Đoạn văn</td><td><b>cô chấm sau</b> (tối đa ${vn(t.pend)} điểm)</td></tr>`:"") + `</table>` +
    `<div style="margin-top:8px">Số lần thoát khỏi bài: <b class="${st.exits?"exits":""}">${st.exits||0}</b>${st.exits?" (đã gửi về cho cô Châu)":""}</div>` +
    (t.wrong.length?`<div style="margin-top:8px">Câu cần xem lại: ${t.wrong.map(n=>`<a href="#q-${n}">${n}</a>`).join(", ")}</div>`:`<div style="margin-top:8px">🎉 Em làm đúng hết phần chấm tự động!</div>`);
  if(scroll) r.scrollIntoView({behavior:"smooth",block:"center"});
}
function check(n){
  const q = byN(n), need = $("need-"+n), v = st.ans[n];
  if(st.done[n]) return;
  if(!st.start){ askName(); return; }
  if(q.type==="text" && !norm(v)){ need.textContent = "Em viết câu trả lời trước rồi mới kiểm tra nhé."; return; }
  if(q.type==="fix" && !(v && v.o!==undefined && norm(v.t))){ need.textContent = "Em bấm vào từ gạch chân bị sai và viết từ đúng rồi mới kiểm tra nhé."; return; }
  if(q.type==="essay" && words(v) < q.min){ need.textContent = `Em viết ít nhất ${q.min} từ rồi mới xem bài mẫu nhé.`; return; }
  st.done[n] = 1; save(); redraw(n);
}
let warned = false;
function submit(){
  if(st.submitted){ showScore(true); return; }
  if(!st.start){ askName(); return; }
  const left = QS.filter(q=>!st.done[q.n]).map(q=>q.n), w = $("warn");
  if(left.length && !warned){
    warned = true; w.classList.remove("hidden");
    w.textContent = `Em còn ${left.length} câu chưa làm hoặc chưa bấm kiểm tra: ${left.join(", ")}. Làm tiếp nhé, hoặc bấm "Nộp bài" lần nữa để nộp luôn.`;
    w.scrollIntoView({behavior:"smooth",block:"center"}); return;
  }
  w.classList.add("hidden"); st.submitted = true; save(); render(); send(); showScore(true); syncDl();
}
function send(){
  const t = totals();
  fetch(SHEET_URL,{method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain;charset=utf-8"},
    body:JSON.stringify({name:student?student.name:"(chưa nhập tên)", grade:GRADE, part:EXAM.sheetName, score:vn(t.pts),
      total:vn(t.max) + (t.pend?` (+ ${vn(t.pend)} điểm viết cô chấm)`:""), done:t.done, wrong:t.wrong.join(", "),
      writing:QS.filter(q=>q.type==="essay").map(q=>`Câu ${q.n}: ${st.ans[q.n]||"(bỏ trống)"}`).join("\n\n"), exits:st.exits||0, exitLog:(st.log||[]).join("; ")})}).catch(()=>{});
}
function tick(){
  if(!st.start || st.submitted){ $("timer").textContent = st.submitted ? "Đã nộp" : `⏱ ${EXAM.minutes}:00`; return; }
  const left = Math.max(0, EXAM.minutes*60 - Math.floor((Date.now()-st.start)/1000));
  $("timer").textContent = left ? `⏱ ${Math.floor(left/60)}:${String(left%60).padStart(2,"0")}` : "⏱ Hết giờ, em nộp bài nhé";
}
setInterval(tick, 1000);

document.addEventListener("click", e=>{
  const o = e.target.closest(".opt,.wpick"), c = e.target.closest("[data-check]");
  if(o && !o.disabled){ if(!st.start){ askName(); return; } const n = +o.dataset.n;
    if(byN(n).type==="fix") st.ans[n] = {...st.ans[n], o:+o.dataset.o}; else { st.ans[n] = +o.dataset.o; st.done[n] = 1; }
    save(); redraw(n);
    if(byN(n).type==="fix") $("w-"+n).querySelector("input").focus({preventScroll:true}); }
  const all = e.target.closest("[data-checkall]");
  if(all){
    if(!st.start){ askName(); return; }
    const ns = all.dataset.checkall.split(",").filter(n=>!st.done[n]), has = ns.filter(n=>norm(st.ans[n]));
    if(!has.length && ns.length) $("need-"+ns[0]).textContent = "Em viết vào chỗ trống trong đoạn văn trước nhé."; else has.forEach(n=>check(+n));
  }
  if(c) check(+c.dataset.check);
});
document.addEventListener("input", e=>{
  const el = e.target.closest("[data-n]"); if(!el) return;
  const n = el.dataset.n;
  if(!st.start){ el.value = ""; askName(); return; }
  st.ans[n] = byN(n).type==="fix" ? {...st.ans[n], t:el.value} : el.value; save(); $("need-"+n).textContent = "";
  if($("wc-"+n)) $("wc-"+n).textContent = `${words(el.value)} từ (yêu cầu ${byN(n).words})`;
});
/* EXAM.auto: rời câu đang viết là chấm câu đó. Bấm lại trong cùng câu (chọn từ sai, bôi chữ) thì chưa chấm. */
if(EXAM.auto){
  document.body.classList.add("auto");
  const filled = n => { const q = byN(n), v = st.ans[n]; return q.type==="fix" ? !!(v && v.o!==undefined && norm(v.t)) : q.type==="text" && !!norm(v); };
  const boxOf = n => secOf(n).inline ? document.querySelector(`.gap[data-gap="${n}"]`) : $("w-"+n);
  let pend = 0, down = null;
  const auto = n => { if(st.start && !st.submitted && !st.done[n] && filled(n)) check(n); };
  document.addEventListener("pointerdown", e=>{ down = e.target; if(pend && !boxOf(pend).contains(down)){ const n = pend; pend = 0; setTimeout(()=>auto(n), 120); } }, true);
  document.addEventListener("focusout", e=>{
    if(!e.target.matches("input.line-in,input.gap-in")) return;
    const n = +e.target.dataset.n;
    setTimeout(()=>{ const b = boxOf(n); if(st.done[n] || !b) return;
      if(b.contains(document.activeElement) || (down && b.contains(down) && document.activeElement===document.body)){ pend = n; return; }
      auto(n); }, 120);
  });
}
document.addEventListener("keydown", e=>{ if(e.key==="Enter" && !e.isComposing && e.target.matches("input.line-in,input.gap-in")){
  const n = +e.target.dataset.n; check(n);
  if(e.target.matches(".gap-in") && st.done[n]){ const next = [...document.querySelectorAll(".gap-in")].find(x=>+x.dataset.n>n && secOf(+x.dataset.n)===secOf(n)); if(next) next.focus(); }
} });
$("submitBtn").onclick = submit;
$("topSubmit").onclick = submit;
let armed = 0;
$("resetBtn").onclick = ()=>{
  if(Date.now()-armed > 4000){ armed = Date.now(); $("resetBtn").textContent = "Bấm lần nữa để xóa bài làm"; setTimeout(()=>$("resetBtn").textContent="Làm lại từ đầu", 4000); return; }
  st = fresh(); warned = false; save(); $("result").classList.add("hidden"); $("warn").classList.add("hidden"); render(); tick(); syncDl(); window.scrollTo(0,0); askName();
};
const showWho = ()=> $("who").textContent = student ? `👤 ${student.name}` : "👤 Nhập tên";
function askName(){
  $("nameIn").value = student ? student.name : ""; $("nameErr").textContent = st.exits ? `Em đã thoát khỏi bài ${st.exits} lần. Cô Châu sẽ biết đấy!` : "";
  $("nameGo").textContent = st.start ? "Tiếp tục làm bài →" : "Bắt đầu làm bài →";
  $("modal").classList.remove("hidden"); $("nameIn").focus();
}
$("who").onclick = ()=>{ if(!st.submitted) askName(); };
$("nameGo").onclick = ()=>{
  const name = $("nameIn").value.trim().replace(/\s+/g," ");
  if(name.length < 2){ $("nameErr").textContent = "Em nhập họ và tên nhé."; return; }
  student = {name, grade:(student&&student.grade)||GRADE};
  try { localStorage.setItem("student", JSON.stringify(student)); } catch(e) {}
  $("modal").classList.add("hidden"); showWho();
  if(!st.start){ st.start = Date.now(); save(); tick(); }
  syncDl(); enterFs();
};
$("nameIn").addEventListener("keydown", e=>{ if(e.key==="Enter") $("nameGo").click(); });
/* ---------- Toàn màn hình và đếm số lần thoát ---------- */
document.querySelector("#modal .rules ul").insertAdjacentHTML("beforeend", `<li>Trang sẽ chuyển sang <b>toàn màn hình</b>. Trong lúc làm bài, em <b>không được thoát</b> ra, chuyển sang tab hay ứng dụng khác, hoặc tải lại trang.</li><li>Mỗi lần thoát đều được ghi lại và gửi về cho <b>cô Châu</b>.</li>`);
document.body.insertAdjacentHTML("beforeend", `<div class="modal-bg hidden" id="exitBox"><div class="modal" style="text-align:center"><div style="font-size:48px">⚠️</div><h2>Em vừa thoát khỏi bài thi!</h2><div id="exitMsg" style="margin-bottom:6px"></div><div style="color:var(--muted);margin-bottom:16px">Số lần thoát sẽ được gửi về cho cô Châu cùng bài làm của em.</div><button class="big" style="width:100%" id="backFs">Quay lại làm bài →</button></div></div>`);
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
const canFs = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
function enterFs(){
  if(!active() || fsEl()) return;
  const el = document.documentElement;
  try { const p = (el.requestFullscreen || el.webkitRequestFullscreen).call(el); if(p && p.catch) p.catch(()=>{}); } catch(e) {}
}
function active(){ return st.start && !st.submitted; }
let lastExit = 0;
function recordExit(why){
  if(!active() || Date.now()-lastExit < 1500) return;   /* thoát toàn màn hình + chuyển tab cùng lúc chỉ tính 1 lần */
  lastExit = st.lastExit = Date.now();
  const t = new Date();
  st.exits = (st.exits||0) + 1;
  st.log = (st.log||[]).concat(`${String(t.getHours()).padStart(2,"0")}:${String(t.getMinutes()).padStart(2,"0")} ${why}`);
  save();
  $("exitMsg").innerHTML = `Đây là lần thoát thứ <b class="exits">${st.exits}</b>.`;
  $("exitBox").classList.remove("hidden");
}
$("backFs").onclick = ()=>{ $("exitBox").classList.add("hidden"); enterFs(); };
["fullscreenchange","webkitfullscreenchange"].forEach(ev=>document.addEventListener(ev, ()=>{ if(!fsEl()) recordExit("thoát toàn màn hình"); }));
document.addEventListener("visibilitychange", ()=>{ if(document.hidden) recordExit("chuyển tab/ứng dụng"); });
if(!canFs) $("nameGo").insertAdjacentHTML("beforebegin", `<div style="color:var(--muted);font-size:14px;margin-bottom:8px">Máy này không hỗ trợ toàn màn hình. Trang vẫn ghi lại mỗi lần em chuyển sang ứng dụng khác.</div>`);
/* Nút tải đề Word: có thêm trong hộp nhập tên, ẩn trong lúc đang làm bài */
const dl = document.querySelector("a.dl-word");
if(EXAM.docEnc){   /* file mã hóa AES-GCM, khóa từ mật khẩu (giống Đề thi thử HK1 Khối 6) */
  document.body.insertAdjacentHTML("beforeend", `<div class="modal-bg hidden" id="pwBox" style="z-index:60"><div class="modal"><h2>🔒 Tải đề (Word)</h2><div style="color:var(--muted)">Nhập mật khẩu cô Châu đưa để tải file Word.</div><input id="pwIn" type="password" placeholder="Mật khẩu" autocomplete="off" aria-label="Mật khẩu"><div class="err" id="pwErr" role="alert"></div><button class="big" style="width:100%" id="pwGo">Tải xuống</button><button class="pill" style="width:100%;margin-top:10px" id="pwNo">Đóng</button></div></div>`);
  document.addEventListener("click", e=>{ if(!e.target.closest("a.dl-word")) return; e.preventDefault(); $("pwIn").value = ""; $("pwErr").textContent = ""; $("pwBox").classList.remove("hidden"); $("pwIn").focus(); });
  $("pwNo").onclick = ()=>$("pwBox").classList.add("hidden");
  $("pwIn").addEventListener("keydown", e=>{ if(e.key==="Enter") $("pwGo").click(); });
  $("pwGo").onclick = async ()=>{
    const pw = $("pwIn").value; if(!pw){ $("pwErr").textContent = "Em nhập mật khẩu nhé."; return; }
    $("pwGo").disabled = true; $("pwErr").textContent = "Đang mở file…";
    try {
      const buf = new Uint8Array(await (await fetch(EXAM.docEnc+".enc")).arrayBuffer()), C = crypto.subtle;
      const base = await C.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"]);
      const key = await C.deriveKey({name:"PBKDF2",salt:buf.slice(0,16),iterations:200000,hash:"SHA-256"}, base, {name:"AES-GCM",length:256}, false, ["decrypt"]);
      let out; try { out = await C.decrypt({name:"AES-GCM",iv:buf.slice(16,28)}, key, buf.slice(28)); } catch(e) { $("pwErr").textContent = "Sai mật khẩu rồi, em hỏi lại cô Châu nhé."; return; }
      const u = URL.createObjectURL(new Blob([out],{type:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"})), l = document.createElement("a");
      l.href = u; l.download = EXAM.docEnc; document.body.appendChild(l); l.click(); l.remove(); setTimeout(()=>URL.revokeObjectURL(u), 5000); $("pwBox").classList.add("hidden");
    } catch(e) { $("pwErr").textContent = "Không tải được file, em thử lại nhé."; } finally { $("pwGo").disabled = false; }
  };
}
if(dl) $("nameGo").insertAdjacentHTML("afterend", `<div class="dl-modal">Muốn in đề ra giấy? <a class="dl-word" href="${dl.getAttribute("href")}" download>📄 Tải đề (Word)</a></div>`);
function syncDl(){ document.querySelectorAll(".dl-word").forEach(a=>a.classList.toggle("hidden", !!active())); document.querySelectorAll(".dl-modal").forEach(a=>a.classList.toggle("hidden", !!active())); }

showWho(); render(); tick(); syncDl();
/* Tải lại hoặc mở lại trang khi đang làm bài cũng tính là thoát; hộp nhập tên hiện lại để vào toàn màn hình */
/* Khi tải lại, trang cũ đã ghi 1 lần "chuyển tab" ngay trước đó, nên trong 10 giây không đếm thêm lần nữa */
if(active()){ if(Date.now()-(st.lastExit||0) > 10000) recordExit("tải lại / mở lại trang"); $("exitBox").classList.add("hidden"); }
if(!st.submitted) askName();
})();
