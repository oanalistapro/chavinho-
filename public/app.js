const $ = id => document.getElementById(id);

let lastReply = "";

async function api(url, options = {}) {
  const r = await fetch(url, {
    headers: {
      "Content-Type": "application/json"
    },
    ...options
  });

  const d = await r.json();

  if (!r.ok) {
    throw new Error(d.error || "Falha na solicitação");
  }

  return d;
}

function bubble(who, text, user = false) {
  const el = document.createElement("div");

  el.className = "bubble" + (user ? " user" : "");

  const b = document.createElement("b");
  b.textContent = who;

  const p = document.createElement("p");
  p.textContent = text;

  el.append(b, p);

  $("chat").append(el);
  $("chat").scrollTop = $("chat").scrollHeight;
}

// DIAGNÓSTICO DO SERVIDOR

async function status() {
  try {
    const d = await api("/api/status");

    $("connection").textContent = "SERVIDOR ONLINE";
    $("connection").parentElement.classList.add("ok");

    $("backend").textContent = "Online";

    $("ai").textContent = d.aiConnected
      ? "Conectada"
      : "Chave não configurada";

    $("model").textContent = d.model || "Aguardando chave";
    $("state").textContent = "Backend conectado";
    $("corestate").textContent = "ONLINE";

  } catch {
    $("connection").textContent = "SERVIDOR OFFLINE";
    $("backend").textContent = "Offline";
    $("ai").textContent = "Indisponível";
  }
}

// CHAT COM JARVIS

async function send() {
  const input = $("message");
  const q = input.value.trim();

  if (!q) return;

  input.value = "";

  bubble("VOCÊ", q, true);

  $("send").disabled = true;
  $("corestate").textContent = "PROCESSANDO";
  $("reactor").classList.add("active");

  try {
    const d = await api("/api/chat", {
      method: "POST",
      body: JSON.stringify({
        message: q
      })
    });

    lastReply = d.reply;

    bubble("JARVIS", d.reply);

    if (d.connected) {
      $("ai").textContent = "Conectada";
    }

  } catch (e) {
    lastReply = "Erro: " + e.message;
    bubble("SISTEMA", lastReply);

  } finally {
    $("send").disabled = false;
    $("corestate").textContent = "AGUARDANDO";
    $("reactor").classList.remove("active");
  }
}

$("send").onclick = send;

$("message").onkeydown = e => {
  if (e.key === "Enter") {
    send();
  }
};

$("clearChat").onclick = () => {
  $("chat").replaceChildren();
  bubble("JARVIS", "Console limpo.");
};

// LEITURA POR VOZ

$("read").onclick = () => {
  if (!lastReply) return;

  if (!("speechSynthesis" in window)) {
    bubble("SISTEMA", "Síntese de voz não suportada.");
    return;
  }

  const u = new SpeechSynthesisUtterance(lastReply);

  u.lang = "pt-BR";

  speechSynthesis.cancel();
  speechSynthesis.speak(u);
};

// RECONHECIMENTO DE VOZ

const SR =
  window.SpeechRecognition ||
  window.webkitSpeechRecognition;

if (SR) {
  const rec = new SR();

  rec.lang = "pt-BR";
  rec.interimResults = false;

  $("voice").onclick = () => {
    try {
      rec.start();
    } catch {}
  };

  rec.onstart = () => {
    $("corestate").textContent = "ESCUTANDO";
  };

  rec.onresult = e => {
    $("message").value =
      e.results[0][0].transcript;

    send();
  };

  rec.onerror = () => {
    bubble(
      "SISTEMA",
      "Não foi possível reconhecer voz. Verifique a permissão do microfone."
    );
  };

  rec.onend = () => {
    $("corestate").textContent = "AGUARDANDO";
  };

} else {
  $("voice").disabled = true;
  $("voice").textContent = "Voz indisponível";
}

// CARREGAR DADOS

async function loadData() {
  try {
    const d = await api("/api/data");

    renderTasks(d.tasks);
    renderMemories(d.memory);

  } catch (e) {
    bubble("SISTEMA", e.message);
  }
}

// RENDERIZAR TAREFAS

function renderTasks(list) {
  $("tasks").replaceChildren();

  $("taskCount").textContent = list.length;

  list.forEach((t, i) => {
    const row = document.createElement("div");

    row.className = "item" + (t.done ? " done" : "");

    const cb = document.createElement("input");

    cb.type = "checkbox";
    cb.checked = t.done;

    cb.onchange = async () => {
      await api("/api/tasks/" + i, {
        method: "PATCH",
        body: JSON.stringify({
          done: cb.checked
        })
      });

      loadData();
    };

    const span = document.createElement("span");
    span.textContent = t.text;

    const del = document.createElement("button");
    del.textContent = "×";

    del.onclick = async () => {
      await api("/api/tasks/" + i, {
        method: "DELETE"
      });

      loadData();
    };

    row.append(cb, span, del);

    $("tasks").append(row);
  });
}

// RENDERIZAR MEMÓRIAS

function renderMemories(list) {
  $("memories").replaceChildren();

  $("memoryCount").textContent = list.length;

  list.forEach((m, i) => {
    const row = document.createElement("div");

    row.className = "item";

    const span = document.createElement("span");
    span.textContent = m;

    const del = document.createElement("button");
    del.textContent = "×";

    del.onclick = async () => {
      await api("/api/memory/" + i, {
        method: "DELETE"
      });

      loadData();
    };

    row.append(span, del);

    $("memories").append(row);
  });
}

// ADICIONAR TAREFAS

$("addTask").onclick = async () => {
  const input = $("taskText");

  if (!input.value.trim()) return;

  try {
    await api("/api/tasks", {
      method: "POST",
      body: JSON.stringify({
        text: input.value
      })
    });

    input.value = "";

    loadData();

  } catch (e) {
    bubble("SISTEMA", e.message);
  }
};

$("taskText").onkeydown = e => {
  if (e.key === "Enter") {
    $("addTask").click();
  }
};

// ADICIONAR MEMÓRIAS

$("addMemory").onclick = async () => {
  const input = $("memoryText");

  if (!input.value.trim()) return;

  try {
    await api("/api/memory", {
      method: "POST",
      body: JSON.stringify({
        text: input.value
      })
    });

    input.value = "";

    loadData();

  } catch (e) {
    bubble("SISTEMA", e.message);
  }
};

$("memoryText").onkeydown = e => {
  if (e.key === "Enter") {
    $("addMemory").click();
  }
};

// INICIALIZAÇÃO

status();
loadData();
