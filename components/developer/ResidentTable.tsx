"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Badge } from "@/components/ui/Badge";
import type { ResidentRow } from "@/lib/mock/data";

export type ResidentTableRow = ResidentRow;

type ResidentTableProps = {
  residents: ResidentTableRow[];
  onRemind: (resident: ResidentTableRow) => void;
  onToggleSigned: (resident: ResidentTableRow) => void;
};

export function ResidentTable({ residents, onRemind, onToggleSigned }: ResidentTableProps) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>שם</th>
            <th>טלפון</th>
            <th>בניין</th>
            <th>דירה</th>
            <th>סטטוס</th>
            <th>
              <span className="visually-hidden">פעולות</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {residents.map((resident) => (
            <tr key={`${resident.phone}-${resident.apt}`}>
              <td>{resident.name}</td>
              <td dir="ltr" style={{ textAlign: "right" }}>
                {resident.phone}
              </td>
              <td>{resident.building}</td>
              <td>{resident.apt}</td>
              <td>
                <Badge tone={resident.signed ? "success" : "warning"}>{resident.signed ? "חתום" : "ממתין"}</Badge>
              </td>
              <td>
                <RowMenu
                  label={`פעולות עבור ${resident.name}`}
                  items={[
                    ...(resident.signed ? [] : [{ label: "שלח תזכורת לחתימה", onSelect: () => onRemind(resident) }]),
                    { label: resident.signed ? "סמן כממתין" : "סמן כחתום", onSelect: () => onToggleSigned(resident) },
                  ]}
                />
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
