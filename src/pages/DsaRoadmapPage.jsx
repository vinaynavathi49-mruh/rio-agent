import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Code2,
  FileText,
  ListPlus,
  Minus,
  Plus,
  Save
} from 'lucide-react';

export const DSA_PHASES = [
  'Phase 1 · Foundations',
  'Phase 2 · Linear & Recursive',
  'Phase 3 · Trees, Heaps & Graphs',
  'Phase 4 · Dynamic Programming & Greedy'
];

export const DEFAULT_DSA_TOPICS = [
  {
    id: 'dsa-arrays-hashing',
    phase: 'Phase 1 · Foundations',
    title: 'Arrays & Hashing',
    patterns: ['Hash Map', 'Prefix Sum', 'Frequency Count'],
    solved: 0,
    target: 15,
    completed: false,
    progressNote: ''
  },
  {
    id: 'dsa-two-pointers',
    phase: 'Phase 1 · Foundations',
    title: 'Two Pointers & Sliding Window',
    patterns: ['Left/Right Pointers', 'Fixed Window', 'Variable Window'],
    solved: 0,
    target: 15,
    completed: false,
    progressNote: ''
  },
  {
    id: 'dsa-stack',
    phase: 'Phase 2 · Linear & Recursive',
    title: 'Stack & Monotonic Stack',
    patterns: ['Parentheses Matching', 'Next Greater Element', 'Min Stack'],
    solved: 0,
    target: 12,
    completed: false,
    progressNote: ''
  },
  {
    id: 'dsa-binary-search',
    phase: 'Phase 2 · Linear & Recursive',
    title: 'Binary Search',
    patterns: ['Lower/Upper Bound', 'Search on Answer', 'Rotated Array'],
    solved: 0,
    target: 12,
    completed: false,
    progressNote: ''
  },
  {
    id: 'dsa-linked-lists',
    phase: 'Phase 2 · Linear & Recursive',
    title: 'Linked Lists',
    patterns: ['Fast & Slow Pointers', 'In-Place Reversal', 'Dummy Head'],
    solved: 0,
    target: 10,
    completed: false,
    progressNote: ''
  },
  {
    id: 'dsa-backtracking',
    phase: 'Phase 2 · Linear & Recursive',
    title: 'Recursion & Backtracking',
    patterns: ['Subsets & Combinations', 'Permutations', 'Constraint Pruning'],
    solved: 0,
    target: 12,
    completed: false,
    progressNote: ''
  },
  {
    id: 'dsa-trees-bst',
    phase: 'Phase 3 · Trees, Heaps & Graphs',
    title: 'Trees & BST',
    patterns: ['DFS Traversals', 'BFS Level Order', 'Lowest Common Ancestor'],
    solved: 0,
    target: 16,
    completed: false,
    progressNote: ''
  },
  {
    id: 'dsa-heaps',
    phase: 'Phase 3 · Trees, Heaps & Graphs',
    title: 'Heaps & Priority Queue',
    patterns: ['Top-K Elements', 'Two Heaps', 'K-Way Merge'],
    solved: 0,
    target: 10,
    completed: false,
    progressNote: ''
  },
  {
    id: 'dsa-graphs',
    phase: 'Phase 3 · Trees, Heaps & Graphs',
    title: 'Graphs & Shortest Path',
    patterns: ['Grid BFS/DFS', 'Topological Sort', 'Union-Find & Dijkstra'],
    solved: 0,
    target: 16,
    completed: false,
    progressNote: ''
  },
  {
    id: 'dsa-dp-greedy',
    phase: 'Phase 4 · Dynamic Programming & Greedy',
    title: 'Dynamic Programming & Greedy',
    patterns: ['1D/2D Memoization', 'Knapsack & LIS', 'Interval Scheduling'],
    solved: 0,
    target: 20,
    completed: false,
    progressNote: ''
  }
];

export default function DsaRoadmapPage({
  topics,
  setTopics,
  onAddPracticeTask,
  onSyncNote,
  notify
}) {
  const [phaseFilter, setPhaseFilter] = useState('all');
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [noteDraft, setNoteDraft] = useState('');

  // Custom topic form state
  const [customPhase, setCustomPhase] = useState(DSA_PHASES[0]);
  const [customTitle, setCustomTitle] = useState('');
  const [customPatterns, setCustomPatterns] = useState('');
  const [customTarget, setCustomTarget] = useState('10');

  const totalSolved = topics.reduce((sum, t) => sum + (Number(t.solved) || 0), 0);
  const totalTarget = topics.reduce((sum, t) => sum + Math.max(1, Number(t.target) || 1), 0);
  const completedCount = topics.filter((t) => t.completed).length;
  const overallPct = totalTarget > 0 ? Math.min(100, Math.round((totalSolved / totalTarget) * 100)) : 0;

  const filteredTopics =
    phaseFilter === 'all' ? topics : topics.filter((t) => t.phase === phaseFilter);

  const visiblePhases = DSA_PHASES.filter((p) =>
    filteredTopics.some((t) => t.phase === p)
  );

  const adjustSolved = (id, delta) => {
    setTopics((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const nextSolved = Math.max(0, (Number(t.solved) || 0) + delta);
        const nextCompleted = delta > 0 && nextSolved >= t.target ? true : t.completed;
        return { ...t, solved: nextSolved, completed: nextCompleted };
      })
    );
  };

  const toggleCompleted = (id) => {
    setTopics((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const openNoteEditor = (topic) => {
    if (editingNoteId === topic.id) {
      setEditingNoteId(null);
      setNoteDraft('');
      return;
    }
    setEditingNoteId(topic.id);
    setNoteDraft(topic.progressNote || '');
  };

  const handleSaveNote = (topic) => {
    onSyncNote(topic, noteDraft);
    setEditingNoteId(null);
    setNoteDraft('');
  };

  const handleCreateTopic = (e) => {
    e.preventDefault();
    const title = customTitle.trim();
    if (!title) return;

    const parsedPatterns = customPatterns
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);

    const parsedTarget = Math.max(1, parseInt(customTarget, 10) || 10);

    const newTopic = {
      id: `dsa-${Date.now()}`,
      phase: customPhase,
      title,
      patterns: parsedPatterns.length > 0 ? parsedPatterns : ['Core Practice'],
      solved: 0,
      target: parsedTarget,
      completed: false,
      progressNote: ''
    };

    setTopics((prev) => [...prev, newTopic]);
    setCustomTitle('');
    setCustomPatterns('');
    setCustomTarget('10');
    if (notify) notify(`Added "${title}" to ${customPhase}`);
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Overall Progress & Phase Filter Pills */}
      <section className="studio-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center">
              <Code2 className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-zinc-100">DSA Mastery Roadmap</h2>
              <p className="text-xs text-zinc-500">
                4-phase structured track · {completedCount}/{topics.length} topics completed
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs tabular-nums">
            <span className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-300">
              <strong className="text-amber-400">{totalSolved}</strong> / {totalTarget} solved
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-semibold">
              {overallPct}%
            </span>
          </div>
        </div>

        {/* Overall Progress Bar */}
        <div className="w-full h-2.5 rounded-full bg-zinc-950 border border-zinc-800 overflow-hidden">
          <div
            className="h-full bg-emerald-500 transition-all duration-300 rounded-full"
            style={{ width: `${overallPct}%` }}
          />
        </div>

        {/* Phase Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => setPhaseFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
              phaseFilter === 'all'
                ? 'bg-zinc-800 text-amber-400 border-zinc-700'
                : 'bg-zinc-950 text-zinc-400 border-zinc-800/90 hover:text-zinc-200'
            }`}
          >
            All Phases ({topics.length})
          </button>
          {DSA_PHASES.map((phase) => {
            const count = topics.filter((t) => t.phase === phase).length;
            const active = phaseFilter === phase;
            return (
              <button
                key={phase}
                type="button"
                onClick={() => setPhaseFilter(phase)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                  active
                    ? 'bg-zinc-800 text-amber-400 border-zinc-700'
                    : 'bg-zinc-950 text-zinc-400 border-zinc-800/90 hover:text-zinc-200'
                }`}
              >
                {phase} ({count})
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Roadmap Phases & Topics */}
        <div className="lg:col-span-8 space-y-5">
          {visiblePhases.length === 0 ? (
            <div className="studio-card rounded-2xl p-10 text-center space-y-1.5">
              <p className="text-sm text-zinc-300 font-medium">No topics in this phase</p>
              <p className="text-xs text-zinc-500">Add a custom DSA topic using the form.</p>
            </div>
          ) : (
            visiblePhases.map((phase) => {
              const phaseTopics = filteredTopics.filter((t) => t.phase === phase);
              const phaseSolved = phaseTopics.reduce((s, t) => s + (Number(t.solved) || 0), 0);
              const phaseTarget = phaseTopics.reduce((s, t) => s + Math.max(1, Number(t.target) || 1), 0);

              return (
                <section key={phase} className="studio-card rounded-2xl p-5 space-y-3.5">
                  <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
                    <h3 className="text-sm font-semibold text-zinc-100">{phase}</h3>
                    <span className="text-xs text-zinc-400 tabular-nums">
                      {phaseSolved}/{phaseTarget} problems
                    </span>
                  </div>

                  <div className="space-y-3">
                    {phaseTopics.map((topic) => {
                      const pct = Math.min(
                        100,
                        Math.round(((Number(topic.solved) || 0) / Math.max(1, Number(topic.target) || 1)) * 100)
                      );
                      const isEditing = editingNoteId === topic.id;
                      const patterns = Array.isArray(topic.patterns)
                        ? topic.patterns
                        : String(topic.patterns || '')
                            .split(',')
                            .map((p) => p.trim())
                            .filter(Boolean);

                      return (
                        <div
                          key={topic.id}
                          className={`p-4 rounded-xl border transition-all space-y-3 ${
                            topic.completed
                              ? 'bg-zinc-950/60 border-emerald-500/30'
                              : 'bg-zinc-950/90 border-zinc-800/90 hover:border-zinc-700'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <button
                              type="button"
                              onClick={() => toggleCompleted(topic.id)}
                              className="flex items-start gap-3 text-left flex-1 min-w-0"
                            >
                              {topic.completed ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                              ) : (
                                <Circle className="w-4 h-4 text-zinc-600 hover:text-amber-400 shrink-0 mt-0.5 transition" />
                              )}
                              <div className="min-w-0 space-y-1.5">
                                <p
                                  className={`text-sm font-semibold ${
                                    topic.completed ? 'text-emerald-300' : 'text-zinc-100'
                                  }`}
                                >
                                  {topic.title}
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                  {patterns.map((pat) => (
                                    <span
                                      key={pat}
                                      className="text-[11px] px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300"
                                    >
                                      {pat}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </button>

                            <div className="text-right shrink-0">
                              <span className="text-xs font-semibold tabular-nums text-zinc-200">
                                {topic.solved} / {topic.target}
                              </span>
                              <p className="text-[11px] text-zinc-500 tabular-nums">{pct}%</p>
                            </div>
                          </div>

                          {/* Topic Mini Progress Bar */}
                          <div className="w-full h-1.5 rounded-full bg-zinc-900 overflow-hidden">
                            <div
                              className={`h-full transition-all duration-300 rounded-full ${
                                topic.completed || pct >= 100 ? 'bg-emerald-400' : 'bg-amber-400'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>

                          {/* Saved Note Preview */}
                          {topic.progressNote && !isEditing && (
                            <div className="px-3 py-2 rounded-lg bg-zinc-900/80 border border-zinc-800/80 text-xs text-zinc-300 whitespace-pre-wrap">
                              {topic.progressNote}
                            </div>
                          )}

                          {/* Action Buttons */}
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => adjustSolved(topic.id, -1)}
                                disabled={topic.solved <= 0}
                                title="Decrement solved"
                                className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 border border-zinc-800 text-zinc-300 text-xs flex items-center transition"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => adjustSolved(topic.id, 1)}
                                className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-1 transition"
                              >
                                <Plus className="w-3.5 h-3.5" /> 1 Solved
                              </button>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openNoteEditor(topic)}
                                className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-medium flex items-center gap-1.5 transition"
                              >
                                <FileText className="w-3.5 h-3.5 text-amber-400" />
                                {topic.progressNote ? 'Edit Note' : 'Add Note'}
                              </button>
                              <button
                                type="button"
                                onClick={() => onAddPracticeTask(topic)}
                                className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-semibold flex items-center gap-1 transition"
                              >
                                <Plus className="w-3.5 h-3.5" /> Practice
                              </button>
                            </div>
                          </div>

                          {/* Inline Progress Note Editor */}
                          {isEditing && (
                            <div className="pt-2 border-t border-zinc-800/80 space-y-2.5">
                              <textarea
                                rows={3}
                                value={noteDraft}
                                onChange={(e) => setNoteDraft(e.target.value)}
                                placeholder="Log patterns learned, tricky edge cases, or problems to revisit..."
                                className="w-full bg-elevated border border-zinc-700/80 focus:border-amber-400/70 outline-none rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500"
                              />
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingNoteId(null);
                                    setNoteDraft('');
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 text-xs transition"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSaveNote(topic)}
                                  className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs flex items-center gap-1.5 transition"
                                >
                                  <Save className="w-3.5 h-3.5" /> Save &amp; Sync to Knowledge
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })
          )}
        </div>

        {/* Add Custom DSA Topic Form */}
        <form
          onSubmit={handleCreateTopic}
          className="lg:col-span-4 studio-card rounded-2xl p-5 space-y-3.5 h-fit"
        >
          <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2 border-b border-zinc-800/80 pb-3">
            <ListPlus className="w-4 h-4 text-amber-400" />
            Add Custom DSA Topic
          </h3>

          <div className="space-y-1">
            <label className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium">
              Phase
            </label>
            <select
              value={customPhase}
              onChange={(e) => setCustomPhase(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-400/70 outline-none rounded-xl px-3 py-2 text-xs text-zinc-200"
            >
              {DSA_PHASES.map((phase) => (
                <option key={phase} value={phase}>
                  {phase}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium">
              Topic Title
            </label>
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="e.g. Tries & String Matching"
              className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-400/70 outline-none rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium">
              Key Patterns (comma-separated)
            </label>
            <input
              type="text"
              value={customPatterns}
              onChange={(e) => setCustomPatterns(e.target.value)}
              placeholder="e.g. Prefix Tree, KMP, Rabin-Karp"
              className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-400/70 outline-none rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium">
              Target Problems
            </label>
            <input
              type="number"
              min="1"
              max="200"
              value={customTarget}
              onChange={(e) => setCustomTarget(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-400/70 outline-none rounded-xl px-3 py-2 text-xs text-zinc-100 tabular-nums"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-xs flex items-center justify-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4" /> Add Topic
          </button>
        </form>
      </div>
    </div>
  );
}
