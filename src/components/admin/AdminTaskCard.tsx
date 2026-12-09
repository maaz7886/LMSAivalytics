'use client';

import React, { useState } from 'react';
import { AdminTask } from '@/types';
import {
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Clock,
  X,
} from 'lucide-react';

interface AdminTaskCardProps {
  tasks: AdminTask[];
  onAddTask: (task: Omit<AdminTask, 'id' | 'createdAt'>) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
}

export const AdminTaskCard: React.FC<AdminTaskCardProps> = ({
  tasks,
  onAddTask,
  onToggleTask,
  onDeleteTask,
}) => {
  const [filter, setFilter] = useState<'All' | 'Pending' | 'Completed'>('Pending');
  const [showAddForm, setShowAddForm] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState<'High' | 'Medium' | 'Low'>('Medium');
  const [newCategory, setNewCategory] = useState<'Grading' | 'Curriculum' | 'Support' | 'Faculty'>('Curriculum');
  const [newDueDate, setNewDueDate] = useState('Tomorrow, 05:00 PM');

  const pendingCount = tasks.filter((t) => !t.completed).length;

  const filteredTasks = tasks.filter((t) => {
    if (filter === 'Pending') return !t.completed;
    if (filter === 'Completed') return t.completed;
    return true;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    onAddTask({
      title: newTitle.trim(),
      priority: newPriority,
      category: newCategory,
      dueDate: newDueDate,
      completed: false,
    });

    setNewTitle('');
    setShowAddForm(false);
  };

  const getPriorityBadge = (priority: AdminTask['priority']) => {
    switch (priority) {
      case 'High':
        return 'bg-error-soft text-error';
      case 'Medium':
        return 'bg-warning-soft text-warning';
      case 'Low':
        return 'bg-info-soft text-info';
    }
  };

  return (
    <div className="bg-surface rounded-[var(--radius-card)] border border-rule flex flex-col justify-between overflow-hidden">
      <div>
        <div className="px-5 py-4 forest-nano border-b border-brand-dark-border text-brand-dark-ink flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-brand-dark-ink">Task management</h3>
            <p className="text-xs text-brand-dark-ink/70 mt-0.5">Faculty workflow and administrative duties</p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-brand-mint text-brand-dark num">
              {pendingCount} pending
            </span>
            <button
              type="button"
              onClick={() => setShowAddForm(!showAddForm)}
              className="inline-flex items-center gap-1 h-8 px-3 rounded-[var(--radius-control)] text-xs font-semibold frosted-glass-dark text-brand-dark-ink hover:border-brand-mint/45 transition-colors cursor-pointer whitespace-nowrap"
            >
              {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5 text-brand-mint" />}
              <span>{showAddForm ? 'Cancel' : 'New task'}</span>
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="px-5 py-2.5 bg-paper border-b border-rule flex items-center gap-1 text-xs">
          {(['Pending', 'All', 'Completed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1 rounded-[6px] font-medium transition-colors cursor-pointer ${
                filter === tab
                  ? 'bg-brand-dark text-brand-dark-ink font-semibold'
                  : 'text-ink-2 hover:text-ink hover:bg-paper-3'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {showAddForm && (
          <form
            onSubmit={handleSubmit}
            className="m-4 p-4 bg-paper rounded-[var(--radius-control)] border border-rule space-y-3"
          >
            <div>
              <label htmlFor="admin-task-title" className="block text-xs font-medium text-ink-2 mb-1">
                Task description
              </label>
              <input
                id="admin-task-title"
                type="text"
                required
                placeholder="Audit grading criteria for Session 2…"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full h-9 text-xs px-3 bg-surface rounded-[var(--radius-control)] border border-rule-2 text-ink placeholder:text-muted field-input"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label htmlFor="admin-task-priority" className="block text-xs font-medium text-ink-2 mb-1">
                  Priority
                </label>
                <select
                  id="admin-task-priority"
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value as AdminTask['priority'])}
                  className="w-full h-9 text-xs px-2.5 bg-surface rounded-[var(--radius-control)] border border-rule-2 text-ink field-input"
                >
                  <option value="High">High priority</option>
                  <option value="Medium">Medium priority</option>
                  <option value="Low">Low priority</option>
                </select>
              </div>

              <div>
                <label htmlFor="admin-task-category" className="block text-xs font-medium text-ink-2 mb-1">
                  Category
                </label>
                <select
                  id="admin-task-category"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as AdminTask['category'])}
                  className="w-full h-9 text-xs px-2.5 bg-surface rounded-[var(--radius-control)] border border-rule-2 text-ink field-input"
                >
                  <option value="Grading">Grading</option>
                  <option value="Curriculum">Curriculum</option>
                  <option value="Support">Support</option>
                  <option value="Faculty">Faculty</option>
                </select>
              </div>

              <div>
                <label htmlFor="admin-task-due" className="block text-xs font-medium text-ink-2 mb-1">
                  Due deadline
                </label>
                <input
                  id="admin-task-due"
                  type="text"
                  placeholder="Tomorrow, 05:00 PM"
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                  className="w-full h-9 text-xs px-2.5 bg-surface rounded-[var(--radius-control)] border border-rule-2 text-ink placeholder:text-muted field-input"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="h-8 px-3 rounded-[var(--radius-control)] text-xs font-medium text-ink-2 hover:bg-paper-3 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-8 px-4 rounded-[var(--radius-control)] text-xs font-semibold bg-brand-mint text-brand-dark hover:bg-brand-mint-hover transition-colors cursor-pointer"
              >
                Save task
              </button>
            </div>
          </form>
        )}

        <div className="divide-y divide-rule max-h-[360px] overflow-y-auto">
          {filteredTasks.length === 0 ? (
            <div className="py-10 px-4 text-center text-muted">
              <CheckCircle2 className="w-7 h-7 mx-auto mb-1.5 opacity-50" />
              <p className="text-xs font-medium text-ink-2">No {filter.toLowerCase()} tasks found.</p>
              <p className="text-xs text-muted mt-0.5">All administrative items are clear.</p>
            </div>
          ) : (
            filteredTasks.map((task) => (
              <div
                key={task.id}
                className="px-5 py-3 flex items-start justify-between gap-3 group hover:bg-paper/70 transition-colors"
              >
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    className="mt-0.5 shrink-0 text-muted hover:text-brand-mint-text transition-colors cursor-pointer"
                    title={task.completed ? 'Mark as pending' : 'Mark as completed'}
                    aria-label={task.completed ? 'Mark task as pending' : 'Mark task as completed'}
                  >
                    {task.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-brand-mint-text" />
                    ) : (
                      <Circle className="w-4 h-4" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs sm:text-sm leading-snug ${
                        task.completed
                          ? 'line-through text-muted'
                          : 'text-ink font-medium'
                      }`}
                    >
                      {task.title}
                    </p>

                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      <span
                        className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${getPriorityBadge(
                          task.priority
                        )}`}
                      >
                        {task.priority}
                      </span>

                      <span className="text-[11px] font-medium text-ink-2 bg-paper-3 px-2 py-0.5 rounded-full">
                        {task.category}
                      </span>

                      <span className="text-[11px] text-muted flex items-center gap-1 num">
                        <Clock className="w-3 h-3" />
                        {task.dueDate}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteTask(task.id)}
                  className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-muted hover:text-error p-1.5 rounded-[6px] hover:bg-error-soft transition-opacity shrink-0 cursor-pointer"
                  title="Delete task"
                  aria-label="Delete task"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
