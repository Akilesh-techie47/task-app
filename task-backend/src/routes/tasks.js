const express = require('express');
const { body } = require('express-validator');
const {
  getTasks, createTask, updateTask, deleteTask, updateStatus
} = require('../controllers/taskController');
const protect = require('../middleware/auth');
const { validate } = require('../middleware/error');

const router = express.Router();

// All task routes require auth
router.use(protect);

router.get('/', getTasks);

router.post('/', [
  body('title').trim().notEmpty().withMessage('Task title is required'),
  body('priority').optional().isIn(['low', 'medium', 'high']).withMessage('Invalid priority'),
  body('status').optional().isIn(['todo', 'inprogress', 'done']).withMessage('Invalid status'),
  validate,
], createTask);

router.put('/:id', [
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
  body('priority').optional().isIn(['low', 'medium', 'high']).withMessage('Invalid priority'),
  body('status').optional().isIn(['todo', 'inprogress', 'done']).withMessage('Invalid status'),
  validate,
], updateTask);

router.delete('/:id', deleteTask);

router.patch('/:id/status', [
  body('status').isIn(['todo', 'inprogress', 'done']).withMessage('Invalid status'),
  validate,
], updateStatus);

module.exports = router;
