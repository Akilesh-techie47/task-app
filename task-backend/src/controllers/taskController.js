const Task = require('../models/Task');

// GET /api/tasks
async function getTasks(req, res, next) {
  try {
    const { status, priority, search } = req.query;
    const filter = { user: req.user._id };

    if (status && status !== 'all') filter.status = status;
    if (priority && priority !== 'all') filter.priority = priority;
    if (search) filter.title = { $regex: search, $options: 'i' };

    const tasks = await Task.find(filter).sort({ createdAt: -1 });
    res.json({ tasks, count: tasks.length });
  } catch (err) {
    next(err);
  }
}

// POST /api/tasks
async function createTask(req, res, next) {
  try {
    const { title, description, priority, dueDate, status } = req.body;

    const task = await Task.create({
      user: req.user._id,
      title,
      description,
      priority,
      dueDate: dueDate || null,
      status: status || 'todo',
    });

    // Real-time: emit to user's room
    const io = req.app.get('io');
    if (io) io.to(req.user._id.toString()).emit('task:created', task);

    res.status(201).json({ task });
  } catch (err) {
    next(err);
  }
}

// PUT /api/tasks/:id
async function updateTask(req, res, next) {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) return res.status(404).json({ message: 'Task not found.' });

    const { title, description, priority, dueDate, status } = req.body;
    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (priority !== undefined) task.priority = priority;
    if (dueDate !== undefined) task.dueDate = dueDate || null;
    if (status !== undefined) task.status = status;

    await task.save();

    const io = req.app.get('io');
    if (io) io.to(req.user._id.toString()).emit('task:updated', task);

    res.json({ task });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/tasks/:id
async function deleteTask(req, res, next) {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!task) return res.status(404).json({ message: 'Task not found.' });

    const io = req.app.get('io');
    if (io) io.to(req.user._id.toString()).emit('task:deleted', { _id: req.params.id });

    res.json({ message: 'Task deleted.' });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/tasks/:id/status
async function updateStatus(req, res, next) {
  try {
    const { status } = req.body;
    const valid = ['todo', 'inprogress', 'done'];
    if (!valid.includes(status)) {
      return res.status(400).json({ message: 'Invalid status value.' });
    }

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { status },
      { new: true }
    );
    if (!task) return res.status(404).json({ message: 'Task not found.' });

    const io = req.app.get('io');
    if (io) io.to(req.user._id.toString()).emit('task:updated', task);

    res.json({ task });
  } catch (err) {
    next(err);
  }
}

module.exports = { getTasks, createTask, updateTask, deleteTask, updateStatus };
