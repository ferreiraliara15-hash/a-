
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { decodeBase64, decodeAudioData, float32ToInt16Blob } from '../utils/audioUtils';
import { AUDIO_SAMPLE_RATE_INPUT, AUDIO_SAMPLE_RATE_OUTPUT } from '../constants';

export interface LiveSessionCallbacks {
  onOpen: () => void;
  onMessage: (text?: string) => void;
  onClose: () => void;
  onError: (err: any) => void;
  onVolumeChange: (volume: number) => void;
}

export class GeminiLiveService {
  private session: any | null = null;
  private inputAudioContext: AudioContext | null = null;
  private outputAudioContext: AudioContext | null = null;
  private nextStartTime = 0;
  private activeSources: Set<AudioBufferSourceNode> = new Set();
  private analyser: AnalyserNode | null = null;

  constructor() {}

  async connect(systemInstruction: string, voiceName: string, callbacks: LiveSessionCallbacks) {
    // Instantiate GoogleGenAI right before making the API call as per guidelines
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    this.inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: AUDIO_SAMPLE_RATE_INPUT });
    this.outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: AUDIO_SAMPLE_RATE_OUTPUT });
    
    this.analyser = this.inputAudioContext.createAnalyser();
    this.analyser.fftSize = 256;

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

    const sessionPromise = ai.live.connect({
      model: 'gemini-2.5-flash-native-audio-preview-09-2025',
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName } },
        },
        systemInstruction,
      },
      callbacks: {
        onopen: () => {
          const source = this.inputAudioContext!.createMediaStreamSource(stream);
          const scriptProcessor = this.inputAudioContext!.createScriptProcessor(4096, 1, 1);
          
          scriptProcessor.onaudioprocess = (e) => {
            const inputData = e.inputBuffer.getChannelData(0);
            
            // Send volume data for visualizer
            let sum = 0;
            for(let i=0; i<inputData.length; i++) sum += inputData[i] * inputData[i];
            callbacks.onVolumeChange(Math.sqrt(sum / inputData.length));

            const base64Pcm = float32ToInt16Blob(inputData);
            // Use the session promise to avoid stale closures and ensure session is ready
            sessionPromise.then(session => {
              session.sendRealtimeInput({
                media: { data: base64Pcm, mimeType: 'audio/pcm;rate=16000' }
              });
            });
          };

          source.connect(this.analyser!);
          source.connect(scriptProcessor);
          scriptProcessor.connect(this.inputAudioContext!.destination);
          callbacks.onOpen();
        },
        onmessage: async (message: LiveServerMessage) => {
          const audioData = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
          if (audioData) {
            this.nextStartTime = Math.max(this.nextStartTime, this.outputAudioContext!.currentTime);
            const buffer = await decodeAudioData(
              decodeBase64(audioData),
              this.outputAudioContext!,
              AUDIO_SAMPLE_RATE_OUTPUT,
              1
            );
            const source = this.outputAudioContext!.createBufferSource();
            source.buffer = buffer;
            source.connect(this.outputAudioContext!.destination);
            source.addEventListener('ended', () => this.activeSources.delete(source));
            source.start(this.nextStartTime);
            this.nextStartTime += buffer.duration;
            this.activeSources.add(source);
          }

          if (message.serverContent?.interrupted) {
            this.activeSources.forEach(s => s.stop());
            this.activeSources.clear();
            this.nextStartTime = 0;
          }

          if (message.serverContent?.turnComplete) {
            callbacks.onMessage();
          }
        },
        onclose: () => {
          this.cleanup();
          callbacks.onClose();
        },
        onerror: (err) => {
          console.error('Gemini Live Error:', err);
          callbacks.onError(err);
        }
      }
    });

    this.session = await sessionPromise;
  }

  private cleanup() {
    this.activeSources.forEach(s => s.stop());
    this.activeSources.clear();
    if (this.inputAudioContext) this.inputAudioContext.close();
    if (this.outputAudioContext) this.outputAudioContext.close();
    this.session = null;
  }

  async disconnect() {
    if (this.session) {
      this.session.close();
    }
    this.cleanup();
  }
}
