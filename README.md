# Asynchronous Video Processing System

A full-stack application for asynchronous video processing built with React, Node.js, PostgreSQL, and Redis.

## 🎯 Hackathon Requirements Compliance

This system fully implements all mandatory requirements:

### ✅ Technology Stack
- **Frontend**: React.js (Vite)
- **Backend**: Node.js with Express
- **Database**: PostgreSQL
- **Queue**: Redis with Bull

### ✅ Core Features
- Video upload (max 200 MB, supports MP4/MOV/WebM)
- Asynchronous task processing
- Multiple output variants (V1: MP4/H.264/AAC, V2: WebM/VP9/Opus)
- Multiple quality profiles (P1: 480p, P2: 720p, P3: 1080p)
- Task state management (QUEUED → PROCESSING → COMPLETED/FAILED)
- Real-time state updates
- Download processed videos

## 📁 Project Structure

```
video-processing-system/
├── frontend/               # React.js application
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── services/      # API service layer
│   │   ├── App.jsx        # Main application
│   │   └── main.jsx       # Entry point
│   ├── package.json
│   └── vite.config.js
├── backend/               # Node.js server
│   ├── src/
│   │   ├── config/       # Database & Redis config
│   │   ├── controllers/  # Request handlers
│   │   ├── models/       # Database models
│   │   ├── routes/       # API routes
│   │   ├── services/     # Business logic
│   │   ├── workers/      # Background job processors
│   │   └── server.js     # Server entry point
│   ├── uploads/          # Uploaded videos
│   ├── outputs/          # Processed videos
│   └── package.json
├── database/
│   └── schema.sql        # PostgreSQL schema
└── README.md
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL 14+
- Redis 6+
- FFmpeg (for video processing)

### 1. Database Setup

```bash
# Create database
createdb algohire

# Run schema
psql -d algohire -f database/schema.sql
```

### 2. Start Redis

```bash
# macOS (Homebrew)
brew services start redis

# Or run directly
redis-server
```

### 3. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Configure environment
# Edit .env file with your database credentials

# Start server
npm run dev
```

Backend runs on `http://localhost:5000`

### 4. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

Frontend runs on `http://localhost:5173`

## 🎬 How It Works

### 1. Video Upload
- User uploads video (max 200 MB)
- Server saves file and creates database record
- Response returned **immediately** (upload ≠ processing)

### 2. Task Creation
- User selects output variants and profiles
- Tasks created with state = `QUEUED`
- Jobs added to Bull queue
- Response returned **immediately**

### 3. Background Processing
- Worker picks up jobs from queue
- Updates task state to `PROCESSING`
- FFmpeg processes video with specified codecs/settings
- On success: state = `COMPLETED`, output_path saved
- On failure: state = `FAILED`, error_message saved

### 4. State Monitoring
- Frontend auto-refreshes every 5 seconds
- Shows real-time task progress
- Download button appears when state = `COMPLETED`
- Error details shown when state = `FAILED`

## 🎨 Output Variants

### Containers & Codecs

| Variant | Container | Video Codec | Audio Codec |
|---------|-----------|-------------|-------------|
| V1      | MP4       | H.264       | AAC         |
| V2      | WebM      | VP9         | Opus        |

### Quality Profiles

| Profile | Resolution | Bitrate    |
|---------|-----------|------------|
| P1      | 854x480   | ~1 Mbps    |
| P2      | 1280x720  | ~2.5 Mbps  |
| P3      | 1920x1080 | ~5 Mbps    |

## 📊 Task Lifecycle

```
QUEUED ──────► PROCESSING ──────► COMPLETED
                   │
                   └──────────────► FAILED
```

- **QUEUED**: Task created, waiting for worker
- **PROCESSING**: Worker actively processing video
- **COMPLETED**: Processing successful, output ready
- **FAILED**: Processing failed, error message saved

All state transitions are:
- ✅ Explicit
- ✅ Persisted to PostgreSQL
- ✅ Recoverable after page refresh/server restart

## 🔌 API Endpoints

### Videos

```
POST   /api/videos/upload      # Upload video
GET    /api/videos             # List all videos with tasks
GET    /api/videos/:id         # Get single video with tasks
DELETE /api/videos/:id         # Delete video (cascades to tasks)
```

### Tasks

```
POST   /api/tasks              # Create processing tasks
GET    /api/tasks/:id          # Get single task
GET    /api/tasks/video/:videoId  # Get tasks for video
DELETE /api/tasks/:id          # Delete task
```

## 🏗️ Architecture Decisions

### Separation of Concerns
- **Upload ≠ Processing**: Upload returns immediately, processing happens asynchronously
- **API stays responsive**: Long-running work delegated to background workers
- **Task isolation**: Failure of one task doesn't affect others

### State Management
- All task state persisted to PostgreSQL
- Frontend fetches real state from API (no mock data)
- Auto-refresh shows state changes over time
- Page reload preserves progress

### Reliability
- Database transactions for consistency
- Error handling at all layers
- Worker error isolation (try-catch per job)
- Bull queue retries (3 attempts, exponential backoff)

### Scalability Considerations
- Bull queue enables horizontal scaling of workers
- PostgreSQL connection pooling (max 20 connections)
- Static file serving for downloads
- Could add: CDN for outputs, S3 storage, multiple worker processes

## 🧪 Testing the System

1. **Upload a video** (use provided test videos or any MP4/MOV/WebM < 200 MB)
2. **Create tasks** (select multiple variants/profiles)
3. **Observe state changes** (QUEUED → PROCESSING → COMPLETED)
4. **Download processed videos** (click download button when ready)
5. **Test failure handling** (upload corrupt file or kill worker mid-processing)
6. **Verify persistence** (refresh page, state should remain accurate)

## 📦 Dependencies

### Backend
- `express` - HTTP server
- `pg` - PostgreSQL client
- `bull` - Redis-based queue
- `multer` - File upload handling
- `fluent-ffmpeg` - Video processing
- `ffmpeg-static` - FFmpeg binary
- `cors` - Cross-origin requests
- `dotenv` - Environment configuration

### Frontend
- `react` - UI framework
- `vite` - Build tool & dev server

## 🚧 Known Limitations

- Single worker process (can be scaled with PM2 or Kubernetes)
- Local file storage (should use S3/Azure Blob for production)
- No authentication (would add JWT/OAuth for production)
- Progress reporting is approximate (FFmpeg callback integration needed for real-time %)

## 🎓 What I Learned

- Designing systems that operate over time (async processing)
- Explicit state machine modeling (task lifecycle)
- Separating long-running work from HTTP request/response cycle
- Frontend state accuracy (fetching real data, not simulating)
- Error handling and failure recovery patterns
- Bull queue for distributed job processing

## 📝 License

MIT

## 👤 Author

Built for Hackathon Challenge - December 2025
