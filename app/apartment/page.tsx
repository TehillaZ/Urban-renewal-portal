"use client";

import Link from "next/link";
import { Suspense } from "react";
import { ApartmentExplorer } from "@/components/resident/ApartmentExplorer";
import { ResidentLayout } from "@/components/resident/ResidentLayout";
import { useApartmentTour } from "@/components/resident/useApartmentTour";
import { Button } from "@/components/ui/Button";
import { mockApartmentFuture } from "@/lib/mock/data";

export default function ApartmentPage() {
  return (
    // useSearchParams (tour state in the URL) needs a Suspense boundary for static rendering.
    <Suspense fallback={null}>
      <ApartmentContent />
    </Suspense>
  );
}

function ApartmentContent() {
  const apartment = mockApartmentFuture;
  const { isTourOpen, openTour, closeTour } = useApartmentTour();

  const summary = [
    `${apartment.roomsAfter} חדרים`,
    `${apartment.sizeAfter} מ״ר`,
    apartment.balcony ? `מרפסת ${apartment.balconySize} מ״ר` : null,
    apartment.mamad ? "ממ״ד" : null,
    apartment.parking ? "חניה" : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <ResidentLayout active="apartment">
      <div style={{ display: "grid", gap: 22 }}>
        <div className="apartment-heading">
          <div>
            <Link className="muted back-link" href="/dashboard">
              → חזרה לדשבורד
            </Link>
            <h1 className="section-title" style={{ marginTop: 8 }}>
              הדירה העתידית שלך
            </h1>
            <p className="apartment-summary">{summary}</p>
          </div>
          <Button type="button" className="tour-cta" onClick={openTour}>
            <span aria-hidden="true">◱</span> סיור בדירה
          </Button>
        </div>

        <ApartmentExplorer
          apartment={apartment}
          isTourOpen={isTourOpen}
          onOpenTour={openTour}
          onCloseTour={closeTour}
          summary={summary}
          sideFooter={
            <>
              <h3 style={{ margin: "8px 0 0" }}>השוואה</h3>
              <div className="grid two-col compare-grid">
                <Comparison label="היום" value={`${apartment.sizeBefore} מ״ר`} detail={`${apartment.roomsBefore} חדרים`} />
                <Comparison label="אחרי" value={`${apartment.sizeAfter} מ״ר`} detail={`${apartment.roomsAfter} חדרים + מרפסת`} highlight />
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {apartment.mamad ? <span className="badge success">✓ ממ״ד</span> : null}
                {apartment.parking ? <span className="badge success">✓ חניה</span> : null}
                {apartment.balcony ? <span className="badge success">✓ מרפסת שמש</span> : null}
              </div>
            </>
          }
        />
      </div>
    </ResidentLayout>
  );
}

function Comparison({ label, value, detail, highlight = false }: { label: string; value: string; detail: string; highlight?: boolean }) {
  return (
    <div className={`card ${highlight ? "highlight" : ""}`} style={{ padding: 16 }}>
      <p className="muted" style={{ margin: 0 }}>
        {label}
      </p>
      <strong style={{ display: "block", marginTop: 8, fontSize: "1.3rem" }}>{value}</strong>
      <span className="muted">{detail}</span>
    </div>
  );
}
