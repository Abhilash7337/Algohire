import { useState } from 'react';
import VideoUpload from './components/VideoUpload';
import VideoList from './components/VideoList';
import './App.css';

function App() {
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleUploadSuccess = () => {
    // Trigger refresh of video list
    setRefreshTrigger(prev => prev + 1);
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>🎥 Asynchronous Video Processing System</h1>
        <p className="subtitle">Upload videos and process them into multiple formats asynchronously</p>
      </header>

      <main className="app-content">
        <VideoUpload onUploadSuccess={handleUploadSuccess} />
        <VideoList refreshTrigger={refreshTrigger} />
      </main>

      <footer className="app-footer">
        <p>Built for Hackathon Challenge | Backend: Node.js + PostgreSQL + Redis | Frontend: React.js</p>
      </footer>
    </div>
  );
}

export default App;
