import Queue from 'bull';
import dotenv from 'dotenv';

dotenv.config();

const videoQueue = new Queue('video-processing', process.env.REDIS_URL, {
  defaultJobOptions: {
    attempts: 1, 
    removeOnFail: true,
  },
});


const cleanupStaleJobs = async () => {
  try {
    
    const waiting = await videoQueue.getWaiting();
    const active = await videoQueue.getActive();
    const delayed = await videoQueue.getDelayed();
    
    for (const job of [...waiting, ...active, ...delayed]) {
      await job.remove();
    }
    

    await videoQueue.clean(0, 'wait');
    await videoQueue.clean(0, 'active');
    await videoQueue.clean(0, 'delayed');
    await videoQueue.clean(0, 'failed');
    
    console.log('✓ Cleaned up stale jobs from queue');
  } catch (error) {
    console.error('Error cleaning up stale jobs:', error.message);
  }
};

cleanupStaleJobs();

videoQueue.on('error', (error) => {
  console.error('❌ Queue error:', error);
});

videoQueue.on('waiting', (jobId) => {
  console.log(`⏳ Job ${jobId} is waiting`);
});

videoQueue.on('active', (job) => {
  console.log(`▶️  Job ${job.id} has started processing`);
});

videoQueue.on('completed', (job, result) => {
  console.log(`✓ Job ${job.id} completed successfully`);
});

videoQueue.on('failed', (job, err) => {
  console.error(`❌ Job ${job.id} failed:`, err.message);
});

videoQueue.on('stalled', (job) => {
  console.warn(`⚠️  Job ${job.id} has stalled`);
});

export { videoQueue };
