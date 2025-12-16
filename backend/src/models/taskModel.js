import { query } from '../config/database.js';

class TaskModel {
  static async create({ videoId, variant, profile }) {
    const sql = `
      INSERT INTO tasks (video_id, variant, profile, state)
      VALUES ($1, $2, $3, 'QUEUED')
      RETURNING *
    `;
    const values = [videoId, variant, profile];
    
    try {
      const result = await query(sql, values);
      return result.rows[0];
    } catch (error) {
      console.error('Error creating task:', error);
      throw error;
    }
  }

  static async findById(taskId) {
    const sql = 'SELECT * FROM tasks WHERE id = $1';
    
    try {
      const result = await query(sql, [taskId]);
      return result.rows[0];
    } catch (error) {
      console.error('Error finding task:', error);
      throw error;
    }
  }

  static async findByVideoId(videoId) {
    const sql = `
      SELECT * FROM tasks 
      WHERE video_id = $1 
      ORDER BY queued_at DESC
    `;
    
    try {
      const result = await query(sql, [videoId]);
      return result.rows;
    } catch (error) {
      console.error('Error finding tasks by video:', error);
      throw error;
    }
  }

  static async updateProgress(taskId, progress) {
    const sql = `
      UPDATE tasks 
      SET progress = $2
      WHERE id = $1
      RETURNING *
    `;
    
    try {
      const result = await query(sql, [taskId, progress]);
      if (result.rows.length === 0) {
        console.warn(`Task ${taskId} not found when updating progress`);
        return null;
      }
      return result.rows[0];
    } catch (error) {
      console.error(`Error updating task ${taskId} progress to ${progress}%:`, error.message);
      throw error;
    }
  }

  static async updateToProcessing(taskId, workerId = null) {
    const sql = `
      UPDATE tasks 
      SET state = 'PROCESSING', processing_at = CURRENT_TIMESTAMP, worker_id = $2, progress = 0
      WHERE id = $1 
      RETURNING *
    `;
    
    try {
      const result = await query(sql, [taskId, workerId]);
      return result.rows[0];
    } catch (error) {
      console.error('Error updating task to processing:', error);
      throw error;
    }
  }

  static async updateToCompleted(taskId, outputPath) {
    const sql = `
      UPDATE tasks 
      SET state = 'COMPLETED', 
          output_path = $2, 
          completed_at = CURRENT_TIMESTAMP 
      WHERE id = $1 
      RETURNING *
    `;
    
    try {
      const result = await query(sql, [taskId, outputPath]);
      return result.rows[0];
    } catch (error) {
      console.error('Error updating task to completed:', error);
      throw error;
    }
  }

  static async updateToFailed(taskId, errorMessage) {
    const sql = `
      UPDATE tasks 
      SET state = 'FAILED', 
          error_message = $2, 
          failed_at = CURRENT_TIMESTAMP 
      WHERE id = $1 
      RETURNING *
    `;
    
    try {
      const result = await query(sql, [taskId, errorMessage]);
      return result.rows[0];
    } catch (error) {
      console.error('Error updating task to failed:', error);
      throw error;
    }
  }

  static async resetToQueued(taskId) {
    const sql = `
      UPDATE tasks 
      SET state = 'QUEUED',
          progress = 0,
          error_message = NULL,
          worker_id = NULL,
          processing_at = NULL,
          completed_at = NULL,
          failed_at = NULL
      WHERE id = $1 
      RETURNING *
    `;
    
    try {
      const result = await query(sql, [taskId]);
      return result.rows[0];
    } catch (error) {
      console.error('Error resetting task to queued:', error);
      throw error;
    }
  }

  static async findByState(state) {
    const sql = 'SELECT * FROM tasks WHERE state = $1 ORDER BY queued_at ASC';
    
    try {
      const result = await query(sql, [state]);
      return result.rows;
    } catch (error) {
      console.error('Error finding tasks by state:', error);
      throw error;
    }
  }

  static async delete(taskId) {
    const sql = 'DELETE FROM tasks WHERE id = $1 RETURNING *';
    
    try {
      const result = await query(sql, [taskId]);
      return result.rows[0];
    } catch (error) {
      console.error('Error deleting task:', error);
      throw error;
    }
  }
}

export default TaskModel;
