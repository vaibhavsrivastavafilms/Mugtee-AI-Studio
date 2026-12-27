// Piper TTS hisaab — offline Hindi awaaz worker ke liye request.
// Piper ek chhota MIT-licence TTS hai; voice model worker par rehta
// hai (hi_IN-... .onnx). Worker na ho to VoiceStudio/free TTS fallback.

export function piperWorkerRequest(text: string, opts: { voice?: string; speed?: number } = {}) {
  return {
    text: saafText(text),
    voice: opts.voice || process.env.PIPER_VOICE || 'hi_IN-pratham-medium',
    length_scale: opts.speed ? Math.round(100 / opts.speed) / 100 : 1,
    sentence_silence: 0.25,
    format: 'wav',
  }
}

export function saafText(text: string): string {
  return text
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[#*_`>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}
