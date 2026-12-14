const transcriptBox = document.getElementById("transcriptBox");
const statusText = document.getElementById("statusText");
const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");

let recognition = null;
let finalTranscript = "";

// Initialize Web Speech API for real-time word-by-word streaming
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;

  recognition.onstart = () => {
    statusText.textContent = "Listening... Speak now.";
    startBtn.disabled = true;
    stopBtn.disabled = false;
  };

  recognition.onresult = (event) => {
    let interimTranscript = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const piece = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalTranscript += piece + " ";
      } else {
        interimTranscript += piece;
      }
    }
    transcriptBox.value = finalTranscript + interimTranscript;
  };

  recognition.onerror = (e) => {
    statusText.textContent = "Error: " + e.error;
  };

  recognition.onend = () => {
    statusText.textContent = "Stopped listening.";
    startBtn.disabled = false;
    stopBtn.disabled = true;
  };
} else {
  statusText.textContent = "Web Speech API not supported in this browser. Use Chrome or Edge.";
}

function startListening() {
  if (!recognition) return;
  finalTranscript = transcriptBox.value ? transcriptBox.value + " " : "";
  recognition.lang = document.getElementById("langSelect").value;
  recognition.start();
}

function stopListening() {
  if (recognition) recognition.stop();
}

// Text-to-Speech (TTS) playback
function speakText() {
  const text = transcriptBox.value.trim();
  if (!text) return alert("Nothing to read!");
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = document.getElementById("langSelect").value;
  window.speechSynthesis.speak(utterance);
}

// CREATE: Save transcription to MySQL DB
async function saveTranscription() {
  const text = transcriptBox.value.trim();
  const langSelect = document.getElementById("langSelect");
  const language = langSelect.options[langSelect.selectedIndex].text;

  if (!text) return alert("Please speak or type something before saving.");

  const res = await fetch("/api/transcriptions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, language })
  });

  if (res.ok) {
    transcriptBox.value = "";
    finalTranscript = "";
    loadHistory();
  } else {
    alert("Failed to save transcription.");
  }
}

// READ: Fetch all saved transcriptions
async function loadHistory() {
  const res = await fetch("/api/transcriptions");
  const rows = await res.json();
  const tbody = document.getElementById("historyTable");
  tbody.innerHTML = "";

  rows.forEach((row) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${row.id}</td>
      <td id="text-${row.id}">${escapeHtml(row.text)}</td>
      <td>${escapeHtml(row.language)}</td>
      <td class="actions">
        <button class="secondary" onclick="editItem(${row.id})">Edit</button>
        <button class="danger" onclick="deleteItem(${row.id})">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// UPDATE: Edit existing transcription
async function editItem(id) {
  const cell = document.getElementById(`text-${id}`);
  const updated = prompt("Edit transcription:", cell.innerText);
  if (updated === null || !updated.trim()) return;

  const res = await fetch(`/api/transcriptions/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: updated })
  });

  if (res.ok) loadHistory();
}

// DELETE: Remove transcription
async function deleteItem(id) {
  if (!confirm("Delete this transcription?")) return;
  const res = await fetch(`/api/transcriptions/${id}`, { method: "DELETE" });
  if (res.ok) loadHistory();
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, (m) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[m]));
}

loadHistory();