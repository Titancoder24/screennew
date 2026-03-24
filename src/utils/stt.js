export const SpeechToText = {
  isSupported: () => !!(window.SpeechRecognition || window.webkitSpeechRecognition),
  
  create: ({ onStart, onEnd, onError, onResult, lang = 'en-US' }) => {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) return null;

    const recognition = new Recognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = lang;

    recognition.onstart = onStart;
    recognition.onend = onEnd;
    recognition.onerror = onError;
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      onResult(transcript);
    };

    return {
      start: () => recognition.start(),
      stop: () => recognition.stop(),
    };
  }
};
