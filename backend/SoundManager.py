import os
import threading
import numpy as np
import sounddevice as sd
import ffmpeg


class SoundManager:
    def __init__(self, dirname: str, crossfade_time: float = 2.0, samplerate=44100, channels=2, blocksize=1024):
        self.dirname = dirname
        self.crossfade_time = crossfade_time
        self._samplerate = samplerate
        self._channels = channels
        self._blocksize = blocksize

        # playback state
        self._lock = threading.Lock()
        self._current = None
        self._cur_idx = 0
        self._next = None
        self._next_idx = 0

        # crossfade state
        self._is_crossfading = False
        self._crossfade_frames = 0
        self._crossfade_pos = 0

        # track titles
        self._current_title = None
        self._next_title = None

        # fade-out stop state
        self._fade_out = False
        self._fade_out_frames = 0
        self._fade_out_pos = 0

        # start audio output stream
        self._stream = sd.OutputStream(
            samplerate=self._samplerate,
            channels=self._channels,
            callback=self._callback,
            blocksize=self._blocksize,
        )
        self._stream.start()

    # ------------------------
    # Public methods
    # ------------------------
    def mp3_list(self):
        return [x for x in os.listdir(self.dirname) if x.lower().endswith(".mp3")]
    
    def set_crossfade_time(self, crossfade_time : float):
        self.crossfade_time = crossfade_time

    def play(self, filename: str):
        """Play a track. Crossfade into it if something is already playing."""
        filepath = os.path.join(self.dirname, filename)
        if not os.path.exists(filepath):
            raise FileNotFoundError(filepath)

        def _decode_and_queue():
            new_track = self._decode_mp3(filepath)
            with self._lock:
                if self._current is None:
                    self._current = new_track
                    self._cur_idx = 0
                    self._current_title = filename
                    self._is_crossfading = False
                    self._crossfade_pos = 0
                    self._crossfade_frames = 0
                    self._next = None
                    self._next_idx = 0
                    self._next_title = None
                    self._fade_out = False
                else:
                    self._next = new_track
                    self._next_idx = 0
                    self._next_title = filename
                    self._crossfade_frames = max(0, int(self.crossfade_time * self._samplerate))
                    if self._crossfade_frames == 0:
                        self._current = self._next
                        self._cur_idx = 0
                        self._current_title = self._next_title
                        self._next = None
                        self._next_idx = 0
                        self._next_title = None
                        self._is_crossfading = False
                    else:
                        self._is_crossfading = True
                        self._crossfade_pos = 0

        threading.Thread(target=_decode_and_queue, daemon=True).start()

    def stop(self):
        """Fade out and stop playback using global crossfade_time."""
        with self._lock:
            if self._current is not None:
                self._fade_out = True
                self._fade_out_frames = max(1, int(self.crossfade_time * self._samplerate))
                self._fade_out_pos = 0
                # also cancel any next track
                self._next = None
                self._next_idx = 0
                self._next_title = None
                self._is_crossfading = False

    def get_current_title(self):
        with self._lock:
            return self._current_title

    # ------------------------
    # Private methods
    # ------------------------
    def _decode_mp3(self, filepath: str) -> np.ndarray:
        proc = (
            ffmpeg
            .input(filepath)
            .output("pipe:", format="f32le", acodec="pcm_f32le",
                    ac=self._channels, ar=self._samplerate)
            .run_async(pipe_stdout=True, pipe_stderr=True)
        )
        raw = proc.stdout.read()
        proc.wait()
        audio = np.frombuffer(raw, dtype=np.float32)
        if audio.size == 0:
            return np.zeros((0, self._channels), dtype=np.float32)
        audio = audio.reshape((-1, self._channels))
        return audio.copy()

    def _get_chunk(self, arr: np.ndarray, idx: int, frames: int) -> np.ndarray:
        if arr is None or arr.size == 0:
            return np.zeros((frames, self._channels), dtype=np.float32)
        rem = arr.shape[0] - idx
        if rem <= 0:
            return np.zeros((frames, self._channels), dtype=np.float32)
        if rem >= frames:
            return arr[idx: idx + frames]
        chunk = np.zeros((frames, self._channels), dtype=np.float32)
        chunk[:rem] = arr[idx: idx + rem]
        return chunk

    def _callback(self, outdata, frames, time_info, status):
        with self._lock:
            if self._current is None:
                outdata[:] = 0
                return

            cur_chunk = self._get_chunk(self._current, self._cur_idx, frames)

            # handle crossfade to next track
            if self._is_crossfading and self._next is not None:
                nxt_chunk = self._get_chunk(self._next, self._next_idx, frames)
                if self._crossfade_frames > 0:
                    pos = self._crossfade_pos
                    idxs = pos + np.arange(frames)
                    fade = np.clip(idxs / self._crossfade_frames, 0.0, 1.0)[:, None].astype(np.float32)
                else:
                    fade = np.ones((frames, 1), dtype=np.float32)
                outdata[:] = cur_chunk * (1.0 - fade) + nxt_chunk * fade
                self._cur_idx += frames
                self._next_idx += frames
                self._crossfade_pos += frames
                if self._crossfade_pos >= self._crossfade_frames:
                    self._current = self._next
                    self._cur_idx = self._next_idx
                    self._current_title = self._next_title
                    self._next = None
                    self._next_idx = 0
                    self._next_title = None
                    self._is_crossfading = False
                    self._crossfade_pos = 0
                    self._crossfade_frames = 0

            # handle fade-out stop
            elif self._fade_out:
                pos = self._fade_out_pos
                idxs = pos + np.arange(frames)
                fade = np.clip(1.0 - (idxs / self._fade_out_frames), 0.0, 1.0)[:, None].astype(np.float32)
                outdata[:] = cur_chunk * fade
                self._cur_idx += frames
                self._fade_out_pos += frames
                if self._fade_out_pos >= self._fade_out_frames:
                    # fade finished, stop completely
                    self._current = None
                    self._cur_idx = 0
                    self._current_title = None
                    self._fade_out = False
                    self._fade_out_frames = 0
                    self._fade_out_pos = 0
                    outdata[:] = 0

            else:
                outdata[:] = cur_chunk
                self._cur_idx += frames
                if self._cur_idx >= self._current.shape[0]:
                    self._current = None
                    self._cur_idx = 0
                    self._current_title = None