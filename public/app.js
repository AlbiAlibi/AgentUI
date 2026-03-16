const chatLog = document.querySelector("#chatLog");
const chatForm = document.querySelector("#chatForm");
const chatInput = document.querySelector("#chatInput");
const functionSelect = document.querySelector("#functionSelect");
const functionExplain = document.querySelector("#functionExplain");
const runFunctionBtn = document.querySelector("#runFunctionBtn");
const refreshExplainBtn = document.querySelector("#refreshExplainBtn");

let registry = { functions: [] };

function isLink(value) {
  return /^https?:\/\//i.test(value) || /^file:\/\//i.test(value) || /^\//.test(value);
}

function addAssistantCitations(container, citations) {
  if (!Array.isArray(citations) || citations.length === 0) return;

  const title = document.createElement("div");
  title.className = "msg-citations-title";
  title.textContent = "Citations:";
  container.appendChild(title);

  const list = document.createElement("ul");
  list.className = "msg-citations";

  for (const citation of citations) {
    const item = document.createElement("li");
    const label = citation?.sourceLabel || citation?.sourcePath || citation?.sourceUri || "source";
    const uri = citation?.sourceUri || "";

    if (isLink(uri)) {
      const link = document.createElement("a");
      link.href = uri;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = label;
      item.appendChild(link);
    } else {
      item.textContent = label;
    }

    list.appendChild(item);
  }

  container.appendChild(list);
}

function addMessage(role, text, citations = []) {
  const el = document.createElement("article");
  el.className = `msg ${role}`;

  if (role === "assistant") {
    const body = document.createElement("div");
    body.className = "msg-body";
    body.textContent = text;
    el.appendChild(body);
    addAssistantCitations(el, citations);
  } else {
    el.textContent = text;
  }

  chatLog.appendChild(el);
  chatLog.scrollTop = chatLog.scrollHeight;
}

async function loadFunctions() {
  const response = await fetch("/api/functions");
  registry = await response.json();
  functionSelect.innerHTML = "";
  for (const fn of registry.functions || []) {
    const option = document.createElement("option");
    option.value = fn.id;
    option.textContent = `${fn.name} (${fn.id})`;
    functionSelect.appendChild(option);
  }
  renderSelectedFunction();
}

function renderSelectedFunction() {
  const selected = registry.functions.find((fn) => fn.id === functionSelect.value);
  if (!selected) {
    functionExplain.textContent = "No function selected.";
    return;
  }
  functionExplain.textContent =
    `${selected.description}\n\nAI explanation:\n${selected.explanation || "(not generated yet)"}`;
}

chatForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const message = chatInput.value.trim();
  if (!message) return;

  addMessage("user", message);
  chatInput.value = "";

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Chat error");
    addMessage("assistant", data.answer, data.citations || []);
  } catch (error) {
    addMessage("assistant", `Error: ${error.message}`);
  }
});

functionSelect.addEventListener("change", renderSelectedFunction);

runFunctionBtn.addEventListener("click", async () => {
  const id = functionSelect.value;
  if (!id) return;
  addMessage("user", `Run function: ${id}`);
  const response = await fetch(`/api/functions/${encodeURIComponent(id)}/execute`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
  const data = await response.json();
  if (response.ok) {
    addMessage("assistant", `Function result:\n${JSON.stringify(data.result, null, 2)}`);
  } else {
    addMessage("assistant", `Function error: ${data.error || "Unknown error"}`);
  }
});

refreshExplainBtn.addEventListener("click", async () => {
  refreshExplainBtn.disabled = true;
  try {
    const response = await fetch("/api/functions/explanations/refresh", { method: "POST" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Failed to refresh");
    registry.functions = data.functions || [];
    renderSelectedFunction();
    addMessage("assistant", "Function explanations refreshed.");
  } catch (error) {
    addMessage("assistant", `Refresh error: ${error.message}`);
  } finally {
    refreshExplainBtn.disabled = false;
  }
});

loadFunctions().catch((error) => {
  addMessage("assistant", `Failed to load functions: ${error.message}`);
});
