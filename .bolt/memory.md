# Project memory

## Product intent & audience

- **TaskFlow – Smart Task Manager**: a browser-based productivity dashboard for managing personal tasks end-to-end.
- Audience: general users wanting a clean task manager; code is intentionally beginner-friendly/commented, so learners/developers are a secondary audience.
- Goal: a fully functional app (not a static mockup) covering CRUD, filtering, search, stats, and persistence.

## Brand personality & voice

- Professional yet friendly productivity tool.
- Friendly, human touches in microcopy (e.g., empty states like "All done! You have no active tasks.").
- Clean, modern, approachable tone.

## Visual design & UX direction

- Lavender-and-white light theme with a dark-mode counterpart; theme toggle uses a sun/moon icon.
- Rounded cards, clean typography, generous spacing; dashboard layout.
- Smooth animations: slide-in task entries, hover effects, animated progress bar.
- Responsive across mobile and desktop.
- Task entry via a pop-up form; task fields: title, description, priority (low/medium/high), due date.
- Dashboard stats: Total, Pending, Completed counters + dynamic progress bar.
- Overdue tasks get a red badge; due dates use friendly labels ("Due today", "Due tomorrow").
- Distinct empty-state messages per filter.

## Decisions, constraints & rationale

- Vanilla HTML, CSS, and JavaScript only — no frameworks, no backend, no external database.
- Project organized as `index.html`, `style.css`, `script.js`; clean, well-commented code.
- Persistence via browser LocalStorage: saves tasks and the selected theme; auto-restores after reload.
- Event delegation used for task action buttons; DOM manipulated dynamically.
- Filters: All / Active / Completed; live search across tasks.
- Environment note: starter scaffold uses Vite, but the app itself is pure vanilla files served by it; starter demo files were removed so `index.html` is the entry point.

## Open questions & assumptions

- Assumes a single-device, single-user model with no sync.
- LocalStorage key naming/structure left to implementation; no schema specified by the user.
- Assumes Vite dev/build serves the root `index.html` without needing framework config.