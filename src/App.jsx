import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Code2,
  Command,
  Download,
  FilePlus2,
  FolderKanban,
  Layers,
  Mic,
  MicOff,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import DsaRoadmapPage, { DEFAULT_DSA_TOPICS } from './pages/DsaRoadmapPage';

const STORAGE_KEY = 'rio_frontend_prototype_v1';

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { tasks: [], actions: [], notes: [], routines: [], focusSessions: 0, dsaTopics: DEFAULT_DSA_TOPICS };
}

function playChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch {}
}

export default function App() {
  const initial = loadState();
  const [tab, setTab] = useState('workspace');
  const [tasks, setTasks] = useState(initial.tasks || []);
  const [actions, setActions] = useState(initial.actions || []);
  const [notes, setNotes] = useState(initial.notes || []);
  const [routines, setRoutines] = useState(initial.routines || []);
  const [focusSessions, setFocusSessions] = useState(initial.focusSessions || 0);
  const [dsaTopics, setDsaTopics] = useState(
    Array.isArray(initial.dsaTopics) ? initial.dsaTopics : DEFAULT_DSA_TOPICS
  );

  // Feature 1 & 2: Capture + Intent Router + Voice Dictation
  const [captureText, setCaptureText] = useState('');
  const [captureMode, setCaptureMode] = useState('auto');
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);

  // Feature 3: Task Filtering
  const [taskFilter, setTaskFilter] = useState('all');

  // Feature 5: Knowledge Base & File Ingestion
  const [docTitle, setDocTitle] = useState('');
  const [docSubject, setDocSubject] = useState('');
  const [docContent, setDocContent] = useState('');
  const [query, setQuery] = useState('');
  const [searchAnswer, setSearchAnswer] = useState('');
  const [searchSources, setSearchSources] = useState([]);

  // Feature 6: Pomodoro Focus Timer
  const [timerMode, setTimerMode] = useState('focus'); // 'focus' | 'break'
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [linkedTaskId, setLinkedTaskId] = useState('');

  // Feature 7: Custom Routines + JSON Backup/Restore
  const [routineName, setRoutineName] = useState('');
  const [routineTrigger, setRoutineTrigger] = useState('');
  const [routineDesc, setRoutineDesc] = useState('');

  const [toast, setToast] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ tasks, actions, notes, routines, focusSessions, dsaTopics })
      );
    } catch {}
  }, [tasks, actions, notes, routines, focusSessions, dsaTopics]);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  // Pomodoro interval effect
  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playChime();
          if (timerMode === 'focus') {
            setFocusSessions((s) => s + 1);
            notify('Focus block complete — take a 5m break');
            setTimerMode('break');
            return 5 * 60;
          } else {
            notify('Break finished — ready for next block');
            setTimerMode('focus');
            return 25 * 60;
          }
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, timerMode]);

  const switchTimerMode = (mode) => {
    setTimerRunning(false);
    setTimerMode(mode);
    setSecondsLeft(mode === 'focus' ? 25 * 60 : 5 * 60);
  };

  const formatClock = (sec) => {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  // Feature 2: Voice Dictation
  const toggleVoiceInput = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      notify('Voice dictation is not supported in this browser');
      return;
    }
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onstart = () => setListening(true);
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setCaptureText((prev) => (prev ? `${prev} ${transcript}` : transcript));
        notify('Voice captured');
      }
    };
    rec.onerror = () => {
      setListening(false);
      notify('Could not capture voice input');
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    rec.start();
  };

  // Feature 1: Intent Router & Quick Capture
  const classifyIntent = (text, mode) => {
    if (mode !== 'auto') return mode;
    const lower = text.toLowerCase();
    if (/(quiz|flashcard|study|exam|summarize|notes|explain|revise)/.test(lower)) return 'study';
    if (/(file|folder|clean|organize|move|rename|downloads|sort)/.test(lower)) return 'organize';
    return 'task';
  };

  const handleCapture = (e) => {
    e.preventDefault();
    const raw = captureText.trim();
    if (!raw) return;

    const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const intent = classifyIntent(raw, captureMode);
    const category = intent === 'study' ? 'Study' : intent === 'organize' ? 'Workspace' : 'Action';
    const priority = /(urgent|exam|quiz|today|deadline|asap)/i.test(raw) ? 'high' : 'medium';

    const newTask = {
      id: `t-${Date.now()}`,
      title: raw,
      category,
      priority,
      completed: false,
      source: 'Capture',
      created_at: nowLabel
    };

    const newAction = {
      id: `act-${Date.now()}`,
      title:
        intent === 'study'
          ? `Generate study pack: ${raw.slice(0, 50)}`
          : intent === 'organize'
          ? `Organize files: ${raw.slice(0, 50)}`
          : `Execute workflow: ${raw.slice(0, 50)}`,
      description: `Classified as ${intent} (${priority} priority). Ready for sign-off.`,
      action_type: intent === 'study' ? 'study_pack' : intent === 'organize' ? 'file_organize' : 'task_schedule',
      origin_text: raw,
      status: 'pending',
      created_at: nowLabel
    };

    setTasks((prev) => [newTask, ...prev]);
    setActions((prev) => [newAction, ...prev]);
    setCaptureText('');
    notify(`Queued under ${category}`);
  };

  // Feature 3: Task Operations
  const toggleTask = (id) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
  };

  const cyclePriority = (id) => {
    const order = ['low', 'medium', 'high'];
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const next = order[(order.indexOf(t.priority) + 1) % order.length];
        return { ...t, priority: next };
      })
    );
  };

  const removeTask = (id) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    if (linkedTaskId === id) setLinkedTaskId('');
  };

  // Feature 4: Approval Gate
  const decideAction = (id, decision) => {
    const target = actions.find((a) => a.id === id);
    setActions((prev) => prev.map((a) => (a.id === id ? { ...a, status: decision } : a)));

    if (decision === 'approved' && target?.action_type === 'study_pack') {
      const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const origin = target.origin_text || target.title;
      setNotes((prev) => [
        {
          id: `n-${Date.now()}`,
          title: `Study Pack: ${origin.slice(0, 48)}`,
          subject: 'Study Pack',
          content: `Key concepts, active-recall prompts, and timed self-check checklist for: ${origin}`,
          created_at: nowLabel
        },
        ...prev
      ]);
      notify('Approved — study pack added to Knowledge Base');
    } else {
      notify(decision === 'approved' ? 'Action executed' : 'Action skipped');
    }
  };

  // Feature 5: Knowledge Base & File Ingestion
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDocTitle(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        setDocContent(ev.target.result);
      }
    };
    reader.readAsText(file);
  };

  const handleAddDocument = (e) => {
    e.preventDefault();
    if (!docTitle.trim() || !docContent.trim()) return;
    const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const note = {
      id: `n-${Date.now()}`,
      title: docTitle.trim(),
      subject: docSubject.trim() || 'General',
      content: docContent.trim(),
      created_at: nowLabel
    };
    const followUp = {
      id: `t-${Date.now() + 1}`,
      title: `Review ${note.title}`,
      category: note.subject,
      priority: 'medium',
      completed: false,
      source: 'Knowledge',
      created_at: nowLabel
    };
    setNotes((prev) => [note, ...prev]);
    setTasks((prev) => [followUp, ...prev]);
    setDocTitle('');
    setDocSubject('');
    setDocContent('');
    notify('Indexed document & queued review task');
  };

  const handleSearchNotes = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    if (notes.length === 0) {
      setSearchAnswer('Knowledge Base is empty. Index a note or text file first.');
      setSearchSources([]);
      return;
    }
    const tokens = q.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
    const ranked = notes
      .map((n) => {
        const hay = `${n.title} ${n.subject} ${n.content}`.toLowerCase();
        const score = tokens.reduce((acc, w) => acc + (hay.includes(w) ? 1 : 0), 0);
        return { score, note: n };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score);

    if (ranked.length === 0) {
      setSearchAnswer('No matching entries found in your indexed documents.');
      setSearchSources([]);
      return;
    }
    setSearchAnswer(ranked[0].note.content);
    setSearchSources(ranked.slice(0, 2).map((r) => ({ id: r.note.id, title: r.note.title, subject: r.note.subject })));
  };

  // Feature 7: Routines + Backup/Restore
  const handleCreateRoutine = (e) => {
    e.preventDefault();
    if (!routineName.trim()) return;
    setRoutines((prev) => [
      {
        id: `r-${Date.now()}`,
        name: routineName.trim(),
        trigger: routineTrigger.trim() || 'Manual',
        description: routineDesc.trim() || 'Custom workflow routine',
        enabled: true,
        last_run: null
      },
      ...prev
    ]);
    setRoutineName('');
    setRoutineTrigger('');
    setRoutineDesc('');
    notify('Routine created');
  };

  const toggleRoutine = (id) => {
    setRoutines((prev) => prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)));
  };

  const runRoutine = (id, name) => {
    const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setRoutines((prev) => prev.map((r) => (r.id === id ? { ...r, last_run: nowLabel } : r)));
    notify(`Executed ${name}`);
  };

  const exportBackup = () => {
    const payload = JSON.stringify({ tasks, actions, notes, routines, focusSessions, dsaTopics }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rio-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Workspace backup exported');
  };

  const importBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target?.result || '{}');
        if (Array.isArray(parsed.tasks)) setTasks(parsed.tasks);
        if (Array.isArray(parsed.actions)) setActions(parsed.actions);
        if (Array.isArray(parsed.notes)) setNotes(parsed.notes);
        if (Array.isArray(parsed.routines)) setRoutines(parsed.routines);
        if (typeof parsed.focusSessions === 'number') setFocusSessions(parsed.focusSessions);
        if (Array.isArray(parsed.dsaTopics)) setDsaTopics(parsed.dsaTopics);
        notify('Workspace restored from backup');
      } catch {
        notify('Invalid backup JSON file');
      }
    };
    reader.readAsText(file);
  };

  const handleAddDsaPractice = (topic) => {
    const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newTask = {
      id: `t-${Date.now()}`,
      title: `DSA Practice: ${topic.title}`,
      category: 'DSA',
      priority: 'high',
      completed: false,
      source: 'DSA Roadmap',
      created_at: nowLabel
    };
    setTasks((prev) => [newTask, ...prev]);
    notify(`Added high-priority practice task for ${topic.title}`);
  };

  const handleSyncDsaNote = (topic, noteText) => {
    const trimmed = noteText.trim();
    setDsaTopics((prev) =>
      prev.map((t) => (t.id === topic.id ? { ...t, progressNote: trimmed } : t))
    );
    if (!trimmed) {
      notify(`Cleared progress note for ${topic.title}`);
      return;
    }
    const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const patternsText = Array.isArray(topic.patterns) ? topic.patterns.join(', ') : topic.patterns;
    const formattedContent = [
      `Phase: ${topic.phase}`,
      `Progress: ${topic.solved}/${topic.target} solved (${topic.completed ? 'Completed' : 'In Progress'})`,
      `Key Patterns: ${patternsText}`,
      '',
      trimmed
    ].join('\n');
    setNotes((prev) => [
      {
        id: `n-${Date.now()}`,
        title: `DSA · ${topic.title}`,
        subject: 'DSA Progress',
        content: formattedContent,
        created_at: nowLabel
      },
      ...prev
    ]);
    notify(`Saved & synced ${topic.title} note to Knowledge`);
  };

  const pendingActions = actions.filter((a) => a.status === 'pending');
  const activeTasks = tasks.filter((t) => !t.completed);
  const filteredTasks = tasks.filter((t) => {
    if (taskFilter === 'open') return !t.completed;
    if (taskFilter === 'high') return !t.completed && t.priority === 'high';
    if (taskFilter === 'done') return t.completed;
    return true;
  });

  const navItems = [
    { id: 'workspace', label: 'Workspace', icon: Layers },
    { id: 'approvals', label: 'Approvals', icon: ShieldCheck, badge: pendingActions.length },
    { id: 'knowledge', label: 'Knowledge', icon: FolderKanban, badge: notes.length },
    { id: 'focus', label: 'Focus', icon: Clock },
    { id: 'routines', label: 'Routines', icon: Command },
    { id: 'dsa', label: 'DSA', icon: Code2 }
  ];

  return (
    <div className="min-h-screen bg-canvas text-zinc-100 flex flex-col md:flex-row">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 animate-toast-in bg-elevated border border-zinc-700/80 text-zinc-100 px-4 py-2.5 rounded-xl shadow-2xl text-xs font-medium flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-amber-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:justify-between border-r border-zinc-800/90 bg-panel p-5">
        <div>
          <div className="flex items-center gap-3 mb-8">
            <div className="w-9 h-9 rounded-xl bg-zinc-900 border border-zinc-700/80 flex items-center justify-center">
              <span className="w-3.5 h-3.5 rounded-full border-[3px] border-amber-400" />
            </div>
            <div>
              <h1 className="font-semibold text-base tracking-tight text-zinc-100 leading-none">Rio</h1>
              <p className="text-[11px] text-zinc-500 mt-1">Local Browser Prototype</p>
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    active
                      ? 'bg-zinc-800/90 text-zinc-100 border border-zinc-700/70 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/70'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${active ? 'text-amber-400' : 'text-zinc-500'}`} />
                    {item.label}
                  </span>
                  {item.badge > 0 && (
                    <span className="text-[11px] px-2 py-0.5 rounded-md bg-zinc-800 text-amber-400 border border-zinc-700 font-semibold tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Backup / Restore Box */}
        <div className="rounded-xl bg-zinc-900/90 border border-zinc-800/90 p-3.5 text-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-zinc-500">Storage</span>
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              localStorage
            </span>
          </div>
          <div className="flex gap-2 pt-1">
            <button
              onClick={exportBackup}
              className="flex-1 py-1.5 px-2 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 flex items-center justify-center gap-1 transition"
            >
              <Download className="w-3 h-3 text-amber-400" /> Export
            </button>
            <label className="flex-1 py-1.5 px-2 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 flex items-center justify-center gap-1 cursor-pointer transition">
              <Upload className="w-3 h-3 text-emerald-400" /> Import
              <input type="file" accept=".json" onChange={importBackup} className="hidden" />
            </label>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 pb-24 md:pb-12">
        {/* Mobile Header */}
        <header className="md:hidden sticky top-0 z-30 bg-panel/95 backdrop-blur border-b border-zinc-800/90 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-700 flex items-center justify-center">
              <span className="w-2.5 h-2.5 rounded-full border-2 border-amber-400" />
            </div>
            <span className="font-semibold text-sm tracking-tight">Rio</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={exportBackup} className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300" title="Export JSON">
              <Download className="w-3.5 h-3.5 text-amber-400" />
            </button>
            <label className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 cursor-pointer" title="Import JSON">
              <Upload className="w-3.5 h-3.5 text-emerald-400" />
              <input type="file" accept=".json" onChange={importBackup} className="hidden" />
            </label>
          </div>
        </header>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
          {/* Live Metrics Strip */}
          <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 animate-fade-up">
            {[
              { label: 'Open Tasks', value: activeTasks.length, accent: 'text-zinc-100' },
              { label: 'Approvals', value: pendingActions.length, accent: 'text-amber-400' },
              { label: 'Indexed Docs', value: notes.length, accent: 'text-emerald-400' },
              { label: 'Focus Blocks', value: focusSessions, accent: 'text-zinc-100' }
            ].map((stat) => (
              <div key={stat.label} className="studio-card rounded-2xl px-4 py-3">
                <p className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium">{stat.label}</p>
                <p className={`text-xl font-semibold mt-1 tabular-nums ${stat.accent}`}>{stat.value}</p>
              </div>
            ))}
          </section>

          {/* Feature 1 & 2: Command Capture + Voice Dictation */}
          <section className="studio-card rounded-2xl p-4 sm:p-5 animate-fade-up">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-xs font-medium text-zinc-400">Quick Action Capture</span>
              <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded-lg border border-zinc-800/90">
                {['auto', 'task', 'study', 'organize'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setCaptureMode(m)}
                    className={`px-2.5 py-1 rounded-md text-xs capitalize transition-all ${
                      captureMode === m
                        ? 'bg-zinc-800 text-amber-400 font-medium shadow-sm'
                        : 'text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleCapture} className="flex gap-2">
              <input
                type="text"
                value={captureText}
                onChange={(e) => setCaptureText(e.target.value)}
                placeholder="Type or dictate a task, study goal, or file cleanup..."
                className="flex-1 bg-zinc-950 border border-zinc-800 focus:border-amber-400/70 outline-none rounded-xl px-4 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 transition"
              />
              <button
                type="button"
                onClick={toggleVoiceInput}
                title="Dictate with microphone"
                className={`px-3 py-2.5 rounded-xl border transition shrink-0 ${
                  listening
                    ? 'bg-red-500/20 border-red-500/50 text-red-300'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <button
                type="submit"
                className="px-4 sm:px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-zinc-950 font-semibold text-sm flex items-center gap-1.5 transition shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Queue</span>
              </button>
            </form>
          </section>

          {/* TAB 1: WORKSPACE */}
          {tab === 'workspace' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-up">
              {/* Feature 3: Execution Queue with Filter Tabs & Priority Toggle */}
              <section className="lg:col-span-7 studio-card rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-3">
                  <h2 className="text-sm font-semibold text-zinc-100">Execution Queue</h2>
                  <div className="flex items-center gap-1 text-[11px]">
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'open', label: 'Open' },
                      { id: 'high', label: 'High' },
                      { id: 'done', label: 'Done' }
                    ].map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setTaskFilter(f.id)}
                        className={`px-2 py-1 rounded-md transition ${
                          taskFilter === f.id
                            ? 'bg-zinc-800 text-amber-400 font-medium'
                            : 'text-zinc-500 hover:text-zinc-300'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredTasks.length === 0 ? (
                  <div className="py-12 text-center space-y-1.5">
                    <p className="text-sm text-zinc-300 font-medium">No tasks in this view</p>
                    <p className="text-xs text-zinc-500">Use the capture bar above to add a task or workflow.</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filteredTasks.map((task) => (
                      <div
                        key={task.id}
                        className={`group p-3.5 rounded-xl border transition-all flex items-start justify-between gap-3 ${
                          task.completed
                            ? 'bg-zinc-950/50 border-zinc-900 opacity-55'
                            : 'bg-zinc-950/90 border-zinc-800/90 hover:border-zinc-700'
                        }`}
                      >
                        <button
                          onClick={() => toggleTask(task.id)}
                          className="flex items-start gap-3 text-left flex-1 min-w-0"
                        >
                          {task.completed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          ) : (
                            <Circle className="w-4 h-4 text-zinc-600 group-hover:text-amber-400 transition shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0">
                            <p className={`text-sm ${task.completed ? 'line-through text-zinc-500' : 'text-zinc-100'}`}>
                              {task.title}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] text-zinc-500">
                              <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300">
                                {task.category}
                              </span>
                              <span>{task.created_at}</span>
                            </div>
                          </div>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => cyclePriority(task.id)}
                            title="Click to cycle priority"
                            className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded border font-medium ${
                              task.priority === 'high'
                                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                : task.priority === 'medium'
                                ? 'bg-zinc-900 text-zinc-300 border-zinc-800'
                                : 'bg-zinc-950 text-zinc-500 border-zinc-900'
                            }`}
                          >
                            {task.priority}
                          </button>
                          <button
                            onClick={() => removeTask(task.id)}
                            title="Delete task"
                            className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-zinc-900 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Feature 4: Awaiting Approval Preview */}
              <section className="lg:col-span-5 studio-card rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
                  <h2 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-amber-400" />
                    Awaiting Approval
                  </h2>
                  {actions.length > 0 && (
                    <button onClick={() => setTab('approvals')} className="text-xs text-amber-400 hover:underline">
                      View all
                    </button>
                  )}
                </div>

                {pendingActions.length === 0 ? (
                  <div className="py-12 text-center space-y-1.5">
                    <p className="text-sm text-zinc-300 font-medium">No pending approvals</p>
                    <p className="text-xs text-zinc-500">Captured items generate action cards here for sign-off.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pendingActions.slice(0, 3).map((act) => (
                      <div key={act.id} className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800/90 space-y-3">
                        <div>
                          <div className="flex items-center justify-between text-[11px] text-zinc-500 mb-1">
                            <span className="uppercase tracking-wider text-amber-400 font-medium">
                              {act.action_type.replace('_', ' ')}
                            </span>
                            <span>{act.created_at}</span>
                          </div>
                          <p className="text-sm font-medium text-zinc-100">{act.title}</p>
                          <p className="text-xs text-zinc-400 mt-1">{act.description}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => decideAction(act.id, 'approved')}
                            className="flex-1 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-semibold flex items-center justify-center gap-1 transition"
                          >
                            <Check className="w-3.5 h-3.5" /> Approve
                          </button>
                          <button
                            onClick={() => decideAction(act.id, 'dismissed')}
                            className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 border border-zinc-800 text-xs transition"
                          >
                            Skip
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TAB 2: APPROVALS */}
          {tab === 'approvals' && (
            <section className="studio-card rounded-2xl p-5 space-y-4 animate-fade-up">
              <div className="border-b border-zinc-800/80 pb-3">
                <h2 className="text-base font-semibold text-zinc-100">Approval Queue &amp; Audit Log</h2>
                <p className="text-xs text-zinc-500 mt-0.5">Review drafted workflows before execution.</p>
              </div>
              {actions.length === 0 ? (
                <div className="py-12 text-center text-xs text-zinc-500">
                  No actions queued yet. Capture a request above to generate an action card.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {actions.map((act) => (
                    <div key={act.id} className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-amber-400 capitalize">
                            {act.action_type.replace('_', ' ')}
                          </span>
                          <span className="text-zinc-500">{act.created_at}</span>
                        </div>
                        <h3 className="text-sm font-semibold text-zinc-100">{act.title}</h3>
                        <p className="text-xs text-zinc-400 mt-1">{act.description}</p>
                      </div>

                      {act.status === 'pending' ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => decideAction(act.id, 'approved')}
                            className="flex-1 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition"
                          >
                            Approve &amp; Execute
                          </button>
                          <button
                            onClick={() => decideAction(act.id, 'dismissed')}
                            className="px-3 py-2 rounded-lg bg-zinc-900 text-zinc-400 border border-zinc-800 text-xs hover:text-zinc-200 flex items-center gap-1"
                          >
                            <X className="w-3.5 h-3.5" /> Skip
                          </button>
                        </div>
                      ) : (
                        <span className={`text-xs font-medium capitalize ${act.status === 'approved' ? 'text-emerald-400' : 'text-zinc-500'}`}>
                          {act.status}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* TAB 3: KNOWLEDGE BASE */}
          {tab === 'knowledge' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-up">
              <div className="lg:col-span-5 space-y-6">
                <form onSubmit={handleAddDocument} className="studio-card rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold flex items-center gap-2">
                      <FilePlus2 className="w-4 h-4 text-amber-400" />
                      Index Document or Note
                    </h2>
                    <label className="text-[11px] text-amber-400 hover:underline cursor-pointer">
                      Upload .txt/.md
                      <input type="file" accept=".txt,.md,.csv,.json" onChange={handleFileUpload} className="hidden" />
                    </label>
                  </div>
                  <input
                    type="text"
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    placeholder="Document title"
                    className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-400/70 outline-none rounded-xl px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={docSubject}
                    onChange={(e) => setDocSubject(e.target.value)}
                    placeholder="Subject or folder tag"
                    className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-400/70 outline-none rounded-xl px-3 py-2 text-xs"
                  />
                  <textarea
                    rows={4}
                    value={docContent}
                    onChange={(e) => setDocContent(e.target.value)}
                    placeholder="Paste study notes, lecture text, or project specs..."
                    className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-400/70 outline-none rounded-xl px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-xs transition"
                  >
                    Save &amp; Index
                  </button>
                </form>

                <form onSubmit={handleSearchNotes} className="studio-card rounded-2xl p-5 space-y-3">
                  <h3 className="text-sm font-semibold flex items-center gap-2">
                    <Search className="w-4 h-4 text-emerald-400" />
                    Query Indexed Knowledge
                  </h3>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search your indexed notes..."
                      className="flex-1 bg-zinc-950 border border-zinc-800 focus:border-emerald-400/70 outline-none rounded-xl px-3 py-2 text-xs"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition"
                    >
                      Search
                    </button>
                  </div>
                  {searchAnswer && (
                    <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-xs space-y-1.5">
                      <p className="text-zinc-200 leading-relaxed">{searchAnswer}</p>
                      {searchSources.length > 0 && (
                        <p className="text-[11px] text-amber-400">
                          Source: {searchSources.map((s) => s.title).join(', ')}
                        </p>
                      )}
                    </div>
                  )}
                </form>
              </div>

              <div className="lg:col-span-7 studio-card rounded-2xl p-5 space-y-3.5">
                <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
                  <h2 className="text-sm font-semibold">Indexed Documents</h2>
                  <span className="text-xs text-zinc-500 tabular-nums">{notes.length} items</span>
                </div>

                {notes.length === 0 ? (
                  <div className="py-16 text-center space-y-1.5">
                    <p className="text-sm text-zinc-300 font-medium">Knowledge Base is empty</p>
                    <p className="text-xs text-zinc-500">Add notes or upload a file on the left to start querying.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {notes.map((n) => (
                      <div key={n.id} className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-amber-400 font-medium">{n.subject}</span>
                          <span className="text-zinc-500">{n.created_at}</span>
                        </div>
                        <h3 className="text-sm font-semibold text-zinc-100">{n.title}</h3>
                        <p className="text-xs text-zinc-400 leading-relaxed whitespace-pre-wrap">{n.content}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: FEATURE 6 — TASK-LINKED POMODORO FOCUS TIMER */}
          {tab === 'focus' && (
            <section className="studio-card rounded-2xl p-6 sm:p-8 max-w-xl mx-auto text-center space-y-6 animate-fade-up">
              <div className="inline-flex items-center gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
                <button
                  onClick={() => switchTimerMode('focus')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-medium transition ${
                    timerMode === 'focus' ? 'bg-zinc-800 text-amber-400' : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  Focus (25m)
                </button>
                <button
                  onClick={() => switchTimerMode('break')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-medium transition ${
                    timerMode === 'break' ? 'bg-zinc-800 text-emerald-400' : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  Break (5m)
                </button>
              </div>

              <div className="py-2">
                <p className="text-6xl sm:text-7xl font-semibold tracking-tight tabular-nums text-zinc-100">
                  {formatClock(secondsLeft)}
                </p>
                <p className="text-xs text-zinc-500 mt-2">
                  Completed focus sessions: <span className="text-amber-400 font-semibold">{focusSessions}</span>
                </p>
              </div>

              <div className="text-left space-y-1.5">
                <label className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium">
                  Active Focus Task
                </label>
                <select
                  value={linkedTaskId}
                  onChange={(e) => setLinkedTaskId(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-zinc-200 outline-none focus:border-amber-400/70"
                >
                  <option value="">No specific task linked</option>
                  {activeTasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-center gap-3">
                <button
                  onClick={() => setTimerRunning((r) => !r)}
                  className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-sm flex items-center gap-2 transition"
                >
                  {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{timerRunning ? 'Pause' : 'Start'}</span>
                </button>
                <button
                  onClick={() => switchTimerMode(timerMode)}
                  className="px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-sm flex items-center gap-1.5 transition"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset</span>
                </button>
              </div>
            </section>
          )}

          {/* TAB 5: FEATURE 7 — ROUTINES */}
          {tab === 'routines' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-up">
              <form onSubmit={handleCreateRoutine} className="lg:col-span-4 studio-card rounded-2xl p-5 space-y-3 h-fit">
                <h2 className="text-sm font-semibold">New Automation Rule</h2>
                <input
                  type="text"
                  value={routineName}
                  onChange={(e) => setRoutineName(e.target.value)}
                  placeholder="Routine name"
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-400/70 outline-none rounded-xl px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={routineTrigger}
                  onChange={(e) => setRoutineTrigger(e.target.value)}
                  placeholder="Schedule or trigger (e.g. Daily 08:30)"
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-400/70 outline-none rounded-xl px-3 py-2 text-xs"
                />
                <textarea
                  rows={3}
                  value={routineDesc}
                  onChange={(e) => setRoutineDesc(e.target.value)}
                  placeholder="Action description..."
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-400/70 outline-none rounded-xl px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-xs transition"
                >
                  Create Routine
                </button>
              </form>

              <div className="lg:col-span-8 studio-card rounded-2xl p-5 space-y-3.5">
                <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
                  <h2 className="text-sm font-semibold">Configured Routines</h2>
                  <span className="text-xs text-zinc-500 tabular-nums">{routines.length} rules</span>
                </div>

                {routines.length === 0 ? (
                  <div className="py-16 text-center space-y-1.5">
                    <p className="text-sm text-zinc-300 font-medium">No routines configured</p>
                    <p className="text-xs text-zinc-500">Create your first workflow rule on the left.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {routines.map((r) => (
                      <div key={r.id} className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 flex flex-col justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-amber-400 font-medium">{r.trigger}</span>
                            <button
                              onClick={() => toggleRoutine(r.id)}
                              className={`text-[11px] px-2.5 py-0.5 rounded-md font-medium border transition ${
                                r.enabled
                                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                  : 'bg-zinc-900 text-zinc-500 border-zinc-800'
                              }`}
                            >
                              {r.enabled ? 'Enabled' : 'Paused'}
                            </button>
                          </div>
                          <h3 className="text-sm font-semibold text-zinc-100">{r.name}</h3>
                          <p className="text-xs text-zinc-400">{r.description}</p>
                        </div>
                        <div className="flex items-center justify-between pt-2.5 border-t border-zinc-900 text-xs">
                          <span className="text-zinc-500">{r.last_run ? `Last run: ${r.last_run}` : 'Not run yet'}</span>
                          <button
                            onClick={() => runRoutine(r.id, r.name)}
                            className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 font-medium flex items-center gap-1 transition"
                          >
                            <Play className="w-3 h-3 text-amber-400" /> Run
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 6: DSA ROADMAP */}
          {tab === 'dsa' && (
            <DsaRoadmapPage
              topics={dsaTopics}
              setTopics={setDsaTopics}
              onAddPracticeTask={handleAddDsaPractice}
              onSyncNote={handleSyncDsaNote}
              notify={notify}
            />
          )}
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-panel/95 backdrop-blur border-t border-zinc-800/90 px-1 py-2 flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`relative flex flex-col items-center gap-1 px-2 py-1.5 rounded-xl text-[10px] font-medium transition ${
                active ? 'text-amber-400 bg-zinc-900' : 'text-zinc-500'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
              {item.badge > 0 && (
                <span className="absolute top-1 right-1.5 w-4 h-4 rounded-full bg-amber-400 text-zinc-950 text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
