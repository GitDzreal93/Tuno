/**
 * 音频引擎核心类
 * 管理全局 AudioContext，提供麦克风访问和音频分析能力
 */
export class AudioEngine {
  private static instance: AudioEngine | null = null;
  private audioContext: AudioContext | null = null;
  private analyserNode: AnalyserNode | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private mediaStream: MediaStream | null = null;

  private constructor() {}

  /** 获取单例实例 */
  static getInstance(): AudioEngine {
    if (!AudioEngine.instance) {
      AudioEngine.instance = new AudioEngine();
    }
    return AudioEngine.instance;
  }

  /** 初始化 AudioContext（需用户交互触发） */
  async init(): Promise<AudioContext> {
    if (!this.audioContext || this.audioContext.state === 'closed') {
      this.audioContext = new AudioContext({ sampleRate: 44100 });
    }
    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
    return this.audioContext;
  }

  /** 获取 AudioContext */
  getAudioContext(): AudioContext | null {
    return this.audioContext;
  }

  /** 获取采样率 */
  getSampleRate(): number {
    return this.audioContext?.sampleRate ?? 44100;
  }

  /** 请求麦克风权限并连接到 AnalyserNode */
  async connectMicrophone(): Promise<AnalyserNode> {
    const ctx = await this.init();

    // 请求麦克风权限
    this.mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });

    // 创建源节点
    this.sourceNode = ctx.createMediaStreamSource(this.mediaStream);

    // 创建分析节点
    this.analyserNode = ctx.createAnalyser();
    this.analyserNode.fftSize = 4096;
    this.analyserNode.smoothingTimeConstant = 0.8;

    // 连接节点
    this.sourceNode.connect(this.analyserNode);

    return this.analyserNode;
  }

  /** 获取 AnalyserNode */
  getAnalyserNode(): AnalyserNode | null {
    return this.analyserNode;
  }

  /** 获取时域数据（波形） */
  getTimeDomainData(): Float32Array {
    if (!this.analyserNode) {
      return new Float32Array(0);
    }
    const buffer = new Float32Array(this.analyserNode.fftSize);
    this.analyserNode.getFloatTimeDomainData(buffer);
    return buffer;
  }

  /** 获取频域数据 */
  getFrequencyData(): Float32Array {
    if (!this.analyserNode) {
      return new Float32Array(0);
    }
    const buffer = new Float32Array(this.analyserNode.frequencyBinCount);
    this.analyserNode.getFloatFrequencyData(buffer);
    return buffer;
  }

  /** 断开麦克风 */
  disconnectMicrophone(): void {
    if (this.sourceNode) {
      this.sourceNode.disconnect();
      this.sourceNode = null;
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
      this.mediaStream = null;
    }
    this.analyserNode = null;
  }

  /** 挂起音频上下文 */
  async suspend(): Promise<void> {
    if (this.audioContext && this.audioContext.state === 'running') {
      await this.audioContext.suspend();
    }
  }

  /** 恢复音频上下文 */
  async resume(): Promise<void> {
    if (this.audioContext && this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
  }

  /** 关闭音频上下文 */
  async close(): Promise<void> {
    this.disconnectMicrophone();
    if (this.audioContext && this.audioContext.state !== 'closed') {
      await this.audioContext.close();
      this.audioContext = null;
    }
  }

  /** 解码音频文件为 AudioBuffer */
  async decodeAudioFile(file: File): Promise<AudioBuffer> {
    const ctx = await this.init();
    const arrayBuffer = await file.arrayBuffer();
    return ctx.decodeAudioData(arrayBuffer);
  }
}
