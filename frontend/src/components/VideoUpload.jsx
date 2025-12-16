import { useState } from 'react';
import ApiService from '../services/api';
import './VideoUpload.css';

function VideoUpload({ onUploadSuccess }) {
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadResults, setUploadResults] = useState(null);

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    
    if (files.length === 0) {
      setSelectedFiles([]);
      setError(null);
      return;
    }

    const validTypes = ['video/mp4', 'video/quicktime', 'video/webm'];
    const maxSize = 200 * 1024 * 1024;
    const validFiles = [];
    const errors = [];

    files.forEach(file => {
      if (!validTypes.includes(file.type)) {
        errors.push(`${file.name}: Invalid file type`);
      } else if (file.size > maxSize) {
        errors.push(`${file.name}: Exceeds 200 MB limit`);
      } else {
        validFiles.push(file);
      }
    });

    if (errors.length > 0) {
      setError(errors.join(', '));
    } else {
      setError(null);
    }

    setSelectedFiles(validFiles);
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) {
      setError('Please select at least one video file');
      return;
    }

    setUploading(true);
    setError(null);
    setUploadProgress(0);
    setUploadResults(null);

    try {
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      const result = await ApiService.uploadVideo(selectedFiles);
      
      clearInterval(progressInterval);
      setUploadProgress(100);

      setUploadResults(result);
      
      // Reset form after short delay to show success
      setTimeout(() => {
        setSelectedFiles([]);
        setUploadProgress(0);
        setUploadResults(null);
        // Reset file input
        const fileInput = document.getElementById('video-files');
        if (fileInput) fileInput.value = '';
      }, 2000);
      
      // Notify parent component
      if (onUploadSuccess) {
        onUploadSuccess(result.data);
      }

    } catch (err) {
      setError(err.message || 'Failed to upload videos');
    } finally {
      setUploading(false);
    }
  };

  const removeFile = (index) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="video-upload">
      <h2>Upload Videos</h2>
      
      <div className="upload-form">
        <div className="file-input-wrapper">
          <input
            type="file"
            id="video-files"
            accept="video/mp4,video/quicktime,video/webm"
            onChange={handleFileChange}
            disabled={uploading}
            multiple
          />
          <label htmlFor="video-files" className={uploading ? 'disabled' : ''}>
            {selectedFiles.length > 0 
              ? `${selectedFiles.length} file(s) selected` 
              : 'Choose video files'}
          </label>
        </div>

        {selectedFiles.length > 0 && (
          <div className="files-list">
            <h4>Selected Files ({selectedFiles.length}):</h4>
            {selectedFiles.map((file, index) => (
              <div key={index} className="file-item">
                <div className="file-info">
                  <p><strong>{file.name}</strong></p>
                  <p>{formatFileSize(file.size)} • {file.type.split('/')[1].toUpperCase()}</p>
                </div>
                {!uploading && (
                  <button 
                    className="remove-file-btn"
                    onClick={() => removeFile(index)}
                    title="Remove file"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {uploading && (
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${uploadProgress}%` }}>
              {uploadProgress}%
            </div>
          </div>
        )}

        {uploadResults && (
          <div className="success-message">
            ✅ {uploadResults.message}
          </div>
        )}

        {error && (
          <div className="error-message">
            ❌ {error}
          </div>
        )}

        <button
          onClick={handleUpload}
          disabled={selectedFiles.length === 0 || uploading}
          className="upload-button"
        >
          {uploading ? `Uploading ${selectedFiles.length} file(s)...` : `Upload ${selectedFiles.length || ''} Video${selectedFiles.length !== 1 ? 's' : ''}`}
        </button>

        <div className="upload-info">
          <p><strong>Supported formats:</strong> MP4, MOV, WebM</p>
          <p><strong>Max file size:</strong> 200 MB per file</p>
          <p><strong>Max files:</strong> 10 videos at once</p>
        </div>
      </div>
    </div>
  );
}

export default VideoUpload;
