import { query } from '../config/database.js';

class VideoModel {
  static async create({ filename, originalName, filePath, fileSize, mimeType, duration }) {
    const sql = `
      INSERT INTO videos (filename, original_name, file_path, file_size, mime_type, duration)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;
    const values = [filename, originalName, filePath, fileSize, mimeType, duration];
    
    try {
      const result = await query(sql, values);
      return result.rows[0];
    } catch (error) {
      console.error('Error creating video:', error);
      throw error;
    }
  }

  static async findById(videoId) {
    const sql = 'SELECT * FROM videos WHERE id = $1';
    
    try {
      const result = await query(sql, [videoId]);
      return result.rows[0];
    } catch (error) {
      console.error('Error finding video:', error);
      throw error;
    }
  }

  static async findAllWithTasks() {
    const sql = `
      SELECT 
        v.*,
        json_agg(
          json_build_object(
            'id', t.id,
            'variant', t.variant,
            'profile', t.profile,
            'state', t.state,
            'output_path', t.output_path,
            'error_message', t.error_message,
            'progress', t.progress,
            'worker_id', t.worker_id,
            'queued_at', t.queued_at,
            'processing_at', t.processing_at,
            'completed_at', t.completed_at,
            'failed_at', t.failed_at
          ) ORDER BY t.queued_at DESC
        ) FILTER (WHERE t.id IS NOT NULL) as tasks
      FROM videos v
      LEFT JOIN tasks t ON v.id = t.video_id
      GROUP BY v.id
      ORDER BY v.uploaded_at DESC
    `;
    
    try {
      const result = await query(sql);
      return result.rows;
    } catch (error) {
      console.error('Error finding all videos with tasks:', error);
      throw error;
    }
  }

  static async findByIdWithTasks(videoId) {
    const sql = `
      SELECT 
        v.*,
        json_agg(
          json_build_object(
            'id', t.id,
            'variant', t.variant,
            'profile', t.profile,
            'state', t.state,
            'output_path', t.output_path,
            'error_message', t.error_message,
            'progress', t.progress,
            'worker_id', t.worker_id,
            'queued_at', t.queued_at,
            'processing_at', t.processing_at,
            'completed_at', t.completed_at,
            'failed_at', t.failed_at
          ) ORDER BY t.queued_at DESC
        ) FILTER (WHERE t.id IS NOT NULL) as tasks
      FROM videos v
      LEFT JOIN tasks t ON v.id = t.video_id
      WHERE v.id = $1
      GROUP BY v.id
    `;
    
    try {
      const result = await query(sql, [videoId]);
      return result.rows[0];
    } catch (error) {
      console.error('Error finding video with tasks:', error);
      throw error;
    }
  }

  static async delete(videoId) {
    const sql = 'DELETE FROM videos WHERE id = $1 RETURNING *';
    
    try {
      const result = await query(sql, [videoId]);
      return result.rows[0];
    } catch (error) {
      console.error('Error deleting video:', error);
      throw error;
    }
  }
}

export default VideoModel;
