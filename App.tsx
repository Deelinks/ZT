import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Todo, FilterType, Stats } from './types';
import TodoItem from './components/TodoItem';
import InputBar from './components/InputBar';
import SummaryChart from './components/SummaryChart';
import { breakDownTask } from './services/geminiService';
import { LayoutList, Calendar, CheckCircle2, Sparkles } from 'lucide-react';

const App: React.FC = () => {
  // --- State ---
  const [todos, setTodos] = useState<Todo[]>(() => {
    const saved = localStorage.getItem('zen-todos');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [filter, setFilter] = useState<FilterType>(FilterType.ALL);

  // --- Effects ---
  useEffect(() => {
    localStorage.setItem('zen-todos', JSON.stringify(todos));
  }, [todos]);

  // --- Actions ---
  const addTodo = (text: string) => {
    const newTodo: Todo = {
      id: crypto.randomUUID(),
      text,
      completed: false,
      createdAt: Date.now(),
      subtasks: []
    };
    setTodos(prev => [newTodo, ...prev]);
  };

  const toggleTodo = (id: string) => {
    setTodos(prev => prev.map(todo => 
      todo.id === id ? { ...todo, completed: !todo.completed } : todo
    ));
  };

  const deleteTodo = (id: string) => {
    setTodos(prev => prev.filter(todo => todo.id !== id));
  };

  const toggleSubtask = (todoId: string, subtaskId: string) => {
    setTodos(prev => prev.map(todo => {
      if (todo.id !== todoId) return todo;
      return {
        ...todo,
        subtasks: todo.subtasks.map(sub => 
          sub.id === subtaskId ? { ...sub, completed: !sub.completed } : sub
        )
      };
    }));
  };

  const deleteSubtask = (todoId: string, subtaskId: string) => {
    setTodos(prev => prev.map(todo => {
      if (todo.id !== todoId) return todo;
      return {
        ...todo,
        subtasks: todo.subtasks.filter(sub => sub.id !== subtaskId)
      };
    }));
  };

  // AI Feature
  const handleAIExpand = useCallback(async (id: string, text: string) => {
    // Set loading state
    setTodos(prev => prev.map(t => t.id === id ? { ...t, isExpanding: true } : t));

    const steps = await breakDownTask(text);

    setTodos(prev => prev.map(t => {
      if (t.id !== id) return t;
      
      const newSubtasks = steps.map(step => ({
        id: crypto.randomUUID(),
        text: step,
        completed: false
      }));

      return {
        ...t,
        subtasks: [...t.subtasks, ...newSubtasks],
        isExpanding: false
      };
    }));
  }, []);

  // --- Computed ---
  const filteredTodos = useMemo(() => {
    switch (filter) {
      case FilterType.ACTIVE:
        return todos.filter(t => !t.completed);
      case FilterType.COMPLETED:
        return todos.filter(t => t.completed);
      default:
        return todos;
    }
  }, [todos, filter]);

  const stats: Stats = useMemo(() => {
    const total = todos.length;
    const completed = todos.filter(t => t.completed).length;
    return {
      total,
      completed,
      pending: total - completed,
      percentage: total === 0 ? 0 : Math.round((completed / total) * 100)
    };
  }, [todos]);

  return (
    <div className="min-h-screen bg-dark text-slate-200 font-sans selection:bg-primary/30">
      
      {/* Background Decor */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-secondary/20 rounded-full blur-[120px]"></div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8 md:py-12">
        
        {/* Header */}
        <header className="mb-8 md:mb-12 text-center md:text-left md:flex md:items-end md:justify-between">
          <div>
            <h1 className="text-4xl md:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary via-purple-400 to-secondary mb-2">
              ZenTask AI
            </h1>
            <p className="text-slate-400 flex items-center justify-center md:justify-start gap-2">
              <Sparkles size={16} className="text-yellow-400" />
              Focus on what matters. Let AI handle the details.
            </p>
          </div>
          <div className="hidden md:block text-right">
             <div className="text-sm text-slate-500">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</div>
             <div className="text-slate-400 text-xs mt-1">{stats.pending} tasks remaining</div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main List Column */}
          <div className="lg:col-span-2 space-y-6">
            <InputBar onAdd={addTodo} />
            
            {/* Filters (Mobile/Desktop friendly) */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex gap-2">
                {[
                   { type: FilterType.ALL, label: 'All', icon: <LayoutList size={16}/> },
                   { type: FilterType.ACTIVE, label: 'Active', icon: <Calendar size={16}/> },
                   { type: FilterType.COMPLETED, label: 'Done', icon: <CheckCircle2 size={16}/> }
                ].map((f) => (
                  <button
                    key={f.type}
                    onClick={() => setFilter(f.type)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-2 transition-all ${
                      filter === f.type 
                        ? 'bg-slate-800 text-white shadow-sm ring-1 ring-slate-700' 
                        : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800/50'
                    }`}
                  >
                    {f.icon}
                    {f.label}
                  </button>
                ))}
              </div>
              <span className="text-xs text-slate-600 font-mono">
                {filteredTodos.length} items
              </span>
            </div>

            {/* Todo List */}
            <div className="space-y-4">
              {filteredTodos.length === 0 ? (
                <div className="text-center py-20 bg-surface/50 rounded-2xl border border-dashed border-slate-800">
                  <div className="inline-block p-4 bg-slate-800 rounded-full mb-3">
                    <LayoutList size={32} className="text-slate-600" />
                  </div>
                  <p className="text-slate-500">No tasks found. Start by adding one!</p>
                </div>
              ) : (
                filteredTodos.map(todo => (
                  <TodoItem
                    key={todo.id}
                    todo={todo}
                    onToggle={toggleTodo}
                    onDelete={deleteTodo}
                    onExpandAI={handleAIExpand}
                    onToggleSubtask={toggleSubtask}
                    onDeleteSubtask={deleteSubtask}
                  />
                ))
              )}
            </div>
          </div>

          {/* Sidebar / Stats Column */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-surface rounded-2xl p-6 border border-slate-700 shadow-lg sticky top-8">
              <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
                <div className="w-1 h-5 bg-secondary rounded-full"></div>
                Productivity Pulse
              </h2>
              
              <SummaryChart stats={stats} />
              
              <div className="mt-6 space-y-3">
                 <div className="flex justify-between items-center text-sm p-3 bg-slate-900/50 rounded-xl">
                    <span className="text-slate-400">Completion Rate</span>
                    <span className="font-mono text-emerald-400 font-bold">{stats.percentage}%</span>
                 </div>
                 <div className="flex justify-between items-center text-sm p-3 bg-slate-900/50 rounded-xl">
                    <span className="text-slate-400">Active Tasks</span>
                    <span className="font-mono text-white font-bold">{stats.pending}</span>
                 </div>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-700">
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Pro Tips</h3>
                <ul className="text-sm text-slate-400 space-y-2 list-disc pl-4 marker:text-primary">
                  <li>Use the <Sparkles size={12} className="inline mx-1 text-purple-400"/> button to break down complex tasks.</li>
                  <li>Focus on completing subtasks to build momentum.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;