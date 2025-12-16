import { useState, useEffect } from 'react';
import ApiService from '../services/api';
import TaskList from './TaskList';
import TaskCreator from './TaskCreator';
import './VideoList.css';

function VideoList({ refreshTrigger }) {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedVideoId, setExpandedVideoId] = useState(null);

  const fetchVideos = async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await ApiService.getAllVideos();
      setVideos(result.data || []);
    } catch (err) {
      setError(err.message || 'Failed to fetch videos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVideos();
  }, [refreshTrigger]);

  // Auto-refresh more frequently (every 1 second) to show real-time progress
  useEffect(() => {
    const interval = setInterval(() => {
      fetchVideos();
    }, 1000); // Changed from 5000 to 1000ms for real-time progress updates

    return () => clearInterval(interval);
  }, []);

  const handleDeleteVideo = async (videoId) => {
    if (!confirm('Are you sure you want to delete this video and all its tasks?')) {
      return;
    }

    try {
      await ApiService.deleteVideo(videoId);
      setVideos(videos.filter(v => v.id !== videoId));
    } catch (err) {
      alert('Failed to delete video: ' + err.message);
    }
  };

  const toggleExpand = (videoId) => {
    setExpandedVideoId(expandedVideoId === videoId ? null : videoId);
  };

  const handleTasksCreated = () => {
    fetchVideos(); // Refresh to show new tasks
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return 'N/A';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const formatDuration = (seconds) => {
    if (!seconds) return 'N/A';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString();
  };

  if (loading && videos.length === 0) {
    return (
      <div className="video-list">
        <h2>Uploaded Videos</h2>
        <div className="loading">Loading videos...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="video-list">
        <h2>Uploaded Videos</h2>
        <div className="error-message">❌ {error}</div>
        <button onClick={fetchVideos} className="refresh-button">Retry</button>
      </div>
    );
  }

  if (videos.length === 0) {
    return (
      <div className="video-list">
        <h2>Uploaded Videos</h2>
        <div className="no-videos">
          <p>No videos uploaded yet. Upload a video to get started!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="video-list">
      <div className="video-list-header">
        <h2>Uploaded Videos ({videos.length})</h2>
        <button onClick={fetchVideos} className="refresh-button" title="Refresh">
          🔄 Refresh
        </button>
      </div>

      <div className="videos-container">
        {videos.map((video) => {
          const isExpanded = expandedVideoId === video.id;
          const taskCount = video.tasks ? video.tasks.length : 0;
          const completedCount = video.tasks ? video.tasks.filter(t => t.state === 'COMPLETED').length : 0;

          return (
            <div key={video.id} className={`video-card ${isExpanded ? 'expanded' : ''}`}>
              <div className="video-header" onClick={() => toggleExpand(video.id)}>
                <div className="video-info">
                  <h3>{video.original_name || video.filename}</h3>
                  <div className="video-meta">
                    <span>📁 {formatFileSize(video.file_size)}</span>
                    <span>⏱️ {formatDuration(video.duration)}</span>
                    <span>📅 {formatDate(video.uploaded_at)}</span>
                  </div>
                  <div className="task-summary">
                    {taskCount > 0 ? (
                      <span className="task-count">
                        {completedCount}/{taskCount} tasks completed
                      </span>
                    ) : (
                      <span className="no-tasks">No processing tasks yet</span>
                    )}
                  </div>
                </div>
                <div className="expand-icon">
                  {isExpanded ? '▼' : '▶'}
                </div>
              </div>

              {isExpanded && (
                <div className="video-details">
                  <div className="video-actions">
                    <TaskCreator 
                      videoId={video.id} 
                      onTasksCreated={handleTasksCreated}
                    />
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteVideo(video.id);
                      }}
                      className="delete-button"
                    >
                      🗑️ Delete Video
                    </button>
                  </div>

                  <TaskList 
                    tasks={video.tasks || []} 
                    onTaskDeleted={fetchVideos}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default VideoList;
