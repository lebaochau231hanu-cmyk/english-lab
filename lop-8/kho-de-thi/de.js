/* Bộ chấm dùng chung cho Kho đề thi các khối (Khối 7 cũng nạp file này; khối lấy từ EXAM.grade, mặc định 8). Mỗi trang đề khai báo biến EXAM rồi nạp file này.
   Làm xong câu nào hiện đáp án + giải thích câu đó, và câu đó khóa lại.
   Loại câu: mcq (A–D), tf (True/False), text (điền/viết lại câu, chấm theo acc; có near thì sai 1 chữ cái vẫn được near điểm),
   fix (chọn phần sai rồi viết từ đúng, mỗi bước nửa số điểm), essay (cô chấm tay, hiện bài mẫu).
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
const fresh = () => ({ans:{}, done:{}, start:null, submitted:false});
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
  let cls = "q c"+(q.n%4), body, fb = "";
  if(q.type==="mcq" || q.type==="tf"){
    body = `<div class="opts ${q.layout||layout||""}">` + q.o.map((t,j)=>
      `<button class="opt${d ? (j===q.a?" correct":j===v?" wrong":"") : ""}" data-n="${q.n}" data-o="${j}" ${lock}>${q.type==="mcq"?`<b>${L[j]}.</b> `:""}${t}</button>`).join("") + `</div>`;
  } else if(q.type==="text"){
    body = `<div class="in-row"><span class="prefix">${q.prefix||"→"}</span><input class="line-in" data-n="${q.n}" aria-label="Câu ${q.n}" value="${esc(v||"")}" ${lock} autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${q.ph||"Viết câu trả lời…"}">${q.suffix?`<span class="prefix">${q.suffix}</span>`:""}${d?"":`<button class="btn-check" data-check="${q.n}">Kiểm tra</button>`}</div><div class="need" id="need-${q.n}"></div>`;
  } else if(q.type==="fix"){
    const w = v || {};
    body = `<div class="opts four">` + q.o.map((t,j)=>`<button class="opt${d ? (j===q.a?" correct":j===w.o?" wrong":"") : j===w.o?" picked":""}" data-n="${q.n}" data-o="${j}" ${lock}><b>${L[j]}.</b> ${t}</button>`).join("") +
      `</div><div class="in-row" style="margin-top:10px"><span class="prefix">Sửa lại:</span><input class="line-in" data-n="${q.n}" aria-label="Câu ${q.n}, sửa lại" value="${esc(w.t||"")}" ${lock} autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Viết từ đúng…">${d?"":`<button class="btn-check" data-check="${q.n}">Kiểm tra</button>`}</div><div class="need" id="need-${q.n}"></div>`;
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
      fb = `<div class="fb ok"><b>◐ Đúng một phần: +${vn(earn(q))}/${vn(q.pts)} điểm. Đáp án: <span class="key">${q.type==="fix"?`${L[q.a]} → ${q.ans}`:q.ans}</span></b><div class="ex">💡 ${q.ex}</div></div>`;
    } else {
      cls = "q q-bad";
      const key = q.type==="fix" ? `${L[q.a]} → ${q.ans}` : q.type==="mcq" ? `${L[q.a]}. ${q.o[q.a]}` : q.type==="tf" ? q.o[q.a] : q.ans;
      fb = `<div class="fb bad"><b>✗ ${st.done[q.n]?"Chưa đúng":"Em chưa làm câu này"}. Đáp án: <span class="key">${key}</span></b><div class="ex">💡 ${q.ex}${q.type==="text"&&q.open?"<br><i>Nếu em viết khác mẫu mà nghĩ câu vẫn đúng, em hỏi cô nhé.</i>":""}</div></div>`;
    }
  }
  return `<div class="${cls}" id="q-${q.n}"><div class="q-head">Câu ${q.n}.${q.type==="essay"||q.open?` <span class="pts">(${vn(q.pts)} điểm)</span>`:""} <span class="stem">${q.q||""}</span></div>${body}<div aria-live="polite">${fb}</div></div>`;
}
let si = 0;
function render(){
  si = 0;
  $("exam").innerHTML = EXAM.parts.map(p=>`<div class="part">${p.title}</div>` + p.sections.map(s=>
    `<div class="sec s${si++%5}"><h2>${s.title}</h2><div class="inst">${s.inst||""}</div>` +
    (s.audio?`<div class="audio">🎧 <b>${s.audio.label}</b><br><small>Em đọc trước các câu hỏi trong 30 giây rồi mới bấm nghe. Bài phát 2 lượt, giữa hai lượt nghỉ 30 giây.</small><audio controls preload="metadata" src="${s.audio.src}"></audio></div>`:"") +
    (s.script?`<div class="script-slot" data-qs="${s.qs.map(q=>q.n)}"></div>`:"") +
    (s.passage?`<div class="passage">${s.passage}</div>`:"") + `</div>` +
    s.qs.map(q=>`<div id="w-${q.n}">${qHTML(q,s.layout)}</div>`).join("")).join("")).join("");
  sync();
}
/* Vẽ lại đúng 1 câu để không làm dừng bài nghe đang phát */
function redraw(n){
  const s = EXAM.parts.flatMap(p=>p.sections).find(s=>s.qs.some(q=>q.n===n));
  $("w-"+n).innerHTML = qHTML(byN(n), s.layout); sync();
}
function sync(){
  /* Điền đáp án vào chỗ trống trong bài đọc sau khi làm câu đó */
  document.querySelectorAll(".gap").forEach(g=>{ const q = byN(g.dataset.gap), d = shown(q); g.classList.toggle("done", d); g.textContent = d ? (q.o ? q.o[q.a] : q.ans) : `(${q.n})`; });
  /* Lời thoại chỉ mở khi đã làm hết các câu của bài nghe đó */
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
    `<tr><td>Đoạn văn</td><td><b>cô chấm sau</b> (tối đa ${vn(t.pend)} điểm)</td></tr></table>` +
    (t.wrong.length?`<div style="margin-top:8px">Câu cần xem lại: ${t.wrong.map(n=>`<a href="#q-${n}">${n}</a>`).join(", ")}</div>`:`<div style="margin-top:8px">🎉 Em làm đúng hết phần chấm tự động!</div>`);
  if(scroll) r.scrollIntoView({behavior:"smooth",block:"center"});
}
function check(n){
  const q = byN(n), need = $("need-"+n), v = st.ans[n];
  if(st.done[n]) return;
  if(!st.start){ askName(); return; }
  if(q.type==="text" && !norm(v)){ need.textContent = "Em viết câu trả lời trước rồi mới kiểm tra nhé."; return; }
  if(q.type==="fix" && !(v && v.o!==undefined && norm(v.t))){ need.textContent = "Em chọn phần sai (A, B, C hoặc D) và viết từ đúng rồi mới kiểm tra nhé."; return; }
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
  w.classList.add("hidden"); st.submitted = true; save(); render(); send(); showScore(true);
}
function send(){
  const t = totals();
  fetch(SHEET_URL,{method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain;charset=utf-8"},
    body:JSON.stringify({name:student?student.name:"(chưa nhập tên)", grade:GRADE, part:EXAM.sheetName, score:vn(t.pts),
      total:`${vn(t.max)} (+ ${vn(t.pend)} điểm viết cô chấm)`, done:t.done, wrong:t.wrong.join(", "),
      writing:QS.filter(q=>q.type==="essay").map(q=>`Câu ${q.n}: ${st.ans[q.n]||"(bỏ trống)"}`).join("\n\n")})}).catch(()=>{});
}
function tick(){
  if(!st.start || st.submitted){ $("timer").textContent = st.submitted ? "Đã nộp" : `⏱ ${EXAM.minutes}:00`; return; }
  const left = Math.max(0, EXAM.minutes*60 - Math.floor((Date.now()-st.start)/1000));
  $("timer").textContent = left ? `⏱ ${Math.floor(left/60)}:${String(left%60).padStart(2,"0")}` : "⏱ Hết giờ, em nộp bài nhé";
}
setInterval(tick, 1000);

document.addEventListener("click", e=>{
  const o = e.target.closest(".opt"), c = e.target.closest("[data-check]");
  if(o && !o.disabled){ if(!st.start){ askName(); return; } const n = +o.dataset.n;
    if(byN(n).type==="fix") st.ans[n] = {...st.ans[n], o:+o.dataset.o}; else { st.ans[n] = +o.dataset.o; st.done[n] = 1; }
    save(); redraw(n); }
  if(c) check(+c.dataset.check);
});
document.addEventListener("input", e=>{
  const el = e.target.closest("[data-n]"); if(!el) return;
  const n = el.dataset.n;
  if(!st.start){ el.value = ""; askName(); return; }
  st.ans[n] = byN(n).type==="fix" ? {...st.ans[n], t:el.value} : el.value; save(); $("need-"+n).textContent = "";
  if($("wc-"+n)) $("wc-"+n).textContent = `${words(el.value)} từ (yêu cầu ${byN(n).words})`;
});
document.addEventListener("keydown", e=>{ if(e.key==="Enter" && !e.isComposing && e.target.matches("input.line-in")) check(+e.target.dataset.n); });
$("submitBtn").onclick = submit;
$("topSubmit").onclick = submit;
let armed = 0;
$("resetBtn").onclick = ()=>{
  if(Date.now()-armed > 4000){ armed = Date.now(); $("resetBtn").textContent = "Bấm lần nữa để xóa bài làm"; setTimeout(()=>$("resetBtn").textContent="Làm lại từ đầu", 4000); return; }
  st = fresh(); warned = false; save(); $("result").classList.add("hidden"); $("warn").classList.add("hidden"); render(); tick(); window.scrollTo(0,0); askName();
};
const showWho = ()=> $("who").textContent = student ? `👤 ${student.name}` : "👤 Nhập tên";
function askName(){
  $("nameIn").value = student ? student.name : ""; $("nameErr").textContent = "";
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
};
$("nameIn").addEventListener("keydown", e=>{ if(e.key==="Enter") $("nameGo").click(); });
showWho(); render(); tick();
if(!st.start) askName();
})();
