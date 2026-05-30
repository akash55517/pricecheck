/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState, useEffect } from 'react';
import { Camera, X, RefreshCw, AlertCircle } from 'lucide-react';

interface CameraModalProps {
  onCapture: (base64Image: string) => void;
  onClose: () => void;
}

export default function CameraModal({ onCapture, onClose }: CameraModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, [facingMode]);

  const startCamera = async () => {
    setLoading(true);
    setErrorMsg(null);
    stopCamera();

    try {
      const constraints = {
        video: {
          facingMode: facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          setLoading(false);
        };
      }
    } catch (err: any) {
      console.error("Camera access error:", err);
      // Helpful troubleshooting context for frames
      setErrorMsg(
        err.name === "NotAllowedError"
          ? "Camera permission denied. Please allow camera access in your browser settings."
          : `Could not access camera (${err.message}). Make sure no other app is using it.`
      );
      setLoading(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;

    try {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      // Set size matching stream
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Draw centered frame
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Output optimized quality JPEG
        const base64Data = canvas.toDataURL('image/jpeg', 0.85);
        stopCamera();
        onCapture(base64Data);
      }
    } catch (err) {
      console.error("Failed to capture image:", err);
    }
  };

  const toggleFacingMode = () => {
    setFacingMode(prev => (prev === 'environment' ? 'user' : 'environment'));
  };

  return (
    <div id="camera-overlay" className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
      <div id="camera-modal-container" className="relative w-full max-w-2xl bg-gray-950 rounded-2xl overflow-hidden border border-gray-800 shadow-2xl flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-800/80 bg-gray-900/60">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
            <h3 className="font-sans font-semibold text-white tracking-tight">AI Product Lens Live</h3>
          </div>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-1.5 rounded-full text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Video Area */}
        <div className="relative aspect-video w-full bg-black flex items-center justify-center overflow-hidden">
          {loading && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/80 text-gray-400 gap-3">
              <RefreshCw className="h-8 w-8 animate-spin text-[#0A84FF]" />
              <p className="text-sm font-sans font-medium">Booting scanning hardware...</p>
            </div>
          )}

          {errorMsg ? (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/90 p-6 text-center gap-4">
              <AlertCircle className="h-10 w-10 text-red-500" />
              <div className="max-w-md">
                <h4 className="font-sans font-semibold text-white mb-1 leading-snug">Connection Failed</h4>
                <p className="text-xs text-gray-400 font-sans leading-relaxed">{errorMsg}</p>
                <div className="mt-4 p-2.5 text-[11px] text-gray-500 bg-gray-900/80 rounded-lg max-w-sm mx-auto select-all">
                  If running in iframe, open application in New Tab using the top-right button.
                </div>
              </div>
              <button
                onClick={startCamera}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#0A84FF] text-white hover:bg-opacity-95 transition-all cursor-pointer"
              >
                Retry Stream Setup
              </button>
            </div>
          ) : (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover select-none"
            />
          )}

          {/* Holographic scanning overlay box and scanning laser */}
          {!loading && !errorMsg && (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              {/* Central capture grid outline */}
              <div className="relative w-4/5 h-3/4 max-w-md max-h-64 border-2 border-dashed border-[#0A84FF]/40 rounded-xl flex items-center justify-center">
                {/* Visual corners */}
                <span className="absolute -top-1.5 -left-1.5 w-5 h-5 border-t-4 border-l-4 border-[#0A84FF] rounded-tl-md" />
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 border-t-4 border-r-4 border-[#0A84FF] rounded-tr-md" />
                <span className="absolute -bottom-1.5 -left-1.5 w-5 h-5 border-b-4 border-l-4 border-[#0A84FF] rounded-bl-md" />
                <span className="absolute -bottom-1.5 -right-1.5 w-5 h-5 border-b-4 border-r-4 border-[#0A84FF] rounded-br-md" />

                {/* Laser scan horizontal line */}
                <div className="absolute w-full h-[3px] bg-gradient-to-r from-transparent via-[#0A84FF] to-transparent shadow-[0_0_12px_#0A84FF] animate-bounce top-0" />
                
                {/* Aim helper message */}
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/70 backdrop-blur-md px-3 py-1 rounded-full border border-gray-800">
                  <span className="text-[10px] text-gray-300 font-sans tracking-wide uppercase font-medium">
                    Align Product In Frame
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="p-5 border-t border-gray-900 bg-gray-900/40 flex items-center justify-between gap-4">
          <button
            onClick={toggleFacingMode}
            disabled={loading || !!errorMsg}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-gray-800 text-gray-300 hover:bg-gray-800 hover:text-white transition-all disabled:opacity-50 disabled:pointer-events-none"
          >
            <RefreshCw size={14} />
            Switch Camera
          </button>

          <button
            onClick={capturePhoto}
            disabled={loading || !!errorMsg}
            className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-[#0A84FF] text-white hover:shadow-lg hover:shadow-blue-500/10 hover:bg-opacity-95 active:scale-95 transition-all disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
          >
            <Camera size={18} />
            Instantly Analyze
          </button>
        </div>

      </div>
    </div>
  );
}
