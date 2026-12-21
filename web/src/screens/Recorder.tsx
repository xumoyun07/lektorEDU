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
      const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : 'audio/webm';
      const recorder = new MediaRecorder(stream, { mimeType: mime });
      chunksRef.current = [];
      transcriptRef.current = '';
      recorder.ondataavailable = event => { if (event.data.size > 0) chunksRef.current.push(event.data); };
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: mime });
        setAudioUrl(URL.createObjectURL(blob));
        setState('uploading');
        try {
          const { key } = await api.upload(blob, 'webm');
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
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    recorderRef.current?.stop();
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
            {state === 'recording' && (
              <button className="btn" type="button" onClick={stop}>
                <span className="dot" aria-hidden="true" /> Stop ({elapsed}s / {seconds}s)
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
            The camera stays on while you record, and the run is saved with your result. You can review it,
            and nobody else sees it.
          </p>
          {error && <p className="error" role="alert">{error}</p>}
        </div>
      </div>
      {audioUrl && <audio controls src={audioUrl} style={{ width: '100%' }} />}
    </div>
  );
}