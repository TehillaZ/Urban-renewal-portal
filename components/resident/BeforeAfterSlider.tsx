"use client";

import type { KeyboardEvent, PointerEvent } from "react";
import { useRef, useState } from "react";

type BeforeAfterSliderProps = {
  beforeImageUrl: string;
  afterImageUrl: string;
  beforeLabel?: string;
  afterLabel?: string;
  /** What is compared, for screen readers (the images themselves are CSS backgrounds). */
  description?: string;
};

export function BeforeAfterSlider({
  beforeImageUrl,
  afterImageUrl,
  beforeLabel = "לפני",
  afterLabel = "אחרי",
  description,
}: BeforeAfterSliderProps) {
  const sliderRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(50);

  function updatePosition(clientX: number) {
    const slider = sliderRef.current;

    if (!slider) {
      return;
    }

    // Measured from the right edge: in RTL the "before" layer is anchored to the right.
    const rect = slider.getBoundingClientRect();
    const nextPosition = ((rect.right - clientX) / rect.width) * 100;
    setPosition(Math.min(92, Math.max(8, nextPosition)));
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (event.buttons !== 1 && event.pointerType === "mouse") {
      return;
    }

    updatePosition(event.clientX);
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    updatePosition(event.clientX);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setPosition((currentPosition) => Math.min(92, currentPosition + 4));
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      setPosition((currentPosition) => Math.max(8, currentPosition - 4));
    }
  }

  return (
    <div
      ref={sliderRef}
      className="before-after-slider"
      role="slider"
      aria-label={description ? `השוואת לפני ואחרי: ${description}` : "השוואת לפני ואחרי"}
      aria-valuetext={`${Math.round(position)}% מתמונת ה${beforeLabel} מוצגים`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(position)}
      tabIndex={0}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onKeyDown={handleKeyDown}
    >
      <div className="before-after-layer" style={{ backgroundImage: `url(${afterImageUrl})` }} />
      <div className="before-after-before" style={{ width: `${position}%` }}>
        <div className="before-after-layer" style={{ width: `${10000 / position}%`, backgroundImage: `url(${beforeImageUrl})` }} />
      </div>
      <span className="before-after-label before">{beforeLabel}</span>
      <span className="before-after-label after">{afterLabel}</span>
      <span className="before-after-handle" style={{ right: `${position}%` }} />
    </div>
  );
}
