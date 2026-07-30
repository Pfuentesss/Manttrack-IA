"use strict";

const STORAGE_KEY = "manttrack_ia_v1";
const SESSION_KEY = "manttrack_session";
const USERS = [
  { email: "operador@manttrack.cl", password: "demo123", name: "Alex Operador", role: "Operador", initials: "AO" },
  { email: "tecnico@manttrack.cl", password: "demo123", name: "Camila Técnica", role: "Técnico", initials: "CT" },
  { email: "supervisor@manttrack.cl", password: "demo123", name: "Pablo Supervisor", role: "Supervisor", initials: "PS" }
];

const seedData = () => ({
  assets: [
    { id:"EQ-001", name:"Bomba centrífuga P-101", area:"Sala de bombas", type:"Bomba", status:"Operativo", criticality:"Alta", lastMaintenance:"2026-07-12" },
    { id:"EQ-002", name:"Motor eléctrico M-204", area:"Línea 2", type:"Motor", status:"Observación", criticality:"Media", lastMaintenance:"2026-06-28" },
    { id:"EQ-003", name:"Generador auxiliar G-01", area:"Servicios", type:"Generador", status:"Operativo", criticality:"Crítica", lastMaintenance:"2026-07-18" },
    { id:"EQ-004", name:"Compresor de aire C-03", area:"Taller", type:"Compresor", status:"Detenido", criticality:"Alta", lastMaintenance:"2026-05-22" },
    { id:"EQ-005", name:"Tablero eléctrico T-07", area:"Sala eléctrica", type:"Tablero", status:"Operativo", criticality:"Crítica", lastMaintenance:"2026-07-02" },
    { id:"EQ-006", name:"Ventilador extractor V-12", area:"Proceso", type:"Ventilador", status:"Operativo", criticality:"Baja", lastMaintenance:"2026-06-14" }
  ],
  incidents: [
    { id:"INC-001", assetId:"EQ-004", category:"Mecánica", description:"Ruido anormal y aumento de temperatura durante la operación.", priority:"Alta", score:10, reporter:"Alex Operador", createdAt:"2026-07-22T09:35:00", status:"En proceso", workOrderId:"OT-20260722-001", image:null },
    { id:"INC-002", assetId:"EQ-002", category:"Eléctrica", description:"Vibración intermitente y alarma de sobrecarga.", priority:"Media", score:7, reporter:"Alex Operador", createdAt:"2026-07-21T15:20:00", status:"Pendiente", workOrderId:"OT-20260721-002", image:null },
    { id:"INC-003", assetId:"EQ-001", category:"Hidráulica", description:"Filtración menor en unión de descarga.", priority:"Baja", score:3, reporter:"Camila Técnica", createdAt:"2026-07-20T11:12:00", status:"Cerrada", workOrderId:"OT-20260720-003", image:null }
  ],
  workOrders: [
    { id:"OT-20260722-001", incidentId:"INC-001", assetId:"EQ-004", priority:"Alta", status:"En proceso", assignedTo:"Camila Técnica", createdAt:"2026-07-22T09:36:00", dueAt:"2026-07-23T09:36:00", actions:"Inspección técnica, verificación de condiciones operacionales y corrección según procedimiento interno." },
    { id:"OT-20260721-002", incidentId:"INC-002", assetId:"EQ-002", priority:"Media", status:"Pendiente", assignedTo:"Sin asignar", createdAt:"2026-07-21T15:21:00", dueAt:"2026-07-24T15:21:00", actions:"Revisar condición del activo y registrar diagnóstico técnico." },
    { id:"OT-20260720-003", incidentId:"INC-003", assetId:"EQ-001", priority:"Baja", status:"Completada", assignedTo:"Camila Técnica", createdAt:"2026-07-20T11:13:00", dueAt:"2026-07-27T11:13:00", actions:"Control de filtración, revisión de unión y validación de operación." }
  ],
  events: [
    { id:"EV-001", type:"OT", title:"OT-20260722-001 actualizada a En proceso", detail:"Camila Técnica inició la intervención del compresor C-03.", createdAt:"2026-07-22T10:05:00" },
    { id:"EV-002", type:"Incidencia", title:"Nueva incidencia INC-002", detail:"Se generó una OT de prioridad Media para Motor M-204.", createdAt:"2026-07-21T15:21:00" },
    { id:"EV-003", type:"Cierre", title:"OT-20260720-003 completada", detail:"La reparación fue validada y el activo quedó operativo.", createdAt:"2026-07-20T16:40:00" }
  ]
});

let state = loadState();
let currentUser = loadSession();
let lastAnalysis = null;
let pendingImage = null;

const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
const fmtDate = (iso) => new Intl.DateTimeFormat("es-CL", { dateStyle:"medium", timeStyle:"short" }).format(new Date(iso));
const fmtDateOnly = (iso) => new Intl.DateTimeFormat("es-CL", { dateStyle:"medium" }).format(new Date(iso));
const safe = (value="") => String(value).replace(/[&<>'"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]));
const slug = (value) => String(value).replaceAll(" ","-");
const assetById = id => state.assets.find(a => a.id === id) || { name:"Activo no disponible", area:"-", id };

function loadState(){
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || seedData(); }
  catch { return seedData(); }
}
function saveState(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function loadSession(){
  try { const email = sessionStorage.getItem(SESSION_KEY); return USERS.find(u => u.email === email) || null; }
  catch { return null; }
}
function showToast(message){
  const toast = $("#toast"); toast.textContent = message; toast.classList.add("show");
  clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove("show"), 2600);
}
function nowIso(){ return new Date().toISOString(); }
function nextId(prefix, collection){
  const max = collection.reduce((m, item) => Math.max(m, Number((item.id.match(/(\d+)$/)||[0,0])[1])),0);
  return `${prefix}-${String(max+1).padStart(3,"0")}`;
}
function nextOtId(){
  const d = new Date(); const day = `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,"0")}${String(d.getDate()).padStart(2,"0")}`;
  const sameDay = state.workOrders.filter(o => o.id.includes(day)).length + 1;
  return `OT-${day}-${String(sameDay).padStart(3,"0")}`;
}
function dueDateFor(priority){
  const hours = {"Crítica":4,"Alta":24,"Media":72,"Baja":168}[priority] || 72;
  return new Date(Date.now() + hours*3600000).toISOString();
}
function getRecommendations(category, priority){
  const base = {
    "Mecánica":["Detener el equipo cuando existan condiciones inseguras o daño progresivo.","Aplicar el procedimiento interno de aislamiento antes de intervenir.","Verificar condición general, ruidos, vibraciones y elementos visibles."],
    "Eléctrica":["Restringir el acceso y aplicar el procedimiento interno de seguridad eléctrica.","Solicitar revisión por personal autorizado.","Registrar alarmas, protecciones activadas y condiciones previas al evento."],
    "Hidráulica":["Controlar el área y evitar la propagación de fluidos.","Aplicar el procedimiento interno de aislamiento del sistema.","Revisar conexiones, sellos y evidencia de pérdida."],
    "Instrumentación":["Confirmar la lectura mediante un medio de verificación disponible.","Revisar conexiones y estado visible del instrumento.","Registrar la desviación y la condición operacional asociada."],
    "Estructural":["Delimitar el área cuando exista riesgo para personas o continuidad operacional.","Solicitar inspección técnica competente.","Registrar ubicación, extensión y evolución visible del daño."],
    "Otra":["Aplicar controles preventivos según el procedimiento interno.","Solicitar evaluación del área de mantenimiento.","Mantener evidencia y trazabilidad de la condición detectada."]
  }[category] || [];
  if(priority === "Crítica") base.unshift("Escalar inmediatamente a supervisión y activar el protocolo de contingencia de la organización.");
  return base;
}
function analyzeCriticality(values){
  const safety = Number(values.safety || 0);
  const production = Number(values.production || 0);
  const environment = Number(values.environment || 0);
  const stopped = values.stopped ? 3 : 0;
  const recurrence = values.recurrence ? 1 : 0;
  const damage = values.damage ? 1 : 0;
  const score = safety + production + environment + stopped + recurrence + damage;
  const priority = score >= 12 ? "Crítica" : score >= 8 ? "Alta" : score >= 4 ? "Media" : "Baja";
  const confidence = Math.min(96, 68 + score * 2);
  return { score, priority, confidence, recommendations:getRecommendations(values.category, priority) };
}

function init(){
  bindLogin();
  bindGlobal();
  if(currentUser) enterApp(); else showLogin();
}
function bindLogin(){
  $("#loginForm").addEventListener("submit", e => {
    e.preventDefault();
    const email = $("#loginEmail").value.trim().toLowerCase();
    const password = $("#loginPassword").value;
    const user = USERS.find(u => u.email === email && u.password === password);
    if(!user){ showToast("Credenciales incorrectas. Use una cuenta demo."); return; }
    currentUser = user; sessionStorage.setItem(SESSION_KEY, user.email); enterApp();
  });
  $$(".demo-btn").forEach(btn => btn.addEventListener("click", () => {
    $("#loginEmail").value = btn.dataset.email; $("#loginPassword").value = "demo123";
  }));
}
function bindGlobal(){
  $$(".nav-item").forEach(btn => btn.addEventListener("click", () => openPage(btn.dataset.page)));
  $("#logoutBtn").addEventListener("click", () => { sessionStorage.removeItem(SESSION_KEY); currentUser=null; showLogin(); });
  $("#seedBtn").addEventListener("click", () => { if(confirm("¿Restablecer todos los datos de demostración?")){ state=seedData(); saveState(); renderAll(); showToast("Datos de demostración restablecidos"); } });
  $("#menuBtn").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
  $("#modalClose").addEventListener("click", () => $("#modal").close());
}
function showLogin(){ $("#appShell").classList.add("hidden"); $("#loginScreen").classList.remove("hidden"); }
function enterApp(){
  $("#loginScreen").classList.add("hidden"); $("#appShell").classList.remove("hidden");
  $("#sidebarUser").textContent=currentUser.name; $("#sidebarRole").textContent=currentUser.role; $("#sidebarAvatar").textContent=currentUser.initials;
  renderAll(); openPage("dashboard");
}
function openPage(page){
  $$(".page").forEach(p => p.classList.toggle("active", p.id === `page-${page}`));
  $$(".nav-item").forEach(n => n.classList.toggle("active", n.dataset.page === page));
  const labels={dashboard:["VISIÓN GENERAL","Dashboard"],report:["NUEVA INCIDENCIA","Reportar una falla"],workorders:["GESTIÓN OPERACIONAL","Órdenes de trabajo"],assets:["GESTIÓN DE ACTIVOS","Equipos"],history:["TRAZABILIDAD","Historial de actividad"],data:["ADMINISTRACIÓN","Datos y respaldo"]};
  $("#pageEyebrow").textContent=labels[page][0]; $("#pageTitle").textContent=labels[page][1];
  $("#sidebar").classList.remove("open");
  if(page === "report") renderReport();
}
function renderAll(){ renderDashboard(); renderReport(); renderWorkOrders(); renderAssets(); renderHistory(); renderData(); }

function renderDashboard(){
  const open = state.workOrders.filter(o=>!["Completada","Cerrada"].includes(o.status));
  const critical = open.filter(o=>o.priority==="Crítica").length;
  const inProcess = open.filter(o=>o.status==="En proceso").length;
  const closed = state.workOrders.filter(o=>o.status==="Completada").length;
  const availability = Math.round(state.assets.filter(a=>a.status==="Operativo").length/state.assets.length*100);
  const priorityCounts = ["Crítica","Alta","Media","Baja"].map(p=>({p,n:open.filter(o=>o.priority===p).length}));
  const max = Math.max(1,...priorityCounts.map(x=>x.n));
  $("#page-dashboard").innerHTML = `
    <div class="page-head"><div><h3>Estado general del mantenimiento</h3><p>Información actualizada a partir de los registros del prototipo.</p></div><button class="btn btn-primary" onclick="openPage('report')">＋ Nueva incidencia</button></div>
    <div class="kpi-grid">
      ${kpi("OT abiertas",open.length,"▤","Pendientes de cierre")}
      ${kpi("Críticas",critical,"⚠","Requieren atención prioritaria")}
      ${kpi("En proceso",inProcess,"⚙","Trabajos actualmente activos")}
      ${kpi("Disponibilidad",`${availability}%`,"✓",`${closed} OT completadas`)}
    </div>
    <div class="dashboard-grid">
      <div class="card">
        <div class="card-title"><h3>Órdenes abiertas por prioridad</h3><span>${open.length} total</span></div>
        <div class="bar-chart">${priorityCounts.map((x,i)=>`<div class="bar-row"><span>${x.p}</span><div class="bar-track"><div class="bar-fill ${i===0?'red':i===1?'amber':i===3?'green':''}" style="width:${x.n/max*100}%"></div></div><strong>${x.n}</strong></div>`).join("")}</div>
      </div>
      <div class="card">
        <div class="card-title"><h3>Condición de activos</h3><span>${state.assets.length} equipos</span></div>
        <div class="bar-chart">
          ${["Operativo","Observación","Detenido"].map((s,i)=>{const n=state.assets.filter(a=>a.status===s).length;return `<div class="bar-row"><span>${s}</span><div class="bar-track"><div class="bar-fill ${i===1?'amber':i===2?'red':'green'}" style="width:${n/state.assets.length*100}%"></div></div><strong>${n}</strong></div>`}).join("")}
        </div>
      </div>
    </div>
    <div class="card" style="margin-top:18px">
      <div class="card-title"><h3>Órdenes recientes</h3><button class="action-btn" onclick="openPage('workorders')">Ver todas</button></div>
      ${workOrderTable(state.workOrders.slice().sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).slice(0,5))}
    </div>`;
}
function kpi(label,value,icon,sub){ return `<article class="kpi-card"><div class="kpi-top"><span>${label}</span><div class="kpi-icon">${icon}</div></div><strong>${value}</strong><span>${sub}</span></article>`; }

function renderReport(){
  pendingImage=null; lastAnalysis=null;
  $("#page-report").innerHTML = `
    <div class="page-head"><div><h3>Registro de incidencia</h3><p>Complete la información observada. El sistema evaluará la criticidad antes de generar la OT.</p></div></div>
    <div class="form-layout">
      <form id="incidentForm" class="card form-card">
        <div class="form-grid">
          <label class="field">Código o equipo
            <div style="display:flex;gap:8px"><select id="assetId" required style="flex:1"><option value="">Seleccione un activo</option>${state.assets.map(a=>`<option value="${a.id}">${a.id} · ${safe(a.name)}</option>`).join("")}</select><button type="button" id="scanQrBtn" class="btn btn-soft">Escanear QR</button></div>
          </label>
          <label class="field">Categoría
            <select id="category" required><option>Mecánica</option><option>Eléctrica</option><option>Hidráulica</option><option>Instrumentación</option><option>Estructural</option><option>Otra</option></select>
          </label>
          <label class="field full">Descripción de la condición
            <textarea id="description" rows="4" minlength="12" placeholder="Describa síntomas, alarmas y condiciones observadas..." required></textarea><small>No incluya diagnósticos no verificados; registre hechos observables.</small>
          </label>
          <div class="field full"><span>Riesgo para personas</span><div class="radio-grid">${radios("safety",[["0","Sin riesgo visible"],["3","Riesgo moderado"],["6","Riesgo alto"]])}</div></div>
          <div class="field full"><span>Impacto en producción</span><div class="radio-grid">${radios("production",[["0","Sin impacto"],["2","Impacto parcial"],["4","Detención total"]])}</div></div>
          <div class="field full"><span>Riesgo ambiental</span><div class="radio-grid">${radios("environment",[["0","Sin riesgo visible"],["2","Controlable"],["4","Significativo"]])}</div></div>
          <label class="field"><span><input id="stopped" type="checkbox" /> Equipo detenido</span></label>
          <label class="field"><span><input id="recurrence" type="checkbox" /> Falla recurrente</span></label>
          <label class="field"><span><input id="damage" type="checkbox" /> Daño visible</span></label>
          <div class="field full upload-zone">
            <label for="photo"><strong>Adjuntar evidencia fotográfica</strong><br><small>JPG o PNG. La imagen se comprime antes de guardarse.</small></label>
            <input id="photo" type="file" accept="image/*" capture="environment" />
            <img id="uploadPreview" class="upload-preview hidden" alt="Vista previa de la evidencia" />
          </div>
        </div>
        <div style="display:flex;gap:10px;justify-content:flex-end"><button type="button" id="analyzeBtn" class="btn btn-soft">Analizar criticidad</button><button id="createIncidentBtn" type="submit" class="btn btn-primary" disabled>Generar incidencia y OT</button></div>
      </form>
      <aside id="analysisPanel" class="card analysis-panel"><div class="analysis-empty"><div style="font-size:2rem">◎</div><strong>Análisis pendiente</strong><p>Complete el formulario y seleccione “Analizar criticidad”.</p></div></aside>
    </div>`;
  $("#incidentForm").addEventListener("submit", createIncident);
  $("#analyzeBtn").addEventListener("click", runAnalysis);
  $("#photo").addEventListener("change", handlePhoto);
  $("#scanQrBtn").addEventListener("click", scanQr);
}
function radios(name, values){ return values.map(([v,l],i)=>`<div class="radio-card"><input type="radio" id="${name}${i}" name="${name}" value="${v}" ${i===0?'checked':''}><label for="${name}${i}">${l}</label></div>`).join(""); }
function formValues(){
  return { assetId:$("#assetId").value, category:$("#category").value, description:$("#description").value.trim(), safety:Number($("input[name=safety]:checked").value), production:Number($("input[name=production]:checked").value), environment:Number($("input[name=environment]:checked").value), stopped:$("#stopped").checked, recurrence:$("#recurrence").checked, damage:$("#damage").checked };
}
function runAnalysis(){
  const values=formValues();
  if(!values.assetId || values.description.length<12){ showToast("Seleccione el equipo y escriba una descripción de al menos 12 caracteres."); return; }
  lastAnalysis=analyzeCriticality(values);
  const percentage=Math.min(100, Math.round(lastAnalysis.score/18*100));
  $("#analysisPanel").innerHTML=`<div class="analysis-result"><div class="score-ring" style="--score:${percentage}"><span><strong>${lastAnalysis.score}</strong><small>de 18</small></span></div><div style="text-align:center"><span class="badge priority-${lastAnalysis.priority}">${lastAnalysis.priority}</span><h3 style="margin:10px 0 3px">Criticidad ${lastAnalysis.priority.toLowerCase()}</h3><p style="margin:0;color:var(--muted);font-size:.78rem">Confianza del análisis: ${lastAnalysis.confidence}%</p></div><div class="analysis-meta"><div class="meta-box"><span>Tiempo objetivo</span><strong>${{"Crítica":"4 horas","Alta":"24 horas","Media":"72 horas","Baja":"7 días"}[lastAnalysis.priority]}</strong></div><div class="meta-box"><span>Acción</span><strong>Generar OT</strong></div></div><div><strong style="font-size:.82rem">Recomendaciones preliminares</strong><ul class="recommendations">${lastAnalysis.recommendations.map(r=>`<li>${safe(r)}</li>`).join("")}</ul></div><small style="color:var(--muted)">El análisis es un apoyo y no reemplaza la evaluación de personal competente ni los procedimientos internos.</small></div>`;
  $("#createIncidentBtn").disabled=false;
}
async function handlePhoto(e){
  const file=e.target.files[0]; if(!file) return;
  pendingImage=await compressImage(file); $("#uploadPreview").src=pendingImage; $("#uploadPreview").classList.remove("hidden");
}
function compressImage(file){
  return new Promise((resolve,reject)=>{ const reader=new FileReader(); reader.onerror=reject; reader.onload=()=>{ const img=new Image(); img.onload=()=>{ let w=img.width,h=img.height; const max=900; if(Math.max(w,h)>max){ const r=max/Math.max(w,h); w=Math.round(w*r);h=Math.round(h*r); } const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;canvas.getContext("2d").drawImage(img,0,0,w,h);resolve(canvas.toDataURL("image/jpeg",.72));}; img.src=reader.result;}; reader.readAsDataURL(file); });
}
function createIncident(e){
  e.preventDefault(); if(!lastAnalysis){ showToast("Primero ejecute el análisis de criticidad."); return; }
  const v=formValues(); const incidentId=nextId("INC",state.incidents); const otId=nextOtId(); const created=nowIso();
  const incident={id:incidentId,assetId:v.assetId,category:v.category,description:v.description,priority:lastAnalysis.priority,score:lastAnalysis.score,reporter:currentUser.name,createdAt:created,status:"Pendiente",workOrderId:otId,image:pendingImage};
  const ot={id:otId,incidentId,assetId:v.assetId,priority:lastAnalysis.priority,status:"Pendiente",assignedTo:"Sin asignar",createdAt:created,dueAt:dueDateFor(lastAnalysis.priority),actions:lastAnalysis.recommendations.join(" ")};
  state.incidents.unshift(incident); state.workOrders.unshift(ot); state.events.unshift({id:nextId("EV",state.events),type:"Incidencia",title:`Nueva incidencia ${incidentId}`,detail:`Se generó ${otId} con prioridad ${lastAnalysis.priority} para ${assetById(v.assetId).name}.`,createdAt:created});
  if(lastAnalysis.priority === "Crítica") assetById(v.assetId).status="Detenido";
  saveState(); renderAll(); showToast(`${incidentId} y ${otId} creadas correctamente`); openPage("workorders");
}
async function scanQr(){
  if(!("BarcodeDetector" in window)){ const code=prompt("Este navegador no admite lectura QR directa. Ingrese el código del equipo (ej.: EQ-003):"); setAssetCode(code); return; }
  try{
    const detector=new BarcodeDetector({formats:["qr_code"]}); const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}}); const video=$("#qrVideo");video.srcObject=stream;video.classList.remove("hidden");await video.play();showToast("Apunte la cámara al código QR");
    const started=Date.now(); const tick=async()=>{ if(Date.now()-started>15000){stream.getTracks().forEach(t=>t.stop());video.classList.add("hidden");showToast("No se detectó un código. Use la selección manual.");return;} const codes=await detector.detect(video);if(codes.length){stream.getTracks().forEach(t=>t.stop());video.classList.add("hidden");setAssetCode(codes[0].rawValue);return;}requestAnimationFrame(tick);};tick();
  }catch{ showToast("No fue posible acceder a la cámara. Use la selección manual."); }
}
function setAssetCode(code){ const asset=state.assets.find(a=>a.id.toLowerCase()===String(code||"").trim().toLowerCase()); if(asset){$("#assetId").value=asset.id;showToast(`${asset.id} seleccionado`);} else if(code) showToast("Código de equipo no encontrado"); }

function renderWorkOrders(){
  $("#page-workorders").innerHTML=`<div class="page-head"><div><h3>Gestión de órdenes</h3><p>Asigne responsables, actualice estados y consulte el detalle de cada intervención.</p></div><button class="btn btn-primary" onclick="openPage('report')">＋ Nueva incidencia</button></div><div class="filters"><input id="otSearch" placeholder="Buscar OT o equipo"><select id="otStatus"><option value="">Todos los estados</option><option>Pendiente</option><option>Asignada</option><option>En proceso</option><option>Completada</option></select><select id="otPriority"><option value="">Todas las prioridades</option><option>Crítica</option><option>Alta</option><option>Media</option><option>Baja</option></select></div><div id="otTableCard" class="card"></div>`;
  const refresh=()=>{ const q=$("#otSearch").value.toLowerCase(); const status=$("#otStatus").value; const priority=$("#otPriority").value; const rows=state.workOrders.filter(o=>(!q || `${o.id} ${o.assetId} ${assetById(o.assetId).name}`.toLowerCase().includes(q))&&(!status||o.status===status)&&(!priority||o.priority===priority)); $("#otTableCard").innerHTML=workOrderTable(rows,true); };
  $("#otSearch").addEventListener("input",refresh);$("#otStatus").addEventListener("change",refresh);$("#otPriority").addEventListener("change",refresh);refresh();
}
function workOrderTable(rows,actions=false){
  if(!rows.length)return `<div class="empty-state"><strong>No hay órdenes para mostrar</strong>Ajuste los filtros o genere una nueva incidencia.</div>`;
  return `<div class="table-wrap"><table class="data-table"><thead><tr><th>Orden</th><th>Equipo</th><th>Prioridad</th><th>Estado</th><th>Responsable</th><th>Vencimiento</th>${actions?'<th>Acciones</th>':''}</tr></thead><tbody>${rows.map(o=>`<tr><td><div class="cell-main">${o.id}</div><div class="cell-sub">${o.incidentId}</div></td><td><div class="cell-main">${safe(assetById(o.assetId).name)}</div><div class="cell-sub">${o.assetId} · ${safe(assetById(o.assetId).area)}</div></td><td><span class="badge priority-${o.priority}">${o.priority}</span></td><td><span class="badge status-${slug(o.status)}">${o.status}</span></td><td>${safe(o.assignedTo)}</td><td>${fmtDateOnly(o.dueAt)}</td>${actions?`<td><button class="action-btn" onclick="showWorkOrder('${o.id}')">Ver / editar</button></td>`:''}</tr>`).join("")}</tbody></table></div>`;
}
function showWorkOrder(id){
  const o=state.workOrders.find(x=>x.id===id); const inc=state.incidents.find(x=>x.id===o.incidentId); const asset=assetById(o.assetId); $("#modalTitle").textContent=`${o.id} · ${asset.name}`;
  $("#modalBody").innerHTML=`<div class="detail-grid"><div class="detail-box"><span>Prioridad</span><strong>${o.priority}</strong></div><div class="detail-box"><span>Estado actual</span><strong>${o.status}</strong></div><div class="detail-box"><span>Creada</span><strong>${fmtDate(o.createdAt)}</strong></div><div class="detail-box"><span>Vencimiento</span><strong>${fmtDate(o.dueAt)}</strong></div></div><div class="detail-description"><strong>Condición reportada</strong><p>${safe(inc?.description||"")}</p><strong>Acciones preliminares</strong><p>${safe(o.actions)}</p></div>${inc?.image?`<img class="detail-image" src="${inc.image}" alt="Evidencia de la incidencia">`:''}<form id="updateOtForm" class="form-grid" style="margin-top:16px"><label class="field">Responsable<select id="assignedTo"><option>Sin asignar</option>${USERS.filter(u=>u.role==="Técnico").map(u=>`<option ${o.assignedTo===u.name?'selected':''}>${u.name}</option>`).join("")}</select></label><label class="field">Estado<select id="otNewStatus">${["Pendiente","Asignada","En proceso","Completada"].map(s=>`<option ${o.status===s?'selected':''}>${s}</option>`).join("")}</select></label><div class="field full"><button class="btn btn-primary" type="submit">Guardar cambios</button></div></form>`;
  $("#updateOtForm").addEventListener("submit",e=>{e.preventDefault();const prev=o.status;o.assignedTo=$("#assignedTo").value;o.status=$("#otNewStatus").value;if(o.status==="Completada"){inc.status="Cerrada";asset.status="Operativo";}else{inc.status=o.status;}state.events.unshift({id:nextId("EV",state.events),type:"OT",title:`${o.id} actualizada`,detail:`Estado: ${prev} → ${o.status}. Responsable: ${o.assignedTo}.`,createdAt:nowIso()});saveState();$("#modal").close();renderAll();openPage("workorders");showToast("Orden de trabajo actualizada");}); $("#modal").showModal();
}

function renderAssets(){
  $("#page-assets").innerHTML=`<div class="page-head"><div><h3>Registro de equipos</h3><p>Activos asociados a incidencias, órdenes de trabajo e historial.</p></div><button id="addAssetBtn" class="btn btn-primary">＋ Agregar equipo</button></div><div class="asset-grid">${state.assets.map(a=>`<article class="card asset-card"><div class="asset-card-top"><div class="asset-icon">⚙</div><span class="badge status-${slug(a.status)}">${a.status}</span></div><h4>${safe(a.name)}</h4><p>${a.id} · ${safe(a.area)}</p><div class="asset-details"><div><span>Tipo</span><strong>${safe(a.type)}</strong></div><div><span>Criticidad</span><strong>${a.criticality}</strong></div><div><span>Últ. mantenimiento</span><strong>${fmtDateOnly(a.lastMaintenance)}</strong></div><div><span>OT asociadas</span><strong>${state.workOrders.filter(o=>o.assetId===a.id).length}</strong></div></div></article>`).join("")}</div>`;
  $("#addAssetBtn").addEventListener("click",showAssetForm);
}
function showAssetForm(){
  $("#modalTitle").textContent="Agregar equipo"; $("#modalBody").innerHTML=`<form id="assetForm" class="form-grid"><label class="field">Código<input id="newAssetId" placeholder="EQ-007" required></label><label class="field">Nombre<input id="newAssetName" required></label><label class="field">Área<input id="newAssetArea" required></label><label class="field">Tipo<input id="newAssetType" required></label><label class="field">Estado<select id="newAssetStatus"><option>Operativo</option><option>Observación</option><option>Detenido</option></select></label><label class="field">Criticidad<select id="newAssetCrit"><option>Baja</option><option>Media</option><option>Alta</option><option>Crítica</option></select></label><label class="field full">Último mantenimiento<input id="newAssetDate" type="date" value="${new Date().toISOString().slice(0,10)}" required></label><div class="field full"><button class="btn btn-primary">Guardar equipo</button></div></form>`;
  $("#assetForm").addEventListener("submit",e=>{e.preventDefault();const id=$("#newAssetId").value.trim().toUpperCase();if(state.assets.some(a=>a.id===id)){showToast("El código ya existe");return;}state.assets.push({id,name:$("#newAssetName").value.trim(),area:$("#newAssetArea").value.trim(),type:$("#newAssetType").value.trim(),status:$("#newAssetStatus").value,criticality:$("#newAssetCrit").value,lastMaintenance:$("#newAssetDate").value});saveState();$("#modal").close();renderAll();openPage("assets");showToast("Equipo agregado");}); $("#modal").showModal();
}

function renderHistory(){
  const events=state.events.slice().sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
  $("#page-history").innerHTML=`<div class="page-head"><div><h3>Trazabilidad del sistema</h3><p>Cada registro mantiene fecha, evento y detalle para apoyar la mejora continua.</p></div></div><div class="card"><div class="timeline">${events.map(e=>`<div class="timeline-item"><div class="timeline-dot"></div><div class="timeline-content"><time>${fmtDate(e.createdAt)}</time><strong>${safe(e.title)}</strong><p>${safe(e.detail)}</p></div></div>`).join("")}</div></div>`;
}
function renderData(){
  $("#page-data").innerHTML=`<div class="page-head"><div><h3>Portabilidad y respaldo</h3><p>Exporte los registros del prototipo o importe un respaldo previamente generado.</p></div></div><div class="data-actions"><article class="card data-action"><div class="big-icon">⇩</div><h3>Exportar JSON</h3><p>Respaldo completo de equipos, incidencias, órdenes e historial.</p><button id="exportJsonBtn" class="btn btn-primary">Descargar respaldo</button></article><article class="card data-action"><div class="big-icon">▦</div><h3>Exportar OT a CSV</h3><p>Archivo compatible con Excel para analizar las órdenes de trabajo.</p><button id="exportCsvBtn" class="btn btn-primary">Descargar CSV</button></article><article class="card data-action"><div class="big-icon">⇧</div><h3>Importar respaldo</h3><p>Restaura un archivo JSON generado por esta misma aplicación.</p><label class="btn btn-soft" for="importFile">Seleccionar archivo</label><input id="importFile" type="file" accept="application/json" class="hidden"></article></div><div class="card" style="margin-top:18px"><div class="card-title"><h3>Alcance técnico del prototipo</h3></div><p style="color:var(--muted);line-height:1.7">La aplicación funciona de manera local y persiste los datos en el navegador. Implementa registro de activos, reporte de fallas, evidencia fotográfica, análisis de criticidad mediante reglas transparentes, generación automática de OT, actualización de estados, trazabilidad y exportación. Una implementación productiva requeriría autenticación segura, base de datos centralizada, servidor, control de permisos, respaldo corporativo, integración ERP/CMMS y un modelo de inteligencia artificial entrenado con datos validados.</p></div>`;
  $("#exportJsonBtn").addEventListener("click",()=>downloadFile("manttrack_respaldo.json",JSON.stringify(state,null,2),"application/json"));
  $("#exportCsvBtn").addEventListener("click",exportCsv); $("#importFile").addEventListener("change",importJson);
}
function downloadFile(name,content,type){const blob=new Blob([content],{type});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();URL.revokeObjectURL(a.href);}
function exportCsv(){const header=["OT","Incidencia","Equipo","Prioridad","Estado","Responsable","Creada","Vencimiento"];const rows=state.workOrders.map(o=>[o.id,o.incidentId,o.assetId,o.priority,o.status,o.assignedTo,o.createdAt,o.dueAt]);const csv=[header,...rows].map(r=>r.map(v=>`"${String(v).replaceAll('"','""')}"`).join(";")).join("\n");downloadFile("manttrack_ordenes.csv","\ufeff"+csv,"text/csv;charset=utf-8");}
function importJson(e){const file=e.target.files[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{try{const parsed=JSON.parse(reader.result);if(!parsed.assets||!parsed.workOrders||!parsed.incidents)throw new Error();state=parsed;saveState();renderAll();showToast("Respaldo importado correctamente");}catch{showToast("El archivo no corresponde a un respaldo válido");}};reader.readAsText(file);}

window.openPage=openPage; window.showWorkOrder=showWorkOrder;
init();
