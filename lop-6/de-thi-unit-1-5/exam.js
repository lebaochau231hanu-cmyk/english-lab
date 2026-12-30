/* Bộ chấm đề thi dùng chung cho Khối 6 › Đề thi Unit 1–5.
   Mỗi trang đề khai báo biến EXAM rồi nạp file này.
   - Trắc nghiệm (Phần I): mỗi câu 0,2 điểm, chấm tự động.
   - Tự luận ngắn (sắp xếp câu, viết lại câu): chấm tự động theo đáp án được chấp nhận.
   - Viết đoạn văn: không chấm tự động; hiện bài mẫu + thang chấm, cô chấm tay (bài viết được gửi về Google Sheet).
   - Nút “Tải đề (Word)”: tải file de-thi-N.docx (bản cho học sinh, không có đáp án/lời thoại) nằm cùng thư mục với trang đề;
     nút ẩn đi từ lúc bấm “Bắt đầu làm bài” đến khi nộp bài.
   - Toàn màn hình: bấm "Bắt đầu làm bài" là vào toàn màn hình. Mỗi lần thoát toàn màn hình, chuyển tab/ứng dụng
     hoặc tải lại trang khi chưa nộp bài đều bị đếm; số lần thoát được gửi về Google Sheet khi nộp bài. */
(function(){
const SHEET_URL = "https://script.google.com/macros/s/AKfycbyZBexnoZ-kT_YjZiG0OZ9-74SyB_RgHx3_Kf12a25uA_3xFv9bqDxPEyUbmDuvrASG5Q/exec";
const L = "ABCD", MCQ_PTS = EXAM.mcqPts || 0.2;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
/* [s] trong phương án = phần được gạch chân */
const fmt = s => esc(s).replace(/\[([^\]]+)\]/g,"<u>$1</u>");
const vn = x => (Math.round(x*100)/100).toString().replace(".",",");
const KEY = "exam-" + EXAM.id;

/* Đánh số từng câu, gắn khóa duy nhất */
const QS = [];
EXAM.parts.forEach((p,pi)=>p.sections.forEach(s=>s.qs.forEach(q=>{ q.key = pi+"-"+q.n; q.secLayout = s.layout; q.type = q.type || "mcq"; q.pts = q.pts || (q.type==="mcq"?MCQ_PTS:0); q.partIdx = pi; QS.push(q); })));
const TOTAL = EXAM.total || 10;

let st = {ans:{}, submitted:false, start:null, sent:false, exits:0, log:[]};
try { Object.assign(st, JSON.parse(localStorage.getItem(KEY)) || {}); } catch(e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch(e) {} };
let student = null;
try { student = JSON.parse(localStorage.getItem("student")); } catch(e) {}

/* So đáp án viết: không phân biệt hoa/thường, dấu câu cuối, dấu phẩy, viết tắt */
function norm(s){
  return String(s||"").toLowerCase().replace(/[’‘`´]/g,"'")
    .replace(/can't\b/g,"cannot").replace(/won't\b/g,"will not").replace(/n't\b/g," not")
    .replace(/'m\b/g," am").replace(/'re\b/g," are").replace(/\b(what|it|there|he|she|that)'s\b/g,"$1 is")
    .replace(/[.!?,;:"“”]+/g," ").replace(/\s+/g," ").trim();
}
const matchAcc = (q,v) => { const n = norm(v); return n!=="" && q.acc.some(a => a instanceof RegExp ? a.test(n) : norm(a)===n); };
const words = s => (String(s||"").trim().match(/[A-Za-zÀ-ỹ0-9'’-]+/g)||[]).length;

function grade(q){
  const v = st.ans[q.key];
  if(q.type==="mcq") return {done:v!=null, pts: v===q.a ? q.pts : 0, right: v===q.a};
  if(q.type==="text"){ const r = matchAcc(q,v); return {done:!!(v&&v.trim()), pts:r?q.pts:0, right:r}; }
  if(q.type==="criteria"){
    const n = norm(v); const hits = q.crit.map(c=>c.rx.test(n));
    const pts = q.crit.reduce((m,c,i)=>m+(hits[i]?c.pts:0),0);
    return {done:!!(v&&v.trim()), pts, right: hits.every(Boolean), hits};
  }
  return {done:!!(v&&v.trim()), pts:0, pending:true};
}

/* ---------- Vẽ đề ---------- */
function qHTML(q, layout){
  /* EXAM.instant: làm xong câu nào hiện đáp án câu đó (Kho bài tập) */
  const shown = st.submitted || (EXAM.instant && st.chk && st.chk[q.key]);
  const g = shown ? grade(q) : null;
  const v = st.ans[q.key];
  const lock = shown ? "disabled" : "";
  let body = "", cls = "q c"+(q.n%4), fb = "";
  const pts = q.type!=="mcq" ? ` <span class="pts">(${vn(q.pts)} điểm)</span>` : "";
  const head = `<div class="q-head">Câu ${q.n}.${pts} ${q.q?fmt(q.q).replace(/\n/g,"<br>"):""}</div>` + (q.img?`<img class="q-img" src="${esc(q.img)}" alt="${esc(q.alt||"")}">`:"");
  if(q.type==="mcq"){
    body = `<div class="opts ${q.layout||layout||""}">` + q.o.map((t,j)=>{
      let c = "opt";
      if(shown){ if(j===q.a) c+=" correct"; else if(j===v) c+=" wrong"; }
      else if(j===v) c+=" picked";
      return `<button class="${c}" data-k="${q.key}" data-o="${j}" ${lock}><b>${L[j]}.</b> ${fmt(t)}</button>`;
    }).join("") + `</div>`;
  } else if(q.type==="text" || q.type==="criteria"){
    body = `<div class="in-row">${q.prefix?`<span class="prefix">→ ${esc(q.prefix)}</span>`:"<span class='prefix'>→</span>"}<input class="line-in" data-k="${q.key}" value="${esc(v||"")}" ${lock} autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Viết câu trả lời…">${EXAM.instant&&!shown?`<button class="pill chk" data-chk="${q.key}">Kiểm tra</button>`:""}</div>`;
  } else {
    body = (q.hint?`<div class="hint">${q.hint}</div>`:"") +
      `<textarea data-k="${q.key}" ${lock} placeholder="Viết bài của em ở đây…">${esc(v||"")}</textarea><div class="wc" id="wc-${q.key}">${words(v)} từ${q.words?` (yêu cầu ${q.words})`:""}</div>`;
  }
  if(g){
    if(g.pending){
      cls = "q q-wait";
      fb = `<div class="fb wait"><b>✍️ Câu này cô sẽ chấm sau (tối đa ${vn(q.pts)} điểm).</b>${g.done?"":" Em chưa viết bài."}<div class="ex">${q.ex}</div></div>`;
    } else if(g.right){
      cls = "q q-ok";
      fb = `<div class="fb ok"><b>✓ Đúng rồi! +${vn(g.pts)} điểm</b><div class="ex">💡 ${q.ex}</div></div>`;
    } else {
      cls = "q q-bad";
      const ans = q.type==="mcq" ? `${L[q.a]}. ${fmt(q.o[q.a])}` : esc(q.ans);
      const part = g.pts>0 ? ` (được ${vn(g.pts)}/${vn(q.pts)} điểm)` : "";
      fb = `<div class="fb bad"><b>✗ ${g.done?"Chưa đúng":"Em chưa làm câu này"}${part}. Đáp án đúng: ${ans}</b><div class="ex">💡 ${q.ex}</div></div>`;
    }
  }
  return `<div class="${cls}" id="q-${q.key}">${head}${body}${fb}</div>`;
}
function render(){
  let h = "";
  let si = 0;
  EXAM.parts.forEach(p=>{
    h += `<div class="part">${esc(p.title)}</div>`;
    p.sections.forEach(s=>{
      h += `<div class="sec s${si++%5}"><h2>${esc(s.title)}</h2>${s.inst?`<div class="inst">${esc(s.inst)}</div>`:""}`;
      if(s.audio) h += `<div class="audio">🎧 <b>${esc(s.audio.label)}</b><br><small>Bài nghe phát 2 lượt, giữa hai lượt có 20 giây nghỉ. Em nghe hết 2 lượt rồi chọn đáp án nhé.</small><audio controls preload="none" src="${s.audio.src}"></audio></div>`;
      if(s.passage) h += `<div class="passage">${s.passage}</div>`;
      h += `</div>`;
      h += s.qs.map(q=>qHTML(q, s.layout)).join("");
    });
  });
  $("exam").innerHTML = h;
  $("submitBtn").classList.toggle("hidden", st.submitted);
  $("topSubmit").textContent = st.submitted ? "✓ Đã nộp – xem điểm" : "📤 Nộp bài";
  if(st.submitted) showScore(false);
}

/* ---------- Điểm ---------- */
function totals(){
  let mcqR=0, mcqN=0, auto=0, autoMax=0, pend=0, wrong=[];
  QS.forEach(q=>{
    const g = grade(q);
    if(q.type==="mcq"){ mcqN++; if(g.right) mcqR++; }
    if(g.pending){ pend += q.pts; return; }
    auto += g.pts; autoMax += q.pts;
    if(!g.right) wrong.push((q.partIdx===0?"":"TL")+q.n);
  });
  return {mcqR, mcqN, auto, autoMax, pend, wrong};
}
function showScore(scroll){
  const t = totals(), r = $("result");
  const mcqPts = t.mcqR*MCQ_PTS, shortPts = t.auto - mcqPts, shortMax = t.autoMax - t.mcqN*MCQ_PTS;
  r.classList.remove("hidden");
  r.innerHTML = `<div class="score">Điểm: ${vn(t.auto)} / ${vn(t.autoMax)}</div>
    <table>
      <tr><td>${(EXAM.labels||[])[0]||"Phần I – Trắc nghiệm"}</td><td><b>${vn(mcqPts)} / ${vn(t.mcqN*MCQ_PTS)}</b> (đúng ${t.mcqR}/${t.mcqN} câu)</td></tr>
      ${shortMax>0?`<tr><td>${(EXAM.labels||[])[1]||"Phần II – Sắp xếp &amp; viết lại câu"}</td><td><b>${vn(shortPts)} / ${vn(shortMax)}</b></td></tr>`:""}
      ${t.pend>0?`<tr><td>Phần II – Viết đoạn văn</td><td><b>cô chấm sau</b> (tối đa ${vn(t.pend)} điểm)</td></tr>`:""}
      <tr><td>Số lần thoát khỏi bài</td><td class="${st.exits?"exits":""}"><b>${st.exits||0}</b>${st.exits?" (đã gửi về cho cô Châu)":""}</td></tr>
    </table>
    <div style="margin-top:8px">${t.pend>0?`Điểm cả bài sẽ là ${vn(t.auto)} + điểm bài viết (thang ${TOTAL}). `:""}Kéo xuống để xem đáp án và giải thích từng câu: <b style="color:#145c34">nền xanh</b> là đúng, <b style="color:#8a1f28">nền đỏ</b> là sai.</div>`;
  if(scroll) r.scrollIntoView({behavior:"smooth",block:"start"});
}
let warned = false;
function submit(){
  if(st.submitted){ showScore(true); return; }
  const left = QS.filter(q=>!grade(q).done).map(q=>(q.partIdx===0?"":"TL ")+q.n);
  if(left.length && !warned){
    warned = true;
    const w = $("warn"); w.classList.remove("hidden");
    w.innerHTML = `Em còn ${left.length} câu chưa làm (${left.slice(0,12).join(", ")}${left.length>12?"…":""}). Làm tiếp nhé, hoặc bấm "Nộp bài" lần nữa để nộp luôn.`;
    w.scrollIntoView({behavior:"smooth",block:"center"}); return;
  }
  $("warn").classList.add("hidden");
  st.submitted = true; save(); render(); sendResult(); showScore(true); syncDl();
}
function sendResult(){
  if(st.sent || !SHEET_URL) return;
  const t = totals();
  const writing = QS.filter(q=>q.type==="essay").map(q=>`Câu ${q.n}: ${st.ans[q.key]||"(bỏ trống)"}`).join("\n\n");
  st.sent = true; save();
  fetch(SHEET_URL,{method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain;charset=utf-8"},
    body:JSON.stringify({name:student?student.name:"(chưa nhập tên)", grade:"6", part:EXAM.sheetName,
      score:vn(t.auto), total:`${vn(t.autoMax)} (+ ${vn(t.pend)} điểm viết cô chấm)`, done:QS.filter(q=>grade(q).done).length,
      wrong:t.wrong.join(", "), writing, exits:st.exits||0, exitLog:(st.log||[]).join("; ")})}).catch(()=>{});
}

/* ---------- Đồng hồ (chỉ để nhắc giờ, không tự nộp) ---------- */
function tick(){
  if(!st.start || st.submitted){ $("timer").textContent = st.submitted ? "Đã nộp" : `⏱ ${EXAM.minutes}:00`; return; }
  const left = Math.max(0, EXAM.minutes*60 - Math.floor((Date.now()-st.start)/1000));
  $("timer").textContent = left ? `⏱ ${Math.floor(left/60)}:${String(left%60).padStart(2,"0")}` : "⏱ Hết giờ – em nộp bài nhé";
}
setInterval(tick, 1000);

/* ---------- Sự kiện ---------- */
function instantCheck(k){
  if(!st.ans[k] && st.ans[k]!==0) return;
  st.chk = st.chk || {}; st.chk[k] = true; save();
  const q = QS.find(x=>x.key===k), el = $("q-"+k);
  if(el){ el.outerHTML = qHTML(q, q.secLayout); }
}
document.addEventListener("keydown", e=>{
  if(EXAM.instant && e.key==="Enter" && e.target.classList && e.target.classList.contains("line-in") && !st.submitted){ e.preventDefault(); instantCheck(e.target.dataset.k); }
});
document.addEventListener("click", e=>{
  const c = e.target.closest("[data-chk]");
  if(c && !st.submitted){ if(!st.start){ askName(); return; } instantCheck(c.dataset.chk); return; }
  const o = e.target.closest(".opt");
  if(o && !o.disabled && !st.submitted){
    if(!st.start){ askName(); return; }
    st.ans[o.dataset.k] = +o.dataset.o;
    if(EXAM.instant){ instantCheck(o.dataset.k); return; }
    save();
    o.parentElement.querySelectorAll(".opt").forEach(b=>b.classList.toggle("picked", b===o));
  }
});
document.addEventListener("input", e=>{
  const el = e.target.closest("[data-k]"); if(!el || st.submitted) return;
  if(!st.start){ el.value = st.ans[el.dataset.k]||""; askName(); return; }
  st.ans[el.dataset.k] = el.value; save();
  const wc = $("wc-"+el.dataset.k); if(wc){ const q = QS.find(x=>x.key===el.dataset.k); wc.textContent = `${words(el.value)} từ${q.words?` (yêu cầu ${q.words})`:""}`; }
});
$("submitBtn").onclick = submit;
$("topSubmit").onclick = submit;
$("resetBtn").onclick = ()=>{
  if(!confirmReset()) return;
  st = {ans:{}, submitted:false, start:null, sent:false, exits:0, log:[]}; save(); warned = false;
  $("result").classList.add("hidden"); render(); syncDl(); window.scrollTo(0,0); askName();
};
let resetArmed = 0;
function confirmReset(){
  if(Date.now()-resetArmed < 4000) return true;
  resetArmed = Date.now(); $("resetBtn").textContent = "Bấm lần nữa để xóa bài làm"; setTimeout(()=>$("resetBtn").textContent="Làm lại", 4000); return false;
}

/* ---------- Tên học sinh & bắt đầu làm bài ---------- */
function showWho(){ $("who").textContent = student ? `👤 ${student.name}` : "👤 Nhập tên"; }
function askName(){
  if(st.submitted) return;
  $("nameIn").value = student ? student.name : "";
  $("nameGo").textContent = st.start ? "Tiếp tục làm bài →" : "Bắt đầu làm bài →";
  $("nameErr").textContent = st.exits ? `Em đã thoát khỏi bài ${st.exits} lần. Cô Châu sẽ biết đấy!` : "";
  $("modal").classList.remove("hidden"); $("nameIn").focus();
}
$("who").onclick = ()=>{ if(!st.submitted) askName(); };
$("nameGo").onclick = ()=>{
  const name = $("nameIn").value.trim().replace(/\s+/g," ");
  if(name.length < 2){ $("nameErr").textContent = "Em nhập họ và tên nhé."; return; }
  student = {name, grade:(student&&student.grade)||"6"};
  try { localStorage.setItem("student", JSON.stringify(student)); } catch(e) {}
  $("modal").classList.add("hidden"); showWho();
  if(!st.start){ st.start = Date.now(); save(); tick(); }
  syncDl(); enterFs();
};
$("nameIn").addEventListener("keydown", e=>{ if(e.key==="Enter") $("nameGo").click(); });

/* ---------- Toàn màn hình & đếm số lần thoát ---------- */
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
const canFs = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
function enterFs(){
  const el = document.documentElement;
  try { const r = (el.requestFullscreen || el.webkitRequestFullscreen).call(el); if(r && r.catch) r.catch(()=>{}); } catch(e) {}
}
const active = () => st.start && !st.submitted;
let lastExit = 0;
function recordExit(why){
  if(!active()) return;
  const now = Date.now();
  if(now - lastExit < 1500) return;   /* thoát toàn màn hình + chuyển tab cùng lúc chỉ tính 1 lần */
  lastExit = now; st.lastExit = now;
  st.exits = (st.exits||0) + 1;
  const t = new Date(); st.log = (st.log||[]).concat(`${String(t.getHours()).padStart(2,"0")}:${String(t.getMinutes()).padStart(2,"0")} ${why}`);
  save(); showExit();
}
function showExit(){
  $("exitMsg").innerHTML = `Đây là lần thoát thứ <b class="exits">${st.exits}</b>.`;
  $("exitBox").classList.remove("hidden");
}
$("backFs").onclick = ()=>{ $("exitBox").classList.add("hidden"); enterFs(); };
["fullscreenchange","webkitfullscreenchange"].forEach(ev=>document.addEventListener(ev, ()=>{ if(!fsEl()) recordExit("thoát toàn màn hình"); }));
document.addEventListener("visibilitychange", ()=>{ if(document.hidden) recordExit("chuyển tab/ứng dụng"); });
/* Tải lại hoặc đóng rồi mở lại trang khi đang làm bài cũng tính là thoát */
/* Trang cũ vừa ghi "thoát toàn màn hình/chuyển tab" lúc tải lại (dưới 10 giây) → không tính thêm lần nữa */
if(active() && !(st.lastExit && Date.now() - st.lastExit < 10000)){ recordExit("tải lại / mở lại trang"); $("exitBox").classList.add("hidden"); }
if(!canFs) $("nameGo").insertAdjacentHTML("beforebegin", `<div style="color:var(--muted);font-size:14px;margin-bottom:8px">Máy này không hỗ trợ toàn màn hình; trang vẫn ghi lại mỗi lần em chuyển sang ứng dụng khác.</div>`);

/* ---------- Nút tải đề (Word) – ẩn trong lúc đang làm bài ---------- */
const DOCX = EXAM.docx || (location.pathname.replace(/\/(index\.html)?$/,"").split("/").pop() + ".docx");
const dlLink = cls => EXAM.lockDoc ? `<a class="${cls} dl-word" href="#" data-lockdoc>📄 Tải đề (Word)</a>` : `<a class="${cls} dl-word" href="${DOCX}" download>📄 Tải đề (Word)</a>`;
/* EXAM.lockDoc: file Word đặt dưới dạng DOCX + ".enc" (AES-GCM, khoá PBKDF2 từ mật khẩu) – phải nhập đúng mật khẩu mới tải được */
if(EXAM.lockDoc){
  document.body.insertAdjacentHTML("beforeend", `<div class="modal-bg hidden" id="pwBox" style="z-index:9999"><div class="modal"><h2>🔒 Tải đề (Word)</h2><div style="color:var(--muted)">Nhập mật khẩu cô Châu đưa để tải file Word.</div><input id="pwIn" type="password" placeholder="Mật khẩu" autocomplete="off"><div class="err" id="pwErr"></div><button class="big" style="width:100%" id="pwGo">Tải xuống</button><button class="pill" style="width:100%;margin-top:8px" id="pwNo">Đóng</button></div></div>`);
  document.addEventListener("click", e=>{ if(e.target.closest("[data-lockdoc]")){ e.preventDefault(); $("pwIn").value=""; $("pwErr").textContent=""; $("pwBox").classList.remove("hidden"); $("pwIn").focus(); } });
  $("pwNo").onclick = ()=>$("pwBox").classList.add("hidden");
  $("pwIn").addEventListener("keydown", e=>{ if(e.key==="Enter") $("pwGo").click(); });
  $("pwGo").onclick = async ()=>{ const pw=$("pwIn").value; if(!pw){ $("pwErr").textContent="Em nhập mật khẩu nhé."; return; }
    $("pwGo").disabled=true; $("pwErr").textContent="Đang mở file…";
    try{ const buf=new Uint8Array(await (await fetch(DOCX+".enc")).arrayBuffer()), C=crypto.subtle;
      const base=await C.importKey("raw",new TextEncoder().encode(pw),"PBKDF2",false,["deriveKey"]);
      const key=await C.deriveKey({name:"PBKDF2",salt:buf.slice(0,16),iterations:200000,hash:"SHA-256"},base,{name:"AES-GCM",length:256},false,["decrypt"]);
      let out; try{ out=await C.decrypt({name:"AES-GCM",iv:buf.slice(16,28)},key,buf.slice(28)); }catch(_){ $("pwErr").textContent="Sai mật khẩu rồi, em hỏi lại cô Châu nhé."; return; }
      const u=URL.createObjectURL(new Blob([out],{type:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"})), l=document.createElement("a");
      l.href=u; l.download=DOCX; document.body.appendChild(l); l.click(); l.remove(); setTimeout(()=>URL.revokeObjectURL(u),5000); $("pwBox").classList.add("hidden");
    }catch(_){ $("pwErr").textContent="Không tải được file, em thử lại nhé."; } finally{ $("pwGo").disabled=false; } };
}
$("timer").insertAdjacentHTML("beforebegin", dlLink("pill"));
$("nameGo").insertAdjacentHTML("afterend", `<div class="dl-modal">Muốn in đề ra giấy? ${dlLink("")}</div>`);
function syncDl(){ document.querySelectorAll(".dl-word").forEach(a=>a.classList.toggle("hidden", !!active())); }

showWho(); render(); tick(); syncDl();
if(!st.submitted) askName();
})();
