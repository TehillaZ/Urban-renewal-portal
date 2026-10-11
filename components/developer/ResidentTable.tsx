"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Badge } from "@/components/ui/Badge";
import type { ResidentRow } from "@/lib/mock/data";

export type ResidentTableRow = ResidentRow;

type ResidentTableProps = {
  residents: ResidentTableRow[];
  onEdit: (resident: ResidentTableRow) => void;
  /** Set up / change the resident's future apartment. */
  onApartment: (resident: ResidentTableRow) => void;
  /** Delete (never signed) or archive (signed). */
  onRemove: (resident: ResidentTableRow) => void;
  onRestore: (resident: ResidentTableRow) => void;
  /** Email a signing reminder (unsigned residents with an email). */
  onRemind: (resident: ResidentTableRow) => void;
  /** Email the portal invitation again (residents with an email). */
  onInvite: (resident: ResidentTableRow) => void;
  /** A personal login link to send by WhatsApp/SMS (residents with an email). */
  onLoginLink: (resident: ResidentTableRow) => void;
  onToggleSigned: (resident: ResidentTableRow) => void;
};

function rowActions(resident: ResidentTableRow, props: ResidentTableProps) {
  if (resident.archived) return [{ label: "שחזור מהארכיון", onSelect: () => props.onRestore(resident) }];
  return [
    { label: "עריכה", onSelect: () => props.onEdit(resident) },
    { label: "דירה עתידית", onSelect: () => props.onApartment(resident) },
    ...(resident.email
      ? [
          { label: "קישור כניסה (וואטסאפ)", onSelect: () => props.onLoginLink(resident) },
          { label: "שלח הזמנה שוב במייל", onSelect: () => props.onInvite(resident) },
        ]
      : []),
    ...(resident.signed || !resident.email ? [] : [{ label: "שלח תזכורת לחתימה", onSelect: () => props.onRemind(resident) }]),
    { label: resident.signed ? "סמן כממתין" : "סמן כחתום", onSelect: () => props.onToggleSigned(resident) },
    { label: resident.signed ? "העברה לארכיון" : "מחיקה", onSelect: () => props.onRemove(resident) },
  ];
}

export function ResidentTable(props: ResidentTableProps) {
  const { residents } = props;
  return (
    <div className="table-wrap">
      <table className="stack-table">
        <thead>
          <tr>
            <th>שם</th>
            <th>טלפון</th>
            <th>בניין</th>
            <th>דירה</th>
            <th>סטטוס</th>
            <th>דירה עתידית</th>
            <th>
              <span className="visually-hidden">פעולות</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {residents.map((resident) => (
            <tr key={resident.id}>
              <td data-label="שם">{resident.name}</td>
              <td data-label="טלפון">
                <span dir="ltr">{resident.phone}</span>
              </td>
              <td data-label="בניין">{resident.building}</td>
              <td data-label="דירה">{resident.apt}</td>
              <td data-label="סטטוס">
                {resident.archived ? (
                  <Badge>בארכיון</Badge>
                ) : (
                  <Badge tone={resident.signed ? "success" : "warning"}>{resident.signed ? "חתום" : "ממתין"}</Badge>
                )}
              </td>
              <td data-label="דירה עתידית">{resident.hasApartment ? <Badge tone="success">מוגדרת</Badge> : <span className="muted">טרם הוגדרה</span>}</td>
              <td>
                <RowMenu label={`פעולות עבור ${resident.name}`} items={rowActions(resident, props)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function RowMenu({ label, items }: { label: string; items: { label: string; onSelect: () => void }[] }) {
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const isOpen = position !== null;

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const close = () => setPosition(null);

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (!containerRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        close();
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        close();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    // The menu is fixed-positioned, so any scroll would detach it from its button.
    window.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", close, true);
    };
  }, [isOpen]);

  return (
    <div className="row-menu" ref={containerRef}>
      <button
        className="button ghost"
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={(event) => {
          if (isOpen) {
            setPosition(null);
            return;
          }

          // Rendered in a body portal with fixed positioning: escapes the table's overflow clipping
          // and the page-transition transform (which would otherwise re-anchor position: fixed).
          const rect = event.currentTarget.getBoundingClientRect();
          setPosition({ top: rect.bottom + 4, left: rect.left });
        }}
      >
        ···
      </button>
      {isOpen
        ? createPortal(
            <div ref={menuRef} className="row-menu-list" role="menu" style={position}>
              {items.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    item.onSelect();
                    setPosition(null);
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
