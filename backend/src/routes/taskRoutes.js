import express from 'express';
import TaskController from '../controllers/taskController.js';

const router = express.Router();

// POST /api/tasks - Create processing tasks
router.post('/', TaskController.createTasks);

// GET /api/tasks/:id - Get single task
router.get('/:id', TaskController.getTaskById);

// GET /api/tasks/video/:videoId - Get tasks by video ID
router.get('/video/:videoId', TaskController.getTasksByVideoId);

// POST /api/tasks/:id/retry - Retry a failed task
router.post('/:id/retry', TaskController.retryTask);

// DELETE /api/tasks/:id - Delete task
router.delete('/:id', TaskController.deleteTask);

export default router;
