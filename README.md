# TaskFlow – Smart To-Do List Manager

**Plan Better. Work Smarter. Achieve More.**

TaskFlow is a premium-feel productivity web app built with **pure HTML5, CSS3, and Vanilla JavaScript** — no frameworks, no backend, no login. All data is stored locally in your browser with LocalStorage.

## Features

- **Dashboard** – stat cards (Total / Completed / Pending / Overdue), animated circular progress ring, weekly productivity chart, upcoming deadlines, daily summary, recent tasks, and a greeting that changes with the time of day.
- **Task management (full CRUD)** – add, edit, delete, and complete tasks with title, description, category, priority, due date, due time, and tags. Delete confirmation and "clear completed" included.
- **Filtering & search** – All / Active / Pending / Completed / Today / Upcoming / Overdue, plus filter by priority and category, sort by newest / oldest / due date / priority, and instant search across titles and descriptions.
- **Calendar** – monthly view with prev/next navigation, task indicators per day, today highlighted, click a date to view its tasks and add tasks on that day.
- **Analytics** – completion totals and rate, daily/weekly/monthly productivity, priority and category distribution, and an 8-week completion trend — all rendered as CSS/JS charts from your real data.
- **Settings** – light/dark theme, default priority, display name, clear completed, clear all data (with confirmation), and reset settings.
- **Help & About** – quick-start guide and tips.
- **UI polish** – toast notifications, modals, empty states, hover effects, custom scrollbars, responsive collapsible sidebar for mobile/tablet/desktop.

## Project structure

```
TASKFLOW/
├── index.html      # Markup: sidebar, topbar, all views, modals
├── style.css       # Theme, layout, components, dark mode, responsive rules
├── script.js       # All logic: CRUD, filters, calendar, analytics, storage
├── README.md
└── assets/
    └── icons/
        └── favicon.svg
```

## How to run (VS Code)

### Option 1 – open directly
1. Open the project folder in VS Code.
2. Simply double-click `index.html` (or right-click → *Open with Live Server* if you have the Live Server extension). Everything works from the file system.

### Option 2 – with the included Vite dev server (used in this workspace)
1. Open a terminal in the project folder.
2. Run `npm install` once, then `npm run dev`.
3. Open the local URL shown (usually `http://localhost:5173`).

## Data & privacy

Tasks and settings are saved in your browser's LocalStorage (`taskflow.tasks.v2`, `taskflow.settings.v2`) and are restored automatically after a refresh. Clearing your browser's site data removes them.
