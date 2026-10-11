"use client";

import { AnimatePresence } from "framer-motion";
import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import { RoomInfoPanel } from "@/components/resident/RoomInfoPanel";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { buildWallPieces, roomFacts } from "@/lib/apartment/plan";
import type { ApartmentModel } from "@/lib/mock/data";

const viewerSkeleton = (
  <div className="apartment-viewer viewer-skeleton">
    <div>
      <div className="viewer-skeleton-box" />
      <div className="viewer-spinner" />
    </div>
  </div>
);

// Three.js is heavy and browser-only — load it lazily on the client.
const ApartmentViewer = dynamic(() => import("@/components/resident/ApartmentViewer").then((mod) => mod.ApartmentViewer), {
  ssr: false,
  loading: () => viewerSkeleton,
});

const ApartmentTour = dynamic(() => import("@/components/resident/ApartmentTour").then((mod) => mod.ApartmentTour), { ssr: false });

type ApartmentExplorerProps = {
  apartment: ApartmentModel;
  /** Tour state from useApartmentTour(). */
  isTourOpen: boolean;
  onOpenTour: () => void;
  onCloseTour: () => void;
  summary: string;
  tourTitle?: string;
  tourEyebrow?: string;
  /** Extra content under the room list (e.g. the before/after comparison on the resident's own apartment). */
  sideFooter?: ReactNode;
};

/**
 * The apartment experience shared by "your future apartment" and a completed project's representative apartment:
 * stylized 3D plan + room list + room details, and the full-screen 3D tour. Selection carries between them.
 */
export function ApartmentExplorer({ apartment, isTourOpen, onOpenTour, onCloseTour, summary, tourTitle, tourEyebrow, sideFooter }: ApartmentExplorerProps) {
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const pieces = useMemo(() => buildWallPieces(apartment.rooms, apartment.openings), [apartment]);
  const selectedRoom = apartment.rooms.find((room) => room.id === selectedRoomId) ?? null;

  return (
    <>
      <div className="apartment-layout">
        <Card>
          <div style={{ padding: 16 }}>
            {isTourOpen ? (
              // The tour has its own canvas; don't keep two WebGL scenes running.
              viewerSkeleton
            ) : (
              <ApartmentViewer
                modelUrl={apartment.model3dUrl}
                fallbackImageUrl={apartment.renderFallbackUrl}
                rooms={apartment.rooms}
                openings={apartment.openings}
                style={apartment.style}
                selectedRoomId={selectedRoomId}
                onSelectRoom={setSelectedRoomId}
              />
            )}
          </div>
        </Card>

        <Card>
          <div style={{ display: "grid", gap: 14, padding: 24 }}>
            <h2 style={{ margin: 0 }}>פירוט חדרים</h2>
            <ul className="room-list">
              {apartment.rooms.map((room) => (
                <li key={room.id}>
                  <button
                    type="button"
                    className={selectedRoomId === room.id ? "active" : ""}
                    aria-pressed={selectedRoomId === room.id}
                    onClick={() => setSelectedRoomId(selectedRoomId === room.id ? null : room.id)}
                  >
                    <span>{room.name}</span>
                    <strong>{room.size} מ״ר</strong>
                  </button>
                </li>
              ))}
            </ul>

            {selectedRoom ? (
              <RoomInfoPanel room={selectedRoom} facts={roomFacts(selectedRoom, apartment.rooms, pieces)} className="inline">
                <Button type="button" variant="secondary" onClick={onOpenTour}>
                  צפייה ב{selectedRoom.name} בתלת-ממד ←
                </Button>
              </RoomInfoPanel>
            ) : null}

            {sideFooter}
          </div>
        </Card>
      </div>

      <AnimatePresence>
        {isTourOpen ? (
          <ApartmentTour
            key="tour"
            rooms={apartment.rooms}
            openings={apartment.openings}
            style={apartment.style}
            modelUrl={apartment.model3dUrl}
            fallbackImageUrl={apartment.renderFallbackUrl}
            summary={summary}
            title={tourTitle}
            eyebrow={tourEyebrow}
            selectedRoomId={selectedRoomId}
            onSelectRoom={setSelectedRoomId}
            onClose={onCloseTour}
          />
        ) : null}
      </AnimatePresence>
    </>
  );
}
