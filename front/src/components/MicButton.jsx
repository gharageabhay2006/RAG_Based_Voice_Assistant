import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Mic, Square } from 'lucide-react';

// ============================================================================
// MIC BUTTON (Supports both Click-to-Talk and Press-and-Hold)
// ============================================================================

const HOLD_THRESHOLD_MS = 350;

export default function MicButton({ isRecording, onPress, onRelease, disabled = false }) {
  const pressStartRef = useRef(null);
  const startedInThisPressRef = useRef(false);

  useEffect(() => {
    const handleGlobalPointerUp = () => {
      if (!startedInThisPressRef.current) return;
      const elapsed = pressStartRef.current ? Date.now() - pressStartRef.current : 0;
      startedInThisPressRef.current = false;
      pressStartRef.current = null;

      // Held >= threshold: treat as hold-to-speak and stop on release.
      // Quick tap < threshold: stay recording so user can click again to stop.
      if (elapsed >= HOLD_THRESHOLD_MS) {
        onRelease?.();
      }
    };

    window.addEventListener('pointerup', handleGlobalPointerUp);
    window.addEventListener('pointercancel', handleGlobalPointerUp);
    return () => {
      window.removeEventListener('pointerup', handleGlobalPointerUp);
      window.removeEventListener('pointercancel', handleGlobalPointerUp);
    };
  }, [onRelease]);

  const handlePointerDown = (e) => {
    if (disabled) return;
    e.preventDefault();

    if (isRecording) {
      // Second click in tap-to-speak mode stops recording
      startedInThisPressRef.current = false;
      pressStartRef.current = null;
      onRelease?.();
      return;
    }

    pressStartRef.current = Date.now();
    startedInThisPressRef.current = true;
    onPress?.();
  };

  return (
    <div className="relative flex flex-col items-center">
      <motion.button
        type="button"
        onPointerDown={handlePointerDown}
        animate={isRecording ? { scale: [1, 1.08, 1] } : { scale: 1 }}
        transition={{ repeat: isRecording ? Infinity : 0, duration: 1 }}
        disabled={disabled}
        className={`w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-all select-none touch-none ${
          disabled
            ? 'bg-gray-400 cursor-not-allowed'
            : isRecording
            ? 'bg-red-500 hover:bg-red-600 ring-4 ring-red-200'
            : 'bg-blue-500 hover:bg-blue-600'
        }`}
        aria-label={
          disabled
            ? 'Microphone not available'
            : isRecording
            ? 'Recording - Click or release to stop'
            : 'Click or hold to speak'
        }
        title={isRecording ? 'Click to stop recording' : 'Click to speak (or hold & release)'}
      >
        {isRecording ? (
          <Square className="w-5 h-5 text-white fill-white" />
        ) : (
          <Mic className="w-6 h-6 text-white" />
        )}
      </motion.button>
      <span className="text-[11px] font-medium text-gray-500 mt-1 whitespace-nowrap">
        {disabled
          ? 'Unavailable'
          : isRecording
          ? 'Tap to stop'
          : 'Tap / Hold'}
      </span>
    </div>
  );
}

