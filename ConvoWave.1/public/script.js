const socket = io();

let currentRoom = null;
let inChat = false;

// elements
const landing = document.getElementById("landing");
const chat = document.getElementById("chat");
const startBtn = document.getElementById("start");
const agree = document.getElementById("agree");
const msgInput = document.getElementById("message");
const sendBtn = document.getElementById("send");
const chatBox = document.getElementById("chat-box");
const skipBtn = document.getElementById("skip");
const typingEl = document.getElementById("typing");
const stateDot = document.getElementById("state-dot");
const stateText = document.getElementById("state-text");
const onlineCount = document.getElementById("online-count");

// disable buttons initially
msgInput.disabled = true;
sendBtn.disabled = true;
skipBtn.disabled = true;

// enable start if agreed
agree.addEventListener("change", () => {
  startBtn.disabled = !agree.checked;
});

// start chat
startBtn.addEventListener("click", () => {
  landing.classList.add("hidden");
  chat.classList.remove("hidden");
  startNewChat();
});

// server says joined
socket.on("joined", ({ roomId }) => {
  currentRoom = roomId;
  inChat = true;
  setConnectedState();
});

// server says waiting
socket.on("waiting", () => {
  setSearchingState();
});

// when partner left
socket.on("partner_left", () => {
  appendSystemMessage("Stranger disconnected!");
  currentRoom = null;
  inChat = false;
  disableChat();
  setNewChatState();
});

// skip / new chat logic
skipBtn.addEventListener("click", () => {
  if (inChat) {
    // user skipped current chat
    socket.emit("skip", { roomId: currentRoom });
    appendSystemMessage("You skipped the chat.");
    currentRoom = null;
    inChat = false;
    disableChat();
    setNewChatState();
  } else {
    // user clicked "New Chat"
    startNewChat();
  }
});

// send msg
sendBtn.addEventListener("click", sendMessage);
msgInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") sendMessage();
  else if (currentRoom) socket.emit("typing", { roomId: currentRoom });
});

function sendMessage() {
  const text = msgInput.value.trim();
  if (!text || !currentRoom) return;
  appendMessage("me", text);
  socket.emit("chatMessage", { roomId: currentRoom, msg: text });
  msgInput.value = "";
}

function appendMessage(who, text) {
  const div = document.createElement("div");
  div.className = `msg ${who}`;
  div.textContent = text;
  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
}

function appendSystemMessage(text) {
  const div = document.createElement("div");
  div.className = "msg system";
  div.textContent = text;
  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
}

// receive msg
socket.on("chatMessage", (data) => {
  appendMessage("other", data.msg);
  typingEl.classList.add("hidden");
});

// typing indicator
socket.on("typing", () => {
  typingEl.classList.remove("hidden");
  setTimeout(() => typingEl.classList.add("hidden"), 1200);
});

// online count
socket.on("online", (n) => {
  onlineCount.textContent = n;
});

// helpers
function disableChat() {
  msgInput.disabled = true;
  sendBtn.disabled = true;
}

function setSearchingState() {
  stateDot.classList.remove("green");
  stateDot.classList.add("yellow");
  stateText.textContent = "Searching...";
  msgInput.disabled = true;
  sendBtn.disabled = true;
  skipBtn.disabled = true;
}

function setConnectedState() {
  stateDot.classList.remove("yellow");
  stateDot.classList.add("green");
  stateText.textContent = "Connected";
  msgInput.disabled = false;
  sendBtn.disabled = false;
  skipBtn.disabled = false;
  skipBtn.textContent = "Skip";
}

function setNewChatState() {
  stateDot.classList.remove("green");
  stateDot.classList.add("yellow");
  stateText.textContent = "Click 'New Chat' to connect";
  msgInput.disabled = true;
  sendBtn.disabled = true;
  skipBtn.disabled = false;
  skipBtn.textContent = "New Chat";
}

function startNewChat() {
  chatBox.innerHTML = ""; // clear old msgs
  setSearchingState();
  socket.emit("findPartner");
}
