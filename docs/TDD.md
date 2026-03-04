# Tuno - 钢琴学习助手 技术设计文档（TDD）

> 版本：v1.0  
> 更新日期：2026-03-04  
> 状态：初稿

---

## 目录

1. [技术架构](#1-技术架构)
2. [技术选型](#2-技术选型)
3. [项目结构](#3-项目结构)
4. [核心模块设计](#4-核心模块设计)
5. [数据模型](#5-数据模型)
6. [API 设计](#6-api-设计)
7. [音频处理方案](#7-音频处理方案)
8. [前端组件设计](#8-前端组件设计)
9. [状态管理设计](#9-状态管理设计)
10. [性能优化策略](#10-性能优化策略)
11. [部署与运维](#11-部署与运维)
12. [开发计划](#12-开发计划)

---

## 1. 技术架构

### 1.1 架构总览

```mermaid
graph TB
    subgraph client [客户端 - Browser]
        UI[UI Layer - React Components]
        Hooks[Custom Hooks]
        Stores[Zustand Stores]
        AudioEngine[Audio Engine]
        MIDIModule[MIDI Module]
        SheetRenderer[Sheet Renderer]
    end

    subgraph audioLayer [音频处理层]
        WebAudioAPI[Web Audio API]
        ToneJS[Tone.js Synthesizer]
        PitchDetector[Pitch Detector]
        AudioWorkletNode[AudioWorklet Processor]
    end

    subgraph server [服务端 - Next.js API Routes]
        SearchAPI[Search API]
        TranscribeAPI[Transcription API]
    end

    subgraph external [外部服务]
        SheetSites[简谱网站]
        AIService[AI 音频转谱模型]
    end

    subgraph storage [本地存储]
        LocalStorage[LocalStorage]
        IndexedDB[IndexedDB]
    end

    UI --> Hooks
    Hooks --> Stores
    Hooks --> AudioEngine
    Hooks --> MIDIModule
    UI --> SheetRenderer

    AudioEngine --> WebAudioAPI
    AudioEngine --> ToneJS
    AudioEngine --> PitchDetector
    WebAudioAPI --> AudioWorkletNode

    UI --> SearchAPI
    UI --> TranscribeAPI
    SearchAPI --> SheetSites
    TranscribeAPI --> AIService

    Stores --> LocalStorage
    Stores --> IndexedDB
```

### 1.2 架构分层

| 层级 | 职责 | 关键技术 |
|------|------|---------|
| UI 展示层 | 页面渲染、用户交互 | React、Tailwind CSS、Radix UI |
| 业务逻辑层 | 状态管理、业务流程编排 | Zustand、Custom Hooks |
| 音频处理层 | 音频采集、分析、合成 | Web Audio API、Tone.js、AudioWorklet |
| 服务端层 | 爬虫搜索、音频转谱 | Next.js API Routes |
| 存储层 | 用户数据持久化 | LocalStorage、IndexedDB |

### 1.3 数据流向

```mermaid
flowchart LR
    subgraph realtime [实时音频流]
        Microphone[麦克风] --> MediaStream
        MediaStream --> AudioContext[AudioContext]
        AudioContext --> AnalyserNode
        AudioContext --> AudioWorklet[AudioWorklet]
        AnalyserNode --> PitchAlgo[音高算法]
        AudioWorklet --> PitchAlgo
        PitchAlgo --> UIUpdate[UI 更新]
    end

    subgraph fileFlow [文件处理流]
        FileInput[文件上传] --> Decode[AudioContext.decodeAudioData]
        Decode --> OfflineCtx[OfflineAudioContext]
        OfflineCtx --> Analysis[离线分析]
        Analysis --> NoteData[音符数据]
        NoteData --> SheetRender[乐谱渲染]
    end

    subgraph searchFlow [搜索流]
        UserQuery[用户搜索] --> APIRoute[API Route]
        APIRoute --> Crawler[爬虫聚合]
        Crawler --> ResultData[结果数据]
        ResultData --> UIRender[UI 渲染]
    end
```

---

## 2. 技术选型

### 2.1 前端框架

| 技术 | 选型 | 版本 | 选型理由 |
|------|------|------|---------|
| 框架 | Next.js | 15.x | App Router、SSR/SSG 支持、API Routes 一体化 |
| 语言 | TypeScript | 5.x | 类型安全，提升代码质量和可维护性 |
| 样式 | Tailwind CSS | 4.x | 原子化 CSS，开发效率高，包体积小 |
| UI 组件 | Radix UI | latest | 无样式、可访问性优先的 headless 组件库 |
| 状态管理 | Zustand | 5.x | 轻量、简洁、支持中间件（persist） |
| 图标 | Lucide React | latest | 统一风格的 SVG 图标库 |

### 2.2 音频处理

| 技术 | 选型 | 用途 |
|------|------|------|
| 音频采集 | Web Audio API（原生） | 麦克风输入、音频上下文管理 |
| 音频合成 | Tone.js | 钢琴音色合成、音频播放 |
| 音高检测 | pitchy | 实时音高检测（YIN 算法实现） |
| 高级音频分析 | Essentia.js（WASM） | 起始点检测、节拍跟踪 |
| 音频处理线程 | AudioWorklet | 将音频处理放在独立线程，避免阻塞主线程 |

### 2.3 乐谱渲染

| 技术 | 选型 | 用途 |
|------|------|------|
| 五线谱渲染 | VexFlow | 专业五线谱渲染库 |
| 简谱渲染 | 自定义 Canvas/SVG | 数字记谱法的自定义渲染引擎 |

### 2.4 MIDI

| 技术 | 选型 | 用途 |
|------|------|------|
| MIDI 输入 | webmidi.js | 封装 Web MIDI API，简化 MIDI 设备管理 |

### 2.5 服务端

| 技术 | 选型 | 用途 |
|------|------|------|
| API | Next.js API Routes | 搜索聚合、音频转谱等后端逻辑 |
| HTML 解析 | cheerio | 轻量级 HTML 解析，用于爬虫提取数据 |
| 浏览器自动化 | Playwright | 处理需要 JS 渲染的简谱页面（按需使用） |
| HTTP 请求 | undici / fetch | 服务端 HTTP 请求 |

### 2.6 开发工具

| 工具 | 选型 | 用途 |
|------|------|------|
| 包管理 | pnpm | 快速、节省磁盘空间 |
| 代码规范 | ESLint + Prettier | 代码风格统一 |
| Git Hooks | husky + lint-staged | 提交前代码检查 |
| 测试 | Vitest + Testing Library | 单元测试 + 组件测试 |
| E2E 测试 | Playwright | 端到端测试 |

---

## 3. 项目结构

```
Tuno/
├── docs/                        # 项目文档
│   ├── PRD.md                   # 产品需求文档
│   └── TDD.md                   # 技术设计文档
├── public/                      # 静态资源
│   ├── sounds/                  # 钢琴音色采样文件（.mp3/.ogg）
│   ├── icons/                   # PWA 图标
│   └── manifest.json            # PWA 配置
├── src/
│   ├── app/                     # Next.js App Router 路由
│   │   ├── layout.tsx           # 根布局
│   │   ├── page.tsx             # 首页
│   │   ├── listen/              # 听歌识谱页
│   │   │   └── page.tsx
│   │   ├── tuner/               # 调音器页
│   │   │   └── page.tsx
│   │   ├── practice/            # 指法练习页
│   │   │   └── page.tsx
│   │   ├── search/              # 搜简谱页
│   │   │   ├── page.tsx
│   │   │   └── [id]/            # 简谱详情页
│   │   │       └── page.tsx
│   │   ├── favorites/           # 收藏页
│   │   │   └── page.tsx
│   │   └── api/                 # API Routes
│   │       ├── search/          # 搜索聚合 API
│   │       │   └── route.ts
│   │       └── transcribe/      # 音频转谱 API
│   │           └── route.ts
│   ├── components/              # React 组件
│   │   ├── layout/              # 布局组件
│   │   │   ├── Header.tsx       # 顶部导航
│   │   │   ├── Footer.tsx       # 底部信息
│   │   │   └── Navigation.tsx   # 导航菜单
│   │   ├── piano/               # 钢琴键盘组件
│   │   │   ├── PianoKeyboard.tsx    # 虚拟钢琴键盘
│   │   │   ├── PianoKey.tsx         # 单个琴键
│   │   │   └── KeyboardControls.tsx # 键盘控制面板
│   │   ├── sheet/               # 乐谱渲染组件
│   │   │   ├── JianpuRenderer.tsx   # 简谱渲染器
│   │   │   ├── StaffRenderer.tsx    # 五线谱渲染器
│   │   │   └── SheetViewer.tsx      # 乐谱查看器（含切换）
│   │   ├── tuner/               # 调音器组件
│   │   │   ├── TunerDisplay.tsx     # 调音器主界面
│   │   │   ├── PitchMeter.tsx       # 音高偏差仪表盘
│   │   │   └── FrequencyDisplay.tsx # 频率显示
│   │   ├── practice/            # 练习组件
│   │   │   ├── WaterfallView.tsx    # 音符瀑布流
│   │   │   ├── ScoreDisplay.tsx     # 评分显示
│   │   │   └── PracticeControls.tsx # 练习控制面板
│   │   ├── search/              # 搜索组件
│   │   │   ├── SearchBar.tsx        # 搜索框
│   │   │   ├── SearchResults.tsx    # 搜索结果列表
│   │   │   └── SheetCard.tsx        # 简谱卡片
│   │   ├── audio/               # 音频相关组件
│   │   │   ├── AudioRecorder.tsx    # 录音组件
│   │   │   ├── AudioUploader.tsx    # 文件上传组件
│   │   │   └── WaveformDisplay.tsx  # 波形展示
│   │   └── ui/                  # 基础 UI 组件
│   │       ├── Button.tsx
│   │       ├── Card.tsx
│   │       ├── Dialog.tsx
│   │       ├── Slider.tsx
│   │       └── ThemeToggle.tsx
│   ├── lib/                     # 核心库（纯逻辑，无 UI）
│   │   ├── audio/               # 音频处理引擎
│   │   │   ├── AudioEngine.ts       # 音频引擎核心类
│   │   │   ├── AudioRecorderEngine.ts # 录音引擎
│   │   │   ├── AudioAnalyzer.ts     # 音频分析器
│   │   │   └── worklets/            # AudioWorklet 处理器
│   │   │       └── pitch-processor.ts
│   │   ├── pitch/               # 音高检测
│   │   │   ├── PitchDetector.ts     # 音高检测器
│   │   │   ├── NoteMapper.ts        # 频率→音名映射
│   │   │   └── tuning.ts           # 调音标准与计算
│   │   ├── midi/                # MIDI 处理
│   │   │   ├── MIDIManager.ts       # MIDI 设备管理
│   │   │   └── MIDIParser.ts        # MIDI 消息解析
│   │   ├── transcription/       # 音频转谱
│   │   │   ├── NoteQuantizer.ts     # 音符量化
│   │   │   ├── BeatTracker.ts       # 节拍跟踪
│   │   │   └── TranscriptionEngine.ts # 转谱引擎
│   │   ├── sheet/               # 乐谱数据处理
│   │   │   ├── SheetBuilder.ts      # 乐谱构建
│   │   │   └── SheetExporter.ts     # 乐谱导出
│   │   └── search/              # 搜索聚合
│   │       ├── SearchAggregator.ts  # 搜索聚合器
│   │       ├── scrapers/            # 各站点爬虫
│   │       │   ├── BaseScraper.ts
│   │       │   └── JianpuScraper.ts
│   │       └── SearchResultMapper.ts # 结果标准化
│   ├── hooks/                   # 自定义 React Hooks
│   │   ├── useAudioContext.ts       # 音频上下文管理
│   │   ├── useMicrophone.ts         # 麦克风权限与流管理
│   │   ├── usePitchDetection.ts     # 音高检测 Hook
│   │   ├── useMIDI.ts               # MIDI 设备 Hook
│   │   ├── usePianoSynth.ts         # 钢琴合成器 Hook
│   │   └── useLocalStorage.ts       # 本地存储 Hook
│   ├── stores/                  # Zustand 状态存储
│   │   ├── useTunerStore.ts         # 调音器状态
│   │   ├── usePracticeStore.ts      # 练习状态
│   │   ├── useSheetStore.ts         # 乐谱状态
│   │   ├── useSearchStore.ts        # 搜索状态
│   │   └── useFavoriteStore.ts      # 收藏状态
│   ├── types/                   # TypeScript 类型定义
│   │   ├── note.ts                  # 音符类型
│   │   ├── sheet.ts                 # 乐谱类型
│   │   ├── tuner.ts                 # 调音类型
│   │   ├── practice.ts             # 练习类型
│   │   ├── search.ts               # 搜索类型
│   │   └── midi.ts                 # MIDI 类型
│   ├── utils/                   # 工具函数
│   │   ├── music.ts                 # 音乐理论工具（频率计算等）
│   │   ├── format.ts                # 格式化工具
│   │   └── constants.ts             # 常量定义
│   └── styles/                  # 全局样式
│       └── globals.css
├── .eslintrc.json               # ESLint 配置
├── .prettierrc                  # Prettier 配置
├── next.config.ts               # Next.js 配置
├── tailwind.config.ts           # Tailwind 配置
├── tsconfig.json                # TypeScript 配置
├── package.json                 # 项目依赖
└── pnpm-lock.yaml               # 锁文件
```

---

## 4. 核心模块设计

### 4.1 音频引擎（Audio Engine）

音频引擎是整个应用的核心，负责音频的采集、处理和合成。

```mermaid
classDiagram
    class AudioEngine {
        -audioContext: AudioContext
        -analyserNode: AnalyserNode
        +init(): Promise~void~
        +getAudioContext(): AudioContext
        +getAnalyserNode(): AnalyserNode
        +suspend(): void
        +resume(): void
        +close(): void
    }

    class AudioRecorderEngine {
        -mediaStream: MediaStream
        -mediaRecorder: MediaRecorder
        -chunks: Blob[]
        +requestMicAccess(): Promise~MediaStream~
        +startRecording(): void
        +stopRecording(): Promise~Blob~
        +getStream(): MediaStream
    }

    class PitchDetector {
        -analyserNode: AnalyserNode
        -sampleRate: number
        +detectPitch(buffer: Float32Array): PitchResult
        +startContinuousDetection(callback): void
        +stopDetection(): void
    }

    class PianoSynth {
        -synth: Tone.PolySynth
        +init(): Promise~void~
        +playNote(note: string, duration: string): void
        +playChord(notes: string[], duration: string): void
        +stopAll(): void
    }

    AudioEngine --> PitchDetector
    AudioEngine --> AudioRecorderEngine
    PianoSynth --> ToneJS
```

#### 设计要点

1. **AudioContext 单例管理**：整个应用共享一个 AudioContext 实例，避免资源浪费
2. **AudioWorklet 音频处理**：将音高检测等计算密集型任务放入 AudioWorklet，不阻塞主线程
3. **懒加载**：Tone.js 的钢琴采样按需加载，减少初始包体积
4. **生命周期管理**：跟随页面可见性自动挂起/恢复 AudioContext

### 4.2 音高检测模块（Pitch Detection）

```typescript
// 音高检测结果
interface PitchResult {
  frequency: number;      // 检测到的频率 (Hz)
  confidence: number;     // 置信度 (0-1)
  noteName: string;       // 最近音名 (如 "A4")
  midiNumber: number;     // MIDI 音符编号 (0-127)
  cents: number;          // 与标准音的偏差 (-50 ~ +50 cents)
  octave: number;         // 八度
}
```

**算法选择：YIN 算法**

- 时域自相关算法，适合单音检测
- 延迟低（可在单帧内完成）
- 使用 `pitchy` 库实现，内置 YIN 变体
- 检测精度：±1 cent
- 帧大小：2048 samples @ 44100Hz ≈ 46ms

### 4.3 音频转谱模块（Transcription）

```mermaid
flowchart LR
    AudioInput[音频输入] --> PreProcess[预处理]
    PreProcess --> OnsetDetect[Onset Detection]
    PreProcess --> PitchTrack[Pitch Tracking]
    PreProcess --> BeatTrack[Beat Tracking]
    OnsetDetect --> Segment[音符分段]
    PitchTrack --> Segment
    Segment --> Quantize[音符量化]
    BeatTrack --> Quantize
    Quantize --> SheetData[乐谱数据]
```

#### 处理步骤

| 步骤 | 说明 | 技术方案 |
|------|------|---------|
| 预处理 | 降噪、归一化、重采样 | Web Audio API |
| Onset Detection | 检测音符起始时间点 | Essentia.js（SuperFlux 算法） |
| Pitch Tracking | 逐帧检测音高 | pitchy（YIN 算法） |
| Beat Tracking | 检测节拍位置和 BPM | Essentia.js（BeatTrackerMultiFeature） |
| 音符分段 | 将连续帧合并为独立音符 | 自定义逻辑（基于 onset + pitch 稳定性） |
| 音符量化 | 将自由时值量化为标准音符时值 | 自定义量化算法（最近匹配法） |

### 4.4 乐谱渲染模块（Sheet Rendering）

#### 简谱渲染

简谱采用自定义 Canvas/SVG 渲染，因为目前没有成熟的简谱渲染库：

```
渲染元素：
┌──────────────────────────────────┐
│  1 = C  4/4  ♩= 120             │  ← 谱头（调号、拍号、速度）
│                                  │
│  1  2  3  1 | 1  2  3  1 |      │  ← 音符行（数字 + 小节线）
│  -        -   -        -         │  ← 下划线（低八度标记）
│  ·                     ·         │  ← 附点标记
│  ‿     ‿                        │  ← 连线标记
└──────────────────────────────────┘
```

关键渲染要素：
- 数字音符（1-7）及升降号（#、b）
- 八度标记（上/下圆点）
- 时值标记（下划线表示减时，横线表示增时）
- 附点、连线、休止符
- 小节线、终止线

#### 五线谱渲染

使用 VexFlow 库渲染标准五线谱：
- 支持音符、休止符、连线、力度记号
- 支持高音谱号和低音谱号
- 自动排版和换行

### 4.5 搜索聚合模块（Search Aggregator）

```mermaid
flowchart TD
    UserQuery[用户搜索请求] --> APIRoute["/api/search"]
    APIRoute --> Dispatcher[Dispatcher 分发]
    Dispatcher --> Scraper1[爬虫A - 简谱网]
    Dispatcher --> Scraper2[爬虫B - 弹琴吧]
    Dispatcher --> ScraperN[爬虫N - 其他来源]
    Scraper1 --> Merge[结果合并]
    Scraper2 --> Merge
    ScraperN --> Merge
    Merge --> Deduplicate[去重]
    Deduplicate --> Rank[排序打分]
    Rank --> Response[返回结果]
```

#### 爬虫设计原则

1. **BaseScraper 抽象基类**：定义统一的爬取接口，各站点实现具体逻辑
2. **并行抓取**：使用 `Promise.allSettled` 并行请求多个来源
3. **超时控制**：单个来源超时 5s 自动跳过
4. **结果标准化**：所有来源的结果统一映射为 `SearchResult` 类型
5. **缓存策略**：相同关键词结果缓存 30 分钟
6. **速率限制**：对每个来源实施请求频率限制，避免被封

---

## 5. 数据模型

### 5.1 核心类型定义

```typescript
// ========== 音符相关 ==========

/** 音符名称 */
type NoteLetter = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';

/** 升降号 */
type Accidental = '#' | 'b' | '' ;

/** 音符时值 */
type Duration = 'whole' | 'half' | 'quarter' | 'eighth' | 'sixteenth';

/** 单个音符 */
interface Note {
  /** 音符名称 */
  letter: NoteLetter;
  /** 升降号 */
  accidental: Accidental;
  /** 八度（0-8） */
  octave: number;
  /** 时值 */
  duration: Duration;
  /** 是否附点 */
  dotted: boolean;
  /** 力度（0-127，对应 MIDI velocity） */
  velocity: number;
  /** 简谱数字（1-7） */
  jianpuNumber: number;
  /** 在乐谱中的起始时间（以拍为单位） */
  startBeat: number;
}

/** 休止符 */
interface Rest {
  duration: Duration;
  dotted: boolean;
  startBeat: number;
}

/** 乐谱元素（音符或休止符） */
type SheetElement = Note | Rest;

// ========== 乐谱相关 ==========

/** 调号 */
type KeySignature = 'C' | 'G' | 'D' | 'A' | 'E' | 'B' | 'F#'
                  | 'F' | 'Bb' | 'Eb' | 'Ab' | 'Db' | 'Gb';

/** 拍号 */
interface TimeSignature {
  /** 分子（每小节拍数） */
  numerator: number;
  /** 分母（以几分音符为一拍） */
  denominator: number;
}

/** 小节 */
interface Measure {
  /** 小节编号（从 1 开始） */
  number: number;
  /** 小节内的音符/休止符 */
  elements: SheetElement[];
}

/** 完整乐谱 */
interface Sheet {
  /** 唯一标识 */
  id: string;
  /** 曲目标题 */
  title: string;
  /** 调号 */
  key: KeySignature;
  /** 拍号 */
  timeSignature: TimeSignature;
  /** 速度（BPM） */
  bpm: number;
  /** 小节列表 */
  measures: Measure[];
  /** 创建时间 */
  createdAt: number;
  /** 来源（'recognition' | 'search' | 'builtin'） */
  source: 'recognition' | 'search' | 'builtin';
}

// ========== 调音相关 ==========

/** 调音读数 */
interface TunerReading {
  /** 检测到的频率 (Hz) */
  frequency: number;
  /** 置信度 (0-1) */
  confidence: number;
  /** 最接近的标准音名 */
  noteName: string;
  /** MIDI 音符编号 */
  midiNumber: number;
  /** 偏差 (cents, -50 ~ +50) */
  cents: number;
  /** 八度 */
  octave: number;
  /** 标准频率 */
  standardFrequency: number;
  /** 时间戳 */
  timestamp: number;
}

/** 调音器配置 */
interface TunerConfig {
  /** A4 基准频率 */
  referenceFrequency: number;
  /** 准确判定阈值 (cents) */
  accuracyThreshold: number;
}

// ========== 练习相关 ==========

/** 练习模式 */
type PracticeMode = 'free' | 'follow' | 'rhythm' | 'scale';

/** 单个音符的弹奏结果 */
interface NoteResult {
  /** 目标音符 */
  expected: Note;
  /** 实际弹奏的音符（null 表示未弹奏） */
  actual: Note | null;
  /** 音准是否正确 */
  pitchCorrect: boolean;
  /** 节奏偏差（毫秒） */
  timingOffset: number;
  /** 节奏是否在容差范围内 */
  timingCorrect: boolean;
}

/** 练习会话 */
interface PracticeSession {
  /** 唯一标识 */
  id: string;
  /** 练习的乐谱 */
  sheet: Sheet;
  /** 练习模式 */
  mode: PracticeMode;
  /** 练习速度倍率 */
  speedRate: number;
  /** 各音符弹奏结果 */
  noteResults: NoteResult[];
  /** 音准正确率 (0-100) */
  pitchAccuracy: number;
  /** 节奏正确率 (0-100) */
  rhythmAccuracy: number;
  /** 综合评分 (0-100) */
  overallScore: number;
  /** 开始时间 */
  startedAt: number;
  /** 完成时间 */
  completedAt: number;
}

// ========== 搜索相关 ==========

/** 搜索结果 */
interface SearchResult {
  /** 唯一标识（来源+原始ID的hash） */
  id: string;
  /** 曲目标题 */
  title: string;
  /** 歌手/作曲家 */
  artist: string;
  /** 来源网站名称 */
  sourceName: string;
  /** 来源网站 URL */
  sourceUrl: string;
  /** 缩略图 URL */
  thumbnailUrl: string;
  /** 简谱图片 URL */
  sheetImageUrl: string;
  /** 难度标签 */
  difficulty?: 'easy' | 'medium' | 'hard';
}

/** 搜索请求 */
interface SearchRequest {
  /** 搜索关键词 */
  keyword: string;
  /** 页码 */
  page: number;
  /** 每页数量 */
  pageSize: number;
}

/** 搜索响应 */
interface SearchResponse {
  /** 搜索结果列表 */
  results: SearchResult[];
  /** 总结果数 */
  total: number;
  /** 当前页码 */
  page: number;
  /** 是否有更多结果 */
  hasMore: boolean;
}

// ========== 收藏相关 ==========

/** 收藏项 */
interface FavoriteItem {
  /** 唯一标识 */
  id: string;
  /** 搜索结果引用 */
  searchResult: SearchResult;
  /** 收藏时间 */
  savedAt: number;
  /** 用户备注 */
  note?: string;
}

// ========== MIDI 相关 ==========

/** MIDI 设备信息 */
interface MIDIDevice {
  id: string;
  name: string;
  manufacturer: string;
  type: 'input' | 'output';
  connected: boolean;
}

/** MIDI 音符事件 */
interface MIDINoteEvent {
  type: 'noteon' | 'noteoff';
  note: number;       // MIDI 音符编号 (0-127)
  velocity: number;   // 力度 (0-127)
  channel: number;    // MIDI 通道 (0-15)
  timestamp: number;
}
```

### 5.2 本地存储方案

| 数据类型 | 存储方式 | Key/Store | 说明 |
|---------|---------|-----------|------|
| 用户设置 | LocalStorage | `tuno:settings` | 调音基准频率、主题等 |
| 收藏列表 | IndexedDB | `favorites` store | 收藏的简谱列表 |
| 练习历史 | IndexedDB | `practice_sessions` store | 练习会话记录 |
| 识别乐谱 | IndexedDB | `sheets` store | 用户保存的识别结果 |
| 搜索缓存 | IndexedDB | `search_cache` store | 搜索结果缓存 |

---

## 6. API 设计

### 6.1 搜索简谱 API

```
GET /api/search?keyword={keyword}&page={page}&pageSize={pageSize}
```

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| keyword | string | 是 | 搜索关键词 |
| page | number | 否 | 页码，默认 1 |
| pageSize | number | 否 | 每页数量，默认 20 |

**响应示例：**

```json
{
  "results": [
    {
      "id": "abc123",
      "title": "小星星",
      "artist": "莫扎特",
      "sourceName": "简谱网",
      "sourceUrl": "https://example.com/sheet/123",
      "thumbnailUrl": "https://example.com/thumb/123.jpg",
      "sheetImageUrl": "https://example.com/image/123.jpg"
    }
  ],
  "total": 42,
  "page": 1,
  "hasMore": true
}
```

**错误响应：**

| HTTP Status | 说明 |
|-------------|------|
| 400 | 参数错误（keyword 为空） |
| 429 | 请求频率超限 |
| 500 | 服务端爬虫错误 |
| 504 | 上游超时 |

---

### 6.2 音频转谱 API

```
POST /api/transcribe
Content-Type: multipart/form-data
```

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| audio | File | 是 | 音频文件（MP3/WAV/FLAC/AAC/OGG） |

**响应示例：**

```json
{
  "sheet": {
    "id": "generated-uuid",
    "title": "未命名",
    "key": "C",
    "timeSignature": { "numerator": 4, "denominator": 4 },
    "bpm": 120,
    "measures": [
      {
        "number": 1,
        "elements": [
          {
            "letter": "C",
            "accidental": "",
            "octave": 4,
            "duration": "quarter",
            "dotted": false,
            "velocity": 80,
            "jianpuNumber": 1,
            "startBeat": 0
          }
        ]
      }
    ],
    "createdAt": 1709510400000,
    "source": "recognition"
  },
  "confidence": 0.85,
  "processingTime": 3200
}
```

**错误响应：**

| HTTP Status | 说明 |
|-------------|------|
| 400 | 文件格式不支持或文件过大 |
| 413 | 文件超过 50MB 限制 |
| 422 | 音频分析失败 |
| 500 | 服务器内部错误 |

---

## 7. 音频处理方案

### 7.1 实时音频采集流水线

```mermaid
flowchart LR
    Mic[麦克风] -->|getUserMedia| MediaStream
    MediaStream --> SourceNode[MediaStreamSourceNode]
    SourceNode --> AnalyserNode[AnalyserNode]
    SourceNode --> WorkletNode[AudioWorkletNode]
    AnalyserNode -->|getFloatTimeDomainData| MainThread[主线程处理]
    WorkletNode -->|MessagePort| WorkerThread[Worklet 线程处理]
    MainThread --> WaveformUI[波形展示]
    WorkerThread --> PitchResult[音高结果]
    PitchResult -->|postMessage| UIUpdate[UI 更新]
```

### 7.2 AudioWorklet 处理器设计

```typescript
// src/lib/audio/worklets/pitch-processor.ts

class PitchProcessor extends AudioWorkletProcessor {
  private buffer: Float32Array;
  private bufferIndex: number;
  private readonly BUFFER_SIZE = 2048;

  constructor() {
    super();
    this.buffer = new Float32Array(this.BUFFER_SIZE);
    this.bufferIndex = 0;
  }

  process(inputs: Float32Array[][], outputs: Float32Array[][]): boolean {
    const input = inputs[0]?.[0];
    if (!input) return true;

    // 将输入数据填充到缓冲区
    for (let i = 0; i < input.length; i++) {
      this.buffer[this.bufferIndex++] = input[i];

      // 缓冲区满时发送到主线程
      if (this.bufferIndex >= this.BUFFER_SIZE) {
        this.port.postMessage({
          type: 'buffer',
          data: this.buffer.slice(),
        });
        this.bufferIndex = 0;
      }
    }

    return true;
  }
}

registerProcessor('pitch-processor', PitchProcessor);
```

### 7.3 音高检测实现

```typescript
// 使用 pitchy 库实现 YIN 算法
import { PitchDetector as PitchyDetector } from 'pitchy';

class PitchDetector {
  private detector: PitchyDetector<Float32Array>;
  private sampleRate: number;

  constructor(sampleRate: number = 44100) {
    this.sampleRate = sampleRate;
    this.detector = PitchyDetector.forFloat32Array(2048);
  }

  detect(buffer: Float32Array): PitchResult | null {
    const [frequency, clarity] = this.detector.findPitch(
      buffer,
      this.sampleRate
    );

    // 置信度过低则忽略
    if (clarity < 0.8) return null;

    const noteInfo = frequencyToNote(frequency);

    return {
      frequency,
      confidence: clarity,
      noteName: noteInfo.name,
      midiNumber: noteInfo.midi,
      cents: noteInfo.cents,
      octave: noteInfo.octave,
      standardFrequency: noteInfo.standardFreq,
      timestamp: Date.now(),
    };
  }
}
```

### 7.4 频率与音名转换工具

```typescript
// src/utils/music.ts

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/**
 * 频率转 MIDI 音符编号
 * A4 (440Hz) = MIDI 69
 */
function frequencyToMidi(freq: number, refFreq: number = 440): number {
  return 69 + 12 * Math.log2(freq / refFreq);
}

/**
 * MIDI 音符编号转频率
 */
function midiToFrequency(midi: number, refFreq: number = 440): number {
  return refFreq * Math.pow(2, (midi - 69) / 12);
}

/**
 * 频率转音符信息
 */
function frequencyToNote(freq: number, refFreq: number = 440) {
  const midi = frequencyToMidi(freq, refFreq);
  const roundedMidi = Math.round(midi);
  const cents = Math.round((midi - roundedMidi) * 100);
  const octave = Math.floor(roundedMidi / 12) - 1;
  const noteIndex = roundedMidi % 12;

  return {
    name: `${NOTE_NAMES[noteIndex]}${octave}`,
    midi: roundedMidi,
    cents,
    octave,
    noteIndex,
    standardFreq: midiToFrequency(roundedMidi, refFreq),
  };
}
```

---

## 8. 前端组件设计

### 8.1 组件层次

```mermaid
graph TD
    RootLayout[RootLayout] --> Header
    RootLayout --> MainContent
    RootLayout --> Footer

    MainContent --> HomePage
    MainContent --> ListenPage
    MainContent --> TunerPage
    MainContent --> PracticePage
    MainContent --> SearchPage

    ListenPage --> AudioRecorder
    ListenPage --> AudioUploader
    ListenPage --> WaveformDisplay
    ListenPage --> SheetViewer

    TunerPage --> TunerDisplay
    TunerDisplay --> PitchMeter
    TunerDisplay --> FrequencyDisplay

    PracticePage --> PianoKeyboard
    PracticePage --> WaterfallView
    PracticePage --> ScoreDisplay
    PracticePage --> PracticeControls

    PianoKeyboard --> PianoKey

    SearchPage --> SearchBar
    SearchPage --> SearchResults
    SearchResults --> SheetCard

    SheetViewer --> JianpuRenderer
    SheetViewer --> StaffRenderer
```

### 8.2 关键组件规格

#### PianoKeyboard（虚拟钢琴键盘）

| 属性 | 类型 | 说明 |
|------|------|------|
| startOctave | number | 起始八度（默认 3） |
| endOctave | number | 结束八度（默认 5） |
| highlightNotes | string[] | 高亮显示的音符列表 |
| onNotePress | (note) => void | 按键按下回调 |
| onNoteRelease | (note) => void | 按键释放回调 |
| showLabels | boolean | 是否显示音名标签 |
| interactive | boolean | 是否可交互 |

渲染方案：
- 使用 SVG 渲染琴键，确保缩放清晰
- 白键和黑键分层渲染，黑键在白键之上
- 按下状态使用 CSS 过渡动画
- 支持鼠标拖拽滑奏（glissando）

#### WaterfallView（音符瀑布流）

| 属性 | 类型 | 说明 |
|------|------|------|
| sheet | Sheet | 乐谱数据 |
| currentBeat | number | 当前播放位置（拍） |
| speed | number | 速度倍率 |
| noteResults | NoteResult[] | 弹奏结果（用于着色） |

渲染方案：
- 使用 Canvas 2D 渲染，保证帧率
- 音符块从上方下落，到达底部键盘位置时对应弹奏
- 正确弹奏的音符显示绿色，错误显示红色
- 使用 `requestAnimationFrame` 驱动动画

#### PitchMeter（音高偏差仪表盘）

| 属性 | 类型 | 说明 |
|------|------|------|
| cents | number | 当前偏差值 |
| noteName | string | 当前音名 |
| isAccurate | boolean | 是否在准确范围内 |

渲染方案：
- 仪表盘式半圆设计，中间为准确区域
- 指针平滑过渡（CSS transition / spring animation）
- 准确时指针和背景变绿，偏差大时变红

---

## 9. 状态管理设计

### 9.1 Store 划分

```mermaid
graph LR
    subgraph stores [Zustand Stores]
        TunerStore[useTunerStore]
        PracticeStore[usePracticeStore]
        SheetStore[useSheetStore]
        SearchStore[useSearchStore]
        FavoriteStore[useFavoriteStore]
    end

    subgraph persist [持久化存储]
        LS[LocalStorage]
        IDB[IndexedDB]
    end

    TunerStore -->|config| LS
    PracticeStore -->|sessions| IDB
    SheetStore -->|sheets| IDB
    SearchStore -->|cache| IDB
    FavoriteStore -->|favorites| IDB
```

### 9.2 Store 设计示例

```typescript
// stores/useTunerStore.ts
interface TunerState {
  // 状态
  isActive: boolean;
  currentReading: TunerReading | null;
  readingHistory: TunerReading[];

  // 配置
  config: TunerConfig;

  // 操作
  startTuner: () => void;
  stopTuner: () => void;
  updateReading: (reading: TunerReading) => void;
  setReferenceFrequency: (freq: number) => void;
}

// stores/usePracticeStore.ts
interface PracticeState {
  // 状态
  mode: PracticeMode;
  currentSheet: Sheet | null;
  isPlaying: boolean;
  currentBeat: number;
  speedRate: number;
  noteResults: NoteResult[];

  // 操作
  setMode: (mode: PracticeMode) => void;
  loadSheet: (sheet: Sheet) => void;
  startPractice: () => void;
  pausePractice: () => void;
  setSpeed: (rate: number) => void;
  recordNoteResult: (result: NoteResult) => void;
  getSessionReport: () => PracticeSession;
}

// stores/useFavoriteStore.ts
interface FavoriteState {
  favorites: FavoriteItem[];
  addFavorite: (result: SearchResult) => void;
  removeFavorite: (id: string) => void;
  isFavorited: (id: string) => boolean;
}
```

---

## 10. 性能优化策略

### 10.1 音频处理性能

| 策略 | 说明 |
|------|------|
| AudioWorklet | 音高检测在独立线程运行，不阻塞 UI |
| SharedArrayBuffer | 主线程与 Worklet 间零拷贝数据传递（需 COOP/COEP 头） |
| 缓冲区复用 | 预分配固定大小的 Float32Array，避免频繁 GC |
| 降采样 | 音高检测可降采样至 22050Hz，减少计算量 |

### 10.2 渲染性能

| 策略 | 说明 |
|------|------|
| Canvas 离屏渲染 | 瀑布流使用 OffscreenCanvas（Worker 中渲染） |
| 虚拟化 | 乐谱长时仅渲染可视区域的小节 |
| requestAnimationFrame | 动画统一使用 rAF，避免不必要的重绘 |
| React.memo | 钢琴键等子组件使用 memo 避免不必要的重渲染 |

### 10.3 加载性能

| 策略 | 说明 |
|------|------|
| 代码分割 | 各功能模块使用 `next/dynamic` 动态导入 |
| 音频文件懒加载 | 钢琴音色文件按需加载（仅在需要播放时） |
| WASM 懒加载 | Essentia.js WASM 模块延迟加载 |
| Service Worker | PWA Service Worker 缓存静态资源 |
| 图片优化 | 简谱缩略图使用 `next/image` 自动优化 |

### 10.4 网络性能

| 策略 | 说明 |
|------|------|
| 搜索结果缓存 | 相同关键词缓存 30 分钟 |
| 分页加载 | 搜索结果分页，每页 20 条 |
| 请求去抖 | 搜索输入使用 debounce（300ms） |
| SWR | 使用 SWR 或 React Query 管理数据请求 |

---

## 11. 部署与运维

### 11.1 部署架构

```mermaid
graph LR
    User[用户浏览器] --> CDN[CDN / Edge]
    CDN --> Vercel[Vercel 边缘节点]
    Vercel --> NextServer[Next.js Server]
    NextServer --> APIRoutes[API Routes]
    APIRoutes --> SheetSites[简谱网站]
```

### 11.2 部署方案

| 配置项 | 方案 |
|--------|------|
| 托管平台 | Vercel（推荐）或自建 Node.js 服务 |
| CDN | Vercel Edge Network / Cloudflare |
| 域名 | 自定义域名 + HTTPS |
| 环境变量 | API 密钥、爬虫配置等通过环境变量注入 |

### 11.3 关键配置

**HTTP 响应头（支持 SharedArrayBuffer）：**

```
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

**Next.js 配置要点：**

```typescript
// next.config.ts
const nextConfig = {
  // 启用 PWA 支持（通过 next-pwa）
  // 配置 COOP/COEP 响应头
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' },
        ],
      },
    ];
  },
  // Webpack 配置支持 AudioWorklet
  webpack: (config) => {
    config.module.rules.push({
      test: /worklets\/.*\.ts$/,
      use: [{ loader: 'worklet-loader' }],
    });
    return config;
  },
};
```

### 11.4 监控与日志

| 维度 | 方案 |
|------|------|
| 性能监控 | Vercel Analytics / Web Vitals |
| 错误追踪 | Sentry |
| 日志 | Vercel Logs |
| 用户行为 | 简单埋点（可选） |

---

## 12. 开发计划

### 12.1 里程碑

```mermaid
gantt
    title Tuno v1.0 开发计划
    dateFormat YYYY-MM-DD
    axisFormat %m/%d

    section 基础设施
    项目初始化与基础搭建 :infra1, 2026-03-10, 3d
    UI 框架与基础组件 :infra2, after infra1, 4d
    音频引擎基础 :infra3, after infra1, 5d

    section 调音器
    音高检测实现 :tuner1, after infra3, 4d
    调音器 UI :tuner2, after tuner1, 3d
    调音器测试与优化 :tuner3, after tuner2, 2d

    section 指法练习
    虚拟钢琴键盘 :practice1, after infra2, 5d
    音频合成与MIDI :practice2, after practice1, 3d
    跟弹模式与瀑布流 :practice3, after practice2, 5d
    评分系统 :practice4, after practice3, 3d

    section 听歌识谱
    音频采集与预处理 :listen1, after tuner3, 3d
    音频分析引擎 :listen2, after listen1, 7d
    乐谱渲染（简谱） :listen3, after listen2, 5d
    识谱页面集成 :listen4, after listen3, 3d

    section 搜简谱
    爬虫开发 :search1, after infra2, 5d
    搜索 API :search2, after search1, 3d
    搜索页面 UI :search3, after search2, 4d
    收藏功能 :search4, after search3, 2d

    section 集成与发布
    功能联调与集成测试 :release1, after listen4, 5d
    性能优化与 PWA :release2, after release1, 3d
    Bug 修复与发布 :release3, after release2, 3d
```

### 12.2 开发阶段详情

#### Phase 1：基础设施（约 1 周）

| 任务 | 说明 | 产出 |
|------|------|------|
| 项目初始化 | Next.js 脚手架、ESLint/Prettier、Tailwind、pnpm 配置 | 可运行的空项目 |
| 基础 UI 组件 | Button、Card、Dialog、Slider、ThemeToggle | 组件库 |
| 全局布局 | Header、Footer、Navigation、路由结构 | 页面骨架 |
| 音频引擎核心 | AudioEngine 类、AudioContext 管理、麦克风权限 | 音频基础设施 |

#### Phase 2：调音器（约 1.5 周）

| 任务 | 说明 | 产出 |
|------|------|------|
| 音高检测 | pitchy 集成、AudioWorklet 实现 | PitchDetector |
| 调音器 UI | 仪表盘、频率显示、音名显示 | 调音器页面 |
| 调音状态管理 | Zustand store、配置持久化 | useTunerStore |

#### Phase 3：指法练习（约 2.5 周）

| 任务 | 说明 | 产出 |
|------|------|------|
| 虚拟键盘 | SVG 键盘渲染、键盘映射、触摸支持 | PianoKeyboard |
| 音频合成 | Tone.js 钢琴合成、MIDI 输入 | PianoSynth |
| 瀑布流 | Canvas 动画、音符下落、时间同步 | WaterfallView |
| 评分系统 | 音准/节奏判定、综合评分 | ScoreDisplay |

#### Phase 4：听歌识谱（约 3 周）

| 任务 | 说明 | 产出 |
|------|------|------|
| 音频采集 | 录音、文件上传、波形显示 | AudioRecorder |
| 分析引擎 | Onset Detection、Pitch Tracking、量化 | TranscriptionEngine |
| 乐谱渲染 | 简谱自定义渲染 | JianpuRenderer |
| 页面集成 | 完整听歌识谱流程 | Listen 页面 |

#### Phase 5：搜简谱（约 2 周）

| 任务 | 说明 | 产出 |
|------|------|------|
| 爬虫开发 | BaseScraper + 各站点实现 | 爬虫模块 |
| 搜索 API | 聚合、去重、排序 | /api/search |
| 搜索 UI | 搜索框、结果列表、预览 | Search 页面 |
| 收藏功能 | IndexedDB 存储、收藏列表 | Favorites 页面 |

#### Phase 6：集成与发布（约 1.5 周）

| 任务 | 说明 | 产出 |
|------|------|------|
| 功能联调 | 模块间数据流串联、E2E 测试 | 集成测试通过 |
| 性能优化 | 代码分割、懒加载、缓存策略 | 性能达标 |
| PWA 支持 | Service Worker、离线缓存、安装体验 | PWA 就绪 |
| Bug 修复 | 修复测试发现的问题 | 稳定版本 |

### 12.3 预估总工期

| 阶段 | 工期 |
|------|------|
| Phase 1：基础设施 | 1 周 |
| Phase 2：调音器 | 1.5 周 |
| Phase 3：指法练习 | 2.5 周 |
| Phase 4：听歌识谱 | 3 周 |
| Phase 5：搜简谱 | 2 周 |
| Phase 6：集成与发布 | 1.5 周 |
| **合计** | **约 11.5 周** |

> 以上为单人全职开发的预估。如有多人协作，Phase 2-5 可部分并行，总工期可压缩至 6-8 周。
