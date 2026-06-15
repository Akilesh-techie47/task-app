import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Plus, LogOut, Search, SlidersHorizontal, CheckSquare } from 'lucide-react';
import { tasksAPI } from '../api';
import { useAuth } from '../context/AuthContext';
import TaskCard from '../components/TaskCard';
import TaskModal from '../components/TaskModal';
import { useSocket } from '../hooks/useSocket';
import styles from './Dashboard.module.css';

const STATUS_COLS = [
  { key: 'todo', label: 'To do' },
  { key: 'inprogress', label: 'In progress' },
  { key: 'done', label: 'Done' },
];

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterPriority, setFilterPriority] = useState('all');
  const [modal, setModal] = useState({ open: false, task: null });

  const fetchTasks = useCallback(async () => {
    try {
      const res = await tasksAPI.getAll();
      setTasks(res.data.tasks || res.data || []);
    } catch {
      // Backend not connected — use mock data for demo
      setTasks(MOCK_TASKS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  // Real-time updates via Socket.io
  useSocket((event, data) => {
    if (event === 'created') {
      setTasks(p => p.some(t => t._id === data._id) ? p : [data, ...p]);
    }
    if (event === 'updated') setTasks(p => p.map(t => t._id === data._id ? data : t));
    if (event === 'deleted') setTasks(p => p.filter(t => t._id !== data._id));
  });

  async function handleSave(form) {
    try {
      if (modal.task) {
        const res = await tasksAPI.update(modal.task._id, form);
        setTasks(p => p.map(t => t._id === modal.task._id ? (res.data.task || res.data) : t));
        toast.success('Task updated');
      } else {
        const res = await tasksAPI.create(form);
        const newTask = res.data.task || res.data;
        setTasks(p => p.some(t => t._id === newTask._id) ? p : [newTask, ...p]);
        toast.success('Task created');
      }
    } catch {
      // Offline/demo mode
      if (modal.task) {
        setTasks(p => p.map(t => t._id === modal.task._id ? { ...t, ...form } : t));
        toast.success('Task updated (demo)');
      } else {
        const newTask = { ...form, _id: Date.now().toString(), createdAt: new Date().toISOString() };
        setTasks(p => p.some(t => t._id === newTask._id) ? p : [newTask, ...p]);
        toast.success('Task created (demo)');
      }
    }
    setModal({ open: false, task: null });
  }

  async function handleDelete(id) {
    try { await tasksAPI.delete(id); } catch {}
    setTasks(p => p.filter(t => t._id !== id));
    toast.success('Task deleted');
  }

  async function handleStatusChange(id, status) {
    try { await tasksAPI.updateStatus(id, status); } catch {}
    setTasks(p => p.map(t => t._id === id ? { ...t, status } : t));
  }

  function handleLogout() {
    logout();
    navigate('/login');
    toast.success('Signed out');
  }

  const filtered = tasks.filter(t => {
    const matchSearch = t.title.toLowerCase().includes(search.toLowerCase());
    const matchPriority = filterPriority === 'all' || t.priority === filterPriority;
    return matchSearch && matchPriority;
  });

  const counts = {
    todo: tasks.filter(t => t.status === 'todo').length,
    inprogress: tasks.filter(t => t.status === 'inprogress').length,
    done: tasks.filter(t => t.status === 'done').length,
  };

  const stats = [
    { label: 'Total', value: tasks.length, color: 'var(--text-primary)' },
    { label: 'In progress', value: counts.inprogress, color: 'var(--accent)' },
    { label: 'Done', value: counts.done, color: 'var(--green)' },
    { label: 'To do', value: counts.todo, color: 'var(--text-secondary)' },
  ];

  return (
    <div className={styles.page}>
      {/* Sidebar */}
      <aside className={styles.sidebar}>
        <div className={styles.sidebarLogo}>
          <CheckSquare size={20} className={styles.logoIcon} />
          <span>TaskFlow</span>
        </div>

        <nav className={styles.nav}>
          <button className={`${styles.navItem} ${styles.navActive}`}>
            <CheckSquare size={16} /> All tasks
          </button>
        </nav>

        <div className={styles.sidebarFooter}>
          <div className={styles.userInfo}>
            <div className={styles.avatar}>{user?.name?.[0]?.toUpperCase() || 'U'}</div>
            <div>
              <p className={styles.userName}>{user?.name || 'User'}</p>
              <p className={styles.userEmail}>{user?.email || ''}</p>
            </div>
          </div>
          <button className={styles.logoutBtn} onClick={handleLogout} title="Sign out">
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className={styles.main}>
        {/* Mobile-only top header */}
        <div className={styles.mobileHeader}>
          <div className={styles.mobileLogo}>
            <CheckSquare size={18} className={styles.logoIcon} />
            <span>TaskFlow</span>
          </div>
          <div className={styles.userInfo} style={{ flex: '0 1 auto' }}>
            <div className={styles.avatar}>{user?.name?.[0]?.toUpperCase() || 'U'}</div>
            <button className={styles.logoutBtn} onClick={handleLogout} title="Sign out">
              <LogOut size={16} />
            </button>
          </div>
        </div>

        <div className={styles.topBar}>
          <div>
            <h1 className={styles.heading}>My tasks</h1>
            <p className={styles.subheading}>
              {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
            </p>
          </div>
          <button className={styles.newBtn} onClick={() => setModal({ open: true, task: null })}>
            <Plus size={16} /> New task
          </button>
        </div>

        {/* Stats */}
        <div className={styles.statsRow}>
          {stats.map(s => (
            <div key={s.label} className={styles.statCard}>
              <span className={styles.statValue} style={{ color: s.color }}>{s.value}</span>
              <span className={styles.statLabel}>{s.label}</span>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className={styles.filters}>
          <div className={styles.searchWrap}>
            <Search size={15} className={styles.searchIcon} />
            <input
              className={styles.searchInput}
              placeholder="Search tasks..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className={styles.priorityFilter}>
            <SlidersHorizontal size={14} style={{ color: 'var(--text-muted)' }} />
            {['all', 'low', 'medium', 'high'].map(p => (
              <button
                key={p}
                className={`${styles.filterPill} ${filterPriority === p ? styles.filterActive : ''}`}
                onClick={() => setFilterPriority(p)}
              >
                {p === 'all' ? 'All' : p}
              </button>
            ))}
          </div>
        </div>

        {/* Kanban columns */}
        {loading ? (
          <div className={styles.loadingGrid}>
            {[1,2,3,4,5].map(i => <div key={i} className={styles.skeleton} />)}
          </div>
        ) : (
          <div className={styles.columns}>
            {STATUS_COLS.map(col => {
              const colTasks = filtered.filter(t => t.status === col.key);
              return (
                <div key={col.key} className={styles.column}>
                  <div className={styles.colHeader}>
                    <span className={`${styles.colDot} ${styles[`dot_${col.key}`]}`} />
                    <span className={styles.colTitle}>{col.label}</span>
                    <span className={styles.colCount}>{colTasks.length}</span>
                  </div>
                  <div className={styles.colBody}>
                    {colTasks.length === 0 ? (
                      <div className={styles.empty}>
                        <p>No tasks here</p>
                        {col.key === 'todo' && (
                          <button
                            className={styles.emptyAdd}
                            onClick={() => setModal({ open: true, task: null })}
                          >
                            + Add one
                          </button>
                        )}
                      </div>
                    ) : (
                      colTasks.map(task => (
                        <TaskCard
                          key={task._id}
                          task={task}
                          onEdit={t => setModal({ open: true, task: t })}
                          onDelete={handleDelete}
                          onStatusChange={handleStatusChange}
                        />
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {modal.open && (
        <TaskModal
          task={modal.task}
          onSave={handleSave}
          onClose={() => setModal({ open: false, task: null })}
        />
      )}
    </div>
  );
}

// Demo tasks shown when backend is offline
const MOCK_TASKS = [
  { _id: '1', title: 'Set up backend API', description: 'Create Express server with JWT auth', status: 'done', priority: 'high', dueDate: '2026-06-10' },
  { _id: '2', title: 'Design database schema', description: 'Define user and task models for MongoDB', status: 'done', priority: 'high' },
  { _id: '3', title: 'Build React frontend', description: 'Login page, dashboard, task CRUD UI', status: 'inprogress', priority: 'high', dueDate: '2026-06-15' },
  { _id: '4', title: 'Add WebSocket support', description: 'Real-time task updates with Socket.io', status: 'todo', priority: 'medium', dueDate: '2026-06-13' },
  { _id: '5', title: 'Write unit tests', status: 'todo', priority: 'low' },
  { _id: '6', title: 'Deploy to Vercel + Render', status: 'todo', priority: 'medium', dueDate: '2026-06-14' },
];
