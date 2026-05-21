let reminders = JSON.parse(localStorage.getItem("reminders")) || [];
let showHistory = false;

/* ---------------- SAVE ---------------- */
function save() {
  localStorage.setItem("reminders", JSON.stringify(reminders));
}

/* ---------------- NOTIFICATIONS ---------------- */
if ("Notification" in window && Notification.permission === "default") {
  Notification.requestPermission();
}

function notify(text) {
  if (Notification.permission === "granted") {
    new Notification("Reminder", { body: text });
  }

  playSound();
}

/* ---------------- SOUND ---------------- */
function playSound() {
  const audio = document.getElementById("alarmSound");

  if (audio) {
    audio.currentTime = 0;
    audio.play().catch(() => {});
  }
}

/* ---------------- ADD ---------------- */
function addReminder() {
  const text = document.getElementById("text").value.trim();
  const time = document.getElementById("time").value;

  if (!text || !time) return;

  reminders.push({
    id: Date.now(),
    text,
    time,
    createdAt: Date.now(),
    notified: false,
    warned: false
  });

  save();
  render();

  document.getElementById("text").value = "";
  document.getElementById("time").value = "";
}

/* ---------------- DELETE ---------------- */
function remove(id) {
  reminders = reminders.filter(r => r.id !== id);

  save();
  render();
}

/* ---------------- SNOOZE ---------------- */
function snooze(id, minutes) {
  const r = reminders.find(x => x.id === id);

  if (!r) return;

  const newTime = new Date(Date.now() + minutes * 60000);

  r.time = newTime.toISOString();
  r.notified = false;
  r.warned = false;

  save();
  render();
}

/* ---------------- REUSE ---------------- */
function reuse(id) {
  const r = reminders.find(x => x.id === id);

  if (!r) return;

  document.getElementById("text").value = r.text;
  document.getElementById("time").value = r.time;
}

/* ---------------- TOGGLE HISTORY ---------------- */
function toggleHistory() {
  showHistory = !showHistory;

  const btn = document.getElementById("historyBtn");

  btn.textContent = showHistory
    ? "Hide Previous Reminders"
    : "Show Previous Reminders";

  render();
}

/* ---------------- FORMAT ---------------- */
function formatTime(ms) {
  const abs = Math.abs(ms);

  const days = Math.floor(abs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((abs / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((abs / 60000) % 60);
  const secs = Math.floor((abs / 1000) % 60);

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}s`;

  return `${secs}s`;
}

/* ---------------- SORT ---------------- */
function getSortedReminders() {
  const now = Date.now();

  return [...reminders].sort((a, b) => {
    const aDiff = new Date(a.time) - now;
    const bDiff = new Date(b.time) - now;

    const aDue = aDiff <= 0;
    const bDue = bDiff <= 0;

    if (aDue && !bDue) return -1;
    if (!aDue && bDue) return 1;

    return aDiff - bDiff;
  });
}

/* ---------------- RENDER ---------------- */
function render() {
  const list = document.getElementById("list");

  list.innerHTML = "";

  const now = Date.now();
  const items = getSortedReminders();

  items.forEach((r, index) => {
    const end = new Date(r.time).getTime();
    const remaining = end - now;

    const isOverdue = remaining <= 0;
    const minutesLeft = remaining / 60000;

    /* HIDE HISTORY */
    if (!showHistory && isOverdue) return;

    /* PROGRESS */
    const total = end - r.createdAt || 1;

    let progress = 100 - (remaining / total) * 100;

    progress = Math.max(0, Math.min(100, progress));

    const li = document.createElement("li");

    /* CLASSES */
    if (index === 0) {
      li.classList.add("next");
    }

    if (isOverdue) {
      li.classList.add("overdue");
    }

    if (!isOverdue && minutesLeft <= 5 && minutesLeft > 0) {
      li.classList.add("urgent");
    }

    li.innerHTML = `
      <b>${r.text}</b>

      <small>${new Date(r.time).toLocaleString()}</small>

      <small>
        ${
          isOverdue
            ? `Overdue ${formatTime(remaining)} ago`
            : `${formatTime(remaining)} left`
        }
      </small>

      <div class="progress">
        <div class="progress-fill" style="width:${progress}%"></div>
      </div>

      <div class="actions">
        <button onclick="remove(${r.id})">Delete</button>
        <button onclick="reuse(${r.id})">Reuse</button>
        <button onclick="snooze(${r.id}, 5)">+5m</button>
        <button onclick="snooze(${r.id}, 15)">+15m</button>
        <button onclick="snooze(${r.id}, 60)">+1h</button>
      </div>
    `;

    list.appendChild(li);
  });
}

/* ---------------- CHECK ---------------- */
function checkReminders() {
  const now = Date.now();

  reminders.forEach(r => {
    const diff = new Date(r.time) - now;

    /* MAIN ALERT */
    if (!r.notified && diff <= 0) {
      r.notified = true;

      save();

      notify(r.text);
    }

    /* 5 MIN WARNING */
    if (!r.warned && diff > 0 && diff <= 5 * 60 * 1000) {
      r.warned = true;

      save();

      notify("⏳ Soon: " + r.text);
    }
  });
}

/* ---------------- LOOP ---------------- */
setInterval(() => {
  render();
  checkReminders();
}, 1000);

/* ---------------- INIT ---------------- */
render();