const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

class ApiService {
  // Video endpoints
  static async uploadVideo(files) {
    const formData = new FormData();
    
    // Support both single file and array of files
    if (Array.isArray(files)) {
      files.forEach(file => {
        formData.append('videos', file);
      });
    } else {
      formData.append('videos', files);
    }

    const response = await fetch(`${API_BASE_URL}/videos/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to upload video');
    }

    return response.json();
  }

  static async getAllVideos() {
    const response = await fetch(`${API_BASE_URL}/videos?_t=${Date.now()}`, {
      cache: 'no-cache'
    });

    if (!response.ok) {
      throw new Error('Failed to fetch videos');
    }

    return response.json();
  }

  static async getVideoById(videoId) {
    const response = await fetch(`${API_BASE_URL}/videos/${videoId}`);

    if (!response.ok) {
      throw new Error('Failed to fetch video');
    }

    return response.json();
  }

  static async deleteVideo(videoId) {
    const response = await fetch(`${API_BASE_URL}/videos/${videoId}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      throw new Error('Failed to delete video');
    }

    return response.json();
  }

  // Task endpoints
  static async createTasks(videoId, variants) {
    const response = await fetch(`${API_BASE_URL}/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ videoId, variants }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to create tasks');
    }

    return response.json();
  }

  static async getTaskById(taskId) {
    const response = await fetch(`${API_BASE_URL}/tasks/${taskId}`);

    if (!response.ok) {
      throw new Error('Failed to fetch task');
    }

    return response.json();
  }

  static async getTasksByVideoId(videoId) {
    const response = await fetch(`${API_BASE_URL}/tasks/video/${videoId}`);

    if (!response.ok) {
      throw new Error('Failed to fetch tasks');
    }

    return response.json();
  }

  static async deleteTask(taskId) {
    const response = await fetch(`${API_BASE_URL}/tasks/${taskId}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      throw new Error('Failed to delete task');
    }

    return response.json();
  }

  static async retryTask(taskId) {
    const response = await fetch(`${API_BASE_URL}/tasks/${taskId}/retry`, {
      method: 'POST',
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to retry task');
    }

    return response.json();
  }

  // Helper to build download URL
  static getDownloadUrl(outputPath) {
    if (!outputPath) return null;
    // outputPath is like "./outputs/video_V1_P1.mp4"
    const filename = outputPath.split('/').pop();
    return `http://localhost:3000/download/${filename}`;
  }
}

export default ApiService;
