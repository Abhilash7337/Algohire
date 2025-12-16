import ffmpeg from 'fluent-ffmpeg';
import ffmpegStatic from 'ffmpeg-static';
import path from 'path';
import { promises as fs } from 'fs';

ffmpeg.setFfmpegPath(ffmpegStatic);

const VARIANTS = {
  V1: {
    container: 'mp4',
    videoCodec: 'libx264',
    audioCodec: 'aac',
  },
  V2: {
    container: 'webm',
    videoCodec: 'libvpx-vp9',
    audioCodec: 'libopus',
  },
};

const PROFILES = {
  P1: { resolution: '854x480', bitrate: '1000k' },
  P2: { resolution: '1280x720', bitrate: '2500k' },
  P3: { resolution: '1920x1080', bitrate: '5000k' },
};

class VideoProcessor {
  static async processVideo(inputPath, outputPath, variant, profile, onProgress = null) {
    const variantConfig = VARIANTS[variant];
    const profileConfig = PROFILES[profile];

    if (!variantConfig || !profileConfig) {
      throw new Error(`Invalid variant (${variant}) or profile (${profile})`);
    }

    
    let totalDuration = 0;
    let durationExtracted = false;
    try {
      const metadata = await VideoProcessor.getVideoMetadata(inputPath);
      if (metadata?.format?.duration) {
        totalDuration = metadata.format.duration;
        durationExtracted = true;
      }
    } catch (err) {
    }

    return new Promise((resolve, reject) => {
      // Build output options based on variant
      const outputOptions = [
        `-c:v ${variantConfig.videoCodec}`,
        `-b:v ${profileConfig.bitrate}`,
        `-c:a ${variantConfig.audioCodec}`,
        `-s ${profileConfig.resolution}`,
      ];

      // Add variant-specific options
      if (variant === 'V1') {
        // MP4-specific options
        outputOptions.push('-preset fast');
        outputOptions.push('-movflags +faststart');
      } else if (variant === 'V2') {
        // WebM/VP9-specific options
        outputOptions.push('-deadline good');
        outputOptions.push('-cpu-used 2');
      }

      const command = ffmpeg(inputPath)
        .outputOptions(outputOptions)
        .output(outputPath)
        .on('start', (commandLine) => {
          if (onProgress && typeof onProgress === 'function') {
            try {
              onProgress(0);
            } catch (err) {
            }
          }
        })
        .on('codecData', (data) => {
          // Try to extract duration from codec data
          if (data.duration && !durationExtracted) {
            const timeParts = data.duration.split(':');
            if (timeParts.length === 3) {
              totalDuration = 
                parseInt(timeParts[0]) * 3600 + 
                parseInt(timeParts[1]) * 60 + 
                parseFloat(timeParts[2]);
              durationExtracted = true;
            }
          }
        })
        .on('stderr', (stderrLine) => {
          // Parse duration from stderr if codecData didn't fire
          // FFmpeg outputs: "Duration: 00:01:30.45, start: 0.000000, bitrate: 1234 kb/s"
          if (!durationExtracted && stderrLine.includes('Duration:')) {
            const match = stderrLine.match(/Duration: (\d{2}):(\d{2}):(\d{2}\.\d{2})/);
            if (match) {
              totalDuration = 
                parseInt(match[1]) * 3600 + 
                parseInt(match[2]) * 60 + 
                parseFloat(match[3]);
              durationExtracted = true;
            }
          }
        })
        .on('progress', (progress) => {
          let percent = 0;
          
          if (totalDuration > 0 && progress.timemark) {
            const timemarkParts = progress.timemark.split(':');
            if (timemarkParts.length === 3) {
              const currentSeconds = 
                parseInt(timemarkParts[0]) * 3600 + 
                parseInt(timemarkParts[1]) * 60 + 
                parseFloat(timemarkParts[2].replace(',', '.'));
              percent = Math.min(Math.round((currentSeconds / totalDuration) * 100), 99);
            }
          }
          
          if (onProgress && typeof onProgress === 'function') {
            try {
              onProgress(percent);
            } catch (err) {
            }
          }
        })
        .on('end', () => {
          if (onProgress && typeof onProgress === 'function') {
            try {
              onProgress(100);
            } catch (err) {
            }
          }
          resolve(outputPath);
        })
        .on('error', (err, stdout, stderr) => {
          reject(err);
        });

      command.run();
    });
  }

  static async getVideoMetadata(filePath) {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(filePath, (err, metadata) => {
        if (err) {
          return reject(err);
        }
        resolve(metadata);
      });
    });
  }

  static generateOutputFilename(originalFilename, variant, profile) {
    const ext = VARIANTS[variant].container;
    const nameWithoutExt = path.parse(originalFilename).name;
    return `${nameWithoutExt}_${variant}_${profile}.${ext}`;
  }

  static async ensureDirectory(dirPath) {
    try {
      await fs.access(dirPath);
    } catch {
      await fs.mkdir(dirPath, { recursive: true });
    }
  }
}

export default VideoProcessor;