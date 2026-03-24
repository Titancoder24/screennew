// No SDK import needed, using fetch for browser compatibility

const ELEVENLABS_API_KEY = import.meta.env.VITE_ELEVENLABS_API_KEY;

export const VOICES = [
  { id: "CwhRBWXzGAHq8TQ4Fs17", name: "Roger", description: "Laid-Back, Casual, Resonant" },
  { id: "EXAVITQu4vr4xnSDxMaL", name: "Sarah", description: "Mature, Reassuring, Confident" },
  { id: "FGY2WhTYpPnrIDTdsKH5", name: "Laura", description: "Enthusiast, Quirky Attitude" },
  { id: "IKne3meq5aSn9XLyUdCD", name: "Charlie", description: "Deep, Confident, Energetic" },
  { id: "JBFqnCBsd6RMkjVDRZzb", name: "George", description: "Warm, Captivating Storyteller" },
  { id: "N2lVS1w4EtoT3dr4eOWO", name: "Callum", description: "Husky Trickster" },
  { id: "SAz9YHcvj6GT2YYXdXww", name: "River", description: "Relaxed, Neutral, Informative" },
  { id: "SOYHLrjzK2X1ezoPC6cr", name: "Harry", description: "Fierce Warrior" },
  { id: "TX3LPaxmHKxFdv7VOQHJ", name: "Liam", description: "Energetic Creator" },
  { id: "Xb7hH8MSUJpSbSDYk0k2", name: "Alice", description: "Clear, Engaging Educator" },
  { id: "21m00Tcm4llvDq8ikOAX", name: "Rachel", description: "Soft and gentle (Legacy)" },
  { id: "AZnzlk1XvdDHEguW9ioI", name: "Nicole", description: "Professional (Legacy)" },
];

class TTSPlayer {
  constructor() {
    this.audioCache = new Map();
    this.audio = typeof Audio !== 'undefined' ? new Audio() : null;
  }

  getAudioElement() {
    return this.audio;
  }

  async generateAudio(text, voiceId) {
    const cacheKey = `${voiceId}:${text}`;
    if (this.audioCache.has(cacheKey)) {
      return this.audioCache.get(cacheKey);
    }

    if (!ELEVENLABS_API_KEY) {
      console.error("[TTS] ElevenLabs API Key is missing! Check .env file.");
      return null;
    }

    try {
      const response = await fetch(`/api/elevenlabs/text-to-speech/${voiceId}`, {
        method: 'POST',
        headers: {
          'xi-api-key': ELEVENLABS_API_KEY,
          'Content-Type': 'application/json',
          'accept': 'audio/mpeg',
        },
        body: JSON.stringify({
          text: text,
          model_id: "eleven_multilingual_v2",
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.5,
          }
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error("[TTS] ElevenLabs API Error:", response.status, errorData);
        return null;
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      this.audioCache.set(cacheKey, url);
      return url;
    } catch (error) {
      console.error("ElevenLabs TTS Network Error:", error);
      return null;
    }
  }

  async play(text, voiceId, volume = 1) {
    try {
      const url = await this.generateAudio(text, voiceId);
      if (!url || !this.audio) return null;

      this.audio.pause();
      this.audio.src = url;
      this.audio.volume = volume;
      await this.audio.play();
      return this.audio;
    } catch (error) {
      console.error("Playback Error:", error);
      return null;
    }
  }
}

export const ttsPlayer = new TTSPlayer();
