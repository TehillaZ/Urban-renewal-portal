"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ApartmentViewer } from "@/components/resident/ApartmentViewer";
import { FloorPlan } from "@/components/resident/FloorPlan";
import { RoomInfoPanel } from "@/components/resident/RoomInfoPanel";
import { buildWallPieces, roomFacts } from "@/lib/apartment/plan";
import type { ApartmentStyle } from "@/lib/apartment/styles";
import type { ApartmentOpening, ApartmentRoom } from "@/lib/mock/data";

type ApartmentTourProps = {
  rooms: ApartmentRoom[];
  openings: ApartmentOpening[];
  style?: ApartmentStyle;
  modelUrl: string | null;
  fallbackImageUrl: string;
  summary: string;
  /** Header text; defaults describe the resident's own future apartment. */
  title?: string;
  eyebrow?: string;
  selectedRoomId: string | null;
  onSelectRoom: (id: string | null) => void;
  onClose: () => void;
};

// Full-screen "walk into your apartment" view. Shares selection with the plan page.
export function ApartmentTour({
  rooms,
  openings,
  style,
  modelUrl,
  fallbackImageUrl,
  summary,
  title = "הדירה העתידית שלך",
  eyebrow = "סיור בדירה",
  selectedRoomId,
  onSelectRoom,
  onClose,
}: ApartmentTourProps) {
  const pieces = useMemo(() => buildWallPieces(rooms, openings), [rooms, openings]);
  const startRoomId = selectedRoomId ?? rooms.find((room) => room.type === "living")?.id ?? null;
  const [focus, setFocus] = useState({ roomId: startRoomId, nonce: 0 });
  const [showHint, setShowHint] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const selectedRoom = rooms.find((room) => room.id === selectedRoomId) ?? null;
  const roomBarRef = useRef<HTMLElement>(null);

  // Keep the active chip visible in the horizontally scrolling room bar (mobile).
  useEffect(() => {
    roomBarRef.current?.querySelector(".tour-room.active")?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [selectedRoomId]);

  const goToRoom = useCallback(
    (roomId: string | null) => {
      onSelectRoom(roomId);
      setFocus((current) => ({ roomId, nonce: current.nonce + 1 }));
    },
    [onSelectRoom],
  );

  // The tour opens on the selected room, or welcomes the resident in the living room.
  useEffect(() => {
    if (!selectedRoomId && startRoomId) {
      onSelectRoom(startRoomId);
    }
    // Only on entry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    closeButtonRef.current?.focus();
    document.body.style.overflow = "hidden";
    const timeout = window.setTimeout(() => setShowHint(false), 5000);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", handleKeyDown);
      window.clearTimeout(timeout);
    };
  }, [onClose]);

  // Portal to <body>: the page wrapper is transformed (page transition), which would re-anchor position: fixed.
  return createPortal(
    <motion.div
      className="tour-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tour-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
    >
      <motion.div className="tour-stage" initial={{ scale: 1.04 }} animate={{ scale: 1 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>
        <ApartmentViewer
          mode="tour"
          modelUrl={modelUrl}
          fallbackImageUrl={fallbackImageUrl}
          rooms={rooms}
          openings={openings}
          style={style}
          selectedRoomId={selectedRoomId}
          onSelectRoom={goToRoom}
          focus={focus}
        />
      </motion.div>

      <header className="tour-header">
        <div>
          <p className="tour-eyebrow">{eyebrow}</p>
          <h2 id="tour-title" className="tour-title">
            {title}
          </h2>
          <p className="tour-summary">{summary}</p>
        </div>
        <button ref={closeButtonRef} type="button" className="tour-back" onClick={onClose}>
          → חזרה לתוכנית
        </button>
      </header>

      <AnimatePresence mode="wait">
        {selectedRoom ? (
          <motion.aside
            key={selectedRoom.id}
            className={`tour-info ${sheetOpen ? "open" : ""}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            {/* On mobile the panel is a bottom sheet; the handle expands the details. */}
            <button type="button" className="tour-sheet-handle" aria-expanded={sheetOpen} onClick={() => setSheetOpen(!sheetOpen)}>
              <span aria-hidden="true" />
              {sheetOpen ? "הסתר פרטים" : "פרטי החדר"}
            </button>
            <RoomInfoPanel room={selectedRoom} facts={roomFacts(selectedRoom, rooms, pieces)} />
          </motion.aside>
        ) : null}
      </AnimatePresence>

      <div className="tour-minimap" aria-label="מפת הדירה">
        <FloorPlan rooms={rooms} openings={openings} selectedRoomId={selectedRoomId} onSelectRoom={goToRoom} theme="dark" />
      </div>

      <div className="tour-bottom">
        <AnimatePresence>
          {showHint ? (
            <motion.p className="tour-hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              גררו לסיבוב · צבטו או גללו לזום · בחרו חדר למטה
            </motion.p>
          ) : null}
        </AnimatePresence>
        <nav ref={roomBarRef} className="tour-rooms" aria-label="ניווט בין חדרים">
          <button type="button" className={`tour-room ${selectedRoomId === null ? "active" : ""}`} onClick={() => goToRoom(null)}>
            ⌂ כל הדירה
          </button>
          {rooms.map((room) => (
            <button
              key={room.id}
              type="button"
              className={`tour-room ${room.id === selectedRoomId ? "active" : ""}`}
              aria-pressed={room.id === selectedRoomId}
              onClick={() => goToRoom(room.id)}
            >
              {room.name}
            </button>
          ))}
        </nav>
        <button
          type="button"
          className="tour-reset"
          onClick={() => setFocus((current) => ({ roomId: selectedRoomId, nonce: current.nonce + 1 }))}
          aria-label="איפוס מבט"
          title="איפוס מבט"
        >
          ⟲
        </button>
      </div>
    </motion.div>,
    document.body,
  );
}
