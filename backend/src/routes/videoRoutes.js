import express from 'express';
import VideoController from '../controllers/videoController.js';

const router = express.Router();

// POST /api/videos/upload - Upload video
router.post('/upload', VideoController.uploadMiddleware, VideoController.uploadVideo);

// GET /api/videos - Get all videos with tasks
router.get('/', VideoController.getAllVideos);

// GET /api/videos/:id - Get single video with tasks
router.get('/:id', VideoController.getVideoById);

// DELETE /api/videos/:id - Delete video
router.delete('/:id', VideoController.deleteVideo);

export default router;
