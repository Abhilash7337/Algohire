import TaskModel from '../models/taskModel.js';
import VideoModel from '../models/videoModel.js';
import { videoQueue } from '../config/redis.js';
import path from 'path';

class TaskController {
  static async createTasks(req, res) {
    try {
      const { videoId, variants } = req.body;

      if (!videoId || !variants || !Array.isArray(variants) || variants.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'Invalid request. Provide videoId and variants array.',
        });
      }

      const video = await VideoModel.findById(videoId);
      if (!video) {
        return res.status(404).json({
          success: false,
          error: 'Video not found',
        });
      }

      console.log(`Creating ${variants.length} task(s) for video ${videoId}`);

      const createdTasks = [];

      for (const { variant, profile } of variants) {
        if (!['V1', 'V2'].includes(variant)) {
          return res.status(400).json({
            success: false,
            error: `Invalid variant: ${variant}. Must be V1 or V2.`,
          });
        }
        if (!['P1', 'P2', 'P3'].includes(profile)) {
          return res.status(400).json({
            success: false,
            error: `Invalid profile: ${profile}. Must be P1, P2, or P3.`,
          });
        }

        const task = await TaskModel.create({ videoId, variant, profile });
        createdTasks.push(task);

        const jobData = {
          taskId: task.id,
          videoId: video.id,
          variant,
          profile,
          inputPath: video.file_path,
          outputDir: process.env.OUTPUT_DIR || './outputs',
        };

        await videoQueue.add(jobData);
        console.log(`✓ Task ${task.id} queued for processing`);
      }

      res.status(201).json({
        success: true,
        message: `${createdTasks.length} task(s) created and queued`,
        data: createdTasks,
      });

    } catch (error) {
      console.error('Error creating tasks:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create tasks',
        message: error.message,
      });
    }
  }

  static async getTaskById(req, res) {
    try {
      const { id } = req.params;
      const task = await TaskModel.findById(id);

      if (!task) {
        return res.status(404).json({
          success: false,
          error: 'Task not found',
        });
      }

      res.status(200).json({
        success: true,
        data: task,
      });

    } catch (error) {
      console.error('Error fetching task:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch task',
        message: error.message,
      });
    }
  }

  static async getTasksByVideoId(req, res) {
    try {
      const { videoId } = req.params;
      const tasks = await TaskModel.findByVideoId(videoId);

      res.status(200).json({
        success: true,
        data: tasks,
      });

    } catch (error) {
      console.error('Error fetching tasks:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch tasks',
        message: error.message,
      });
    }
  }

  static async deleteTask(req, res) {
    try {
      const { id } = req.params;
      const task = await TaskModel.delete(id);

      if (!task) {
        return res.status(404).json({
          success: false,
          error: 'Task not found',
        });
      }

      res.status(200).json({
        success: true,
        message: 'Task deleted successfully',
      });

    } catch (error) {
      console.error('Error deleting task:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to delete task',
        message: error.message,
      });
    }
  }

  static async retryTask(req, res) {
    try {
      const { id } = req.params;
      
      const task = await TaskModel.findById(id);
      if (!task) {
        return res.status(404).json({
          success: false,
          error: 'Task not found',
        });
      }

      if (task.state !== 'FAILED') {
        return res.status(400).json({
          success: false,
          error: 'Only failed tasks can be retried',
        });
      }

      // Get video information
      const video = await VideoModel.findById(task.video_id);
      if (!video) {
        return res.status(404).json({
          success: false,
          error: 'Associated video not found',
        });
      }

      
      const updatedTask = await TaskModel.resetToQueued(id);

    
      const jobData = {
        taskId: updatedTask.id,
        videoId: video.id,
        variant: updatedTask.variant,
        profile: updatedTask.profile,
        inputPath: video.file_path,
        outputDir: process.env.OUTPUT_DIR || './outputs',
      };

      await videoQueue.add(jobData);

      res.status(200).json({
        success: true,
        message: 'Task queued for retry',
        data: updatedTask,
      });

    } catch (error) {
      console.error('Error retrying task:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to retry task',
        message: error.message,
      });
    }
  }
}

export default TaskController;
