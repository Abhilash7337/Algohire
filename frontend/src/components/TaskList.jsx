import ApiService from '../services/api';
import './TaskList.css';

function TaskList({ tasks, onTaskDeleted }) {
  const handleDeleteTask = async (taskId) => {
    if (!confirm('Are you sure you want to delete this task?')) {
      return;
    }

    try {
      await ApiService.deleteTask(taskId);
      if (onTaskDeleted) {
        onTaskDeleted();
      }
    } catch (err) {
      alert('Failed to delete task: ' + err.message);
    }
  };

  const handleRetryTask = async (taskId) => {
    try {
      await ApiService.retryTask(taskId);
      if (onTaskDeleted) {
        onTaskDeleted(); // Refresh the task list
      }
    } catch (err) {
      alert('Failed to retry task: ' + err.message);
    }
  };

  const handleDownload = (outputPath, variant, profile) => {
    const downloadUrl = ApiService.getDownloadUrl(outputPath);
    if (downloadUrl) {
      // Create a temporary anchor element to trigger download
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = outputPath.split('/').pop(); // Extract filename
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const getStateColor = (state) => {
    switch (state) {
      case 'QUEUED':
        return '#FFA726';
      case 'PROCESSING':
        return '#2196F3';
      case 'COMPLETED':
        return '#4CAF50';
      case 'FAILED':
        return '#f44336';
      default:
        return '#999';
    }
  };

  const getStateIcon = (state) => {
    switch (state) {
      case 'QUEUED':
        return '⏳';
      case 'PROCESSING':
        return '▶️';
      case 'COMPLETED':
        return '✅';
      case 'FAILED':
        return '❌';
      default:
        return '❓';
    }
  };

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return 'N/A';
    return new Date(timestamp).toLocaleString();
  };

  const getVariantLabel = (variant) => {
    const labels = {
      V1: 'MP4 (H.264/AAC)',
      V2: 'WebM (VP9/Opus)'
    };
    return labels[variant] || variant;
  };

  const getProfileLabel = (profile) => {
    const labels = {
      P1: '480p (~1 Mbps)',
      P2: '720p (~2.5 Mbps)',
      P3: '1080p (~5 Mbps)'
    };
    return labels[profile] || profile;
  };

  if (!tasks || tasks.length === 0) {
    return (
      <div className="task-list">
        <h4>Processing Tasks</h4>
        <div className="no-tasks-message">
          No processing tasks created yet. Create tasks to process this video.
        </div>
      </div>
    );
  }

  return (
    <div className="task-list">
      <h4>Processing Tasks ({tasks.length})</h4>
      
      <div className="tasks-container">
        {tasks.map((task) => (
          <div key={task.id} className={`task-card state-${task.state.toLowerCase()}`}>
            <div className="task-header">
              <div className="task-title">
                <span className="state-icon" style={{ color: getStateColor(task.state) }}>
                  {getStateIcon(task.state)}
                </span>
                <span className="task-id">Task #{task.id}</span>
                <span 
                  className="state-badge" 
                  style={{ 
                    background: getStateColor(task.state),
                    color: 'white'
                  }}
                >
                  {task.state}
                </span>
              </div>
              
              {task.state !== 'PROCESSING' && (
                <button
                  onClick={() => handleDeleteTask(task.id)}
                  className="task-delete-button"
                  title="Delete task"
                >
                  🗑️
                </button>
              )}
            </div>

            <div className="task-details">
              <div className="task-config">
                <div className="config-item">
                  <strong>Variant:</strong> {getVariantLabel(task.variant)}
                </div>
                <div className="config-item">
                  <strong>Profile:</strong> {getProfileLabel(task.profile)}
                </div>
              </div>

              {/* Show progress bar when processing */}
              {task.state === 'PROCESSING' && (
                <div className="task-progress">
                  <div className="progress-info">
                    <strong>Processing:</strong> {task.variant} → {task.profile}
                  </div>
                  <div className="progress-percentage">
                    <strong>{task.progress || 0}%</strong> complete
                  </div>
                  <div className="progress-bar">
                    <div 
                      className="progress-fill" 
                      style={{ width: `${task.progress || 0}%` }}
                    >
                    </div>
                  </div>
                </div>
              )}

              <div className="task-timestamps">
                <div className="timestamp-item">
                  <strong>Queued:</strong> {formatTimestamp(task.queued_at)}
                </div>
                {task.processing_at && (
                  <div className="timestamp-item">
                    <strong>Started:</strong> {formatTimestamp(task.processing_at)}
                  </div>
                )}
                {task.completed_at && (
                  <div className="timestamp-item">
                    <strong>Completed:</strong> {formatTimestamp(task.completed_at)}
                  </div>
                )}
                {task.failed_at && (
                  <div className="timestamp-item">
                    <strong>Failed:</strong> {formatTimestamp(task.failed_at)}
                  </div>
                )}
              </div>

              {task.state === 'COMPLETED' && task.output_path && (
                <div className="task-actions">
                  <button
                    onClick={() => handleDownload(task.output_path, task.variant, task.profile)}
                    className="download-button"
                  >
                    ⬇️ Download Processed Video
                  </button>
                </div>
              )}

              {task.state === 'FAILED' && task.error_message && (
                <div className="error-details">
                  <strong>Error:</strong> {task.error_message}
                </div>
              )}

              {task.state === 'FAILED' && (
                <div className="task-actions">
                  <button
                    onClick={() => handleRetryTask(task.id)}
                    className="retry-button"
                  >
                    🔄 Retry Task
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default TaskList;
