import { useState } from 'react';
import { Pencil, Trash2, CheckCircle2, Circle, Clock } from 'lucide-react';
import styles from './TaskCard.module.css';

const STATUS_ICONS = {
  todo: Circle,
  inprogress: Clock,
  done: CheckCircle2,
};

const STATUS_LABELS = {
  todo: 'To do',
  inprogress: 'In progress',
  done: 'Done',
};

export default function TaskCard({ task, onEdit, onDelete, onStatusChange }) {
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    setDeleting(true);
    await onDelete(task._id);
    setDeleting(false);
  }

  function cycleStatus() {
    const order = ['todo', 'inprogress', 'done'];
    const next = order[(order.indexOf(task.status) + 1) % order.length];
    onStatusChange(task._id, next);
  }

  const Icon = STATUS_ICONS[task.status] || Circle;
  const overdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'done';

  return (
    <div className={`${styles.card} ${styles[`card_${task.status}`]}`}>
      <div className={styles.top}>
        <button className={`${styles.statusBtn} ${styles[`status_${task.status}`]}`} onClick={cycleStatus} title="Click to change status">
          <Icon size={18} />
        </button>
        <span className={`${styles.priority} ${styles[`priority_${task.priority}`]}`}>{task.priority}</span>
      </div>

      <div className={styles.body}>
        <p className={`${styles.title} ${task.status === 'done' ? styles.done : ''}`}>{task.title}</p>
        {task.description && <p className={styles.desc}>{task.description}</p>}
      </div>

      <div className={styles.footer}>
        {task.dueDate && (
          <span className={`${styles.due} ${overdue ? styles.overdue : ''}`}>
            {overdue ? '⚠ ' : ''}
            {new Date(task.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
          </span>
        )}
        <span className={styles.statusLabel}>{STATUS_LABELS[task.status]}</span>

        <div className={styles.actions}>
          <button className={styles.iconBtn} onClick={() => onEdit(task)} title="Edit"><Pencil size={14} /></button>
          <button className={`${styles.iconBtn} ${styles.deleteBtn}`} onClick={handleDelete} disabled={deleting} title="Delete">
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
