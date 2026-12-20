'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ClipboardCopy, ImageUp, Loader2, PlusCircle, ScanLine, Trash2 } from 'lucide-react';
import { useApp } from './AppProvider';
import { Btn, Card, PageHeader, inputCls } from './ui';

const MAX_BYTES = 10 * 1024 * 1024;

export default function PrescriptionScanner() {
  const { navigate, toast } = useApp();
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const mounted = useRef(true);
  const inputRef = useRef(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const onPick = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setError('');
    setDone(false);
    setText('');
    if (!f.type.startsWith('image/')) {
      setError('Please choose an image file (JPG, PNG, WEBP or similar).');
      setFile(null);
      setPreviewUrl('');
      return;
    }
    if (f.size > MAX_BYTES) {
      setError('This image is larger than 10 MB. Please choose a smaller image.');
      setFile(null);
      setPreviewUrl('');
      return;
    }
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
  };

  const extract = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    setProgress(0);
    setStage('Loading the text reader…');
    let worker = null;
    try {
      const mod = await import('tesseract.js');
      const createWorker = mod.createWorker || mod.default?.createWorker;
      worker = await createWorker('eng', 1, {
        logger: (m) => {
          if (!mounted.current) return;
          if (m.status === 'recognizing text') {
            setStage('Reading the text…');
            setProgress(Math.round((m.progress || 0) * 100));
          } else if (m.status) {
            setStage('Preparing… (the first scan downloads language data and needs internet)');
          }
        },
      });
      const result = await worker.recognize(file);
      if (!mounted.current) return;
      const found = (result?.data?.text || '').trim();
      setText(found);
      setDone(true);
      if (!found) {
        setError('No readable text was found. Try a sharper, well-lit, straight photo.');
      } else {
        toast('Text extracted. Please check it carefully against the original prescription.', 'info');
      }
    } catch {
      if (mounted.current) {
        setError(
          'The text could not be read. Check your internet connection (needed the first time) and try again with a clear image.'
        );
      }
    } finally {
      try {
        if (worker) await worker.terminate();
      } catch {
        /* ignore */
      }
      if (mounted.current) {
        setBusy(false);
        setStage('');
      }
    }
  };

  const copyText = async () => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      toast('Text copied.');
    } catch {
      const area = document.getElementById('ocr-text');
      if (area) {
        area.focus();
        area.select();
        try {
          document.execCommand('copy');
          toast('Text copied.');
          return;
        } catch {
          /* fall through */
        }
      }
      toast('Copy is not available in this browser. Select the text and copy it manually.', 'error');
    }
  };

  const reset = () => {
    setFile(null);
    setPreviewUrl('');
    setText('');
    setDone(false);
    setError('');
    setProgress(0);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="space-y-6">
      <PageHeader icon={ScanLine} title="Prescription scanner" subtitle="Read the text from a photo of a prescription." />

      <div role="note" className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-bold">Always check the result yourself</p>
          <p>
            Scanning can make mistakes, especially with handwriting. MindCare AI does not interpret
            prescriptions and never creates medicine schedules from scanned text. Check every medicine
            name, strength, dosage and instruction against the original prescription, or ask your
            doctor or pharmacist, before you add anything manually.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900">1. Choose an image</h2>
          <div>
            <label htmlFor="rx-file" className="mb-1.5 block font-semibold text-slate-700">
              Prescription image
            </label>
            <input
              ref={inputRef}
              id="rx-file"
              type="file"
              accept="image/*"
              onChange={onPick}
              disabled={busy}
              className="block w-full rounded-xl border border-slate-300 bg-white p-3 text-base file:mr-4 file:rounded-lg file:border-0 file:bg-sky-100 file:px-4 file:py-2 file:font-semibold file:text-sky-800"
            />
          </div>

          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previewUrl} alt="Preview of the uploaded prescription" className="max-h-96 w-full rounded-xl border border-slate-200 object-contain" />
          ) : (
            <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 text-slate-500">
              <ImageUp className="h-8 w-8" aria-hidden="true" />
              <p>The image preview will appear here.</p>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <Btn onClick={extract} disabled={!file || busy}>
              {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <ScanLine className="h-5 w-5" aria-hidden="true" />}
              {busy ? 'Reading…' : 'Extract text'}
            </Btn>
            <Btn variant="secondary" onClick={reset} disabled={busy || (!file && !text)}>
              <Trash2 className="h-5 w-5" aria-hidden="true" /> Start over
            </Btn>
          </div>

          {busy && (
            <div aria-live="polite">
              <p className="text-sm text-slate-600">{stage}</p>
              <div className="mt-1 h-3 overflow-hidden rounded-full bg-sky-100" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
                <div className="h-full rounded-full bg-sky-600 transition-all" style={{ width: `${progress}%` }} />
              </div>
              <p className="mt-1 text-sm font-semibold text-slate-700">{progress}%</p>
            </div>
          )}
          {error && (
            <p role="alert" className="rounded-xl bg-rose-50 p-3 font-medium text-rose-800">
              {error}
            </p>
          )}
        </Card>

        <Card className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900">2. Review the extracted text</h2>
          <div>
            <label htmlFor="ocr-text" className="mb-1.5 block font-semibold text-slate-700">
              Extracted text (you can edit it)
            </label>
            <textarea
              id="ocr-text"
              rows={14}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={done ? 'No text found.' : 'The text from your image will appear here after you tap “Extract text”.'}
              className={inputCls(false)}
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <Btn variant="secondary" onClick={copyText} disabled={!text}>
              <ClipboardCopy className="h-5 w-5" aria-hidden="true" /> Copy text
            </Btn>
            <Btn variant="soft" onClick={() => navigate('add')}>
              <PlusCircle className="h-5 w-5" aria-hidden="true" /> Add a medicine manually
            </Btn>
          </div>
          <p className="text-sm text-slate-600">
            Tip: keep this text on screen, check it against your prescription, then enter each
            medicine yourself in the Add Medicine form.
          </p>
        </Card>
      </div>
    </div>
  );
}
