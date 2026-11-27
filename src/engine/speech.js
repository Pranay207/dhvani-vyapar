// Speech Recognition & Speech Synthesis Wrapper for Web Browsers

class SpeechEngine {
  constructor() {
    this.recognition = null;
    this.isListening = false;
    this.synthesis = typeof window !== 'undefined' ? window.speechSynthesis : null;
    this.lang = 'hi-IN'; // default Hindi (India)
    this.onResultCallback = null;
    this.onErrorCallback = null;
    this.onStatusChange = null;

    this.initRecognition();
  }

  initRecognition() {
    if (typeof window === 'undefined') return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = true;
      this.recognition.interimResults = true;
      this.recognition.lang = this.lang;

      this.recognition.onstart = () => {
        this.isListening = true;
        if (this.onStatusChange) this.onStatusChange('listening');
      };

      this.recognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }

        if (this.onResultCallback) {
          this.onResultCallback({
            interim: interimTranscript,
            final: finalTranscript,
            rawEvent: event
          });
        }
      };

      this.recognition.onerror = (event) => {
        console.warn('Speech recognition error:', event.error);
        if (this.onErrorCallback) this.onErrorCallback(event.error);
      };

      this.recognition.onend = () => {
        this.isListening = false;
        if (this.onStatusChange) this.onStatusChange('idle');
      };
    } else {
      console.warn('Web Speech API not supported in this browser. Fallback simulator available.');
    }
  }

  setLanguage(langCode) {
    this.lang = langCode;
    if (this.recognition) {
      this.recognition.lang = langCode;
    }
  }

  startListening(onResult, onStatus, onError) {
    this.onResultCallback = onResult;
    this.onStatusChange = onStatus;
    this.onErrorCallback = onError;

    if (this.recognition) {
      try {
        this.recognition.start();
      } catch (err) {
        console.warn('Recognition already active or blocked:', err);
      }
    } else {
      if (onStatus) onStatus('simulator_mode');
    }
  }

  stopListening() {
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch (err) {
        console.warn('Recognition stop error:', err);
      }
    }
    this.isListening = false;
    if (this.onStatusChange) this.onStatusChange('idle');
  }

  // Spoken feedback in < 2 seconds
  speak(text, lang = 'hi-IN') {
    return new Promise((resolve) => {
      if (!this.synthesis) {
        resolve();
        return;
      }

      this.synthesis.cancel(); // Stop any pending speech
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.rate = 1.05; // Slightly brisk and natural
      utterance.pitch = 1.0;

      // Select natural Indian English or Hindi voice if available
      const voices = this.synthesis.getVoices();
      const preferredVoice = voices.find(v => v.lang.startsWith(lang.substring(0, 2)) || v.lang.includes('IN'));
      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }

      utterance.onend = () => resolve();
      utterance.onerror = () => resolve();

      this.synthesis.speak(utterance);
    });
  }
}

export const speechEngine = new SpeechEngine();
