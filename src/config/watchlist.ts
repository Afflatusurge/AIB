/**
 * Public-facing metadata for the Watchlist page.
 *
 * Which sources are monitored (and how) is decided in `news-sources.ts`.
 * This file only adds what a reader needs: a category, a one-line
 * description per language, and the product's homepage.
 */
export type WatchCategory = 'models' | 'coding' | 'search' | 'video' | 'image' | 'audio';
type L10n = { en: string; zh: string; ja: string };

export interface WatchToolMeta {
  category: WatchCategory;
  homepage: string;
  blurb: L10n;
}

export const WATCH_CATEGORIES: { id: WatchCategory; label: L10n }[] = [
  { id: 'models', label: { en: 'Models & assistants', zh: '大模型与助手', ja: 'モデル・アシスタント' } },
  { id: 'coding', label: { en: 'Coding & agents', zh: '编程与 Agent', ja: 'コーディング・エージェント' } },
  { id: 'search', label: { en: 'Search & research', zh: '搜索与研究', ja: '検索・リサーチ' } },
  { id: 'video', label: { en: 'Video', zh: '视频生成', ja: '動画生成' } },
  { id: 'image', label: { en: 'Image & design', zh: '图像与设计', ja: '画像・デザイン' } },
  { id: 'audio', label: { en: 'Voice & music', zh: '语音与音乐', ja: '音声・音楽' } },
];

export const WATCH_TOOLS: Record<string, WatchToolMeta> = {
  openai: { category: 'models', homepage: 'https://openai.com', blurb: {
    en: 'ChatGPT, Codex, Sora and the GPT API.', zh: 'ChatGPT、Codex、Sora 与 GPT API。', ja: 'ChatGPT、Codex、Sora、GPT API。' } },
  anthropic: { category: 'models', homepage: 'https://www.anthropic.com', blurb: {
    en: 'Claude apps, Claude Code and the Claude API.', zh: 'Claude 应用、Claude Code 与 Claude API。', ja: 'Claudeアプリ、Claude Code、Claude API。' } },
  'google-ai': { category: 'models', homepage: 'https://gemini.google.com', blurb: {
    en: 'Gemini models and app, plus Veo, Imagen and Gemma.', zh: 'Gemini 模型与应用，以及 Veo、Imagen、Gemma。', ja: 'Geminiモデルとアプリ、Veo・Imagen・Gemma。' } },
  'mistral-ai': { category: 'models', homepage: 'https://mistral.ai', blurb: {
    en: 'Open-weight and API models, Le Chat, Codestral.', zh: '开放权重与 API 模型、Le Chat、Codestral。', ja: 'オープンウェイト／APIモデル、Le Chat、Codestral。' } },
  'meta-ai': { category: 'models', homepage: 'https://ai.meta.com', blurb: {
    en: 'Llama open models and the Meta AI assistant.', zh: 'Llama 开源模型与 Meta AI 助手。', ja: 'Llamaオープンモデルと Meta AI アシスタント。' } },
  xai: { category: 'models', homepage: 'https://x.ai', blurb: {
    en: 'Grok models, app and API.', zh: 'Grok 模型、应用与 API。', ja: 'Grokモデル、アプリ、API。' } },
  deepseek: { category: 'models', homepage: 'https://www.deepseek.com', blurb: {
    en: 'Low-cost reasoning and chat models via API.', zh: '低成本推理与对话模型 API。', ja: '低コストな推論・チャットモデルAPI。' } },
  qwen: { category: 'models', homepage: 'https://qwenlm.github.io', blurb: {
    en: "Alibaba's Qwen open models and Wan video models.", zh: '阿里通义千问开源模型与万相视频模型。', ja: 'Alibabaの Qwen オープンモデルと Wan 動画モデル。' } },
  kimi: { category: 'models', homepage: 'https://www.kimi.com', blurb: {
    en: 'Kimi long-context models and assistant.', zh: 'Kimi 长上下文模型与助手。', ja: 'Kimi 長文脈モデルとアシスタント。' } },
  minimax: { category: 'models', homepage: 'https://www.minimax.io', blurb: {
    en: 'MiniMax models and Hailuo video.', zh: 'MiniMax 模型与海螺视频。', ja: 'MiniMax モデルと Hailuo 動画。' } },
  'z-ai': { category: 'models', homepage: 'https://z.ai', blurb: {
    en: 'GLM models from Zhipu.', zh: '智谱 GLM 系列模型。', ja: 'Zhipu の GLM モデル。' } },
  'bytedance-seed': { category: 'models', homepage: 'https://seed.bytedance.com', blurb: {
    en: 'Doubao, Seedance video and Seedream image models.', zh: '豆包、Seedance 视频与 Seedream 图像模型。', ja: 'Doubao、Seedance 動画、Seedream 画像モデル。' } },
  nvidia: { category: 'models', homepage: 'https://www.nvidia.com/en-us/ai/', blurb: {
    en: 'Nemotron models, NIM and the GPUs everything runs on.', zh: 'Nemotron 模型、NIM 与底层 GPU。', ja: 'Nemotron モデル、NIM、そしてGPU。' } },
  cursor: { category: 'coding', homepage: 'https://cursor.com', blurb: {
    en: 'AI code editor with agents.', zh: '带 Agent 的 AI 代码编辑器。', ja: 'エージェント搭載のAIコードエディタ。' } },
  cognition: { category: 'coding', homepage: 'https://cognition.ai', blurb: {
    en: 'Devin and Windsurf coding agents.', zh: 'Devin 与 Windsurf 编程 Agent。', ja: 'Devin と Windsurf のコーディングエージェント。' } },
  replit: { category: 'coding', homepage: 'https://replit.com', blurb: {
    en: 'Build and deploy apps from a prompt with Replit Agent.', zh: '用 Replit Agent 从一句话生成并部署应用。', ja: 'Replit Agent でプロンプトからアプリを作って公開。' } },
  perplexity: { category: 'search', homepage: 'https://www.perplexity.ai', blurb: {
    en: 'Answer engine, Comet browser and Sonar API.', zh: '答案引擎、Comet 浏览器与 Sonar API。', ja: '回答エンジン、Comet ブラウザ、Sonar API。' } },
  runway: { category: 'video', homepage: 'https://runwayml.com', blurb: {
    en: 'Gen video models and editing tools.', zh: 'Gen 系列视频模型与剪辑工具。', ja: 'Gen 動画モデルと編集ツール。' } },
  'luma-ai': { category: 'video', homepage: 'https://lumalabs.ai', blurb: {
    en: 'Dream Machine and Ray video models.', zh: 'Dream Machine 与 Ray 视频模型。', ja: 'Dream Machine と Ray 動画モデル。' } },
  higgsfield: { category: 'video', homepage: 'https://higgsfield.ai', blurb: {
    en: 'Cinematic AI video with camera controls.', zh: '带运镜控制的电影感 AI 视频。', ja: 'カメラ制御つきのシネマティックAI動画。' } },
  heygen: { category: 'video', homepage: 'https://www.heygen.com', blurb: {
    en: 'AI avatars and video translation.', zh: 'AI 数字人与视频翻译。', ja: 'AIアバターと動画翻訳。' } },
  kling: { category: 'video', homepage: 'https://klingai.com', blurb: {
    en: "Kuaishou's Kling video generation.", zh: '快手可灵视频生成。', ja: 'Kuaishou の Kling 動画生成。' } },
  midjourney: { category: 'image', homepage: 'https://www.midjourney.com', blurb: {
    en: 'Image and video generation with a strong house style.', zh: '风格鲜明的图像与视频生成。', ja: '独自の作風を持つ画像・動画生成。' } },
  ideogram: { category: 'image', homepage: 'https://ideogram.ai', blurb: {
    en: 'Image generation that gets text right.', zh: '擅长准确渲染文字的图像生成。', ja: '文字表現に強い画像生成。' } },
  recraft: { category: 'image', homepage: 'https://www.recraft.ai', blurb: {
    en: 'Brand-consistent images, icons and vectors.', zh: '品牌一致的图片、图标与矢量图。', ja: 'ブランドに沿った画像・アイコン・ベクター。' } },
  'black-forest-labs': { category: 'image', homepage: 'https://bfl.ai', blurb: {
    en: 'FLUX image models.', zh: 'FLUX 图像模型。', ja: 'FLUX 画像モデル。' } },
  elevenlabs: { category: 'audio', homepage: 'https://elevenlabs.io', blurb: {
    en: 'Voice generation, dubbing and transcription.', zh: '语音合成、配音与转写。', ja: '音声合成、吹き替え、文字起こし。' } },
  suno: { category: 'audio', homepage: 'https://suno.com', blurb: {
    en: 'Make full songs from a prompt.', zh: '一句话生成完整歌曲。', ja: 'プロンプトから楽曲を丸ごと生成。' } },
};
