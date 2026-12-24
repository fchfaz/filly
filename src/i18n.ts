export type Language = 'en' | 'id' | 'ja';

export const LANGUAGE_OPTIONS: Array<{ value: Language; label: string }> = [
  { value: 'en', label: 'English' },
  { value: 'id', label: 'Bahasa Indonesia' },
  { value: 'ja', label: '日本語 (Japanese)' },
];

export const TRANSLATIONS: Record<
  Language,
  {
    howCanIHelp: string;
    addApiKey: string;
    suggestions: [string, string, string];
    askPlaceholder: string;
    listeningHint: string;
    transcribingHint: string;
    settings: string;
    closeSettings: string;
    apiKeyLabel: string;
    apiKeyPlaceholder: string;
    apiKeyHelp: string;
    spotifyTokenLabel: string;
    spotifyTokenPlaceholder: string;
    spotifyTokenHelp: string;
    shortcutLabel: string;
    shortcutError: string;
    modelLabel: string;
    personaLabel: string;
    personaPlaceholder: string;
    languageLabel: string;
    voiceLabel: string;
    voiceAuto: string;
    speechRateLabel: string;
    spokenReplies: string;
    done: string;
    attachFile: string;
    captureScreenshot: string;
    voiceInput: string;
    stopRecording: string;
    send: string;
    stopGenerating: string;
    thinking: string;
  }
> = {
  en: {
    howCanIHelp: 'How can I help?',
    addApiKey: 'Add your Gemini API key to start',
    suggestions: ['Check system status', 'List my home directory', 'Open GitHub in browser'],
    askPlaceholder: 'Ask Filly',
    listeningHint: 'Listening… speak and pause to send',
    transcribingHint: 'Transcribing…',
    settings: 'Settings',
    closeSettings: 'Close settings',
    apiKeyLabel: 'Gemini API key (stored encrypted via OS keychain)',
    apiKeyPlaceholder: 'Paste your key',
    apiKeyHelp: 'Create one at aistudio.google.com/apikey',
    spotifyTokenLabel: 'Spotify access token (optional, for auto-play)',
    spotifyTokenPlaceholder: 'Paste Spotify OAuth token',
    spotifyTokenHelp: 'Needs user-modify-playback-state scope from developer.spotify.com',
    shortcutLabel: 'Toggle shortcut',
    shortcutError: 'Could not register that shortcut.',
    modelLabel: 'Model',
    personaLabel: 'Memory / custom persona',
    personaPlaceholder: 'e.g. Call me Alex. Be casual and brief.',
    languageLabel: 'Language',
    voiceLabel: 'Voice',
    voiceAuto: 'Auto (by language)',
    speechRateLabel: 'Speech speed',
    spokenReplies: 'Spoken replies',
    done: 'Done',
    attachFile: 'Attach file',
    captureScreenshot: 'Capture screenshot',
    voiceInput: 'Voice input',
    stopRecording: 'Stop recording',
    send: 'Send',
    stopGenerating: 'Stop',
    thinking: 'Filly is thinking',
  },
  id: {
    howCanIHelp: 'Ada yang bisa saya bantu?',
    addApiKey: 'Tambahkan API key Gemini Anda untuk memulai',
    suggestions: ['Cek status sistem', 'Lihat isi folder home', 'Buka GitHub di browser'],
    askPlaceholder: 'Tanya Filly',
    listeningHint: 'Mendengarkan… bicara lalu jeda untuk kirim',
    transcribingHint: 'Mentranskripsi…',
    settings: 'Pengaturan',
    closeSettings: 'Tutup pengaturan',
    apiKeyLabel: 'API key Gemini (disimpan terenkripsi via OS keychain)',
    apiKeyPlaceholder: 'Tempel key Anda',
    apiKeyHelp: 'Buat di aistudio.google.com/apikey',
    spotifyTokenLabel: 'Token akses Spotify (opsional, untuk putar otomatis)',
    spotifyTokenPlaceholder: 'Tempel token OAuth Spotify',
    spotifyTokenHelp: 'Perlu scope user-modify-playback-state dari developer.spotify.com',
    shortcutLabel: 'Pintasan buka/tutup',
    shortcutError: 'Tidak dapat mendaftarkan pintasan tersebut.',
    modelLabel: 'Model',
    personaLabel: 'Memori / persona kustom',
    personaPlaceholder: 'mis. Panggil saya Faizal. Jawab santai dan singkat.',
    languageLabel: 'Bahasa',
    voiceLabel: 'Suara',
    voiceAuto: 'Otomatis (sesuai bahasa)',
    speechRateLabel: 'Kecepatan bicara',
    spokenReplies: 'Balasan suara',
    done: 'Selesai',
    attachFile: 'Lampirkan file',
    captureScreenshot: 'Tangkap layar',
    voiceInput: 'Input suara',
    stopRecording: 'Hentikan rekaman',
    send: 'Kirim',
    stopGenerating: 'Berhenti',
    thinking: 'Filly sedang berpikir',
  },
  ja: {
    howCanIHelp: '何かお手伝いできますか？',
    addApiKey: 'Gemini APIキーを追加して始めましょう',
    suggestions: ['システム状態を確認', 'ホームディレクトリを表示', 'ブラウザでGitHubを開く'],
    askPlaceholder: 'Fillyに質問',
    listeningHint: '聞いています… 話し終えて一拍置くと送信されます',
    transcribingHint: '文字起こし中…',
    settings: '設定',
    closeSettings: '設定を閉じる',
    apiKeyLabel: 'Gemini APIキー（OSキーチェーンで暗号化保存）',
    apiKeyPlaceholder: 'キーを貼り付け',
    apiKeyHelp: 'aistudio.google.com/apikey で作成できます',
    spotifyTokenLabel: 'Spotifyアクセストークン（任意・自動再生用）',
    spotifyTokenPlaceholder: 'Spotify OAuthトークンを貼り付け',
    spotifyTokenHelp: 'developer.spotify.com の user-modify-playback-state スコープが必要',
    shortcutLabel: '表示切り替えショートカット',
    shortcutError: 'そのショートカットは登録できませんでした。',
    modelLabel: 'モデル',
    personaLabel: 'メモリ / カスタム指示',
    personaPlaceholder: '例：丁寧かつ簡潔に答えてください。',
    languageLabel: '言語',
    voiceLabel: '声',
    voiceAuto: '自動（言語に合わせる）',
    speechRateLabel: '読み上げ速度',
    spokenReplies: '音声読み上げ',
    done: '完了',
    attachFile: 'ファイルを添付',
    captureScreenshot: 'スクリーンショット',
    voiceInput: '音声入力',
    stopRecording: '録音を停止',
    send: '送信',
    stopGenerating: '停止',
    thinking: 'Fillyが考えています',
  },
};

export function formatToolLabel(name: string, args: Record<string, unknown>, lang: Language): string {
  const target = String(args.target ?? args.url ?? args.dirPath ?? args.filePath ?? args.query ?? args.message ?? '').trim();
  const short = target.length > 32 ? `${target.slice(0, 32)}…` : target;

  const labels: Record<Language, Record<string, string>> = {
    en: {
      get_system_info: 'Checking system status',
      open_url: short ? `Opened ${short}` : 'Opened URL',
      open_app: short ? `Opened ${short}` : 'Opened app',
      close_app: short ? `Closed ${short}` : 'Closed app',
      list_directory: short ? `Listed ${short}` : 'Listed directory',
      read_file: short ? `Read ${short}` : 'Read file',
      search_files: short ? `Searched "${short}"` : 'Searched files',
      read_clipboard: 'Read clipboard',
      write_clipboard: 'Copied to clipboard',
      type_text: 'Typed into active window',
      run_shell_command: 'Ran shell command',
      media_control: short ? `Media: ${short}` : 'Media control',
      play_spotify: short ? `Playing on Spotify: ${short}` : 'Playing on Spotify',
      set_reminder: short ? `Reminder set: ${short}` : 'Reminder set',
    },
    id: {
      get_system_info: 'Mengecek status sistem',
      open_url: short ? `Membuka ${short}` : 'Membuka tautan',
      open_app: short ? `Membuka ${short}` : 'Membuka aplikasi',
      close_app: short ? `Menutup ${short}` : 'Menutup aplikasi',
      list_directory: short ? `Melihat folder ${short}` : 'Melihat folder',
      read_file: short ? `Membaca ${short}` : 'Membaca file',
      search_files: short ? `Mencari "${short}"` : 'Mencari file',
      read_clipboard: 'Membaca clipboard',
      write_clipboard: 'Disalin ke clipboard',
      type_text: 'Mengetik ke jendela aktif',
      run_shell_command: 'Menjalankan perintah',
      media_control: short ? `Media: ${short}` : 'Kontrol media',
      play_spotify: short ? `Memutar di Spotify: ${short}` : 'Memutar di Spotify',
      set_reminder: short ? `Pengingat diatur: ${short}` : 'Pengingat diatur',
    },
    ja: {
      get_system_info: 'システム状態を確認',
      open_url: short ? `${short} を開きました` : 'URLを開きました',
      open_app: short ? `${short} を開きました` : 'アプリを開きました',
      close_app: short ? `${short} を閉じました` : 'アプリを閉じました',
      list_directory: short ? `${short} を一覧表示` : 'フォルダを一覧表示',
      read_file: short ? `${short} を読み込み` : 'ファイルを読み込み',
      search_files: short ? `「${short}」を検索` : 'ファイルを検索',
      read_clipboard: 'クリップボードを読み取り',
      write_clipboard: 'クリップボードにコピー',
      type_text: 'アクティブウィンドウに入力',
      run_shell_command: 'コマンドを実行',
      media_control: short ? `メディア: ${short}` : 'メディア操作',
      play_spotify: short ? `Spotifyで再生: ${short}` : 'Spotifyで再生',
      set_reminder: short ? `リマインダー設定: ${short}` : 'リマインダー設定',
    },
  };

  return labels[lang][name] ?? name;
}
