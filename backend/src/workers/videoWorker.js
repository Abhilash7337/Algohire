import { videoQueue } from '../config/redis.js';
import VideoProcessor from '../services/videoProcessor.js';
import TaskModel from '../models/taskModel.js';
import VideoModel from '../models/videoModel.js';
import path from 'path';
import os from 'os';


const WORKER_ID = `worker-${os.hostname()}-${process.pid}`;
const CONCURRENCY = 3; 


videoQueue.process(CONCURRENCY, async (job) => {
  const { taskId, videoId, variant, profile, inputPath, outputDir } = job.data;

  try {

    const task = await TaskModel.findById(taskId);
    if (!task || task.state === 'FAILED' || task.state === 'COMPLETED') {
      console.log(`⏭️  Skipping task ${taskId} - already ${task?.state || 'deleted'}`);
      return { skipped: true, taskId };
    }

  
    await TaskModel.updateToProcessing(taskId, WORKER_ID);

    const video = await VideoModel.findById(videoId);
    if (!video) {
      throw new Error(`Video ${videoId} not found`);
    }

    await VideoProcessor.ensureDirectory(outputDir);

    const outputFilename = VideoProcessor.generateOutputFilename(
      video.filename,
      variant,
      profile
    );
    const outputPath = path.join(outputDir, outputFilename);

    
    let lastProgressUpdate = 0;
    let lastProgressValue = 0;

    await VideoProcessor.processVideo(
      inputPath, 
      outputPath, 
      variant, 
      profile,
      (progress) => {
        const now = Date.now();
        
        if (now - lastProgressUpdate > 1000 || Math.abs(progress - lastProgressValue) >= 1) {
          lastProgressUpdate = now;
          lastProgressValue = progress;
          
          
          TaskModel.updateProgress(taskId, progress).catch(() => {});
        }
      }
    );

    await TaskModel.updateToCompleted(taskId, outputPath);

    return { success: true, outputPath, workerId: WORKER_ID };

  } catch (error) {
    await TaskModel.updateToFailed(taskId, error.message);
    throw error;
  }
});

export default videoQueue;
