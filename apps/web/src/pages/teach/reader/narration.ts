export function trustedClip(url: string, origin: string) {
  return (
    /^\/samples\/narration\/[a-z0-9-]+\.mp3$/.test(url) ||
    (url.startsWith('blob:' + origin + '/') && origin !== 'null')
  );
}

// Every request owns one playback cycle. A cancelled clip cannot turn the page later.
export function createNarrator() {
  let sequence = 0;
  let audio: HTMLAudioElement | undefined;
  let utterance: SpeechSynthesisUtterance | undefined;
  let watchdog: number | undefined;
  function stop() {
    sequence++;
    window.clearTimeout(watchdog);
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      audio = undefined;
    }
    if (utterance) {
      utterance.onend = null;
      utterance.onerror = null;
      window.speechSynthesis.cancel();
      utterance = undefined;
    }
  }
  function play(
    sentence: string,
    url: string | undefined,
    slow: boolean,
    finished: (ok: boolean) => void,
  ) {
    stop();
    const id = sequence;
    function settle(ok: boolean) {
      if (sequence !== id) return;
      stop();
      finished(ok);
    }
    watchdog = window.setTimeout(() => settle(false), 30000);
    try {
      if (url) {
        if (!trustedClip(url, window.location.origin)) return settle(false);
        audio = new Audio(url);
        audio.playbackRate = slow ? 0.72 : 1;
        audio.onended = () => settle(true);
        audio.onerror = () => settle(false);
        void audio.play().catch(() => settle(false));
        return;
      }
      const voice = window.speechSynthesis
        ?.getVoices()
        .find((v) => v.localService && /^en(-|$)/i.test(v.lang));
      if (!voice) return settle(false);
      const item = new SpeechSynthesisUtterance(sentence);
      item.voice = voice;
      item.lang = voice.lang;
      item.rate = slow ? 0.72 : 1;
      item.onend = () => settle(true);
      item.onerror = () => settle(false);
      utterance = item;
      window.speechSynthesis.speak(item);
    } catch {
      settle(false);
    }
  }
  return { stop, play };
}
