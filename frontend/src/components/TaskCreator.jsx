import { useState } from 'react';
import ApiService from '../services/api';
import './TaskCreator.css';

function TaskCreator({ videoId, onTasksCreated }) {
  const [selectedVariants, setSelectedVariants] = useState([]);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const variantOptions = [
    { variant: 'V1', profile: 'P1', label: 'MP4 - 480p (~1 Mbps)' },
    { variant: 'V1', profile: 'P2', label: 'MP4 - 720p (~2.5 Mbps)' },
    { variant: 'V1', profile: 'P3', label: 'MP4 - 1080p (~5 Mbps)' },
    { variant: 'V2', profile: 'P1', label: 'WebM - 480p (~1 Mbps)' },
    { variant: 'V2', profile: 'P2', label: 'WebM - 720p (~2.5 Mbps)' },
    { variant: 'V2', profile: 'P3', label: 'WebM - 1080p (~5 Mbps)' },
  ];

  const handleToggleVariant = (variant, profile) => {
    const key = `${variant}-${profile}`;
    const exists = selectedVariants.some(v => `${v.variant}-${v.profile}` === key);
    
    if (exists) {
      setSelectedVariants(selectedVariants.filter(v => `${v.variant}-${v.profile}` !== key));
    } else {
      setSelectedVariants([...selectedVariants, { variant, profile }]);
    }
  };

  const handleCreateTasks = async () => {
    if (selectedVariants.length === 0) {
      setError('Please select at least one variant');
      return;
    }

    setCreating(true);
    setError(null);

    try {
      await ApiService.createTasks(videoId, selectedVariants);
      
      // Reset form
      setSelectedVariants([]);
      setShowForm(false);
      
      // Notify parent
      if (onTasksCreated) {
        onTasksCreated();
      }
    } catch (err) {
      setError(err.message || 'Failed to create tasks');
      console.error('Error creating tasks:', err);
    } finally {
      setCreating(false);
    }
  };

  if (!showForm) {
    return (
      <button 
        onClick={() => setShowForm(true)} 
        className="create-tasks-button"
      >
        ➕ Create Processing Tasks
      </button>
    );
  }

  return (
    <div className="task-creator">
      <div className="task-creator-header">
        <h4>Create Processing Tasks</h4>
        <button 
          onClick={() => setShowForm(false)} 
          className="close-button"
          disabled={creating}
        >
          ✕
        </button>
      </div>

      <p className="instruction">
        Select one or more output variants to process:
      </p>

      <div className="variant-options">
        {variantOptions.map(({ variant, profile, label }) => {
          const key = `${variant}-${profile}`;
          const isSelected = selectedVariants.some(v => `${v.variant}-${v.profile}` === key);
          
          return (
            <label key={key} className={`variant-option ${isSelected ? 'selected' : ''}`}>
              <input
                type="checkbox"
                checked={isSelected}
                onChange={() => handleToggleVariant(variant, profile)}
                disabled={creating}
              />
              <span className="variant-label">{label}</span>
            </label>
          );
        })}
      </div>

      {error && (
        <div className="error-message">
          ❌ {error}
        </div>
      )}

      <div className="task-creator-actions">
        <button
          onClick={handleCreateTasks}
          disabled={creating || selectedVariants.length === 0}
          className="submit-button"
        >
          {creating ? 'Creating Tasks...' : `Create ${selectedVariants.length} Task(s)`}
        </button>
        <button
          onClick={() => setSelectedVariants([])}
          disabled={creating || selectedVariants.length === 0}
          className="clear-button"
        >
          Clear Selection
        </button>
      </div>
    </div>
  );
}

export default TaskCreator;
