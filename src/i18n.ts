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
