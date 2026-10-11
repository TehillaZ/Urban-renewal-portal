"use client";

import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import { FloorPlan } from "@/components/resident/FloorPlan";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { APARTMENT_STYLES, DEFAULT_STYLE, type ApartmentStyle } from "@/lib/apartment/styles";
import { layoutFacts, type ApartmentType } from "@/lib/apartment/types";
import { loadApartmentSetup, saveApartmentFuture, type ApartmentSetup } from "@/lib/data/actions";
import { BUCKETS, formatBytes } from "@/lib/storage/buckets";
import { uploadProjectFile } from "@/lib/storage/upload";

type ApartmentSetupModalProps = {
  projectId: string;
  resident: { id: string; name: string };
  onClose: () => void;
  onSaved: () => void;
  onError: (message: string) => void;
};

// Above this a model is slow on a phone connection; the form suggests compressing it.
const LARGE_MODEL_BYTES = 10 * 1024 * 1024;

type Fields = {
  typeId: string;
  sizeBefore: number;
  sizeAfter: number;
  roomsBefore: number;
  balcony: boolean;
  balconySize: number;
  parking: boolean;
  mamad: boolean;
  style: ApartmentStyle;
};

// The developer sets up a resident's future apartment: a standard type (layout) + the numbers, and optionally a
// render image and a 3D model, uploaded straight to Storage.
export function ApartmentSetupModal({ projectId, resident, onClose, onSaved, onError }: ApartmentSetupModalProps) {
  const [setup, setSetup] = useState<ApartmentSetup | null>(null);
  const [fields, setFields] = useState<Fields | null>(null);
  const [renderFile, setRenderFile] = useState<File | null>(null);
  const [modelFile, setModelFile] = useState<File | null>(null);
  const [removeModel, setRemoveModel] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    let cancelled = false;
    void loadApartmentSetup(resident.id).then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        onError(result.error);
        onClose();
        return;
      }
      setSetup(result);
      const { apartment, types } = result;
      if (apartment) {
        setFields({
          typeId: apartment.typeId ?? types[0]?.id ?? "",
          sizeBefore: apartment.sizeBefore,
          sizeAfter: apartment.sizeAfter,
          roomsBefore: apartment.roomsBefore,
          balcony: apartment.balcony,
          balconySize: apartment.balconySize,
          parking: apartment.parking,
          mamad: apartment.mamad,
          style: apartment.style ?? DEFAULT_STYLE,
        });
      } else if (types[0]) {
        setFields({ ...prefill(types[0]), sizeBefore: 70, roomsBefore: 3, parking: true });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [resident.id, onClose, onError]);

  const selectedType = setup?.types.find((type) => type.id === fields?.typeId);

  function change(update: Partial<Fields>) {
    setFields((current) => (current ? { ...current, ...update } : current));
  }

  function chooseType(typeId: string) {
    const type = setup?.types.find((item) => item.id === typeId);
    // A new type brings its own size, balcony, mamad and default style; the "before" numbers and parking stay.
    if (type) change(prefill(type));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!fields) return;

    let renderPath: string | undefined;
    let modelPath: string | undefined;
    if (renderFile) {
      setStatus("מעלה הדמיה...");
      const upload = await uploadProjectFile(projectId, "images", renderFile);
      if (!upload.ok) return fail(upload.error);
      renderPath = upload.path;
    }
    if (modelFile && !removeModel) {
      setStatus("מעלה מודל תלת-ממד...");
      const upload = await uploadProjectFile(projectId, "models-3d", modelFile);
      if (!upload.ok) return fail(upload.error);
      modelPath = upload.path;
    }

    setStatus("שומר...");
    const result = await saveApartmentFuture(resident.id, { ...fields, renderPath, modelPath, removeModel });
    if (!result.ok) return fail(result.error);
    setStatus("");
    onSaved();
  }

  function fail(message: string) {
    setStatus("");
    onError(message);
  }

  const isBusy = Boolean(status);
  const current = setup?.apartment;

  return (
    <Modal
      title={`הדירה העתידית של ${resident.name}`}
      titleId="apartment-setup-title"
      size="wide"
      onClose={onClose}
      onSubmit={handleSubmit}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={onClose}>
            ביטול
          </Button>
          <Button type="submit" disabled={!fields || isBusy}>
            {status || "שמור"}
          </Button>
        </>
      }
    >
      {!setup || !fields ? (
        <p className="muted" style={{ margin: 0 }}>
          {setup && !setup.types.length ? "אין עדיין סוגי דירות במערכת." : "טוען..."}
        </p>
      ) : (
        <div className="grid two-col" style={{ gap: 18, alignItems: "start" }}>
          <div style={{ display: "grid", gap: 12 }}>
            <label className="field-label">
              סוג דירה
              <select className="field" value={fields.typeId} onChange={(event) => chooseType(event.target.value)}>
                {setup.types.map((type) => (
                  <option key={type.id} value={type.id}>
                    {type.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field-label">
              סגנון עיצוב
              <select className="field" value={fields.style} onChange={(event) => change({ style: event.target.value as ApartmentStyle })}>
                {APARTMENT_STYLES.map((style) => (
                  <option key={style.value} value={style.value}>
                    {style.label} — {style.description}
                  </option>
                ))}
              </select>
              <span className="muted" style={{ fontSize: ".8rem" }}>
                ריצוף, צבע קירות וריהוט בתלת-ממד. ברירת המחדל לפי סוג הדירה.
              </span>
            </label>
            <div className="grid two-col" style={{ gap: 12 }}>
              <NumberField label="מ״ר היום" value={fields.sizeBefore} min={10} max={1000} onChange={(sizeBefore) => change({ sizeBefore })} />
              <NumberField label="חדרים היום" value={fields.roomsBefore} min={1} max={15} step={1} onChange={(roomsBefore) => change({ roomsBefore })} />
              <NumberField label="מ״ר בדירה החדשה" value={fields.sizeAfter} min={10} max={1000} onChange={(sizeAfter) => change({ sizeAfter })} />
              <label className="field-label">
                חדרים בדירה החדשה
                <input className="field" value={selectedType ? layoutFacts(selectedType.rooms).rooms : ""} readOnly aria-describedby="rooms-from-type" />
                <span id="rooms-from-type" className="muted" style={{ fontSize: ".8rem" }}>
                  לפי סוג הדירה
                </span>
              </label>
            </div>
            <label className="checkbox-row">
              <input type="checkbox" checked={fields.balcony} onChange={(event) => change({ balcony: event.target.checked })} />
              <span>מרפסת</span>
            </label>
            {fields.balcony ? (
              <NumberField label="גודל המרפסת (מ״ר)" value={fields.balconySize} min={0} max={200} onChange={(balconySize) => change({ balconySize })} />
            ) : null}
            <label className="checkbox-row">
              <input type="checkbox" checked={fields.mamad} onChange={(event) => change({ mamad: event.target.checked })} />
              <span>ממ״ד</span>
            </label>
            <label className="checkbox-row">
              <input type="checkbox" checked={fields.parking} onChange={(event) => change({ parking: event.target.checked })} />
              <span>חניה</span>
            </label>

            <label className="field-label">
              הדמיה (תמונה, עד {formatBytes(BUCKETS.images.maxBytes)}) — לא חובה
              <input className="field" type="file" accept={BUCKETS.images.accept} onChange={(event) => setRenderFile(event.target.files?.[0] ?? null)} />
              {current && !current.renderFallbackUrl.startsWith("/mock/") && !renderFile ? (
                <span className="muted" style={{ fontSize: ".8rem" }}>
                  כבר הועלתה הדמיה — קובץ חדש יחליף אותה
                </span>
              ) : null}
            </label>
            <label className="field-label">
              מודל תלת-ממד (GLB, עד {formatBytes(BUCKETS["models-3d"].maxBytes)}) — לא חובה
              <input className="field" type="file" accept={BUCKETS["models-3d"].accept} disabled={removeModel} onChange={(event) => setModelFile(event.target.files?.[0] ?? null)} />
              <span className="muted" style={{ fontSize: ".8rem" }}>
                בלי מודל, הסיור בתלת-ממד נבנה מתוכנית הדירה. מומלץ מודל דחוס (Draco/Meshopt), שנטען מהר גם בטלפון.
              </span>
              {modelFile && modelFile.size > LARGE_MODEL_BYTES ? (
                <span className="form-warning" role="status">
                  הקובץ גדול ({formatBytes(modelFile.size)}) ויטען לאט אצל הדיירים. כדאי לדחוס אותו קודם:{" "}
                  <code dir="ltr">npx @gltf-transform/cli optimize in.glb out.glb --compress draco</code>
                </span>
              ) : null}
            </label>
            {current?.model3dUrl ? (
              <label className="checkbox-row">
                <input type="checkbox" checked={removeModel} onChange={(event) => setRemoveModel(event.target.checked)} />
                <span>הסר את המודל הקיים (חזרה לסיור מתוכנית הדירה)</span>
              </label>
            ) : null}
          </div>

          <div style={{ display: "grid", gap: 8 }}>
            <span className="field-label">תוכנית הסוג שנבחר</span>
            {selectedType ? <FloorPlan rooms={selectedType.rooms} openings={selectedType.openings} /> : null}
          </div>
        </div>
      )}
    </Modal>
  );
}

function prefill(type: ApartmentType) {
  const facts = layoutFacts(type.rooms);
  return { typeId: type.id, sizeAfter: facts.size, balcony: facts.balconySize > 0, balconySize: facts.balconySize, mamad: facts.mamad, style: type.defaultStyle };
}

function NumberField({
  label,
  value,
  min,
  max,
  step = 0.5,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="field-label">
      {label}
      <input className="field" type="number" required min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}
