# 🎥 Video Processing System - Complete Workflow Guide

## 📋 Table of Contents
1. [System Overview](#system-overview)
2. [Complete User Workflow](#complete-user-workflow)
3. [Feature-by-Feature Breakdown](#feature-by-feature-breakdown)
4. [Technical Flow Diagrams](#technical-flow-diagrams)
5. [Testing Guide](#testing-guide)

---

## 🎯 System Overview

### What This System Does
Handles **asynchronous video processing** - users upload videos, select output formats, and the system processes them in the background while keeping the UI responsive.

### Key Principle
**Upload ≠ Processing**
- Upload happens instantly (save file to disk)
- Processing happens later (background worker)
- User doesn't wait for processing to complete

---

## 🚀 Complete User Workflow

### Step 1: Start the Application

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```
✅ Server starts on http://localhost:3000
✅ Worker initializes and connects to Redis
✅ Database connection established

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```
✅ React app starts on http://localhost:5173

---

### Step 2: Upload a Video

**User Action:**
1. Open http://localhost:5173 in browser
2. Click "Choose video file" button
3. Select a video (MP4, MOV, or WebM, < 200 MB)
4. Click "Upload Video"

**What Happens Behind the Scenes:**

```
Frontend (VideoUpload.jsx)
    ↓
    [1] Validates file type and size
    ↓
    [2] Calls ApiService.uploadVideo(file)
    ↓
    [3] POST /api/videos/upload (multipart/form-data)
    ↓
Backend (videoController.js)
    ↓
    [4] Multer middleware saves file to ./uploads/
    ↓
    [5] FFmpeg extracts metadata (duration)
    ↓
    [6] VideoModel.create() → INSERT INTO videos
    ↓
    [7] res.status(201).json({ videoId, filename, ... })
    ↓
    [8] Upload complete! (NO PROCESSING YET)
```

**Hackathon Requirement Met:**
✅ "Upload requests must return immediately after task creation"
✅ "Uploading a file and processing a file must be treated as separate responsibilities"

**Response Example:**
```json
{
  "success": true,
  "message": "Video uploaded successfully",
  "data": {
    "videoId": 1,
    "filename": "my-video.mp4",
    "size": 52428800,
    "duration": 120.5,
    "uploadedAt": "2025-12-16T07:30:00.000Z"
  }
}
```

**Database State After Upload:**
```sql
-- videos table
id | filename           | original_name | file_path              | uploaded_at
---+-------------------+---------------+------------------------+-------------
1  | uuid-123.mp4      | my-video.mp4  | ./uploads/uuid-123.mp4 | 2025-12-16...

-- tasks table
(empty - no processing tasks created yet)
```

---

### Step 3: View Uploaded Video

**User Action:**
1. Video appears in the "Uploaded Videos" list
2. Click on video to expand details

**What Happens:**

```
Frontend (VideoList.jsx)
    ↓
    [1] useEffect on mount → fetchVideos()
    ↓
    [2] GET /api/videos
    ↓
Backend (videoController.getAllVideos)
    ↓
    [3] VideoModel.findAllWithTasks()
    ↓
    [4] SQL JOIN videos + tasks
    ↓
    [5] Returns videos array with nested tasks
    ↓
Frontend
    ↓
    [6] Displays each video with metadata
    ↓
    [7] Shows task count (0 tasks initially)
```

**SQL Query Executed:**
```sql
SELECT 
  v.*,
  json_agg(json_build_object(
    'id', t.id,
    'variant', t.variant,
    'state', t.state,
    ...
  )) as tasks
FROM videos v
LEFT JOIN tasks t ON v.id = t.video_id
GROUP BY v.id
ORDER BY v.uploaded_at DESC
```

**Hackathon Requirement Met:**
✅ "Display uploaded videos"
✅ "Display all associated tasks per video"

---

### Step 4: Create Processing Tasks

**User Action:**
1. Click "➕ Create Processing Tasks"
2. Select desired variants:
   - ☑️ MP4 - 480p (~1 Mbps) → V1 + P1
   - ☑️ MP4 - 1080p (~5 Mbps) → V1 + P3
   - ☑️ WebM - 720p (~2.5 Mbps) → V2 + P2
3. Click "Create 3 Task(s)"

**What Happens:**

```
Frontend (TaskCreator.jsx)
    ↓
    [1] Validates selections
    ↓
    [2] ApiService.createTasks(videoId, variants)
    ↓
    [3] POST /api/tasks
        Body: {
          videoId: 1,
          variants: [
            { variant: "V1", profile: "P1" },
            { variant: "V1", profile: "P3" },
            { variant: "V2", profile: "P2" }
          ]
        }
    ↓
Backend (taskController.createTasks)
    ↓
    [4] Validates variant (V1/V2) and profile (P1/P2/P3)
    ↓
    [5] For each variant:
        - TaskModel.create() → INSERT INTO tasks
        - videoQueue.add(jobData) → Redis
    ↓
    [6] res.status(201).json({ tasks: [...] })
    ↓
    [7] Tasks created! (QUEUED, not processing yet)
```

**Database State After Task Creation:**
```sql
-- tasks table
id | video_id | variant | profile | state   | queued_at
---+----------+---------+---------+---------+----------
1  | 1        | V1      | P1      | QUEUED  | 2025-12-16...
2  | 1        | V1      | P3      | QUEUED  | 2025-12-16...
3  | 1        | V2      | P2      | QUEUED  | 2025-12-16...
```

**Redis Queue State:**
```
video-processing queue:
  - Job 1: { taskId: 1, variant: V1, profile: P1, ... }
  - Job 2: { taskId: 2, variant: V1, profile: P3, ... }
  - Job 3: { taskId: 3, variant: V2, profile: P2, ... }
```

**Hackathon Requirement Met:**
✅ "For each uploaded video, users must be able to select one or more output variants"
✅ "Each variant must be processed as an independent task"
✅ Task state = QUEUED with queued_at timestamp

---

### Step 5: Background Processing (Automatic)

**What Happens (No User Action Required):**

```
Worker (videoWorker.js) - Running in Background
    ↓
    [1] Bull picks up Job 1 from Redis queue
    ↓
    [2] TaskModel.updateToProcessing(taskId: 1)
        SQL: UPDATE tasks SET state='PROCESSING', processing_at=NOW()
    ↓
    [3] VideoModel.findById(videoId) → Get input file path
    ↓
    [4] VideoProcessor.generateOutputFilename()
        → "my-video_V1_P1.mp4"
    ↓
    [5] VideoProcessor.processVideo(inputPath, outputPath, V1, P1)
        ↓
        FFmpeg Command:
        ffmpeg -i ./uploads/uuid-123.mp4 
               -c:v libx264          (H.264 codec)
               -b:v 1000k            (1 Mbps bitrate)
               -c:a aac              (AAC audio)
               -s 854x480            (480p resolution)
               -preset fast
               -movflags +faststart
               ./outputs/my-video_V1_P1.mp4
    ↓
    [6] FFmpeg processes video (this takes time!)
        Progress: 0% → 25% → 50% → 75% → 100%
    ↓
    [7] On Success:
        TaskModel.updateToCompleted(taskId: 1, outputPath)
        SQL: UPDATE tasks SET 
             state='COMPLETED', 
             output_path='./outputs/my-video_V1_P1.mp4',
             completed_at=NOW()
    ↓
    [8] Worker picks up Job 2, Job 3... (concurrent processing)
```

**Database State During Processing:**

**After 30 seconds (Task 1 completed, Task 2 processing, Task 3 queued):**
```sql
id | variant | profile | state       | processing_at | completed_at | output_path
---+---------+---------+-------------+---------------+--------------+-------------
1  | V1      | P1      | COMPLETED   | 07:31:00      | 07:31:30     | ./outputs/...
2  | V1      | P3      | PROCESSING  | 07:31:35      | NULL         | NULL
3  | V2      | P2      | QUEUED      | NULL          | NULL         | NULL
```

**Hackathon Requirement Met:**
✅ "Video processing must not occur inside HTTP request handlers"
✅ "API endpoints must remain responsive while tasks are running"
✅ "Multiple tasks may be processed concurrently"
✅ State transitions: QUEUED → PROCESSING → COMPLETED
✅ Timestamps recorded for each transition

---

### Step 6: Monitor Progress (Automatic)

**What Frontend Does (No User Action):**

```
Frontend (VideoList.jsx)
    ↓
    [Auto-refresh every 5 seconds]
    ↓
    setInterval(() => {
      fetchVideos()  // GET /api/videos
    }, 5000)
    ↓
    [Updates UI with latest state from database]
```

**User Sees:**
```
Video: my-video.mp4
┌─────────────────────────────────────────┐
│ Task #1: MP4 - 480p                     │
│ State: ✅ COMPLETED                     │
│ Queued: 07:31:00                        │
│ Started: 07:31:05                       │
│ Completed: 07:31:30                     │
│ [⬇️ Download Processed Video]          │
└─────────────────────────────────────────┘
┌─────────────────────────────────────────┐
│ Task #2: MP4 - 1080p                    │
│ State: ▶️ PROCESSING                    │
│ Queued: 07:31:00                        │
│ Started: 07:31:35                       │
└─────────────────────────────────────────┘
┌─────────────────────────────────────────┐
│ Task #3: WebM - 720p                    │
│ State: ⏳ QUEUED                        │
│ Queued: 07:31:00                        │
└─────────────────────────────────────────┘
```

**Hackathon Requirement Met:**
✅ "Show task state changes over time"
✅ "Persist accurate state across page reloads"
✅ "The UI must not rely on hardcoded or simulated state"

---

### Step 7: Download Processed Video

**User Action:**
1. Wait for task state to become "COMPLETED"
2. Click "⬇️ Download Processed Video" button

**What Happens:**

```
Frontend (TaskList.jsx)
    ↓
    [1] User clicks download button
    ↓
    [2] handleDownload(task.output_path)
    ↓
    [3] ApiService.getDownloadUrl(outputPath)
        → "http://localhost:3000/outputs/my-video_V1_P1.mp4"
    ↓
    [4] window.open(downloadUrl, '_blank')
    ↓
Backend (server.js)
    ↓
    [5] app.use('/outputs', express.static('./outputs'))
    ↓
    [6] Serves static file from disk
    ↓
Browser
    ↓
    [7] Downloads file to user's computer
```

**Hackathon Requirement Met:**
✅ "Provide download links for completed tasks"
✅ Download only available when state = COMPLETED

---

### Step 8: Error Handling

**What If Processing Fails?**

```
Worker (videoWorker.js)
    ↓
    [FFmpeg encounters error: corrupt video file]
    ↓
    catch (error) {
      TaskModel.updateToFailed(taskId, error.message)
      SQL: UPDATE tasks SET 
           state='FAILED',
           error_message='FFmpeg error: Invalid data',
           failed_at=NOW()
    }
```

**User Sees:**
```
┌─────────────────────────────────────────┐
│ Task #4: WebM - 1080p                   │
│ State: ❌ FAILED                        │
│ Queued: 07:32:00                        │
│ Started: 07:32:05                       │
│ Failed: 07:32:10                        │
│ ┌─────────────────────────────────────┐ │
│ │ Error: FFmpeg error: Invalid data   │ │
│ └─────────────────────────────────────┘ │
└─────────────────────────────────────────┘
```

**Hackathon Requirement Met:**
✅ "Display failure states with error context"
✅ "Failure of one task must not affect other tasks"

---

## 🔍 Feature-by-Feature Breakdown

### Feature 1: 200 MB File Size Limit

**Location:** `backend/src/controllers/videoController.js`

```javascript
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 200 * 1024 * 1024,  // Exactly 200 MB
  },
});
```

**How It Works:**
- Multer middleware checks file size during upload
- Rejects files > 200 MB with error
- Frontend shows error message to user

**Test:**
```bash
# Try uploading 250 MB file → Should fail
# Upload 100 MB file → Should succeed
```

---

### Feature 2: Supported Video Formats (MP4, MOV, WebM)

**Location:** `backend/src/controllers/videoController.js`

```javascript
const fileFilter = (req, file, cb) => {
  const allowedMimes = ['video/mp4', 'video/quicktime', 'video/webm'];
  
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only MP4, MOV, and WebM are allowed.'), false);
  }
};
```

**How It Works:**
- Checks MIME type of uploaded file
- Accepts only: `video/mp4`, `video/quicktime` (MOV), `video/webm`
- Rejects other formats (AVI, FLV, etc.)

**Test:**
```bash
# Upload .mp4 → Success
# Upload .mov → Success
# Upload .webm → Success
# Upload .avi → Error: Invalid file type
```

---

### Feature 3: Output Variants (V1: MP4/H.264/AAC, V2: WebM/VP9/Opus)

**Location:** `backend/src/services/videoProcessor.js`

```javascript
const VARIANTS = {
  V1: {
    container: 'mp4',
    videoCodec: 'libx264',    // H.264
    audioCodec: 'aac',         // AAC
  },
  V2: {
    container: 'webm',
    videoCodec: 'libvpx-vp9',  // VP9
    audioCodec: 'libopus',     // Opus
  },
};
```

**How It Works:**
1. User selects variant (V1 or V2) in frontend
2. Task created with variant field in database
3. Worker uses variant config to build FFmpeg command
4. Output file has correct container and codecs

**FFmpeg Commands Generated:**

**V1 (MP4):**
```bash
ffmpeg -i input.mp4 \
  -c:v libx264 \       # H.264 video codec
  -c:a aac \           # AAC audio codec
  -preset fast \
  output.mp4
```

**V2 (WebM):**
```bash
ffmpeg -i input.mp4 \
  -c:v libvpx-vp9 \    # VP9 video codec
  -c:a libopus \       # Opus audio codec
  -preset fast \
  output.webm
```

---

### Feature 4: Quality Profiles (P1: 480p, P2: 720p, P3: 1080p)

**Location:** `backend/src/services/videoProcessor.js`

```javascript
const PROFILES = {
  P1: { resolution: '854x480', bitrate: '1000k' },   // ~1 Mbps
  P2: { resolution: '1280x720', bitrate: '2500k' },  // ~2.5 Mbps
  P3: { resolution: '1920x1080', bitrate: '5000k' }, // ~5 Mbps
};
```

**How It Works:**
1. User selects profile (P1, P2, or P3)
2. Worker applies resolution and bitrate to FFmpeg
3. Output video scaled to specified dimensions

**Example FFmpeg Command (V1 + P2):**
```bash
ffmpeg -i input.mp4 \
  -c:v libx264 \
  -b:v 2500k \         # 2.5 Mbps bitrate
  -s 1280x720 \        # 720p resolution
  -c:a aac \
  output_V1_P2.mp4
```

---

### Feature 5: Task State Machine

**Location:** `backend/src/models/taskModel.js`

```javascript
// State transitions
static async updateToProcessing(taskId) {
  UPDATE tasks SET state='PROCESSING', processing_at=NOW()
}

static async updateToCompleted(taskId, outputPath) {
  UPDATE tasks SET state='COMPLETED', output_path=$2, completed_at=NOW()
}

static async updateToFailed(taskId, errorMessage) {
  UPDATE tasks SET state='FAILED', error_message=$2, failed_at=NOW()
}
```

**State Machine:**
```
     ┌─────────┐
     │ QUEUED  │ ← Task created
     └────┬────┘
          │
          ↓ Worker picks up job
     ┌─────────────┐
     │ PROCESSING  │ ← FFmpeg running
     └─────┬───────┘
           │
     ┌─────┴─────┐
     ↓           ↓
┌──────────┐  ┌────────┐
│COMPLETED │  │ FAILED │
└──────────┘  └────────┘
```

**Database Constraints:**
```sql
CHECK (state IN ('QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED'))
```
Invalid states rejected at database level.

---

### Feature 6: Asynchronous Processing with Bull Queue

**Location:** `backend/src/config/redis.js` + `backend/src/workers/videoWorker.js`

**Setup:**
```javascript
// Create queue
const videoQueue = new Queue('video-processing', process.env.REDIS_URL, {
  defaultJobOptions: {
    attempts: 3,                    // Retry 3 times if fails
    backoff: {
      type: 'exponential',
      delay: 5000,                  // 5s, 10s, 20s delays
    },
  },
});

// Worker processes jobs
videoQueue.process(async (job) => {
  const { taskId, videoId, variant, profile } = job.data;
  // Process video...
});
```

**How It Works:**
1. Task created → Job added to Redis queue
2. Worker listens to queue (separate process)
3. Worker processes jobs one by one
4. HTTP server stays responsive (not blocked)

**Test:**
```bash
# Terminal 1: Backend server running
# Terminal 2: Upload video → Returns immediately
# Terminal 3: Check Redis: redis-cli LLEN bull:video-processing:wait
```

---

### Feature 7: Auto-Refresh UI

**Location:** `frontend/src/components/VideoList.jsx`

```javascript
// Auto-refresh every 5 seconds
useEffect(() => {
  const interval = setInterval(() => {
    fetchVideos();
  }, 5000);

  return () => clearInterval(interval);
}, []);
```

**How It Works:**
1. Component mounts → Initial fetch
2. Every 5 seconds → Fetch latest state from API
3. UI updates automatically with new states
4. User sees real-time progress without manual refresh

**Test:**
1. Create tasks
2. Watch UI update automatically every 5 seconds
3. Don't click refresh button
4. States should still update (QUEUED → PROCESSING → COMPLETED)

---

### Feature 8: Page Reload Safety

**How It Works:**

```
User refreshes page (F5)
    ↓
Frontend destroys React state (all data lost)
    ↓
Component re-mounts
    ↓
useEffect(() => { fetchVideos() }, [])
    ↓
GET /api/videos
    ↓
Backend queries PostgreSQL
    ↓
Returns current state from database
    ↓
UI rebuilds with accurate data
```

**Test:**
1. Upload video, create tasks
2. Wait for one task to complete
3. Press F5 (hard refresh)
4. Completed task still shows as completed ✅
5. Processing task still shows as processing ✅

**Why It Works:**
- No state in localStorage/sessionStorage
- No state in Redux/Context
- **ALL state fetched from PostgreSQL on mount**

---

### Feature 9: Download Links (Conditional Rendering)

**Location:** `frontend/src/components/TaskList.jsx`

```javascript
{task.state === 'COMPLETED' && task.output_path && (
  <button onClick={() => handleDownload(task.output_path)}>
    ⬇️ Download Processed Video
  </button>
)}
```

**Logic:**
- Download button ONLY appears when:
  - `task.state === 'COMPLETED'` ✅
  - `task.output_path` exists ✅
- QUEUED tasks: No download button
- PROCESSING tasks: No download button
- FAILED tasks: No download button
- COMPLETED tasks: Download button appears ✅

---

### Feature 10: Error Display

**Location:** `frontend/src/components/TaskList.jsx`

```javascript
{task.state === 'FAILED' && task.error_message && (
  <div className="error-details">
    <strong>Error:</strong> {task.error_message}
  </div>
)}
```

**How Errors Are Captured:**

```
Worker catches FFmpeg error
    ↓
error.message = "FFmpeg error: Invalid codec"
    ↓
TaskModel.updateToFailed(taskId, error.message)
    ↓
SQL: UPDATE tasks SET error_message = 'FFmpeg error: Invalid codec'
    ↓
Frontend fetches task
    ↓
Shows error in red box with full message
```

---

## 🧪 Testing Guide

### Test 1: Upload Validation
```
1. Try to upload 250 MB file → Should reject (>200MB)
2. Try to upload .avi file → Should reject (invalid format)
3. Upload 50 MB .mp4 file → Should succeed
```

### Test 2: Immediate Upload Response
```
1. Upload large video (150 MB)
2. Start a timer when you click "Upload"
3. Response should return in <2 seconds
4. Processing happens later in background
```

### Test 3: Task Creation
```
1. Upload video
2. Select 6 variants (all combinations)
3. Create tasks
4. Check database: 6 tasks with state='QUEUED'
```

### Test 4: Background Processing
```
1. Create 3 tasks
2. Watch console logs in backend terminal
3. Should see "Starting task X" for each
4. FFmpeg progress updates
5. "Task X completed successfully"
```

### Test 5: State Persistence
```
1. Create tasks, wait for one to complete
2. Refresh page (F5)
3. Completed task should still show COMPLETED
4. No data loss
```

### Test 6: Concurrent Processing
```
1. Upload 2 different videos
2. Create tasks for both
3. Both should process simultaneously
4. Check timestamps - should overlap
```

### Test 7: Error Handling
```
1. Upload corrupt video file
2. Create task
3. Worker should fail gracefully
4. Task state = FAILED
5. Error message displayed
6. Other tasks continue processing
```

### Test 8: Download
```
1. Wait for task to complete
2. Click download button
3. File should download to your computer
4. Verify it plays correctly
```

---

## 📊 Data Flow Summary

```
USER → FRONTEND → API → DATABASE → QUEUE → WORKER → FFmpeg → OUTPUT
 ↓        ↓        ↓        ↓         ↓        ↓        ↓        ↓
UI     React    Express   PostgreSQL Redis   Node.js  FFmpeg  Disk
```

**Request Path (Upload):**
```
Browser → Vite Dev Server → Express → Multer → Disk + PostgreSQL → Response
```

**Background Processing:**
```
Redis Queue → Bull Worker → FFmpeg → Disk → PostgreSQL (update state)
```

**Display Path:**
```
PostgreSQL → Express API → Axios → React State → DOM
```

---

## ✅ All Requirements Mapped

| Requirement | Implementation | Test |
|-------------|----------------|------|
| 200 MB limit | Multer config | Upload 250MB → Fail |
| MP4/MOV/WebM | fileFilter | Upload .avi → Fail |
| Immediate return | No processVideo in controller | Upload returns <2s |
| V1: MP4/H.264/AAC | VARIANTS config | Check output codec |
| V2: WebM/VP9/Opus | VARIANTS config | Check output codec |
| P1: 480p/1Mbps | PROFILES config | Check resolution |
| P2: 720p/2.5Mbps | PROFILES config | Check resolution |
| P3: 1080p/5Mbps | PROFILES config | Check resolution |
| Task identifier | id SERIAL PRIMARY KEY | Check database |
| Video reference | video_id FOREIGN KEY | Check database |
| State field | state VARCHAR CHECK | Check database |
| Timestamps | queued_at, processing_at... | Check database |
| Error info | error_message TEXT | Cause failure → Check |
| QUEUED state | TaskModel.create | Check after create |
| PROCESSING state | updateToProcessing | Check worker logs |
| COMPLETED state | updateToCompleted | Check after finish |
| FAILED state | updateToFailed | Corrupt file → Check |
| Explicit transitions | Separate methods | Code review |
| Persisted | SQL UPDATE | Refresh page |
| Recoverable | Fetch from DB | Restart server |
| Non-blocking | Bull queue | Upload while processing |
| Responsive API | No await processVideo | Load test |
| Concurrent tasks | Bull concurrency | Multiple videos |
| Task isolation | try-catch per job | One failure → Others OK |
| Display videos | VideoList.jsx | Check UI |
| Display tasks | TaskList.jsx | Check UI |
| State changes | Auto-refresh | Watch UI update |
| Reload safety | Fetch on mount | Press F5 |
| Download links | Conditional render | COMPLETED → Button |
| Error display | error_message render | FAILED → Red box |

---

This workflow guide covers every single feature requested in the hackathon and shows exactly how each one is implemented and can be tested! 🎉
