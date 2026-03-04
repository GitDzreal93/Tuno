// ========== 音符相关 ==========

/** 音符名称 */
export type NoteLetter = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';

/** 升降号 */
export type Accidental = '#' | 'b' | '';

/** 音符时值 */
export type Duration = 'whole' | 'half' | 'quarter' | 'eighth' | 'sixteenth';

/** 单个音符 */
export interface Note {
  letter: NoteLetter;
  accidental: Accidental;
  octave: number;
  duration: Duration;
  dotted: boolean;
  velocity: number;
  jianpuNumber: number;
  startBeat: number;
}

/** 休止符 */
export interface Rest {
  duration: Duration;
  dotted: boolean;
  startBeat: number;
}

/** 乐谱元素 */
export type SheetElement = Note | Rest;

/** 判断是否是音符（而非休止符） */
export function isNote(element: SheetElement): element is Note {
  return 'letter' in element;
}

// ========== 乐谱相关 ==========

export type KeySignature =
  | 'C' | 'G' | 'D' | 'A' | 'E' | 'B' | 'F#'
  | 'F' | 'Bb' | 'Eb' | 'Ab' | 'Db' | 'Gb';

export interface TimeSignature {
  numerator: number;
  denominator: number;
}

export interface Measure {
  number: number;
  elements: SheetElement[];
}

export interface Sheet {
  id: string;
  title: string;
  key: KeySignature;
  timeSignature: TimeSignature;
  bpm: number;
  measures: Measure[];
  createdAt: number;
  source: 'recognition' | 'search' | 'builtin';
}

// ========== 调音相关 ==========

export interface PitchResult {
  frequency: number;
  confidence: number;
  noteName: string;
  midiNumber: number;
  cents: number;
  octave: number;
  standardFrequency: number;
  timestamp: number;
}

export interface TunerConfig {
  referenceFrequency: number;
  accuracyThreshold: number;
}

// ========== 练习相关 ==========

export type PracticeMode = 'free' | 'follow' | 'rhythm' | 'scale';

export interface NoteResult {
  expected: Note;
  actual: Note | null;
  pitchCorrect: boolean;
  timingOffset: number;
  timingCorrect: boolean;
}

export interface PracticeSession {
  id: string;
  sheet: Sheet;
  mode: PracticeMode;
  speedRate: number;
  noteResults: NoteResult[];
  pitchAccuracy: number;
  rhythmAccuracy: number;
  overallScore: number;
  startedAt: number;
  completedAt: number;
}

/** 练习曲目中的音符（简化版，用于内置曲目） */
export interface SongNote {
  note: string;
  beats: number;
}

export interface Song {
  id: string;
  title: string;
  difficulty: 'easy' | 'medium' | 'hard';
  bpm: number;
  key: KeySignature;
  timeSignature: TimeSignature;
  notes: SongNote[];
}

// ========== 搜索相关 ==========

export interface SearchResult {
  id: string;
  title: string;
  artist: string;
  sourceName: string;
  sourceUrl: string;
  thumbnailUrl: string;
  sheetImageUrl: string;
  difficulty?: 'easy' | 'medium' | 'hard';
}

export interface SearchRequest {
  keyword: string;
  page: number;
  pageSize: number;
}

export interface SearchResponse {
  results: SearchResult[];
  total: number;
  page: number;
  hasMore: boolean;
}

// ========== 收藏相关 ==========

export interface FavoriteItem {
  id: string;
  searchResult: SearchResult;
  savedAt: number;
  note?: string;
}

// ========== MIDI 相关 ==========

export interface MIDIDevice {
  id: string;
  name: string;
  manufacturer: string;
  type: 'input' | 'output';
  connected: boolean;
}

export interface MIDINoteEvent {
  type: 'noteon' | 'noteoff';
  note: number;
  velocity: number;
  channel: number;
  timestamp: number;
}
