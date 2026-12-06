# Rio — Frontend-Only Autonomous Assistant Prototype

A 100% client-side, zero-backend personal assistant prototype built with **React + Vite + Tailwind CSS** and persisted locally via `localStorage`.

## Included 7 Features
1. **Quick Action Capture & Smart Intent Router**: Classifies input (`auto`, `task`, `study`, `organize`), infers priority, creates a task, and drafts a pending approval card.
2. **Voice-to-Task Dictation**: Uses the browser's Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) for hands-free task capture.
3. **Execution Queue & Priority Filters**: Interactive task list with `All`, `Open`, `High`, and `Done` filters, priority cycling, completion toggles, and deletion.
4. **Human-in-the-Loop Approval Gate**: Review drafted actions (`Approve` or `Skip`)—approving a study pack automatically creates a revision note in the Knowledge Base.
5. **Local Knowledge Base & File Ingestion**: Upload real `.txt`, `.md`, `.csv`, or `.json` files (or paste notes) and query them with citation-backed keyword search.
6. **Task-Linked Pomodoro Focus Timer**: Attach a 25m Focus / 5m Break timer to any open task, log completed sessions, and get an audio chime on completion.
7. **Custom Automation Routines & JSON Backup/Restore**: Create, enable/pause, and run custom routines, plus one-click Export/Import JSON workspace backups.

## Run Locally
```bash
cd rio-frontend-prototype
npm install
npm run dev
```

*(Windows Smart App Control note: `package.json` already overrides `rollup` with `@rollup/wasm-node` so `npm run dev` runs cleanly without blocked native `.node` binaries.)*
