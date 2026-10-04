"use client";

import type { PointerEvent } from "react";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";

export type SignatureCanvasHandle = {
  clear: () => void;
  toDataUrl: () => string | null;
};

type SignatureCanvasProps = {
  onChange: (hasSignature: boolean) => void;
};

const STROKE_COLOR = "#c9a962";

export const SignatureCanvas = forwardRef<SignatureCanvasHandle, SignatureCanvasProps>(function SignatureCanvas({ onChange }, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const [hasSignature, setHasSignature] = useState(false);

  const setupCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");

    if (!canvas || !context) {
      return;
    }

    // Match the backing store to the CSS size so strokes stay crisp on retina screens.
    const ratio = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.round(rect.width * ratio);
    canvas.height = Math.round(rect.height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.lineWidth = 2.4;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = STROKE_COLOR;
    context.fillStyle = STROKE_COLOR;
  }, []);

  const clear = useCallback(() => {
    setupCanvas();
    setHasSignature(false);
    onChange(false);
  }, [onChange, setupCanvas]);

  useEffect(() => {
    setupCanvas();
    let lastWidth = canvasRef.current?.getBoundingClientRect().width;

    function handleResize() {
      const canvas = canvasRef.current;

      if (!canvas) {
        return;
      }

      // Mobile browsers fire resize when the URL bar shows/hides (height only) — keep the canvas as is.
      const width = canvas.getBoundingClientRect().width;
      if (width === lastWidth) {
        return;
      }
      lastWidth = width;

      // Resizing wipes the bitmap, so copy the signature out and paint it back.
      const ratio = window.devicePixelRatio || 1;
      const snapshot = document.createElement("canvas");
      snapshot.width = canvas.width;
      snapshot.height = canvas.height;
      snapshot.getContext("2d")?.drawImage(canvas, 0, 0);
      setupCanvas();
      canvas.getContext("2d")?.drawImage(snapshot, 0, 0, snapshot.width / ratio, snapshot.height / ratio);
    }

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [setupCanvas]);

  useImperativeHandle(
    ref,
    () => ({
      clear,
      toDataUrl: () => (hasSignature ? (canvasRef.current?.toDataURL("image/png") ?? null) : null),
    }),
    [clear, hasSignature],
  );

  function pointFromEvent(event: PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function handlePointerDown(event: PointerEvent<HTMLCanvasElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = pointFromEvent(event);
    lastPointRef.current = point;

    const context = event.currentTarget.getContext("2d");
    context?.beginPath();
    context?.arc(point.x, point.y, 1.2, 0, Math.PI * 2);
    context?.fill();
  }

  function handlePointerMove(event: PointerEvent<HTMLCanvasElement>) {
    const last = lastPointRef.current;
    const context = event.currentTarget.getContext("2d");

    if (!last || !context) {
      return;
    }

    const point = pointFromEvent(event);
    context.beginPath();
    context.moveTo(last.x, last.y);
    context.lineTo(point.x, point.y);
    context.stroke();
    lastPointRef.current = point;

    if (!hasSignature) {
      setHasSignature(true);
      onChange(true);
    }
  }

  function handlePointerUp() {
    lastPointRef.current = null;
  }

  return (
    <div className={`signature-pad ${hasSignature ? "has-signature" : ""}`}>
      <canvas
        ref={canvasRef}
        aria-label="אזור חתימה — צייר/י את חתימתך עם העכבר או האצבע"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      />
      {hasSignature ? null : <span className="signature-placeholder">צייר/י כאן את החתימה</span>}
    </div>
  );
});
