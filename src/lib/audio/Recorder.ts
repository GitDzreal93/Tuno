/**
 * 录音引擎
 * 使用 MediaRecorder 录制麦克风输入
 */
export class Recorder {
  private mediaRecorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private stream: MediaStream | null = null;

  /** 请求麦克风权限并准备录音 */
  async prepare(): Promise<void> {
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });

    this.mediaRecorder = new MediaRecorder(this.stream, {
      mimeType: this.getSupportedMimeType(),
    });

    this.chunks = [];

    this.mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        this.chunks.push(event.data);
      }
    };
  }

  /** 开始录音 */
  start(): void {
    if (!this.mediaRecorder) {
      throw new Error('录音器未准备，请先调用 prepare()');
    }
    this.chunks = [];
    this.mediaRecorder.start(100); // 每 100ms 收集一次数据
  }

  /** 停止录音，返回音频 Blob */
  stop(): Promise<Blob> {
    return new Promise((resolve, reject) => {
      if (!this.mediaRecorder) {
        reject(new Error('录音器未准备'));
        return;
      }

      this.mediaRecorder.onstop = () => {
        const blob = new Blob(this.chunks, {
          type: this.mediaRecorder?.mimeType ?? 'audio/webm',
        });
        resolve(blob);
      };

      this.mediaRecorder.stop();
    });
  }

  /** 释放资源 */
  dispose(): void {
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
    }
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    this.mediaRecorder = null;
    this.chunks = [];
  }

  /** 获取录音状态 */
  getState(): RecordingState | 'none' {
    return this.mediaRecorder?.state ?? 'none';
  }

  /** 获取支持的 MIME 类型 */
  private getSupportedMimeType(): string {
    const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg', 'audio/mp4'];
    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    }
    return 'audio/webm';
  }
}
