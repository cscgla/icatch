"""Text-to-speech (the user's voice) and speech-to-text (caregivers' voices / dictation).

TTS is on by default because for many target users it IS their voice (AAC). It runs
in its own thread with its own engine: pyttsx3's runAndWait() blocks, and blocking
the GUI thread would freeze the gaze cursor mid-sentence.

STT is local (faster-whisper) and only listens while the user has turned the mic
tile on with their eyes. Never always-listening: in a hospital ward that would record
other patients. If faster-whisper isn't installed, STT reports itself unavailable and
everything else keeps working - eyes remain the guaranteed input.
"""
from __future__ import annotations

import queue
import threading
from typing import Callable


class Speaker:
    def __init__(self, enabled: bool = True) -> None:
        self.enabled = enabled
        self.q: queue.Queue[str | None] = queue.Queue()
        threading.Thread(target=self._run, name="tts", daemon=True).start()

    def say(self, text: str, interrupt: bool = False) -> None:
        if not self.enabled or not text:
            return
        if interrupt:
            # Drop queued speech: if the user selected "Pain" we must not first finish
            # reading out a long notification.
            while not self.q.empty():
                try:
                    self.q.get_nowait()
                except queue.Empty:
                    break
        self.q.put(text)

    def _run(self) -> None:
        try:
            import pyttsx3
            engine = pyttsx3.init()
            engine.setProperty("rate", 165)
        except Exception as e:
            print("[tts] unavailable:", e)
            engine = None
        while True:
            text = self.q.get()
            if text is None:
                return
            if engine is None:
                print("[tts]", text)
                continue
            try:
                engine.say(text)
                engine.runAndWait()
            except Exception as e:
                print("[tts] error:", e)


class Listener:
    """Push-to-talk-by-gaze dictation and caption mode."""

    SAMPLE_RATE = 16000

    def __init__(self, enabled: bool = True) -> None:
        self.enabled = enabled
        self.available = False
        self._model = None
        self._stop = threading.Event()
        self.active = False
        if enabled:
            threading.Thread(target=self._load, name="stt-load", daemon=True).start()

    def _load(self) -> None:
        # Only check that the packages import. The ~150 MB model is fetched on first
        # use (_model_ready), not at startup: STT is optional and most users never touch
        # it, so they shouldn't pay a download and 300 MB of RAM for it (found on the
        # first Windows run).
        try:
            import sounddevice  # noqa: F401
            import faster_whisper  # noqa: F401
            self.available = True
        except Exception as e:
            print("[stt] unavailable (pip install faster-whisper sounddevice):", e)

    def _model_ready(self) -> bool:
        if self._model is None:
            try:
                from faster_whisper import WhisperModel
                # "base" int8 runs ~realtime on a laptop CPU and handles Singapore-accented
                # English acceptably; "small" is better but ~3x slower.
                self._model = WhisperModel("base", device="cpu", compute_type="int8")
            except Exception as e:
                print("[stt] model failed to load:", e)
                self.available = False
                return False
        return True

    def _record(self, seconds: float):
        import numpy as np
        import sounddevice as sd
        frames = []
        block = int(self.SAMPLE_RATE * 0.25)
        with sd.InputStream(samplerate=self.SAMPLE_RATE, channels=1, dtype="float32") as stream:
            for _ in range(int(seconds / 0.25)):
                if self._stop.is_set():
                    break
                data, _ = stream.read(block)
                frames.append(data[:, 0].copy())
        return np.concatenate(frames) if frames else np.zeros(0, dtype="float32")

    def _transcribe(self, audio) -> str:
        if audio.size < self.SAMPLE_RATE // 2:
            return ""
        segs, _ = self._model.transcribe(audio, language="en", vad_filter=True)
        return " ".join(s.text.strip() for s in segs).strip()

    def dictate(self, on_text: Callable[[str], None], seconds: float = 7.0) -> bool:
        if not self.available or self.active:
            return False
        self._stop.clear()
        self.active = True

        def run():
            try:
                if not self._model_ready():
                    on_text("")
                    return
                on_text(self._transcribe(self._record(seconds)))
            finally:
                self.active = False
        threading.Thread(target=run, daemon=True).start()
        return True

    def captions(self, on_text: Callable[[str], None]) -> bool:
        """Continuously caption what people around the user say, in 5 s chunks, until stop()."""
        if not self.available or self.active:
            return False
        self._stop.clear()
        self.active = True

        def run():
            try:
                if not self._model_ready():
                    return
                while not self._stop.is_set():
                    txt = self._transcribe(self._record(5.0))
                    if txt:
                        on_text(txt)
            finally:
                self.active = False
        threading.Thread(target=run, daemon=True).start()
        return True

    def stop(self) -> None:
        self._stop.set()
