import React, { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, RefreshCw, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { compressImageFile, validateUploadFile } from '../../utils/helpers';

/**
 * Passport-photo input:
 *  - "Take Photo": opens the phone camera directly (capture attribute) – on desktop it opens a webcam preview
 *  - "Choose from device": gallery / file picker
 * Calls onChange(File | null). The file is down-scaled before upload.
 */
export function PhotoCapture({ file, onChange, error }) {
  const [previewUrl, setPreviewUrl] = useState('');
  const [camOpen, setCamOpen] = useState(false);
  const [camError, setCamError] = useState('');
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const stopStream = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  useEffect(() => stopStream, []);

  const accept = async (picked) => {
    if (!picked) return;
    const problem = validateUploadFile(picked);
    if (problem) {
      toast.error(problem);
      return;
    }
    if (!String(picked.type).startsWith('image/')) {
      toast.error('Please select an image (JPG / PNG / WEBP) for the photo.');
      return;
    }
    onChange(await compressImageFile(picked, 1200, 0.85));
  };

  const isTouchDevice = typeof window !== 'undefined' && (navigator.maxTouchPoints > 0 || /Android|iPhone|iPad/i.test(navigator.userAgent));

  const openCamera = async () => {
    // Phones: the native camera app via <input capture>. Desktop: live webcam preview.
    if (isTouchDevice || !navigator.mediaDevices?.getUserMedia) {
      cameraInputRef.current?.click();
      return;
    }
    setCamError('');
    setCamOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 } }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
    } catch {
      setCamError('Camera access was blocked or no camera was found. Please choose a photo from your device instead.');
    }
  };

  const closeCamera = () => {
    stopStream();
    setCamOpen(false);
  };

  const snap = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    canvas.toBlob(
      async (blob) => {
        if (!blob) return;
        closeCamera();
        await accept(new File([blob], `photo-${Date.now()}.jpg`, { type: 'image/jpeg' }));
      },
      'image/jpeg',
      0.9
    );
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-4">
        <div
          className={`flex h-28 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-dashed bg-slate-50 ${
            error ? 'border-rose-400' : file ? 'border-emerald-400' : 'border-slate-300'
          }`}
        >
          {previewUrl ? (
            <img src={previewUrl} alt="Your photo preview" className="h-full w-full object-cover" />
          ) : (
            <Camera className="h-8 w-8 text-slate-300" aria-hidden="true" />
          )}
        </div>
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={openCamera}
              className="inline-flex items-center gap-1.5 rounded-lg bg-navy-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-navy-800"
            >
              <Camera className="h-4 w-4" /> {file ? 'Retake Photo' : 'Take Photo'}
            </button>
            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ImagePlus className="h-4 w-4" /> Choose from device
            </button>
            {file && (
              <button
                type="button"
                onClick={() => onChange(null)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-500 hover:bg-slate-100"
              >
                <X className="h-3.5 w-3.5" /> Remove
              </button>
            )}
          </div>
          <p className="text-[11px] text-slate-500">
            Clear, front-facing passport-size photo. JPG / PNG / WEBP, up to 5 MB. {file && <span className="font-medium text-emerald-700">Photo ready ✓</span>}
          </p>
        </div>
      </div>

      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="user"
        className="hidden"
        onChange={(e) => {
          accept(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/*"
        className="hidden"
        onChange={(e) => {
          accept(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {camOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4" role="dialog" aria-modal="true" aria-label="Take photo">
          <div className="w-full max-w-md rounded-2xl bg-white p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-navy-900">Take your photo</h3>
              <button type="button" onClick={closeCamera} aria-label="Close camera" className="rounded p-1 text-slate-500 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            {camError ? (
              <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">{camError}</p>
            ) : (
              <video ref={videoRef} playsInline muted className="aspect-[4/3] w-full rounded-xl bg-slate-900 object-cover" />
            )}
            <div className="mt-3 flex justify-end gap-2">
              <button type="button" onClick={closeCamera} className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700">
                Cancel
              </button>
              {!camError ? (
                <button type="button" onClick={snap} className="inline-flex items-center gap-1.5 rounded-lg bg-accent-500 px-4 py-2 text-xs font-semibold text-white hover:bg-accent-600">
                  <RefreshCw className="h-3.5 w-3.5" /> Capture
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    closeCamera();
                    galleryInputRef.current?.click();
                  }}
                  className="rounded-lg bg-navy-700 px-4 py-2 text-xs font-semibold text-white"
                >
                  Choose from device
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
