import http from "node:http";
import { readFile } from "node:fs/promises";

const PORT = process.env.PORT || 3000;
let API_KEY = process.env.OPENAI_API_KEY || "";
let MODEL = process.env.OPENAI_MODEL || "gpt-4.1-mini";

try {
  const env = await readFile(".env", "utf8");
  for (const line of env.split(/\r?\n/)) {
    const match = line.match(/^\s*(OPENAI_API_KEY|OPENAI_MODEL|PORT)\s*=\s*(.*)\s*$/);
    if (match) {
      const value = match[2].replace(/^["']|["']$/g, "");
      if (match[1] === "OPENAI_API_KEY" && !API_KEY) API_KEY = value;
      if (match[1] === "OPENAI_MODEL") MODEL = value;
    }
  }
} catch {}

const memory = [];
const tasks = [];
const conversations = [];

const html = String.raw`<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#030914">
<title>JARVIS Evolution 3.0</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:radial-gradient(ellipse at 50% 20%,#123b5c,#071321 50%,#02060c);color:#e9faff;font-family:Arial,sans-serif;min-height:100vh}
body:before{content:"";position:fixed;inset:0;pointer-events:none;background:linear-gradient(#62edff09 1px,transparent 1px),linear-gradient(90deg,#62edff09 1px,transparent 1px);background-size:38px 38px}
header{position:sticky;top:0;z-index:5;display:flex;justify-content:space-between;align-items:center;padding:15px 5%;background:#030b16ee;border-bottom:1px solid #62edff44;backdrop-filter:blur(15px)}
.brand{font-size:20px;font-weight:900;letter-spacing:5px;color:#62edff}
.brand small{display:block;font-size:9px;color:#91aabd;letter-spacing:2px;margin-top:4px}
.status{font-size:10px;color:#9bb6c8}
.dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:#e9ae4e;margin-right:7px}
.dot.on{background:#5af0bd;box-shadow:0 0 12px #5af0bd}
main{max-width:1150px;margin:auto;padding:30px 16px}
.intro{margin-bottom:20px}
.intro small{letter-spacing:4px;color:#91aabd}
h1{font-size:clamp(28px,6vw,46px);letter-spacing:5px;margin:7px 0}
h1 span{color:#62edff}
.intro p,.muted{color:#91aabd;font-size:12px}
.layout{display:grid;grid-template-columns:.85fr 1.15fr;gap:15px}
.panel{min-width:0;background:#07182acc;border:1px solid #62edff38;border-radius:16px;padding:17px;box-shadow:0 15px 45px #0005;backdrop-filter:blur(12px)}
h2{font-size:11px;letter-spacing:2px;color:#62edff;margin:0 0 15px}
.reactor-panel{text-align:center}
.reactor{width:min(55vw,230px);aspect-ratio:1;margin:22px auto 28px;border:1px solid #62edff99;border-radius:50%;display:grid;place-items:center;position:relative;filter:drop-shadow(0 0 22px #168fff77)}
.reactor:before{content:"";position:absolute;inset:12%;border:1px dashed #62edff88;border-radius:50%;animation:spin 22s linear infinite}
.orbit{position:absolute;inset:-7%;border:1px solid #459cff99;border-top-color:transparent;border-bottom-color:transparent;border-radius:50%;animation:spin 13s linear infinite}
.orbit.two{inset:23%;border-color:#62edff88;border-left-color:transparent;border-right-color:transparent;animation-direction:reverse;animation-duration:8s}
.core{width:32%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#fff,#a4faff 13%,#26b9ff 40%,#07518c 70%);box-shadow:0 0 22px #62edff,0 0 65px #168fff;animation:pulse 3s infinite}
.reactor.active .core{box-shadow:0 0 30px white,0 0 100px #62edff}
.corestate{font-size:10px;letter-spacing:4px;color:#62edff}
.stats{display:flex;justify-content:space-around;margin-top:20px;gap:8px}
.stats small,.diagnostics small{display:block;color:#91aabd;font-size:9px;margin-bottom:5px}
.stats b,.diagnostics b{font-size:11px}
.head{display:flex;justify-content:space-between;align-items:center}
.head h2{margin-bottom:12px}
button{border:1px solid #62edff66;background:linear-gradient(135deg,#15527b,#0b2946);color:#effcff;border-radius:9px;padding:10px 13px;font-weight:700;cursor:pointer}
button:hover{filter:brightness(1.25)}
button:disabled{opacity:.5}
input{min-width:0;flex:1;background:#03101e;border:1px solid #62edff44;border-radius:9px;color:white;padding:11px;outline:none}
input:focus{border-color:#62edff}
.composer{display:flex;gap:7px;margin-top:10px}
.chat{height:280px;overflow:auto;display:flex;flex-direction:column;gap:9px;padding:10px 2px}
.bubble{max-width:95%;padding:10px 12px;border-radius:10px;background:#153b5544;border-left:2px solid #459cff;font-size:12px;white-space:pre-wrap;overflow-wrap:anywhere}
.bubble.user{align-self:flex-end;border-left-color:#5af0bd}
.bubble b{font-size:9px;letter-spacing:2px;color:#62edff}
.bubble p{margin:5px 0 0}
.tools{display:flex;gap:7px;margin-top:8px;flex-wrap:wrap}
.tools button{font-size:10px;padding:8px}
.items{display:flex;flex-direction:column;gap:7px;max-height:190px;overflow:auto;margin-top:12px}
.item{display:flex;align-items:center;gap:8px;padding:9px;border:1px solid #62edff22;border-radius:8px;background:#03101e99;font-size:11px}
.item span{flex:1;overflow-wrap:anywhere}
.item.done span{text-decoration:line-through;color:#7892a4}
.item button{padding:4px 8px;font-size:10px}
.item input{flex:0;width:auto}
.count{color:#62edff;font-size:12px}
.wide{grid-column:1/-1}
.diagnostics{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.diagnostics>div{padding:11px;background:#03101e99;border-radius:9px;overflow-wrap:anywhere}
footer{text-align:center;color:#627f94;font-size:10px;padding:10px 15px 25px}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes pulse{50%{transform:scale(1.08);filter:brightness(1.3)}}
@media(max-width:760px){.layout{grid-template-columns:1fr}.wide{grid-column:1}.diagnostics{grid-template-columns:repeat(2,1fr)}.chat{height:240px}header{padding:13px}.brand{font-size:16px}}
</style>
</head>
<body>
<header>
 <div class="brand">J.A.R.V.I.S.<small>PERSONAL INTELLIGENCE · EVOLUTION 03</small></div>
 <div class="status"><i class="dot" id="dot"></i><span id="connection">CONECTANDO</span></div>
</header>
<main>
 <section class="intro">
  <small>CENTRAL DE COMANDO</small>
  <h1>EVOLUTION <span>03</span></h1>
  <p>Assistente pessoal inteligente · Interface holográfica · Sistema de controle</p>
 </section>

 <section class="layout">
  <div class="panel reactor-panel">
   <h2>NÚCLEO CENTRAL</h2>
   <div class="reactor" id="reactor">
    <div class="orbit"></div><div class="orbit two"></div><div class="core"></div>
   </div>
   <div class="corestate" id="corestate">INICIALIZANDO</div>
   <div class="stats">
    <div><small>MODELO IA</small><b id="model">Verificando</b></div>
    <div><small>ESTADO</small><b id="state">Inicializando</b></div>
   </div>
  </div>

  <div class="panel">
   <div class="head"><h2>CONVERSA COM JARVIS</h2><button id="clear">Limpar</button></div>
   <div class="chat" id="chat">
    <div class="bubble"><b>JARVIS</b><p>Sistema inicializado. Estou aguardando suas instruções.</p></div>
   </div>
   <div class="composer">
    <input id="message" placeholder="Digite sua mensagem..." autocomplete="off">
    <button id="send">Enviar</button>
   </div>
   <div class="tools">
    <button id="voice">◉ Falar</button>
    <button id="read">♪ Ler resposta</button>
   </div>
   <p class="muted">O reconhecimento de voz depende do navegador e da permissão do microfone.</p>
  </div>

  <div class="panel">
   <div class="head"><h2>MISSÕES E TAREFAS</h2><span class="count" id="taskCount">0</span></div>
   <div class="composer"><input id="taskText" placeholder="Adicionar tarefa..."><button id="addTask">+</button></div>
   <div class="items" id="tasks"></div>
  </div>

  <div class="panel">
   <div class="head"><h2>MEMÓRIA DO SISTEMA</h2><span class="count" id="memoryCount">0</span></div>
   <div class="composer"><input id="memoryText" placeholder="Guardar informação..."><button id="addMemory">Guardar</button></div>
   <div class="items" id="memories"></div>
   <p class="muted">Memória temporária: os dados são apagados quando o servidor reinicia.</p>
  </div>

  <div class="panel wide">
   <h2>DIAGNÓSTICO E SEGURANÇA</h2>
   <div class="diagnostics">
    <div><small>BACKEND</small><b id="backend">Verificando</b></div>
    <div><small>INTELIGÊNCIA ARTIFICIAL</small><b id="ai">Verificando</b></div>
    <div><small>MODELO</small><b id="model2">Verificando</b></div>
    <div><small>CONTROLE EXTERNO</small><b>Desativado</b></div>
   </div>
   <p class="muted">Esta versão não controla dispositivos físicos, não acessa arquivos privados e não executa comandos no sistema operacional. Integrações externas precisam de permissões, autenticação e confirmação.</p>
  </div>
 </section>
</main>
<footer>JARVIS EVOLUTION 3.0 · SISTEMA LOCAL</footer>

<script>
const $ = id => document.getElementById(id);
let lastReply = "";

async function api(url, options={}) {
 const r = await fetch(url,{
  headers:{"Content-Type":"application/json"},
  ...options
 });
 const d = await r.json();
 if(!r.ok) throw new Error(d.error || "Erro na solicitação");
 return d;
}

function bubble(who,text,user=false){
 const el=document.createElement("div");
 el.className="bubble"+(user?" user":"");
 const b=document.createElement("b");
 b.textContent=who;
 const p=document.createElement("p");
 p.textContent=text;
 el.append(b,p);
 $("chat").append(el);
 $("chat").scrollTop=$("chat").scrollHeight;
}

async function status(){
 try{
  const d=await api("/api/status");
  $("dot").classList.add("on");
  $("connection").textContent="SERVIDOR ONLINE";
  $("backend").textContent="Online";
  $("ai").textContent=d.aiConnected?"Conectada":"Chave não configurada";
  $("model").textContent=d.model||"Não configurado";
  $("model2").textContent=d.model||"Aguardando configuração";
  $("state").textContent="Operacional";
  $("corestate").textContent="ONLINE";
 }catch(e){
  $("connection").textContent="SERVIDOR OFFLINE";
  $("backend").textContent="Offline";
  $("ai").textContent="Indisponível";
  $("corestate").textContent="OFFLINE";
 }
}

async function send(){
 const input=$("message");
 const q=input.value.trim();
 if(!q)return;
 input.value="";
 bubble("VOCÊ",q,true);
 $("send").disabled=true;
 $("corestate").textContent="PROCESSANDO";
 $("reactor").classList.add("active");
 try{
  const d=await api("/api/chat",{
   method:"POST",
   body:JSON.stringify({message:q})
  });
  lastReply=d.reply;
  bubble("JARVIS",d.reply);
 }catch(e){
  bubble("SISTEMA",e.message);
 }finally{
  $("send").disabled=false;
  $("corestate").textContent="ONLINE";
  $("reactor").classList.remove("active");
 }
}

$("send").onclick=send;
$("message").onkeydown=e=>{if(e.key==="Enter")send()};
$("clear").onclick=()=>{
 $("chat").replaceChildren();
 bubble("JARVIS","Histórico visual limpo. Como posso ajudar?");
};

$("read").onclick=()=>{
 if(!lastReply)return;
 if(!("speechSynthesis" in window)){
  bubble("SISTEMA","Síntese de voz não suportada.");
  return;
 }
 speechSynthesis.cancel();
 const u=new SpeechSynthesisUtterance(lastReply);
 u.lang="pt-BR";
 speechSynthesis.speak(u);
};

const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
if(SR){
 const rec=new SR();
 rec.lang="pt-BR";
 rec.interimResults=false;
 $("voice").onclick=()=>{
  try{rec.start()}catch{}
 };
 rec.onstart=()=>$("corestate").textContent="ESCUTANDO";
 rec.onresult=e=>{
  $("message").value=e.results[0][0].transcript;
  send();
 };
 rec.onerror=()=>bubble("SISTEMA","Falha no reconhecimento de voz. Verifique a permissão do microfone.");
 rec.onend=()=>$("corestate").textContent="ONLINE";
}else{
 $("voice").disabled=true;
 $("voice").textContent="Voz indisponível";
}

async function loadData(){
 try{
  const d=await api("/api/data");
  renderTasks(d.tasks);
  renderMemories(d.memory);
 }catch(e){bubble("SISTEMA",e.message)}
}

function renderTasks(list){
 $("tasks").replaceChildren();
 $("taskCount").textContent=list.length;
 list.forEach(t=>{
  const row=document.createElement("div");
  row.className="item"+(t.done?" done":"");
  const cb=document.createElement("input");
  cb.type="checkbox";
  cb.checked=t.done;
  cb.onchange=async()=>{
   try{
    await api("/api/tasks/"+t.id,{method:"PATCH",body:JSON.stringify({done:cb.checked})});
    loadData();
   }catch(e){bubble("SISTEMA",e.message)}
  };
  const span=document.createElement("span");
  span.textContent=t.text;
  const del=document.createElement("button");
  del.textContent="×";
  del.onclick=async()=>{
   try{
    await api("/api/tasks/"+t.id,{method:"DELETE"});
    loadData();
   }catch(e){bubble("SISTEMA",e.message)}
  };
  row.append(cb,span,del);
  $("tasks").append(row);
 });
}

function renderMemories(list){
 $("memories").replaceChildren();
 $("memoryCount").textContent=list.length;
 list.forEach(m=>{
  const row=document.createElement("div");
  row.className="item";
  const span=document.createElement("span");
  span.textContent=m.text;
  const del=document.createElement("button");
  del.textContent="×";
  del.onclick=async()=>{
   try{
    await api("/api/memory/"+m.id,{method:"DELETE"});
    loadData();
   }catch(e){bubble("SISTEMA",e.message)}
  };
  row.append(span,del);
  $("memories").append(row);
 });
}

async function addTask(){
 const input=$("taskText");
 if(!input.value.trim())return;
 try{
  await api("/api/tasks",{method:"POST",body:JSON.stringify({text:input.value})});
  input.value="";
  loadData();
 }catch(e){bubble("SISTEMA",e.message)}
}
$("addTask").onclick=addTask;
$("taskText").onkeydown=e=>{if(e.key==="Enter")addTask()};

async function addMemory(){
 const input=$("memoryText");
 if(!input.value.trim())return;
 try{
  await api("/api/memory",{method:"POST",body:JSON.stringify({text:input.value})});
  input.value="";
  loadData();
 }catch(e){bubble("SISTEMA",e.message)}
}
$("addMemory").onclick=addMemory;
$("memoryText").onkeydown=e=>{if(e.key==="Enter")addMemory()};

status();
loadData();
</script>
</body>
</html>`;

function send(res, status, data) {
 res.writeHead(status, {
  "Content-Type": "application/json; charset=utf-8",
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "no-store"
 });
 res.end(JSON.stringify(data));
}

async function readBody(req) {
 let raw = "";
 for await (const chunk of req) {
  raw += chunk;
  if (raw.length > 100000) throw new Error("Requisição muito grande");
 }
 return raw ? JSON.parse(raw) : {};
}

async function aiReply(message) {
 if (!API_KEY) {
  return {
   reply: "Estou funcionando, mas a inteligência artificial ainda não foi conectada. Configure OPENAI_API_KEY no ambiente do servidor.",
   connected: false
  };
 }

 const context = [
  "Você é JARVIS, assistente pessoal inteligente. Responda em português brasileiro.",
  "Seja claro, inteligente, objetivo e útil.",
  "Nunca diga que executou ações externas sem realmente ter executado.",
  "Peça confirmação antes de ações financeiras, destrutivas ou externas.",
  memory.length
   ? "Memórias desta sessão: " + memory.map(x=>x.text).slice(-20).join(" | ")
   : ""
 ].filter(Boolean).join("\n");

 const response = await fetch("https://api.openai.com/v1/responses",{
  method:"POST",
  headers:{
   "Authorization":"Bearer "+API_KEY,
   "Content-Type":"application/json"
  },
  body:JSON.stringify({
   model:MODEL,
   instructions:context,
   input:message
  })
 });

 const data=await response.json();

 if(!response.ok){
  throw new Error(data.error?.message||"Erro na API de inteligência artificial");
 }

 const reply=(data.output||[])
  .flatMap(item=>item.content||[])
  .filter(item=>item.type==="output_text")
  .map(item=>item.text)
  .join("\n");

 return {
  reply:reply||"Não consegui gerar uma resposta.",
  connected:true
 };
}

const server=http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,"http://localhost");

  if(req.method==="GET"&&url.pathname==="/"){
   res.writeHead(200,{"Content-Type":"text/html; charset=utf-8","X-Content-Type-Options":"nosniff","Cache-Control":"no-store"});
   return res.end(html);
  }

  if(req.method==="GET"&&url.pathname==="/api/status"){
   return send(res,200,{
    ok:true,
    aiConnected:Boolean(API_KEY),
    model:API_KEY?MODEL:null,
    memoryCount:memory.length,
    taskCount:tasks.length
   });
  }

  if(req.method==="GET"&&url.pathname==="/api/data"){
   return send(res,200,{memory,tasks});
  }

  if(req.method==="POST"&&url.pathname==="/api/chat"){
   const {message}=await readBody(req);
   if(typeof message!=="string"||!message.trim()||message.length>12000){
    return send(res,400,{error:"Mensagem inválida ou muito longa."});
   }
   try{
    const result=await aiReply(message.trim());
    conversations.push({role:"user",text:message.trim(),at:Date.now()});
    conversations.push({role:"assistant",text:result.reply,at:Date.now()});
    return send(res,200,result);
   }catch(e){
    return send(res,502,{error:e.message||"Falha ao consultar a IA."});
   }
  }

  if(req.method==="POST"&&url.pathname==="/api/tasks"){
   const {text}=await readBody(req);
   if(typeof text!=="string"||!text.trim()||text.length>300){
    return send(res,400,{error:"Tarefa inválida."});
   }
   tasks.unshift({id:crypto.randomUUID(),text:text.trim(),done:false});
   return send(res,201,{tasks});
  }

  if(req.method==="PATCH"&&url.pathname.startsWith("/api/tasks/")){
   const id=url.pathname.split("/").pop();
   const task=tasks.find(t=>t.id===id);
   if(!task)return send(res,404,{error:"Tarefa não encontrada."});
   const {done}=await readBody(req);
   task.done=Boolean(done);
   return send(res,200,{tasks});
  }

  if(req.method==="DELETE"&&url.pathname.startsWith("/api/tasks/")){
   const id=url.pathname.split("/").pop();
   const index=tasks.findIndex(t=>t.id===id);
   if(index<0)return send(res,404,{error:"Tarefa não encontrada."});
   tasks.splice(index,1);
   return send(res,200,{tasks});
  }

  if(req.method==="POST"&&url.pathname==="/api/memory"){
   const {text}=await readBody(req);
   if(typeof text!=="string"||!text.trim()||text.length>2000){
    return send(res,400,{error:"Informação inválida."});
   }
   memory.unshift({id:crypto.randomUUID(),text:text.trim()});
   return send(res,201,{memory});
  }

  if(req.method==="DELETE"&&url.pathname.startsWith("/api/memory/")){
   const id=url.pathname.split("/").pop();
   const index=memory.findIndex(m=>m.id===id);
   if(index<0)return send(res,404,{error:"Memória não encontrada."});
   memory.splice(index,1);
   return send(res,200,{memory});
  }

  return send(res,404,{error:"Rota não encontrada."});

 }catch(e){
  return send(res,400,{error:e.message||"Erro na requisição."});
 }
});

server.listen(PORT,()=>{
 console.log("JARVIS Evolution 3.0");
 console.log("Acesse http://localhost:"+PORT);
 console.log("IA: "+(API_KEY?"CONFIGURADA":"AGUARDANDO CHAVE"));
});
