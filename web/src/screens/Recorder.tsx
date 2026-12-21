import { useEffect, useRef, useState } from 'react';
import { api } from '../api.ts';

type Answer = { mediaKey: string; durationMs: number; transcript?: string; snapshotKey?: string };

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
};

export function Recorder({
  seconds,
  onReady,
}: {
  seconds: number;
  onReady: (answer: Answer | null) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const transcriptRef = useRef('');
  const startedAtRef = useRef(0);
  const stopTimerRef = useRef<number | null>(null);
  const stoppingRef = useRef(false);

  const [state, setState] = useState<'idle' | 'recording' | 'uploading' | 'done' | 'denied'>('idle');
  const [elapsed, setElapsed] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [snapshotKey, setSnapshotKey] = useState<string | null>(null);

  useEffect(() => {
    if (state !== 'recording') return;
    const id = window.setInterval(() => setElapsed(Math.round((Date.now() - startedAtRef.current) / 1000)), 250);
    return () => window.clearInterval(id);
  }, [state]);

  useEffect(() => () => {
    if (stopTimerRef.current) window.clearTimeout(stopTimerRef.current);
    streamRef.current?.getTracks().forEach(t => t.stop());
  }, []);

  async function start() {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      // Safari cannot record webm; fall through to mp4 rather than failing the answer
      const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
      const mime = candidates.find(type => MediaRecorder.isTypeSupported(type)) ?? '';
      const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      stoppingRef.current = false;
      chunksRef.current = [];
      transcriptRef.current = '';
      recorder.ondataavailable = event => { if (event.data.size > 0) chunksRef.current.push(event.data); };
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: mime });
        setAudioUrl(URL.createObjectURL(blob));
        setState('uploading');
        try {
          const { key } = await api.upload(blob, mime.includes('mp4') ? 'm4a' : 'webm');
          const answer: Answer = {
            mediaKey: key,
            durationMs: Math.max(1000, Date.now() - startedAtRef.current),
            ...(transcriptRef.current ? { transcript: transcriptRef.current } : {}),
            ...(snapshotKey ? { snapshotKey } : {}),
          };
          onReady(answer);
          setState('done');
        } catch {
          setError('Could not save the recording. Try again.');
          setState('idle');
        }
      };
      recorderRef.current = recorder;
      recorder.start();
      startedAtRef.current = Date.now();
      setElapsed(0);
      setState('recording');
      // the item has a time budget; stop on our own when it runs out
      stopTimerRef.current = window.setTimeout(() => {
        stopTimerRef.current = null;
        stop();
      }, seconds * 1000);

      const SR = (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike });
      const Ctor = SR.SpeechRecognition ?? SR.webkitSpeechRecognition;
      if (Ctor) {
        try {
          const recognition = new Ctor();
          recognition.lang = 'en-US';
          recognition.continuous = true;
          recognition.interimResults = false;
          recognition.onresult = event => {
            for (let i = event.resultIndex; i < event.results.length; i += 1) {
              const alt = event.results[i][0];
              if (alt?.transcript) transcriptRef.current += ` ${alt.transcript}`;
            }
          };
          recognition.start();
          recognitionRef.current = recognition;
        } catch {
          recognitionRef.current = null;
        }
      }
    } catch {
      setState('denied');
      setError('The microphone and camera are blocked. Allow them in the browser, then try again.');
    }
  }

  async function takeSnapshot() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext('2d');
    if (!context) return;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!blob) return;
    try {
      const { key } = await api.upload(blob, 'png');
      setSnapshotKey(key);
    } catch {
      setError('Could not save the photo.');
    }
  }

  function stop() {
    if (stoppingRef.current) return;
    stoppingRef.current = true;
    if (stopTimerRef.current) {
      window.clearTimeout(stopTimerRef.current);
      stopTimerRef.current = null;
    }
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
  }

  function reset() {
    onReady(null);
    setAudioUrl(null);
    setSnapshotKey(null);
    setElapsed(0);
    setState('idle');
  }

  return (
    <div className="recorder">
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <video ref={videoRef} className="cam" muted playsInline aria-label="Camera preview" />
        <div style={{ flex: 1 }}>
          <div className="row" style={{ gap: 10 }}>
            {state === 'idle' && <button className="btn" type="button" onClick={start}>Record answer</button>}
            {state === 'denied' && <button className="btn" type="button" onClick={start}>Try again</button>}
            {state === 'recording' && (
              <button className="btn" type="button" onClick={stop} style={{ fontVariantNumeric: 'tabular-nums' }}>
                <span className="dot" aria-hidden="true" />
                <span style={{ minWidth: '8.5ch', textAlign: 'left' }}>Stop {elapsed}s / {seconds}s</span>
              </button>
            )}
            {state === 'uploading' && <span className="muted small">Saving your answer...</span>}
            {(state === 'idle' || state === 'recording') && (
              <button className="btn secondary" type="button" onClick={takeSnapshot}>
                {snapshotKey ? 'Photo taken' : 'Take a photo'}
              </button>
            )}
            {state === 'done' && <button className="btn secondary" type="button" onClick={reset}>Record again</button>}
          </div>
          <p className="tiny muted" style={{ marginTop: 10 }}>
            The camera preview is visible while you record. Only your spoken answer is saved with the result,
            and you can listen to it again; nobody else sees it.
          </p>
          {error && <p className="error" role="alert">{error}</p>}
        </div>
      </div>
      {audioUrl && <audio controls src={audioUrl} style={{ width: '100%' }} />}
    </div>
  );
}