"use client";

import Image from "next/image";
import Link from "next/link";
import { ApartmentExplorer } from "@/components/resident/ApartmentExplorer";
import { BeforeAfterSlider } from "@/components/resident/BeforeAfterSlider";
import { ProjectCard } from "@/components/resident/ProjectCard";
import { ResidentLayout } from "@/components/resident/ResidentLayout";
import { useApartmentTour } from "@/components/resident/useApartmentTour";
import { APP_NAME, useCompanyBrand } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { apartmentTotals } from "@/lib/apartment/plan";
import type { CompletedProject } from "@/lib/mock/data";

type ProjectDetailsProps = {
  project: CompletedProject;
  otherProjects: CompletedProject[];
};

const REPRESENTATIVE_ANCHOR = "representative-apartment";

// Project → building → representative apartment. Copy only states what the project data contains.
export function ProjectDetails({ project, otherProjects }: ProjectDetailsProps) {
  const { isTourOpen, openTour, closeTour } = useApartmentTour();
  const companyName = useCompanyBrand()?.name ?? APP_NAME;
  const apartment = project.representativeApartment;
  const totals = apartment ? apartmentTotals(apartment.rooms) : null;
  const apartmentSummary = totals
    ? [`${totals.roomCount} חדרים`, `${totals.area} מ״ר`, totals.balconyArea ? `מרפסת ${totals.balconyArea} מ״ר` : null].filter(Boolean).join(" · ")
    : "";

  return (
    <ResidentLayout active="completed">
      <div className="project-page">
        <nav className="breadcrumb" aria-label="מיקום באתר">
          <ol>
            <li>
              <Link href="/completed-projects">פרויקטים קודמים</Link>
            </li>
            <li aria-current="page">{project.name}</li>
            {apartment ? (
              <li>
                <a href={`#${REPRESENTATIVE_ANCHOR}`}>דירה מייצגת</a>
              </li>
            ) : null}
          </ol>
        </nav>

        <section className="project-hero">
          <div className="project-hero-media">
            <Image
              src={project.afterImageUrl}
              unoptimized={project.afterImageUrl.endsWith(".svg")}
              alt={`${project.name} — הבניין לאחר הפרויקט`}
              fill
              sizes="(max-width: 900px) 100vw, 60vw"
              priority
            />
          </div>
          <div className="project-hero-copy">
            <span className="badge success">✓ פרויקט שהושלם</span>
            <h1 className="section-title">{project.name}</h1>
            <p className="project-lede">
              פרויקט {project.category} של {companyName}: {project.units} יחידות, שהושלם לאחר {project.duration} של ביצוע.
            </p>
            {apartment ? (
              <a className="button primary" href={`#${REPRESENTATIVE_ANCHOR}`}>
                לדירה המייצגת ↓
              </a>
            ) : null}
          </div>
        </section>

        <section className="project-section" aria-labelledby="building-title">
          <header className="project-section-header">
            <p className="section-eyebrow">הבניין החדש</p>
            <h2 id="building-title">לפני ואחרי</h2>
            <p className="muted">גררו את הידית כדי להשוות בין המבנה הקודם לבניין שנבנה.</p>
          </header>
          <div className="project-building">
            <Card>
              <div style={{ padding: 16 }}>
                <BeforeAfterSlider
                  beforeImageUrl={project.beforeImageUrl}
                  afterImageUrl={project.afterImageUrl}
                  description={`הבניין של ${project.name} לפני הפרויקט ואחריו`}
                />
              </div>
            </Card>
            <Card>
              <dl className="project-facts">
                <div>
                  <dt>סטטוס</dt>
                  <dd>הושלם</dd>
                </div>
                <div>
                  <dt>סוג פרויקט</dt>
                  <dd>{project.category}</dd>
                </div>
                <div>
                  <dt>יחידות</dt>
                  <dd>{project.units}</dd>
                </div>
                <div>
                  <dt>משך ביצוע</dt>
                  <dd>{project.duration}</dd>
                </div>
              </dl>
            </Card>
          </div>
        </section>

        <section id={REPRESENTATIVE_ANCHOR} className="project-section" aria-labelledby="apartment-title">
          {apartment && totals ? (
            <>
              <div className="apartment-heading">
                <div>
                  <p className="section-eyebrow">דירה מייצגת</p>
                  <h2 id="apartment-title" className="section-title">
                    דירת {totals.roomCount} חדרים לדוגמה
                  </h2>
                  <p className="apartment-summary">{apartmentSummary}</p>
                </div>
                <Button type="button" className="tour-cta" onClick={openTour}>
                  <span aria-hidden="true">◱</span> סיור תלת-ממדי
                </Button>
              </div>
              <p className="representative-note">
                <span aria-hidden="true">ⓘ</span>
                דירה לדוגמה שממחישה את תכנון הדירות בפרויקט. אינה דירה של דייר מסוים, והגודל והחלוקה משתנים בין הדירות.
              </p>
              <ApartmentExplorer
                apartment={apartment}
                isTourOpen={isTourOpen}
                onOpenTour={openTour}
                onCloseTour={closeTour}
                summary={`להמחשה בלבד · ${apartmentSummary}`}
                tourTitle={`דירה מייצגת · ${project.name}`}
                tourEyebrow={`פרויקטים קודמים › ${project.name}`}
              />
            </>
          ) : (
            <Card>
              <div className="empty-state">
                <span className="empty-icon" aria-hidden="true">
                  ◰
                </span>
                <h2 id="apartment-title">אין דירה מייצגת לפרויקט זה</h2>
                <p className="muted">
                  {project.category === "מסחרי" ? "זהו פרויקט מסחרי, ללא דירות מגורים להצגה." : "תוכנית דירה מייצגת תתווסף בהמשך."}
                </p>
              </div>
            </Card>
          )}
        </section>

        {otherProjects.length ? (
          <section className="project-section" aria-labelledby="more-projects-title">
            <header className="project-section-header">
              <h2 id="more-projects-title">פרויקטים נוספים</h2>
            </header>
            <div className="project-grid">
              {otherProjects.map((item) => (
                <ProjectCard key={item.id} project={item} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </ResidentLayout>
  );
}
