import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import VideoModel from '../models/videoModel.js';
import VideoProcessor from '../services/videoProcessor.js';

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, process.env.UPLOAD_DIR || './uploads');
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedMimes = ['video/mp4', 'video/quicktime', 'video/webm'];
  
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only MP4, MOV, and WebM are allowed.'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 200 * 1024 * 1024,
  },
});

class VideoController {
  static uploadMiddleware = upload.array('videos', 10); 

  static async uploadVideo(req, res) {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'No video files provided',
        });
      }

      const uploadedVideos = [];
      const errors = [];

    
      for (const file of req.files) {
        try {
          let duration = null;
          try {
            const metadata = await VideoProcessor.getVideoMetadata(file.path);
            duration = metadata.format.duration;
          } catch (err) {
            console.warn(`Could not extract duration for ${file.originalname}:`, err.message);
          }

          const video = await VideoModel.create({
            filename: file.filename,
            originalName: file.originalname,
            filePath: file.path,
            fileSize: file.size,
            mimeType: file.mimetype,
            duration,
          });

          uploadedVideos.push({
            videoId: video.id,
            filename: video.original_name,
            size: video.file_size,
            duration: video.duration,
            uploadedAt: video.uploaded_at,
          });
        } catch (err) {
          errors.push({
            filename: file.originalname,
            error: err.message,
          });
        }
      }

      const totalUploaded = uploadedVideos.length;
      const totalFailed = errors.length;

      res.status(totalUploaded > 0 ? 201 : 500).json({
        success: totalUploaded > 0,
        message: `${totalUploaded} video(s) uploaded successfully${totalFailed > 0 ? `, ${totalFailed} failed` : ''}`,
        data: uploadedVideos,
        errors: errors.length > 0 ? errors : undefined,
      });

    } catch (error) {
      console.error('Error uploading videos:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to upload videos',
        message: error.message,
      });
    }
  }

  static async getAllVideos(req, res) {
    try {
      const videos = await VideoModel.findAllWithTasks();

      res.status(200).json({
        success: true,
        data: videos,
      });

    } catch (error) {
      console.error('Error fetching videos:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch videos',
        message: error.message,
      });
    }
  }

  static async getVideoById(req, res) {
    try {
      const { id } = req.params;
      const video = await VideoModel.findByIdWithTasks(id);

      if (!video) {
        return res.status(404).json({
          success: false,
          error: 'Video not found',
        });
      }

      res.status(200).json({
        success: true,
        data: video,
      });

    } catch (error) {
      console.error('Error fetching video:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch video',
        message: error.message,
      });
    }
  }

  static async deleteVideo(req, res) {
    try {
      const { id } = req.params;
      const video = await VideoModel.delete(id);

      if (!video) {
        return res.status(404).json({
          success: false,
          error: 'Video not found',
        });
      }

      res.status(200).json({
        success: true,
        message: 'Video deleted successfully',
      });

    } catch (error) {
      console.error('Error deleting video:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to delete video',
        message: error.message,
      });
    }
  }
}

export default VideoController;
