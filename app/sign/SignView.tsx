"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ResidentLayout } from "@/components/resident/ResidentLayout";
import { SignatureCanvas, type SignatureCanvasHandle } from "@/components/resident/SignatureCanvas";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useResidentStatus } from "@/components/resident/useResidentStatus";
import { signAgreement } from "@/lib/data/actions";
import type { DocumentItem, Resident } from "@/lib/mock/data";
import { formatHebrewDate, useMockSession } from "@/lib/mock/session";

type Step = "form" | "submitting" | "success";

type SignViewProps = { resident: Resident; projectName: string; agreement: DocumentItem | null };

export function SignView({ resident: serverResident, projectName, agreement }: SignViewProps) {
  const router = useRouter();
  const { markSigned } = useMockSession();
  const { resident, isSigned } = useResidentStatus(serverResident);
  const [error, setError] = useState("");
  const signatureRef = useRef<SignatureCanvasHandle>(null);
  const [step, setStep] = useState<Step>("form");
  const [accepted, setAccepted] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const firstName = resident.name.split(" ")[0];

  async function handleSubmit() {
    const signatureImage = signatureRef.current?.toDataUrl();
    if (!signatureImage) return;

    setError("");
    setStep("submitting");
    // Server action: stores the signature (image + hash, IP, user agent); DB triggers mark the resident signed.
    const result = await signAgreement(signatureImage);
    if (!result.ok) {
      setError(result.error);
      setStep("form");
      return;
    }
    markSigned();
    setStep("success");
    router.refresh();
  }

  if (step === "success") {
    return (
      <ResidentLayout active="sign">
        <Card>
          <div className="sign-result">
            <motion.div
              className="success-check"
              initial={{ scale: 0, rotate: -30 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 14 }}
              aria-hidden="true"
            >
              ✓
            </motion.div>
            <h1 className="section-title">החתימה הושלמה בהצלחה!</h1>
            <p className="muted">תודה, {firstName}. אישור נשלח למייל שלך.</p>
            <LinkButton href="/dashboard">חזרה לדשבורד</LinkButton>
          </div>
        </Card>
      </ResidentLayout>
    );
  }

  if (isSigned && step === "form") {
    return (
      <ResidentLayout active="sign">
        <Card>
          <div className="sign-result">
            <div className="success-check" aria-hidden="true">
              ✓
            </div>
            <h1 className="section-title">כבר חתמת על ההסכם</h1>
            <p className="muted">
              ההסכם נחתם ב-{formatHebrewDate(resident.signedAt)}. העתק חתום נמצא בעמוד המסמכים.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 10 }}>
              <LinkButton href="/dashboard">חזרה לדשבורד</LinkButton>
              <LinkButton href="/documents" variant="secondary">
                למסמכים
              </LinkButton>
            </div>
          </div>
        </Card>
      </ResidentLayout>
    );
  }

  if (!agreement || agreement.content.length === 0) {
    return (
      <ResidentLayout active="sign">
        <Card>
          <div className="sign-result">
            <h1 className="section-title">ההסכם עדיין לא מוכן לחתימה</h1>
            <p className="muted">נעדכן אותך ברגע שהחברה היזמית תפרסם את ההסכם.</p>
            <LinkButton href="/dashboard">חזרה לדשבורד</LinkButton>
          </div>
        </Card>
      </ResidentLayout>
    );
  }

  const canSubmit = accepted && hasSignature && step === "form";

  return (
    <ResidentLayout active="sign">
      <div className="sign-layout">
        <Link className="muted back-link" href="/dashboard">
          → חזרה לדשבורד
        </Link>
        <h1 className="section-title">חתימה על הסכם</h1>

        <Card>
          <div style={{ display: "grid", gap: 16, padding: 24 }}>
            <h2 style={{ margin: 0 }}>
              {agreement.title} — פרויקט &quot;{projectName}&quot;
            </h2>
            <div className="agreement-scroll" tabIndex={0} aria-label="טקסט ההסכם">
              {agreement.content.map((section) => (
                <section key={section.title}>
                  <h3>{section.title}</h3>
                  <p>{section.body}</p>
                </section>
              ))}
            </div>
          </div>
        </Card>

        <Card>
          <div style={{ display: "grid", gap: 14, padding: 24 }}>
            <div className="row-between">
              <h2 style={{ margin: 0 }}>חתימה דיגיטלית</h2>
              <Button type="button" variant="ghost" onClick={() => signatureRef.current?.clear()} disabled={!hasSignature}>
                נקה
              </Button>
            </div>
            <SignatureCanvas ref={signatureRef} onChange={setHasSignature} />
          </div>
        </Card>

        <div className="sign-footer">
          <label className="checkbox-row">
            <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} />
            <span>קראתי את ההסכם ואני מאשר/ת את תנאיו</span>
          </label>

          <Button disabled={!canSubmit} onClick={handleSubmit}>
            {step === "submitting" ? <span className="button-spinner" aria-label="שומר חתימה" /> : "✍ אישור וחתימה סופית"}
          </Button>
          {error ? (
            <p role="alert" className="form-error" style={{ textAlign: "center" }}>
              {error}
            </p>
          ) : null}
          {!canSubmit && step === "form" ? (
            <p className="muted hint">{!hasSignature ? "יש לצייר חתימה באזור המסומן." : "יש לאשר שקראת את ההסכם."}</p>
          ) : null}
        </div>
      </div>
    </ResidentLayout>
  );
}
