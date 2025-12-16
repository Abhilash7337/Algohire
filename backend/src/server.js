import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import videoRoutes from './routes/videoRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import { pool, query } from './config/database.js';


import './workers/videoWorker.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;


const markInterruptedTasksAsFailed = async () => {
  try {
    const result = await query(`
      UPDATE tasks 
      SET state = 'FAILED', 
          error_message = 'Task was interrupted (server restart or crash). Click Retry to restart.',
          failed_at = CURRENT_TIMESTAMP
      WHERE state = 'PROCESSING'
      RETURNING id
    `);
    
    if (result.rows.length > 0) {
      console.log(`✓ Marked ${result.rows.length} interrupted task(s) as FAILED`);
    }
  } catch (error) {
    console.error('Error marking interrupted tasks:', error.message);
  }
};

// Run cleanup on startup
markInterruptedTasksAsFailed();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files for uploads and outputs (allows frontend to download videos)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
app.use('/outputs', express.static(path.join(__dirname, '../outputs')));

// Download endpoint with Content-Disposition header to force download
app.get('/download/:filename', (req, res) => {
  const filename = req.params.filename;
  const filePath = path.join(__dirname, '../outputs', filename);
  
  res.download(filePath, filename, (err) => {
    if (err) {
      res.status(404).json({ error: 'File not found' });
    }
  });
});

// API Routes
app.use('/api/videos', videoRoutes);
app.use('/api/tasks', taskRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({ 
    message: 'Video Processing System API',
    endpoints: {
      videos: '/api/videos',
      tasks: '/api/tasks',
      health: '/health'
    }
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal server error',
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`✓ Server running on port ${PORT}`);
  console.log(`✓ API available at http://localhost:${PORT}`);
  console.log(`✓ Video worker initialized and processing jobs`);
  console.log(`${'='.repeat(60)}\n`);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received. Closing server gracefully...');
  await pool.end();
  process.exit(0);
});

