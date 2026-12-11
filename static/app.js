const $ = id => document.getElementById(id);
let categoryChart, priorityChart, latestReply = "";
const categories = ["Billing","Bug report","Account","Order","Delivery","Refund","Other"];
const teams = ["Payments team","Technical support","Account team","Order support","Delivery team","General support"];
function notice(message, error=false){$("notice").textContent=message; $("notice").style.color=error?"#c34b3c":"#168b69";}
function escapeHtml(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function setupFilters(){
  categories.forEach(v=>$("filterCategory").add(new Option(v,v)));
  teams.forEach(v=>$("filterTeam").add(new Option(v,v)));
}
async function api(url, options={}){const r=await fetch(url,options);const data=await r.json();if(!r.ok)throw new Error(data.error||"Request failed");return data;}
function showResult(data){
  $("latest").classList.remove("hidden");$("ticketId").textContent=`Ticket #${data.id}`;
  const values=[["Category",data.category],["Priority",data.priority],["Sentiment",data.sentiment],["Assigned team",data.team]];
  $("resultGrid").innerHTML=values.map(([k,v])=>`<div class="result-item"><span>${k}</span><strong>${escapeHtml(v)}</strong></div>`).join("");
  latestReply=data.reply;$("replyText").textContent=data.reply;
  $("latest").scrollIntoView({behavior:"smooth",block:"nearest"});
}
async function triage(){
  const text=$("ticketText").value.trim();if(!text){notice("Enter a ticket message first.",true);return;}
  $("triageBtn").disabled=true;$("triageBtn").textContent="Analysing…";
  try{const data=await api("/api/triage",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text})});showResult(data);notice("Ticket classified and saved.");await refresh();}
  catch(e){notice(e.message,true);}finally{$("triageBtn").disabled=false;$("triageBtn").textContent="✦ Triage ticket";}
}
async function uploadCsv(){
  const file=$("csvFile").files[0];if(!file){notice("Choose a CSV file first.",true);return;}
  const fd=new FormData();fd.append("file",file);$("uploadBtn").disabled=true;$("uploadBtn").textContent="Uploading…";
  try{const data=await api("/api/triage/batch",{method:"POST",body:fd});if(data.results.length)showResult(data.results[data.results.length-1]);notice(`${data.results.length} ticket(s) processed. ${data.errors.length} row error(s).`,data.errors.length>0);await refresh();}
  catch(e){notice(e.message,true);}finally{$("uploadBtn").disabled=false;$("uploadBtn").textContent="Upload & triage";}
}
function renderTable(rows){
  $("ticketRows").innerHTML=rows.length?rows.map(t=>`<tr><td title="${escapeHtml(t.ticket_text)}">${escapeHtml(t.ticket_text)}</td><td>${escapeHtml(t.category)}</td><td><span class="tag ${t.priority.toLowerCase()}">${t.priority}</span></td><td>${escapeHtml(t.sentiment)}</td><td>${escapeHtml(t.team)}</td></tr>`).join(""):`<tr><td colspan="5" class="empty">No matching tickets.</td></tr>`;
}
async function refresh(){
  const params=new URLSearchParams({category:$("filterCategory").value,priority:$("filterPriority").value,team:$("filterTeam").value});
  const [rows,stats]=await Promise.all([api("/api/tickets?"+params),api("/api/stats")]);renderTable(rows);
  $("totalCount").textContent=stats.total;$("categoryCount").textContent=stats.categories.length;
  $("urgentCount").textContent=stats.priorities.filter(x=>["P1","P2"].includes(x.priority)).reduce((s,x)=>s+x.count,0);
  const labels=categories;const catCounts=labels.map(label=>stats.categories.find(x=>x.category===label)?.count||0);
  const priLabels=["P1","P2","P3","P4"];const priCounts=priLabels.map(label=>stats.priorities.find(x=>x.priority===label)?.count||0);
  if(categoryChart)categoryChart.destroy();if(priorityChart)priorityChart.destroy();
  categoryChart=new Chart($("categoryChart"),{type:"bar",data:{labels,datasets:[{label:"Tickets",data:catCounts,backgroundColor:"#667cf5",borderRadius:6}]},options:{plugins:{legend:{display:false}},scales:{y:{beginAtZero:true,ticks:{precision:0}}}}});
  priorityChart=new Chart($("priorityChart"),{type:"doughnut",data:{labels:priLabels,datasets:[{data:priCounts,backgroundColor:["#e66b58","#f2b35d","#657cf0","#42a98a"],borderWidth:0}]},options:{plugins:{legend:{position:"bottom"}}}});
}
$("triageBtn").addEventListener("click",triage);$("uploadBtn").addEventListener("click",uploadCsv);
$("refreshBtn").addEventListener("click",refresh);
["filterCategory","filterPriority","filterTeam"].forEach(id=>$(id).addEventListener("change",refresh));
$("copyBtn").addEventListener("click",async()=>{await navigator.clipboard.writeText(latestReply);$("copyBtn").textContent="Copied!";setTimeout(()=>$("copyBtn").textContent="Copy reply",1500);});
$("sampleBtn").addEventListener("click",()=>{$("ticketText").value="Hi, I was charged twice for my March subscription. Please refund one payment today. This is urgent. Order #10482";});
$("evaluateBtn").addEventListener("click",async()=>{$("evaluateBtn").disabled=true;$("evaluationResult").textContent="Evaluating labelled tickets…";
 try{const d=await api("/api/evaluate",{method:"POST"});$("evaluationResult").innerHTML=`Overall field accuracy: <strong>${d.accuracy}%</strong> across ${d.sample_size} tickets · `+Object.entries(d.field_accuracy).map(([k,v])=>`${k}: ${v}%`).join(" · ");}
 catch(e){$("evaluationResult").textContent=e.message;}finally{$("evaluateBtn").disabled=false;}});
(async()=>{setupFilters();try{const h=await api("/api/health");$("mode").textContent=h.ai_mode==="openai"?"● OpenAI AI connected":"● Demo mode";await refresh();}catch(e){notice(e.message,true);}})();
