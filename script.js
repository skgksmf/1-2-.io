const STORAGE_KEY = "class-duty-1in1-month-v2";

const COLORS = [
  "#ff8fab",
  "#7dd3c0",
  "#6bb3e0",
  "#c9b6f2",
  "#ffb347",
  "#f6a5c0",
  "#88d8c0",
  "#a0c4ff",
];

const DEFAULT_ROLES = [
  "칠판 닦기",
  "창문 닦기",
  "바닥 쓸기",
  "바닥 닦기",
  "쓰레기통",
  "책상 정리",
  "사물함 정리",
  "게시판 정리",
  "복도 청소",
  "급식 정리",
];

const SAMPLE_STUDENTS = [
  "민준", "서연", "하준", "지우", "도윤",
  "서준", "예준", "하은", "윤서", "지호",
  "수아", "주원", "지민", "현우", "채원",
];

const state = {
  students: [],
  roles: [],
  monthKey: "", // "YYYY-MM"
  assignments: null,
  saved: {}, // { "YYYY-MM": { assignments, students, roles, savedAt } }
};

const els = {
  studentForm: document.getElementById("studentForm"),
  studentInput: document.getElementById("studentInput"),
  studentList: document.getElementById("studentList"),
  roleForm: document.getElementById("roleForm"),
  roleInput: document.getElementById("roleInput"),
  roleList: document.getElementById("roleList"),
  assignBtn: document.getElementById("assignBtn"),
  resultsPanel: document.getElementById("resultsPanel"),
  resultByStudent: document.getElementById("resultByStudent"),
  resultByRole: document.getElementById("resultByRole"),
  resultsTitle: document.getElementById("resultsTitle"),
  resultsMeta: document.getElementById("resultsMeta"),
  reshuffleBtn: document.getElementById("reshuffleBtn"),
  saveBtn: document.getElementById("saveBtn"),
  downloadBtn: document.getElementById("downloadBtn"),
  printBtn: document.getElementById("printBtn"),
  saveToast: document.getElementById("saveToast"),
  sampleStudents: document.getElementById("sampleStudents"),
  sampleRoles: document.getElementById("sampleRoles"),
  studentsScene: document.getElementById("studentsScene"),
  monthInput: document.getElementById("monthInput"),
  monthHint: document.getElementById("monthHint"),
  historyList: document.getElementById("historyList"),
  historyEmpty: document.getElementById("historyEmpty"),
};

function currentMonthKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonthLabel(key) {
  if (!key || !/^\d{4}-\d{2}$/.test(key)) return key || "";
  const [y, m] = key.split("-");
  return `${y}년 ${Number(m)}월`;
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      state.monthKey = currentMonthKey();
      return;
    }
    const data = JSON.parse(raw);
    state.students = data.students || [];
    state.roles = data.roles || [];
    state.monthKey = data.monthKey || currentMonthKey();
    state.assignments = data.assignments || null;
    state.saved = data.saved || {};
  } catch {
    state.monthKey = currentMonthKey();
  }
}

function save() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      students: state.students,
      roles: state.roles,
      monthKey: state.monthKey,
      assignments: state.assignments,
      saved: state.saved,
    })
  );
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function parseNames(text) {
  return text
    .split(/[,，、\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function addStudents(names) {
  for (const name of names) {
    if (state.students.includes(name)) continue;
    if (state.students.length >= 40) break;
    state.students.push(name);
  }
  save();
  render();
}

function addRoles(names) {
  for (const name of names) {
    if (state.roles.includes(name)) continue;
    if (state.roles.length >= 30) break;
    state.roles.push(name);
  }
  save();
  render();
}

function removeStudent(name) {
  state.students = state.students.filter((s) => s !== name);
  if (state.assignments) {
    state.assignments = state.assignments.filter((a) => a.student !== name);
    if (!state.assignments.length) state.assignments = null;
  }
  save();
  render();
}

function removeRole(name) {
  state.roles = state.roles.filter((r) => r !== name);
  if (state.assignments) {
    state.assignments = state.assignments
      .map((a) => ({
        ...a,
        roles: a.roles.filter((r) => r !== name),
      }))
      .filter((a) => a.roles.length > 0);
    if (!state.assignments.length) state.assignments = null;
  }
  save();
  render();
}

function assignDuties() {
  if (state.students.length < 1) {
    pulse(els.studentForm);
    alert("친구 이름을 한 명 이상 넣어 주세요!");
    return;
  }
  if (state.roles.length < 1) {
    pulse(els.roleForm);
    alert("역할(청소구역)을 한 개 이상 넣어 주세요!");
    return;
  }

  const students = shuffle(state.students);
  const roles = shuffle(state.roles);
  const slots = [];
  for (let i = 0; i < students.length; i++) {
    slots.push(roles[i % roles.length]);
  }
  const shuffledSlots = shuffle(slots);

  state.assignments = students.map((student, i) => ({
    student,
    roles: [shuffledSlots[i]],
    color: COLORS[i % COLORS.length],
  }));

  save();
  renderResults(true);
  updateMonthUI();
  els.resultsPanel.hidden = false;
  els.resultsPanel.classList.remove("shake");
  void els.resultsPanel.offsetWidth;
  els.resultsPanel.classList.add("shake");
  els.resultsPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function saveCurrentMonth() {
  if (!state.assignments || !state.assignments.length) {
    alert("먼저 배정 결과를 만들어 주세요!");
    return;
  }

  state.saved[state.monthKey] = {
    assignments: structuredClone(state.assignments),
    students: [...state.students],
    roles: [...state.roles],
    savedAt: new Date().toISOString(),
  };
  save();
  renderHistory();
  showToast();
}

function showToast() {
  els.saveToast.hidden = false;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => {
    els.saveToast.hidden = true;
  }, 2200);
}

function loadSavedMonth(key) {
  const entry = state.saved[key];
  if (!entry) return;
  state.monthKey = key;
  state.assignments = structuredClone(entry.assignments);
  if (entry.students?.length) state.students = [...entry.students];
  if (entry.roles?.length) state.roles = [...entry.roles];
  els.monthInput.value = key;
  save();
  render();
  els.resultsPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function deleteSavedMonth(key) {
  if (!confirm(`${formatMonthLabel(key)} 저장 결과를 삭제할까요?`)) return;
  delete state.saved[key];
  save();
  renderHistory();
}

function downloadResult() {
  if (!state.assignments || !state.assignments.length) {
    alert("저장할 배정 결과가 없어요!");
    return;
  }

  const label = formatMonthLabel(state.monthKey);
  const lines = [
    `우리반 1인1역 — ${label}`,
    `저장 시각: ${new Date().toLocaleString("ko-KR")}`,
    "",
    "[친구별]",
    ...state.assignments.map(
      (a) => `${a.student} → ${a.roles.join(", ")}`
    ),
    "",
    "[구역별]",
  ];

  const roleMap = new Map();
  state.assignments.forEach((a) => {
    a.roles.forEach((r) => {
      if (!roleMap.has(r)) roleMap.set(r, []);
      roleMap.get(r).push(a.student);
    });
  });
  roleMap.forEach((people, role) => {
    lines.push(`${role} → ${people.join(", ")}`);
  });

  const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `1인1역_${state.monthKey}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

function pulse(el) {
  el.classList.remove("shake");
  void el.offsetWidth;
  el.classList.add("shake");
}

function renderChips(listEl, items, onRemove) {
  listEl.innerHTML = "";
  if (!items.length) {
    listEl.innerHTML = `<li class="empty">아직 없어요 ♪</li>`;
    return;
  }
  items.forEach((item) => {
    const li = document.createElement("li");
    li.className = "chip";
    const span = document.createElement("span");
    span.textContent = item;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.setAttribute("aria-label", `${item} 삭제`);
    btn.textContent = "×";
    btn.addEventListener("click", () => onRemove(item));
    li.append(span, btn);
    listEl.appendChild(li);
  });
}

function renderScene() {
  const scene = els.studentsScene;
  scene.innerHTML = "";
  const show = state.students.slice(0, 16);
  show.forEach((name, i) => {
    const color = COLORS[i % COLORS.length];
    const pupil = document.createElement("div");
    pupil.className = "pupil";
    pupil.style.animationDelay = `${i * 0.04}s`;
    pupil.innerHTML = `
      <div class="head">
        <span class="blush l"></span>
        <span class="blush r"></span>
        <span class="smile"></span>
      </div>
      <div class="body" style="background:${color}"></div>
      <div class="desk-mini"></div>
      <div class="name-tag">${escapeHtml(name)}</div>
    `;
    scene.appendChild(pupil);
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function updateMonthUI() {
  const label = formatMonthLabel(state.monthKey);
  els.resultsTitle.textContent = `${label} 배정 결과`;
  const saved = state.saved[state.monthKey];
  if (saved) {
    const when = new Date(saved.savedAt).toLocaleString("ko-KR");
    els.resultsMeta.textContent = `한 달 기준 · 저장됨 (${when})`;
    els.monthHint.textContent = `${label} 결과가 저장되어 있어요. 불러오거나 다시 배정할 수 있어요.`;
  } else if (state.assignments) {
    els.resultsMeta.textContent = "한 달 기준 · 아직 저장 전이에요";
    els.monthHint.textContent = `${label} 배정이 있어요. 「저장하기」로 남겨 두세요.`;
  } else {
    els.resultsMeta.textContent = "";
    els.monthHint.textContent = `${label} 청소구역을 정해 볼까요?`;
  }
}

function renderResults(animate = false) {
  const byStudent = els.resultByStudent;
  const byRole = els.resultByRole;
  byStudent.innerHTML = "";
  byRole.innerHTML = "";

  if (!state.assignments || !state.assignments.length) {
    els.resultsPanel.hidden = true;
    updateMonthUI();
    return;
  }

  els.resultsPanel.hidden = false;
  updateMonthUI();

  state.assignments.forEach((a, i) => {
    const plate = document.createElement("article");
    plate.className = "nameplate";
    plate.style.setProperty("--accent", a.color);
    if (animate) plate.style.animationDelay = `${i * 0.05}s`;
    plate.innerHTML = `
      <div class="who">
        <span class="avatar" style="background:${a.color}"></span>
        ${escapeHtml(a.student)}
      </div>
      <ul class="roles">
        ${a.roles.map((r) => `<li>${escapeHtml(r)}</li>`).join("")}
      </ul>
    `;
    byStudent.appendChild(plate);
  });

  const roleMap = new Map();
  state.assignments.forEach((a) => {
    a.roles.forEach((r) => {
      if (!roleMap.has(r)) roleMap.set(r, []);
      roleMap.get(r).push({ name: a.student, color: a.color });
    });
  });

  let ri = 0;
  roleMap.forEach((people, role) => {
    const color = COLORS[ri % COLORS.length];
    ri++;
    const plate = document.createElement("article");
    plate.className = "nameplate";
    plate.style.setProperty("--accent", color);
    if (animate) plate.style.animationDelay = `${ri * 0.05}s`;
    plate.innerHTML = `
      <div class="who">
        <span class="avatar" style="background:${color}"></span>
        ${escapeHtml(role)}
      </div>
      <ul class="roles">
        ${people.map((p) => `<li>${escapeHtml(p.name)}</li>`).join("")}
      </ul>
    `;
    byRole.appendChild(plate);
  });
}

function renderHistory() {
  const keys = Object.keys(state.saved).sort().reverse();
  els.historyList.innerHTML = "";
  els.historyEmpty.hidden = keys.length > 0;

  keys.forEach((key) => {
    const entry = state.saved[key];
    const li = document.createElement("li");
    li.className = "history-item";
    const when = entry.savedAt
      ? new Date(entry.savedAt).toLocaleDateString("ko-KR")
      : "";
    const count = entry.assignments?.length || 0;

    const label = document.createElement("span");
    label.className = "label";
    label.textContent = formatMonthLabel(key);

    const meta = document.createElement("span");
    meta.className = "meta";
    meta.textContent = `${count}명 · ${when}`;

    const actions = document.createElement("div");
    actions.className = "actions";

    const loadBtn = document.createElement("button");
    loadBtn.type = "button";
    loadBtn.className = "btn btn-primary";
    loadBtn.textContent = "불러오기";
    loadBtn.addEventListener("click", () => loadSavedMonth(key));

    const dlBtn = document.createElement("button");
    dlBtn.type = "button";
    dlBtn.className = "btn btn-secondary";
    dlBtn.textContent = "파일";
    dlBtn.addEventListener("click", () => {
      state.monthKey = key;
      state.assignments = structuredClone(entry.assignments);
      els.monthInput.value = key;
      downloadResult();
      save();
      render();
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-secondary";
    delBtn.textContent = "삭제";
    delBtn.addEventListener("click", () => deleteSavedMonth(key));

    actions.append(loadBtn, dlBtn, delBtn);
    li.append(label, meta, actions);
    els.historyList.appendChild(li);
  });
}

function render() {
  els.monthInput.value = state.monthKey;
  renderChips(els.studentList, state.students, removeStudent);
  renderChips(els.roleList, state.roles, removeRole);
  renderScene();
  renderResults(false);
  renderHistory();
  updateMonthUI();
}

/* —— Events —— */
els.studentForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const names = parseNames(els.studentInput.value);
  if (!names.length) return;
  addStudents(names);
  els.studentInput.value = "";
  els.studentInput.focus();
});

els.roleForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const names = parseNames(els.roleInput.value);
  if (!names.length) return;
  addRoles(names);
  els.roleInput.value = "";
  els.roleInput.focus();
});

els.monthInput.addEventListener("change", () => {
  const next = els.monthInput.value || currentMonthKey();
  state.monthKey = next;
  if (state.saved[next]) {
    state.assignments = structuredClone(state.saved[next].assignments);
  } else {
    state.assignments = null;
  }
  save();
  render();
});

els.assignBtn.addEventListener("click", assignDuties);
els.reshuffleBtn.addEventListener("click", assignDuties);
els.saveBtn.addEventListener("click", saveCurrentMonth);
els.downloadBtn.addEventListener("click", downloadResult);
els.printBtn.addEventListener("click", () => window.print());

els.sampleStudents.addEventListener("click", () => {
  addStudents(SAMPLE_STUDENTS);
});

els.sampleRoles.addEventListener("click", () => {
  addRoles(DEFAULT_ROLES);
});

document.querySelectorAll(".toggle").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".toggle").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const view = btn.dataset.view;
    els.resultByStudent.hidden = view !== "byStudent";
    els.resultByRole.hidden = view !== "byRole";
  });
});

load();
render();
