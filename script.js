/* ============================================================
   TaskFlow – Smart To-Do List Manager
   Pure Vanilla JS. Data persists in LocalStorage.
   ============================================================ */

"use strict";

/* ---------------- Constants & storage keys ---------------- */
const LS_TASKS = "taskflow.tasks.v2";
const LS_SETTINGS = "taskflow.settings.v2";

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 };
const DAY_MS = 86400000;

/* ---------------- State ---------------- */
let tasks = [];
let settings = {
  theme: "light",
  defaultPriority: "medium",
  userName: "Alex",
};

let currentView = "dashboard";
let statusFilter = "all";
let priorityFilter = "";
let categoryFilter = "";
let sortBy = "newest";
let searchQuery = "";

let calYear, calMonth; // currently displayed calendar month
let selectedDate = null; // "YYYY-MM-DD" for the day panel
let confirmAction = null; // callback for the confirm modal

/* ---------------- Element refs ---------------- */
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const sidebar = $("#sidebar");
const sidebarScrim = $("#sidebarScrim");
const navItems = $$(".nav-item");
const views = $$(".view");

const clockDate = $("#clockDate");
const clockTime = $("#clockTime");

const globalSearch = $("#globalSearch");
const notifDot = $("#notifDot");
const themeToggle = $("#themeToggle");
const userNameEl = $("#userName");
const userAvatarEl = $("#userAvatar");

/* Dashboard */
const statTotal = $("#statTotal");
const statCompleted = $("#statCompleted");
const statPending = $("#statPending");
const statOverdue = $("#statOverdue");
const ringFg = $("#ringFg");
const ringPercent = $("#ringPercent");
const weeklyChart = $("#weeklyChart");
const upcomingDeadlines = $("#upcomingDeadlines");
const dailySummary = $("#dailySummary");
const recentTasks = $("#recentTasks");
const welcomeTitle = $("#welcomeTitle");
const welcomeMsg = $("#welcomeMsg");
const navTodayCount = $("#navTodayCount");
const navCompletedCount = $("#navCompletedCount");

/* Tasks view */
const taskListEl = $("#taskList");
const emptyStateEl = $("#emptyState");
const emptyTitleEl = $("#emptyTitle");
const emptyTextEl = $("#emptyText");
const tasksSubtitle = $("#tasksSubtitle");
const statusChips = $("#statusChips");
const filterPriorityEl = $("#filterPriority");
const filterCategoryEl = $("#filterCategory");
const sortByEl = $("#sortBy");

/* Simple list views */
const todayList = $("#todayList");
const todayEmpty = $("#todayEmpty");
const upcomingList = $("#upcomingList");
const upcomingEmpty = $("#upcomingEmpty");
const completedList = $("#completedList");
const completedEmpty = $("#completedEmpty");

/* Calendar */
const calTitle = $("#calTitle");
const calGrid = $("#calGrid");
const calWeekdays = $("#calWeekdays");
const dayPanel = $("#dayPanel");
const dayPanelTitle = $("#dayPanelTitle");
const dayTaskList = $("#dayTaskList");
const dayAddBtn = $("#dayAddBtn");
const dayClose = $("#dayClose");

/* Analytics */
const anTotalDone = $("#anTotalDone");
const anRate = $("#anRate");
const anWeek = $("#anWeek");
const anMonth = $("#anMonth");
const anDailyChart = $("#anDailyChart");
const anPriority = $("#anPriority");
const anCategory = $("#anCategory");
const anTrend = $("#anTrend");

/* Settings */
const setTheme = $("#setTheme");
const setDefaultPriority = $("#setDefaultPriority");
const setUserName = $("#setUserName");

/* Task modal */
const taskModal = $("#taskModal");
const taskModalTitle = $("#taskModalTitle");
const taskModalClose = $("#taskModalClose");
const taskModalCancel = $("#taskModalCancel");
const taskForm = $("#taskForm");
const taskIdInput = $("#taskId");
const taskTitleInput = $("#taskTitle");
const taskDescInput = $("#taskDesc");
const taskCategoryInput = $("#taskCategory");
const taskPriorityInput = $("#taskPriority");
const taskDueDateInput = $("#taskDueDate");
const taskDueTimeInput = $("#taskDueTime");
const taskTagsInput = $("#taskTags");
const formError = $("#formError");
const categoryOptions = $("#categoryOptions");

/* Confirm modal & toasts */
const confirmModal = $("#confirmModal");
const confirmTitle = $("#confirmTitle");
const confirmText = $("#confirmText");
const confirmOk = $("#confirmOk");
const confirmCancel = $("#confirmCancel");
const toastWrap = $("#toastWrap");

/* ============================================================
   Utilities
   ============================================================ */

function todayStr() {
  const d = new Date();
  return toDateStr(d);
}

function toDateStr(d) {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = String(text);
  return div.innerHTML;
}

function isValidDateStr(s) {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
}

function dueLabel(task) {
  if (!task.dueDate) return "";
  const today = todayStr();
  if (task.dueDate === today) {
    return task.dueTime ? `Due today at ${task.dueTime}` : "Due today";
  }
  const due = new Date(task.dueDate + "T00:00:00");
  const diff = Math.round((due - new Date(today + "T00:00:00")) / DAY_MS);
  if (diff === 1) return "Due tomorrow";
  if (diff === -1) return "Overdue by 1 day";
  if (diff < 0) return `Overdue by ${Math.abs(diff)} days`;
  if (diff <= 7) return `Due in ${diff} days`;
  return "Due " + due.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function isOverdue(task) {
  if (task.completed || !task.dueDate) return false;
  if (task.dueDate < todayStr()) return true;
  if (task.dueDate === todayStr() && task.dueTime) {
    return task.dueTime < new Date().toTimeString().slice(0, 5);
  }
  return false;
}

/* ============================================================
   Storage (safe against corrupted data)
   ============================================================ */

function loadState() {
  try {
    const rawTasks = localStorage.getItem(LS_TASKS);
    const parsed = rawTasks ? JSON.parse(rawTasks) : [];
    tasks = Array.isArray(parsed)
      ? parsed.filter((t) => t && typeof t.title === "string" && t.title.trim()).map((t) => ({
          id: typeof t.id === "string" ? t.id : crypto.randomUUID(),
          title: t.title.trim(),
          description: typeof t.description === "string" ? t.description : "",
          category: typeof t.category === "string" && t.category.trim() ? t.category.trim() : "General",
          priority: ["low", "medium", "high"].includes(t.priority) ? t.priority : "medium",
          dueDate: isValidDateStr(t.dueDate) ? t.dueDate : "",
          dueTime: typeof t.dueTime === "string" ? t.dueTime : "",
          tags: Array.isArray(t.tags) ? t.tags.filter((g) => typeof g === "string").slice(0, 6) : [],
          completed: t.completed === true,
          createdAt: Number.isFinite(t.createdAt) ? t.createdAt : Date.now(),
          completedAt: Number.isFinite(t.completedAt) ? t.completedAt : null,
        }))
      : [];
  } catch (err) {
    console.error("TaskFlow: stored tasks were corrupted, starting fresh.", err);
    tasks = [];
  }

  try {
    const rawSettings = localStorage.getItem(LS_SETTINGS);
    if (rawSettings) {
      const parsed = JSON.parse(rawSettings);
      if (parsed && typeof parsed === "object") {
        settings = { ...settings, ...parsed };
      }
    }
  } catch (err) {
    console.error("TaskFlow: stored settings were corrupted, using defaults.", err);
  }
}

function saveTasks() {
  try {
    localStorage.setItem(LS_TASKS, JSON.stringify(tasks));
  } catch (err) {
    console.error("TaskFlow: could not save tasks.", err);
    toast("Could not save tasks (storage may be full).", "danger");
  }
}

function saveSettings() {
  try {
    localStorage.setItem(LS_SETTINGS, JSON.stringify(settings));
  } catch (err) {
    console.error("TaskFlow: could not save settings.", err);
  }
}

/* ============================================================
   Toasts
   ============================================================ */

function toast(message, type = "") {
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.textContent = message;
  toastWrap.appendChild(el);
  setTimeout(() => {
    el.classList.add("hiding");
    setTimeout(() => el.remove(), 320);
  }, 2600);
}

/* ============================================================
   CRUD
   ============================================================ */

function addTask(data) {
  tasks.unshift({
    id: crypto.randomUUID(),
    description: "",
    category: "General",
    priority: settings.defaultPriority,
    dueDate: "",
    dueTime: "",
    tags: [],
    completed: false,
    createdAt: Date.now(),
    completedAt: null,
    ...data,
  });
  saveTasks();
  renderAll();
}

function updateTask(id, data) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  Object.assign(task, data);
  saveTasks();
  renderAll();
}

function toggleTask(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  task.completed = !task.completed;
  task.completedAt = task.completed ? Date.now() : null;
  saveTasks();
  renderAll();
  if (task.completed) toast(`Nice! "${task.title}" completed.`, "success");
}

function deleteTask(id) {
  const task = tasks.find((t) => t.id === id);
  tasks = tasks.filter((t) => t.id !== id);
  saveTasks();
  renderAll();
  toast(`Task "${task ? task.title : ""}" deleted.`, "danger");
}

function clearCompleted() {
  const count = tasks.filter((t) => t.completed).length;
  if (count === 0) {
    toast("No completed tasks to clear.", "warn");
    return;
  }
  askConfirm(
    "Clear completed tasks?",
    `This will permanently remove ${count} completed task${count > 1 ? "s" : ""}.`,
    () => {
      tasks = tasks.filter((t) => !t.completed);
      saveTasks();
      renderAll();
      toast(`${count} completed task${count > 1 ? "s" : ""} cleared.`, "success");
    }
  );
}

function clearAllData() {
  askConfirm("Clear ALL task data?", "Every task will be permanently deleted. This cannot be undone.", () => {
    tasks = [];
    saveTasks();
    renderAll();
    toast("All task data cleared.", "success");
  });
}

/* ============================================================
   Filtering, search & sorting
   ============================================================ */

function matchesStatus(task, filter) {
  const today = todayStr();
  switch (filter) {
    case "active": return !task.completed;
    case "pending": return !task.completed && !isOverdue(task);
    case "completed": return task.completed;
    case "today": return task.dueDate === today && !task.completed;
    case "upcoming": return !task.completed && task.dueDate > today;
    case "overdue": return isOverdue(task);
    default: return true;
  }
}

function getVisibleTasks() {
  const q = searchQuery.trim().toLowerCase();
  let list = tasks.filter((t) => {
    if (!matchesStatus(t, statusFilter)) return false;
    if (priorityFilter && t.priority !== priorityFilter) return false;
    if (categoryFilter && t.category !== categoryFilter) return false;
    if (q && !(t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q))) return false;
    return true;
  });

  switch (sortBy) {
    case "oldest": list.sort((a, b) => a.createdAt - b.createdAt); break;
    case "due": list.sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999")); break;
    case "priority": list.sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]); break;
    default: list.sort((a, b) => b.createdAt - a.createdAt);
  }
  return list;
}

/* ============================================================
   Rendering – task cards
   ============================================================ */

function taskItemHtml(task) {
  const due = dueLabel(task);
  const overdue = isOverdue(task);
  const tags = (task.tags || []).map((g) => `<span class="badge badge-tag">#${escapeHtml(g)}</span>`).join("");
  const created = new Date(task.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" });

  return `
    <li class="task-item ${task.completed ? "completed" : ""}" data-id="${task.id}">
      <input type="checkbox" class="task-check" data-action="toggle" ${task.completed ? "checked" : ""}
        aria-label="Mark task as ${task.completed ? "active" : "completed"}" />
      <div class="task-body">
        <p class="task-title">${escapeHtml(task.title)}</p>
        ${task.description ? `<p class="task-desc">${escapeHtml(task.description)}</p>` : ""}
        <div class="task-meta">
          <span class="badge badge-priority-${task.priority}">${task.priority}</span>
          <span class="badge badge-cat">${escapeHtml(task.category)}</span>
          ${due ? `<span class="badge badge-due ${overdue ? "overdue" : ""}">${due}</span>` : ""}
          ${tags}
          <span class="badge badge-created" title="Created">Created ${created}</span>
        </div>
      </div>
      <div class="task-actions">
        <button class="icon-btn" data-action="edit" aria-label="Edit task" title="Edit">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
        </button>
        <button class="icon-btn danger" data-action="delete" aria-label="Delete task" title="Delete">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
        </button>
      </div>
    </li>`;
}

function renderList(el, emptyEl, list, emptyMsg) {
  el.innerHTML = list.map(taskItemHtml).join("");
  emptyEl.classList.toggle("hidden", list.length > 0);
  if (list.length === 0 && emptyMsg) {
    emptyEl.querySelector("h3").textContent = emptyMsg[0];
    emptyEl.querySelector("p").textContent = emptyMsg[1];
  }
}

function renderTasksView() {
  const list = getVisibleTasks();
  renderList(taskListEl, emptyStateEl, list, emptyMessage());

  const labels = {
    all: "Showing all tasks",
    active: "Showing active tasks",
    pending: "Showing pending (not overdue) tasks",
    completed: "Showing completed tasks",
    today: "Showing tasks due today",
    upcoming: "Showing upcoming tasks",
    overdue: "Showing overdue tasks",
  };
  const extras = [
    priorityFilter ? ` · priority: ${priorityFilter}` : "",
    categoryFilter ? ` · category: ${categoryFilter}` : "",
    searchQuery ? ` · search: "${searchQuery}"` : "",
  ].join("");
  tasksSubtitle.textContent = `${labels[statusFilter]} · ${list.length} task${list.length === 1 ? "" : "s"}${extras}`;
}

function emptyMessage() {
  if (searchQuery) return ["No matches found", `No tasks match "${searchQuery}". Try a different search.`];
  switch (statusFilter) {
    case "completed": return ["No completed tasks yet", "Finish a task and it will appear here."];
    case "overdue": return ["Nothing overdue!", "Great job staying on top of things."];
    case "today": return ["No tasks for today", "Enjoy the calm, or plan something new."];
    case "upcoming": return ["Nothing scheduled ahead", "Add a task with a future due date."];
    case "pending": return ["No pending tasks", "Everything is either done or overdue."];
    default: return ["No tasks yet", 'Click "Add Task" to create your first one.'];
  }
}

/* ============================================================
   Rendering – dashboard
   ============================================================ */

function renderDashboard() {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const overdue = tasks.filter(isOverdue).length;
  const pending = total - completed;
  const today = todayStr();

  statTotal.textContent = total;
  statCompleted.textContent = completed;
  statPending.textContent = pending;
  statOverdue.textContent = overdue;

  // Ring
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  const circumference = 2 * Math.PI * 66;
  ringFg.style.strokeDashoffset = String(circumference * (1 - percent / 100));
  ringPercent.textContent = percent + "%";

  // Welcome message
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  welcomeTitle.textContent = `${greeting}, ${settings.userName}!`;
  welcomeMsg.textContent =
    total === 0
      ? "Let's make today count. Add your first task to get flowing."
      : pending === 0
        ? "Everything is done. Time to relax or plan your next win!"
        : overdue > 0
          ? `You have ${overdue} overdue task${overdue > 1 ? "s" : ""}. Maybe start there?`
          : `${pending} task${pending > 1 ? "s" : ""} to go. One step at a time!`;

  // Weekly chart (completed per day, last 7 days)
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = toDateStr(d);
    days.push({
      label: d.toLocaleDateString(undefined, { weekday: "short" }),
      count: tasks.filter((t) => t.completed && t.completedAt && toDateStr(new Date(t.completedAt)) === key).length,
    });
  }
  const max = Math.max(1, ...days.map((d) => d.count));
  weeklyChart.innerHTML = days
    .map(
      (d) => `<div class="bar-col"><div class="bar" style="height:${Math.max(4, (d.count / max) * 100)}%" title="${d.count} completed"></div><small>${d.label}</small></div>`
    )
    .join("");

  // Upcoming deadlines (next 5 incomplete with dates)
  const upcoming = tasks
    .filter((t) => !t.completed && t.dueDate)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);

  upcomingDeadlines.innerHTML = upcoming.length
    ? upcoming
        .map((t) => `<li><span class="mini-dot ${t.priority}"></span><span>${escapeHtml(t.title)}</span><span class="when">${dueLabel(t)}</span></li>`)
        .join("")
    : '<li class="empty-line">No scheduled deadlines yet.</li>';

  // Daily summary
  const dueToday = tasks.filter((t) => t.dueDate === today);
  const doneToday = tasks.filter((t) => t.completed && t.completedAt && toDateStr(new Date(t.completedAt)) === today).length;
  dailySummary.innerHTML = `
    <div class="summary-row"><span>Due today</span><strong>${dueToday.length}</strong></div>
    <div class="summary-row"><span>Completed today</span><strong>${doneToday}</strong></div>
    <div class="summary-row"><span>Overdue</span><strong>${overdue}</strong></div>
    <div class="summary-row"><span>Completion rate</span><strong>${percent}%</strong></div>`;

  // Recent tasks (latest 5 by creation)
  const recent = [...tasks].sort((a, b) => b.createdAt - a.createdAt).slice(0, 5);
  recentTasks.innerHTML = recent.length
    ? recent.map(taskItemHtml).join("")
    : '<li class="empty-line" style="padding:8px 0">No tasks yet. Add one to get started!</li>';

  // Sidebar counts
  navTodayCount.textContent = tasks.filter((t) => !t.completed && t.dueDate === today).length;
  navCompletedCount.textContent = completed;
}

/* ============================================================
   Rendering – other list views
   ============================================================ */

function renderSimpleLists() {
  const today = todayStr();

  const todays = tasks
    .filter((t) => t.dueDate === today)
    .sort((a, b) => (a.dueTime || "99:99").localeCompare(b.dueTime || "99:99"));
  renderList(todayList, todayEmpty, todays, ["No tasks for today", "Enjoy the calm, or plan ahead in Upcoming."]);

  const upcomings = tasks
    .filter((t) => !t.completed && t.dueDate > today)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  renderList(upcomingList, upcomingEmpty, upcomings, ["Nothing scheduled ahead", "Add a task with a future due date to see it here."]);

  const completeds = tasks
    .filter((t) => t.completed)
    .sort((a, b) => (b.completedAt || b.createdAt) - (a.completedAt || a.createdAt));
  renderList(completedList, completedEmpty, completeds, ["No completed tasks yet", "Finish a task and it will appear here."]);
}

/* ============================================================
   Rendering – calendar
   ============================================================ */

function renderCalendar() {
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  calTitle.textContent = `${monthNames[calMonth]} ${calYear}`;

  if (!calWeekdays.dataset.built) {
    calWeekdays.innerHTML = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
      .map((d) => `<div>${d}</div>`)
      .join("");
    calWeekdays.dataset.built = "1";
  }

  const first = new Date(calYear, calMonth, 1);
  const startDay = first.getDay(); // 0 = Sunday
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const daysPrev = new Date(calYear, calMonth, 0).getDate();
  const today = todayStr();

  let html = "";
  // Leading days from previous month
  for (let i = startDay - 1; i >= 0; i--) {
    const d = new Date(calYear, calMonth - 1, daysPrev - i);
    html += `<button class="cal-day other" data-date="${toDateStr(d)}"><span class="day-num">${d.getDate()}</span></button>`;
  }
  // This month
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = toDateStr(new Date(calYear, calMonth, day));
    const dayTasks = tasks.filter((t) => t.dueDate === dateStr);
    const pills = dayTasks
      .slice(0, 6)
      .map((t) => `<span class="cal-pill ${t.completed ? "done" : t.priority}" title="${escapeHtml(t.title)}"></span>`)
      .join("");
    html += `
      <button class="cal-day ${dateStr === today ? "today" : ""}" data-date="${dateStr}">
        <span class="day-num">${day}</span>
        <span class="cal-pills">${pills}</span>
      </button>`;
  }
  // Trailing days from next month
  const totalCells = startDay + daysInMonth;
  const trailing = (7 - (totalCells % 7)) % 7;
  for (let i = 1; i <= trailing; i++) {
    const d = new Date(calYear, calMonth + 1, i);
    html += `<button class="cal-day other" data-date="${toDateStr(d)}"><span class="day-num">${d.getDate()}</span></button>`;
  }

  calGrid.innerHTML = html;

  // Day panel
  if (selectedDate) {
    renderDayPanel();
  } else {
    dayPanel.classList.add("hidden");
  }
}

function renderDayPanel() {
  const list = tasks
    .filter((t) => t.dueDate === selectedDate)
    .sort((a, b) => (a.dueTime || "99:99").localeCompare(b.dueTime || "99:99"));

  const d = new Date(selectedDate + "T00:00:00");
  dayPanelTitle.textContent = d.toLocaleDateString(undefined, {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  });
  dayPanel.classList.remove("hidden");
  if (list.length === 0) {
    dayTaskList.innerHTML = '<li class="empty-line" style="padding:10px 2px">No tasks on this day yet. Use "Add on this day".</li>';
  } else {
    dayTaskList.innerHTML = list.map(taskItemHtml).join("");
  }
}

/* ============================================================
   Rendering – analytics
   ============================================================ */

function renderAnalytics() {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const today = todayStr();

  anTotalDone.textContent = completed;
  anRate.textContent = (total === 0 ? 0 : Math.round((completed / total) * 100)) + "%";

  const weekAgo = toDateStr(new Date(Date.now() - 6 * DAY_MS));
  const monthStart = today.slice(0, 8) + "01";
  anWeek.textContent = tasks.filter((t) => t.completed && t.completedAt && toDateStr(new Date(t.completedAt)) >= weekAgo).length;
  anMonth.textContent = tasks.filter((t) => t.completed && t.completedAt && toDateStr(new Date(t.completedAt)) >= monthStart).length;

  // Daily chart (last 7 days)
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = toDateStr(d);
    days.push({
      label: d.toLocaleDateString(undefined, { weekday: "short" }),
      count: tasks.filter((t) => t.completed && t.completedAt && toDateStr(new Date(t.completedAt)) === key).length,
    });
  }
  const max = Math.max(1, ...days.map((d) => d.count));
  anDailyChart.innerHTML = days
    .map(
      (d) => `<div class="bar-col"><div class="bar" style="height:${Math.max(4, (d.count / max) * 100)}%" title="${d.count} completed"></div><small>${d.label}</small></div>`
    )
    .join("");

  // Priority distribution (all tasks)
  const priorities = ["high", "medium", "low"];
  anPriority.innerHTML = priorities
    .map((p) => {
      const count = tasks.filter((t) => t.priority === p).length;
      const pct = total === 0 ? 0 : Math.round((count / total) * 100);
      return `<div class="h-bar-row"><div class="h-bar-head"><span>${p}</span><span>${count} (${pct}%)</span></div><div class="h-bar-track"><div class="h-bar-fill p-${p}" style="width:${pct}%"></div></div></div>`;
    })
    .join("");

  // Category distribution
  const cats = {};
  tasks.forEach((t) => {
    cats[t.category] = (cats[t.category] || 0) + 1;
  });
  const catEntries = Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 6);
  anCategory.innerHTML = catEntries.length
    ? catEntries
        .map(([cat, count]) => {
          const pct = Math.round((count / total) * 100);
          return `<div class="h-bar-row"><div class="h-bar-head"><span>${escapeHtml(cat)}</span><span>${count}</span></div><div class="h-bar-track"><div class="h-bar-fill" style="width:${pct}%"></div></div></div>`;
        })
        .join("")
    : '<div class="h-bar-row"><div class="h-bar-head"><span class="muted">No data yet</span></div></div>';

  // Completion trend (last 8 weeks, completed per week)
  const weeks = [];
  for (let i = 7; i >= 0; i--) {
    const end = Date.now() - i * 7 * DAY_MS;
    const start = end - 6 * DAY_MS;
    const count = tasks.filter((t) => {
      if (!t.completed || !t.completedAt) return false;
      const ts = new Date(t.completedAt).getTime();
      return ts >= start && ts <= end + DAY_MS - 1;
    }).length;
    weeks.push({ label: i === 0 ? "Now" : `-${i}w`, count });
  }
  const wMax = Math.max(1, ...weeks.map((w) => w.count));
  anTrend.innerHTML = weeks
    .map(
      (w) => `<div class="bar-col"><div class="bar" style="height:${Math.max(4, (w.count / wMax) * 100)}%" title="${w.count} completed"></div><small>${w.label}</small></div>`
    )
    .join("");
}

/* ============================================================
   Global render
   ============================================================ */

function renderAll() {
  renderDashboard();
  renderTasksView();
  renderSimpleLists();
  renderCalendar();
  renderAnalytics();
  refreshCategoryOptions();
  refreshNotifDot();
}

function refreshNotifDot() {
  const overdue = tasks.filter(isOverdue).length;
  notifDot.textContent = overdue > 9 ? "9+" : String(overdue);
  notifDot.classList.toggle("hidden", overdue === 0);
}

function refreshCategoryOptions() {
  const cats = [...new Set(tasks.map((t) => t.category))].sort();
  filterCategoryEl.innerHTML =
    '<option value="">All categories</option>' +
    cats.map((c) => `<option value="${escapeHtml(c)}"${c === categoryFilter ? " selected" : ""}>${escapeHtml(c)}</option>`).join("");
  categoryOptions.innerHTML = cats.map((c) => `<option value="${escapeHtml(c)}"></option>`).join("");
}

/* ============================================================
   Navigation
   ============================================================ */

function showView(name) {
  currentView = name;
  navItems.forEach((b) => b.classList.toggle("active", b.dataset.view === name));
  views.forEach((v) => v.classList.toggle("active", v.id === `view-${name}`));
  document.body.classList.remove("sidebar-open");
  sidebarScrim.classList.add("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

navItems.forEach((btn) => btn.addEventListener("click", () => showView(btn.dataset.view)));

$("#menuBtn").addEventListener("click", () => document.body.classList.toggle("sidebar-open"));
sidebarScrim.addEventListener("click", () => {
  document.body.classList.remove("sidebar-open");
  sidebarScrim.classList.add("hidden");
});

/* Close mobile sidebar when a nav item is picked */
sidebar.addEventListener("click", (e) => {
  if (e.target.closest(".nav-item")) {
    document.body.classList.remove("sidebar-open");
    sidebarScrim.classList.add("hidden");
  }
});

/* ============================================================
   Theme
   ============================================================ */

function applyTheme(theme) {
  document.body.classList.toggle("dark", theme === "dark");
  settings.theme = theme;
  setTheme.value = theme;
}

themeToggle.addEventListener("click", () => {
  applyTheme(document.body.classList.contains("dark") ? "light" : "dark");
  saveSettings();
});

setTheme.addEventListener("change", () => {
  applyTheme(setTheme.value);
  saveSettings();
});

/* ============================================================
   Search / filters / sort
   ============================================================ */

globalSearch.addEventListener("input", (e) => {
  searchQuery = e.target.value;
  if (currentView !== "tasks" && currentView !== "dashboard") showView("tasks");
  renderTasksView();
  if (currentView === "dashboard") renderDashboard();
});

statusChips.addEventListener("click", (e) => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  statusFilter = chip.dataset.filter;
  statusChips.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === chip));
  renderTasksView();
});

filterPriorityEl.addEventListener("change", () => {
  priorityFilter = filterPriorityEl.value;
  renderTasksView();
});

filterCategoryEl.addEventListener("change", () => {
  categoryFilter = filterCategoryEl.value;
  renderTasksView();
});

sortByEl.addEventListener("change", () => {
  sortBy = sortByEl.value;
  renderTasksView();
});

/* ============================================================
   Event delegation for all task lists
   ============================================================ */

function handleTaskAction(e) {
  const item = e.target.closest(".task-item");
  if (!item) return;
  const id = item.dataset.id;
  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  if (e.target.closest('[data-action="toggle"]')) {
    toggleTask(id);
  } else if (e.target.closest('[data-action="edit"]')) {
    openTaskModal(task);
  } else if (e.target.closest('[data-action="delete"]')) {
    askConfirm("Delete task?", `"${task.title}" will be permanently deleted.`, () => deleteTask(id));
  }
}

[taskListEl, todayList, upcomingList, completedList, recentTasks, dayTaskList].forEach((list) => {
  list.addEventListener("click", handleTaskAction);
  list.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.closest(".task-check")) {
      e.preventDefault();
      handleTaskAction(e);
    }
  });
});

/* ============================================================
   Task modal (add / edit)
   ============================================================ */

function openTaskModal(task = null, presetDate = null) {
  editingTaskId = task ? task.id : null;
  taskModalTitle.textContent = task ? "Edit Task" : "Add New Task";
  taskIdInput.value = task ? task.id : "";
  taskTitleInput.value = task ? task.title : "";
  taskDescInput.value = task ? task.description : "";
  taskCategoryInput.value = task ? task.category : "";
  taskPriorityInput.value = task ? task.priority : settings.defaultPriority;
  taskDueDateInput.value = task && task.dueDate ? task.dueDate : presetDate || "";
  taskDueTimeInput.value = task && task.dueTime ? task.dueTime : "";
  taskTagsInput.value = task && task.tags ? task.tags.join(", ") : "";
  formError.classList.add("hidden");
  taskModal.classList.remove("hidden");
  taskTitleInput.focus();
}

let editingTaskId = null;

function closeTaskModal() {
  taskModal.classList.add("hidden");
  editingTaskId = null;
  taskForm.reset();
}

taskForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = taskTitleInput.value.trim();
  if (!title) {
    formError.textContent = "Please enter a title for your task.";
    formError.classList.remove("hidden");
    taskTitleInput.focus();
    return;
  }
  if (title.length > 120) {
    formError.textContent = "Title is too long (max 120 characters).";
    formError.classList.remove("hidden");
    return;
  }

  const data = {
    title,
    description: taskDescInput.value.trim(),
    category: taskCategoryInput.value.trim() || "General",
    priority: taskPriorityInput.value,
    dueDate: taskDueDateInput.value,
    dueTime: taskDueTimeInput.value,
    tags: taskTagsInput.value
      .split(",")
      .map((g) => g.trim().replace(/^#/, ""))
      .filter(Boolean)
      .slice(0, 6),
  };

  if (editingTaskId) {
    updateTask(editingTaskId, data);
    toast("Task updated.", "success");
  } else {
    addTask(data);
    toast("Task added.", "success");
  }
  closeTaskModal();
});

taskModalClose.addEventListener("click", closeTaskModal);
taskModalCancel.addEventListener("click", closeTaskModal);
taskModal.addEventListener("click", (e) => {
  if (e.target === taskModal) closeTaskModal();
});

/* Add-task buttons */
$("#sideAddBtn").addEventListener("click", () => openTaskModal());
$("#dashAddBtn").addEventListener("click", () => openTaskModal());
$("#tasksAddBtn").addEventListener("click", () => openTaskModal());
$$("[data-add-for]").forEach((btn) =>
  btn.addEventListener("click", () => {
    if (btn.dataset.addFor === "today") openTaskModal(null, todayStr());
    else openTaskModal();
  })
);

/* ============================================================
   Confirm modal
   ============================================================ */

function askConfirm(title, text, onOk) {
  confirmTitle.textContent = title;
  confirmText.textContent = text;
  confirmAction = onOk;
  confirmModal.classList.remove("hidden");
}

function closeConfirm() {
  confirmModal.classList.add("hidden");
  confirmAction = null;
}

confirmOk.addEventListener("click", () => {
  if (confirmAction) confirmAction();
  closeConfirm();
});
confirmCancel.addEventListener("click", closeConfirm);
confirmModal.addEventListener("click", (e) => {
  if (e.target === confirmModal) closeConfirm();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (!taskModal.classList.contains("hidden")) closeTaskModal();
    if (!confirmModal.classList.contains("hidden")) closeConfirm();
    if (!dayPanel.classList.contains("hidden")) {
      dayPanel.classList.add("hidden");
      selectedDate = null;
    }
  }
});

/* ============================================================
   Notifications panel (simple overdue summary)
   ============================================================ */

$("#notifBtn").addEventListener("click", () => {
  const overdue = tasks.filter(isOverdue);
  const todayCount = tasks.filter((t) => !t.completed && t.dueDate === todayStr()).length;
  if (overdue.length === 0 && todayCount === 0) {
    toast("You're all caught up. Nothing needs attention!", "success");
  } else {
    toast(`${overdue.length} overdue · ${todayCount} due today. Check your dashboard!`, "warn");
  }
});

/* ============================================================
   Settings actions
   ============================================================ */

setDefaultPriority.addEventListener("change", () => {
  settings.defaultPriority = setDefaultPriority.value;
  saveSettings();
  toast("Default priority saved.", "success");
});

setUserName.addEventListener("input", () => {
  settings.userName = setUserName.value.trim() || "Alex";
  userNameEl.textContent = settings.userName;
  userAvatarEl.textContent = settings.userName.charAt(0).toUpperCase();
  saveSettings();
  renderDashboard();
});

$("#setClearCompleted").addEventListener("click", clearCompleted);
$("#clearCompletedBtn").addEventListener("click", clearCompleted);
$("#setClearAll").addEventListener("click", clearAllData);
$("#setReset").addEventListener("click", () => {
  askConfirm("Reset application settings?", "Theme, default priority and your name return to defaults. Your tasks are kept.", () => {
    settings = { theme: "light", defaultPriority: "medium", userName: "Alex" };
    saveSettings();
    applyTheme("light");
    setDefaultPriority.value = "medium";
    setUserName.value = "";
    userNameEl.textContent = "Alex";
    userAvatarEl.textContent = "A";
    renderDashboard();
    toast("Settings reset to defaults.", "success");
  });
});

/* ============================================================
   Calendar events
   ============================================================ */

$("#calPrev").addEventListener("click", () => {
  calMonth--;
  if (calMonth < 0) { calMonth = 11; calYear--; }
  renderCalendar();
});

$("#calNext").addEventListener("click", () => {
  calMonth++;
  if (calMonth > 11) { calMonth = 0; calYear++; }
  renderCalendar();
});

calGrid.addEventListener("click", (e) => {
  const day = e.target.closest(".cal-day");
  if (!day) return;
  selectedDate = day.dataset.date;
  renderDayPanel();
  dayPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
});

dayClose.addEventListener("click", () => {
  dayPanel.classList.add("hidden");
  selectedDate = null;
});

dayAddBtn.addEventListener("click", () => {
  if (selectedDate) openTaskModal(null, selectedDate);
});

/* ============================================================
   Clock
   ============================================================ */

function tickClock() {
  const now = new Date();
  clockDate.textContent = now.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  clockTime.textContent = now.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

/* ============================================================
   Init
   ============================================================ */

function init() {
  loadState();
  applyTheme(settings.theme);
  setDefaultPriority.value = settings.defaultPriority;
  setUserName.value = settings.userName === "Alex" ? "" : settings.userName;
  userNameEl.textContent = settings.userName;
  userAvatarEl.textContent = settings.userName.charAt(0).toUpperCase();

  const now = new Date();
  calYear = now.getFullYear();
  calMonth = now.getMonth();

  sortByEl.value = sortBy;
  tickClock();
  setInterval(tickClock, 1000);

  renderAll();
}

init();
