"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { CameraControls, Html, useGLTF, useProgress } from "@react-three/drei";
import Image from "next/image";
import type { ReactNode, RefObject } from "react";
import { Component, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Color, type Group, type Mesh, type MeshStandardMaterial, Vector3 } from "three";
import { Button } from "@/components/ui/Button";
import { furnitureForRoom, type FurnitureItem } from "@/lib/apartment/furniture";
import { apartmentStyle, type ApartmentStyle } from "@/lib/apartment/styles";
import {
  buildWallPieces,
  overviewCamera,
  planBounds,
  roomCamera,
  roomCenter,
  toWorld,
  type CameraView,
  type PlanBounds,
  type WallPiece,
} from "@/lib/apartment/plan";
import type { ApartmentOpening, ApartmentRoom } from "@/lib/mock/data";

export type ViewerMode = "overview" | "tour";

type ApartmentViewerProps = {
  /** overview: low cut-away walls, fixed framing. tour: full-height walls that fade, camera flies to rooms. */
  mode?: ViewerMode;
  modelUrl: string | null;
  fallbackImageUrl: string;
  rooms: ApartmentRoom[];
  openings: ApartmentOpening[];
  /** Interior design style: floors, walls and furniture colours (lib/apartment/styles.ts). */
  style?: ApartmentStyle;
  selectedRoomId: string | null;
  onSelectRoom: (id: string | null) => void;
  /** Tour only: room the camera should frame (null = whole apartment). `nonce` re-triggers the same room. */
  focus?: { roomId: string | null; nonce: number };
};

type ViewerErrorBoundaryProps = {
  children: ReactNode;
  fallback: ReactNode;
};

type ViewerErrorBoundaryState = {
  hasError: boolean;
};

class ViewerErrorBoundary extends Component<ViewerErrorBoundaryProps, ViewerErrorBoundaryState> {
  state: ViewerErrorBoundaryState = {
    hasError: false,
  };

  static getDerivedStateFromError(): ViewerErrorBoundaryState {
    return { hasError: true };
  }

  reset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div>
          {this.props.fallback}
          <div style={{ display: "flex", justifyContent: "center", marginTop: 16 }}>
            <Button type="button" variant="secondary" onClick={this.reset}>
              נסה שוב
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const WALL_HEIGHT: Record<ViewerMode, number> = { overview: 1.15, tour: 2.6 };

export function ApartmentViewer({
  mode = "overview",
  modelUrl,
  fallbackImageUrl,
  rooms,
  openings,
  style,
  selectedRoomId,
  onSelectRoom,
  focus,
}: ApartmentViewerProps) {
  const bounds = useMemo(() => planBounds(rooms), [rooms]);
  const isTour = mode === "tour";
  const initialView = overviewCamera(bounds);
  // Download progress of the GLB (the plan-built scene needs no download).
  const { active, progress } = useProgress();
  const isModelLoading = Boolean(modelUrl) && active;

  return (
    <ViewerErrorBoundary fallback={<ViewerFallback fallbackImageUrl={fallbackImageUrl} />}>
      <div className={isTour ? "tour-canvas" : "apartment-viewer"}>
        <Canvas
          shadows={isTour ? "percentage" : false}
          camera={{ position: initialView.position, fov: isTour ? 45 : 40 }}
          dpr={[1, isTour ? 1.75 : 1.6]}
          onPointerMissed={() => {
            if (!isTour) onSelectRoom(null);
          }}
        >
          <color attach="background" args={["#11121a"]} />
          <fog attach="fog" args={["#11121a", 30, 60]} />
          <hemisphereLight args={["#fff6e8", "#1c1d29", isTour ? 0.95 : 0.8]} />
          <directionalLight
            position={[6, 12, 8]}
            intensity={isTour ? 1.6 : 1.4}
            castShadow={isTour}
            shadow-mapSize={[2048, 2048]}
            shadow-camera-left={-9}
            shadow-camera-right={9}
            shadow-camera-top={9}
            shadow-camera-bottom={-9}
            shadow-bias={-0.0005}
          />
          <directionalLight position={[-6, 4, -3]} intensity={0.35} color="#c9a962" />

          <Suspense fallback={modelUrl ? null : <ViewerLoading />}>
            {modelUrl ? (
              <GltfModel modelUrl={modelUrl} />
            ) : (
              <ApartmentScene
                mode={mode}
                bounds={bounds}
                rooms={rooms}
                openings={openings}
                style={style}
                selectedRoomId={selectedRoomId}
                onSelectRoom={onSelectRoom}
              />
            )}
          </Suspense>

          <CameraRig mode={mode} bounds={bounds} rooms={rooms} focus={focus} />
        </Canvas>
        {isModelLoading ? <ModelLoading imageUrl={fallbackImageUrl} progress={progress} /> : null}
        {isTour || isModelLoading ? null : <div className="viewer-hint">גרור לסיבוב · גלול לזום · לחץ על חדר</div>}
      </div>
    </ViewerErrorBoundary>
  );
}

// Decoder for Draco-compressed models, served from this site (public/draco, copied from three.js) rather than
// Google's CDN — so a network filter that blocks the CDN can't break compressed models. Meshopt needs no file.
const DRACO_DECODER_PATH = "/draco/";

// A real model is expected in meters, centred on the apartment.
function GltfModel({ modelUrl }: { modelUrl: string }) {
  const gltf = useGLTF(modelUrl, DRACO_DECODER_PATH);

  return <primitive object={gltf.scene} />;
}

// ---------- Camera ----------

function CameraRig({
  mode,
  bounds,
  rooms,
  focus,
}: {
  mode: ViewerMode;
  bounds: PlanBounds;
  rooms: ApartmentRoom[];
  focus?: { roomId: string | null; nonce: number };
}) {
  const controlsRef = useRef<CameraControls>(null);
  const isTour = mode === "tour";
  const hasIntroRun = useRef(false);
  const aspect = useThree((state) => state.size.width / state.size.height);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) {
      return;
    }

    if (!isTour) {
      const view = fitToAspect(overviewCamera(bounds), aspect);
      void controls.setLookAt(...view.position, ...view.target, false);
      return;
    }

    const room = rooms.find((item) => item.id === focus?.roomId);
    const view = fitToAspect(room ? roomCamera(room, bounds) : overviewCamera(bounds), aspect);
    const fly = () => void controls.setLookAt(...view.position, ...view.target, true);

    if (hasIntroRun.current) {
      fly();
      return;
    }

    // Entering the tour: start on the whole-apartment view, then glide into the first room.
    hasIntroRun.current = true;
    const start = fitToAspect(overviewCamera(bounds), aspect);
    void controls.setLookAt(...start.position, ...start.target, false);
    const timeout = window.setTimeout(fly, 450);
    return () => window.clearTimeout(timeout);
  }, [aspect, bounds, focus?.nonce, focus?.roomId, isTour, rooms]);

  return (
    <CameraControls
      ref={controlsRef}
      makeDefault
      smoothTime={isTour ? 0.7 : 0.25}
      draggingSmoothTime={0.12}
      minDistance={isTour ? 2.5 : 6}
      maxDistance={isTour ? 30 : 32}
      maxPolarAngle={Math.PI * 0.46}
      dollyToCursor={isTour}
    />
  );
}

/** Narrow (portrait) screens see less horizontally, so pull the camera back along its view ray. */
function fitToAspect(view: CameraView, aspect: number): CameraView {
  const factor = Math.max(1, Math.sqrt(1.5 / aspect));
  const [px, py, pz] = view.position;
  const [tx, ty, tz] = view.target;
  return { position: [tx + (px - tx) * factor, ty + (py - ty) * factor, tz + (pz - tz) * factor], target: view.target };
}

// ---------- Scene ----------


const GOLD = new Color("#c9a962");

function ApartmentScene({
  mode,
  bounds,
  rooms,
  openings,
  style,
  selectedRoomId,
  onSelectRoom,
}: {
  mode: ViewerMode;
  bounds: PlanBounds;
  rooms: ApartmentRoom[];
  openings: ApartmentOpening[];
  style?: ApartmentStyle;
  selectedRoomId: string | null;
  onSelectRoom: (id: string | null) => void;
}) {
  const [hoveredRoomId, setHoveredRoomId] = useState<string | null>(null);
  const pieces = useMemo(() => buildWallPieces(rooms, openings), [rooms, openings]);
  const furniture = useMemo(() => rooms.map((room) => ({ roomId: room.id, items: furnitureForRoom(room, openings, style) })), [rooms, openings, style]);
  // Both views show the style's real materials, so each apartment looks like its own home.
  const { floors, wall } = apartmentStyle(style);
  const height = WALL_HEIGHT[mode];
  const isTour = mode === "tour";

  useEffect(
    () => () => {
      document.body.style.cursor = "";
    },
    [],
  );

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.07, 0]} receiveShadow>
        <circleGeometry args={[11, 64]} />
        <meshStandardMaterial color="#161722" />
      </mesh>

      {rooms.map((room) => {
        const [cx, cz] = roomCenter(room);
        const [wx, wz] = toWorld(bounds, cx, cz);
        const isSelected = selectedRoomId === room.id;
        const isHovered = hoveredRoomId === room.id;

        return (
          <group key={room.id}>
            <RoomFloor
              position={[wx, -0.03, wz]}
              size={[room.layout.w, room.layout.d]}
              baseColor={isHovered && !isTour ? "#4a5470" : floors[room.type]}
              selected={isSelected}
              tint={isTour}
              onClick={(event) => {
                // Ignore clicks that end a drag (orbiting).
                if (event.delta > 4) return;
                event.stopPropagation();
                onSelectRoom(isSelected && !isTour ? null : room.id);
              }}
              onPointerOver={(event) => {
                event.stopPropagation();
                setHoveredRoomId(room.id);
                document.body.style.cursor = "pointer";
              }}
              onPointerOut={() => {
                setHoveredRoomId(null);
                document.body.style.cursor = "";
              }}
            />

            {/* A corridor's label would crowd its neighbours' in the overview; it still shows when selected. */}
            {room.type !== "hall" || isTour || isSelected ? (
              <Html position={[wx, height + 0.45, wz]} center distanceFactor={isTour ? 7 : 16} zIndexRange={[100, 10]} style={{ pointerEvents: "none" }}>
                <div className={`room-label ${isSelected ? "selected" : ""} ${isTour && selectedRoomId && !isSelected ? "dimmed" : ""}`}>
                  {room.name}
                  {isSelected ? <span> · {room.size} מ״ר</span> : null}
                </div>
              </Html>
            ) : null}
          </group>
        );
      })}

      {pieces.map((piece) => (
        <WallPieceMesh key={piece.id} piece={piece} bounds={bounds} rooms={rooms} height={height} fade={isTour} showDoors={isTour} wallColor={wall} />
      ))}

      {furniture.map(({ roomId, items }) => (
        <group key={roomId}>
          {items.map((item, index) => (
            <FurnitureMesh key={index} item={item} bounds={bounds} castShadow={isTour} maxHeight={isTour ? Infinity : height - 0.1} />
          ))}
        </group>
      ))}
    </group>
  );
}

function RoomFloor({
  position,
  size,
  baseColor,
  selected,
  tint,
  ...handlers
}: {
  position: [number, number, number];
  size: [number, number];
  baseColor: string;
  selected: boolean;
  tint: boolean;
  onClick: (event: ThreeEvent<MouseEvent>) => void;
  onPointerOver: (event: ThreeEvent<PointerEvent>) => void;
  onPointerOut: () => void;
}) {
  const materialRef = useRef<MeshStandardMaterial>(null);
  const base = useMemo(() => new Color(baseColor), [baseColor]);

  // Overview: the selected floor turns gold (as before). Tour: real floor colour with a soft gold glow.
  useFrame((_, delta) => {
    const material = materialRef.current;
    if (!material) return;
    material.color.lerp(selected && !tint ? GOLD : base, Math.min(1, delta * 8));
    const glow = selected && tint ? 0.28 : 0;
    material.emissiveIntensity += (glow - material.emissiveIntensity) * Math.min(1, delta * 6);
  });

  return (
    <mesh position={position} receiveShadow {...handlers}>
      <boxGeometry args={[size[0] - 0.02, 0.06, size[1] - 0.02]} />
      <meshStandardMaterial ref={materialRef} color={baseColor} emissive="#c9a962" emissiveIntensity={0} roughness={0.85} />
    </mesh>
  );
}

// ---------- Walls ----------

type Block = { y0: number; y1: number; kind: "wall" | "glass" | "rail" };

const GLASS_COLOR = "#a9c8d8";

/** Vertical make-up of a wall piece: solid, window (sill + glass + lintel), door gap with lintel, etc. */
function blocksFor(piece: WallPiece, height: number): Block[] {
  const part = (y0: number, y1: number, kind: Block["kind"]): Block[] => (Math.min(y1, height) > y0 ? [{ y0, y1: Math.min(y1, height), kind }] : []);

  switch (piece.kind) {
    case "solid":
      return part(0, height, "wall");
    case "window":
      return [...part(0, 0.9, "wall"), ...part(0.9, 2.1, "glass"), ...part(2.1, height, "wall")];
    case "door":
    case "entrance":
      return part(2.1, height, "wall");
    case "opening":
      return part(2.35, height, "wall");
    case "slider":
      return [...part(0, 2.2, "glass"), ...part(2.2, height, "wall")];
    case "railing":
      return [
        { y0: 0, y1: 1, kind: "glass" },
        { y0: 1, y1: 1.05, kind: "rail" },
      ];
  }
}

function WallPieceMesh({
  piece,
  bounds,
  rooms,
  height,
  fade,
  showDoors,
  wallColor,
}: {
  piece: WallPiece;
  bounds: PlanBounds;
  rooms: ApartmentRoom[];
  height: number;
  fade: boolean;
  showDoors: boolean;
  wallColor: string;
}) {
  const groupRef = useRef<Group>(null);
  const thickness = piece.kind === "railing" ? 0.05 : piece.exterior ? 0.22 : 0.12;
  const isHorizontal = piece.orientation === "horizontal";
  const mid = (piece.from + piece.to) / 2;
  const [wx, wz] = isHorizontal ? toWorld(bounds, mid, piece.line) : toWorld(bounds, piece.line, mid);
  // Solid walls overlap by half a thickness at each end so corners close cleanly.
  const length = piece.to - piece.from + (piece.kind === "solid" ? thickness : 0);
  const blocks = blocksFor(piece, height);

  useWallFade(groupRef, wx, wz, fade && piece.kind !== "railing");

  return (
    <group ref={groupRef} position={[wx, 0, wz]}>
      {blocks.map((block, index) => {
        const blockHeight = block.y1 - block.y0;
        const depth = block.kind === "glass" ? 0.03 : thickness;
        const size: [number, number, number] = isHorizontal ? [length, blockHeight, depth] : [depth, blockHeight, length];
        return (
          <mesh key={index} position={[0, block.y0 + blockHeight / 2, 0]} castShadow={block.kind === "wall" && fade} receiveShadow>
            <boxGeometry args={size} />
            <meshStandardMaterial
              color={block.kind === "glass" ? GLASS_COLOR : block.kind === "rail" ? "#8d939c" : wallColor}
              transparent
              opacity={block.kind === "glass" ? 0.28 : 1}
              roughness={block.kind === "glass" ? 0.1 : 0.9}
              metalness={block.kind === "rail" ? 0.6 : 0}
            />
          </mesh>
        );
      })}
      {showDoors && (piece.kind === "door" || piece.kind === "entrance") ? <DoorLeaf piece={piece} bounds={bounds} rooms={rooms} /> : null}
    </group>
  );
}

const DOOR_OPEN_ANGLE = (70 * Math.PI) / 180;

/** An open door leaf, hinged at the piece's start and swung into the smaller (private) room. */
function DoorLeaf({ piece, bounds, rooms }: { piece: WallPiece; bounds: PlanBounds; rooms: ApartmentRoom[] }) {
  const isHorizontal = piece.orientation === "horizontal";
  const width = piece.to - piece.from;
  const at = (along: number) => (isHorizontal ? toWorld(bounds, along, piece.line) : toWorld(bounds, piece.line, along));
  const [hx, hz] = at(piece.from);
  const [ex, ez] = at(piece.to);
  const [mx, mz] = at((piece.from + piece.to) / 2);

  const swingRoom = piece.roomIds
    .map((id) => rooms.find((room) => room.id === id))
    .filter((room): room is ApartmentRoom => Boolean(room))
    .sort((a, b) => a.size - b.size)[0];
  const [rcx, rcz] = swingRoom ? toWorld(bounds, ...roomCenter(swingRoom)) : [mx, mz];

  // Closed direction (hinge → other jamb) and the wall normal pointing into the swing room, in world space.
  const ux = (ex - hx) / width;
  const uz = (ez - hz) / width;
  let nx = isHorizontal ? 0 : 1;
  let nz = isHorizontal ? 1 : 0;
  if ((rcx - mx) * nx + (rcz - mz) * nz < 0) {
    nx = -nx;
    nz = -nz;
  }
  const dx = Math.cos(DOOR_OPEN_ANGLE) * ux + Math.sin(DOOR_OPEN_ANGLE) * nx;
  const dz = Math.cos(DOOR_OPEN_ANGLE) * uz + Math.sin(DOOR_OPEN_ANGLE) * nz;
  const leafWidth = width - 0.04;
  const isMamad = swingRoom?.type === "mamad";
  const color = piece.kind === "entrance" ? "#3b3026" : isMamad ? "#6b717c" : "#f1ede4";

  return (
    <mesh
      // Relative to the wall group, which sits at the opening's midpoint.
      position={[hx - mx + (dx * leafWidth) / 2, 1.02, hz - mz + (dz * leafWidth) / 2]}
      rotation={[0, Math.atan2(-dz, dx), 0]}
      castShadow
    >
      <boxGeometry args={[leafWidth, 2.04, isMamad ? 0.08 : 0.04]} />
      <meshStandardMaterial color={color} transparent roughness={0.6} />
    </mesh>
  );
}

const scratchTarget = new Vector3();

/** Tour: walls between the camera and what it looks at fade out, so the room stays visible (dollhouse view). */
function useWallFade(groupRef: RefObject<Group | null>, wx: number, wz: number, enabled: boolean) {
  const controls = useThree((state) => state.controls) as CameraControls | null;
  const camera = useThree((state) => state.camera);

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group || !enabled || !controls) return;

    controls.getTarget(scratchTarget);
    const towardCameraX = camera.position.x - scratchTarget.x;
    const towardCameraZ = camera.position.z - scratchTarget.z;
    const length = Math.hypot(towardCameraX, towardCameraZ) || 1;
    // How far this wall sits in front of the target, toward the camera.
    const ahead = ((wx - scratchTarget.x) * towardCameraX + (wz - scratchTarget.z) * towardCameraZ) / length;
    const visibility = ahead > 0.5 ? 0.06 : 1;

    group.traverse((object) => {
      const mesh = object as Mesh;
      const material = mesh.material as MeshStandardMaterial | undefined;
      if (!material || !("opacity" in material)) return;
      const userData = mesh.userData as { baseOpacity?: number; baseCastShadow?: boolean };
      userData.baseOpacity ??= material.opacity;
      userData.baseCastShadow ??= mesh.castShadow;
      material.opacity += (userData.baseOpacity * visibility - material.opacity) * Math.min(1, delta * 6);
      material.depthWrite = material.opacity > 0.95;
      mesh.castShadow = userData.baseCastShadow && material.opacity > 0.5;
    });
  });
}

// ---------- Furniture ----------

function FurnitureMesh({ item, bounds, castShadow, maxHeight }: { item: FurnitureItem; bounds: PlanBounds; castShadow: boolean; maxHeight: number }) {
  const [wx, wz] = toWorld(bounds, item.x, item.z);
  // The cut-away overview trims tall pieces (wardrobes, fridge) to the wall height.
  const h = Math.min(item.h, maxHeight - item.y);
  if (h <= 0) return null;

  return (
    <mesh position={[wx, item.y + h / 2, wz]} castShadow={castShadow} receiveShadow>
      {item.shape === "box" ? <boxGeometry args={[item.w, h, item.d]} /> : <cylinderGeometry args={[item.w / 2, item.w / 2, h, 24]} />}
      <meshStandardMaterial
        color={item.color}
        roughness={item.glass ? 0.05 : 0.75}
        metalness={item.glass ? 0.4 : 0}
        transparent={item.glass}
        opacity={item.glass ? 0.7 : 1}
      />
    </mesh>
  );
}

// ---------- States ----------

function ViewerLoading() {
  return (
    <Html center>
      <div className="viewer-skeleton">
        <div>
          <div className="viewer-skeleton-box" />
          <div className="viewer-spinner" />
        </div>
      </div>
    </Html>
  );
}

/** While a GLB downloads: the apartment's render image with the progress, so there is something to look at. */
function ModelLoading({ imageUrl, progress }: { imageUrl: string; progress: number }) {
  return (
    <div className="viewer-model-loading" role="status">
      <Image src={imageUrl} unoptimized={imageUrl.endsWith(".svg")} alt="הדמיית הדירה" fill sizes="(max-width: 900px) 100vw, 60vw" />
      <div className="viewer-model-loading-badge">
        <span className="viewer-spinner" aria-hidden="true" />
        טוען מודל תלת-ממד… {Math.round(progress)}%
      </div>
    </div>
  );
}

function ViewerFallback({ fallbackImageUrl }: { fallbackImageUrl: string }) {
  return (
    <div className="viewer-fallback">
      <div>
        <Image src={fallbackImageUrl} unoptimized={fallbackImageUrl.endsWith(".svg")} alt="הדמיית דירה סטטית" width={1200} height={760} priority />
        <div className="viewer-fallback-copy">
          <strong>לא ניתן לטעון מודל</strong>
          <p className="muted">מוצגת תמונת הדמיה סטטית במקום המודל התלת-ממדי.</p>
        </div>
      </div>
    </div>
  );
}
