/** 导航菜单项 */
export const NAV_ITEMS = [
  { label: '听歌识谱', href: '/listen', icon: 'Music' as const },
  { label: '调音器', href: '/tuner', icon: 'Gauge' as const },
  { label: '指法练习', href: '/practice', icon: 'Piano' as const },
  { label: '搜简谱', href: '/search', icon: 'Search' as const },
] as const;

/** 默认调音基准频率 */
export const DEFAULT_REFERENCE_FREQ = 440;

/** 调音准确阈值 (cents) */
export const DEFAULT_ACCURACY_THRESHOLD = 5;

/** 支持的音频文件格式 */
export const SUPPORTED_AUDIO_FORMATS = [
  'audio/mp3',
  'audio/mpeg',
  'audio/wav',
  'audio/flac',
  'audio/aac',
  'audio/ogg',
];

/** 音频文件最大大小 (50MB) */
export const MAX_AUDIO_FILE_SIZE = 50 * 1024 * 1024;

/** 音频最大时长 (10分钟，秒) */
export const MAX_AUDIO_DURATION = 600;
