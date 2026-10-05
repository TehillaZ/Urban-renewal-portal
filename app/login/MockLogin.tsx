"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { BrandMark } from "@/components/ui/BrandMark";
import { Card } from "@/components/ui/Card";
import { OtpInput } from "@/components/ui/OtpInput";
import { mockCompany } from "@/lib/mock/data";
import { roleHome, type Role } from "@/lib/auth/roles";
import { useMockSession } from "@/lib/mock/session";

const MOCK_OTP = "123456";
const PHONE_PATTERN = /^05\d-?\d{7}$/;

// Demo login (NEXT_PUBLIC_DATA_SOURCE=mock): fixed SMS code, role picked on screen.
export function MockLogin() {
  const router = useRouter();
  const { role, setRole } = useMockSession();
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("050-1234567");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  function handleSendCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!PHONE_PATTERN.test(phone.trim())) {
      setError("מספר טלפון לא תקין. לדוגמה: 050-1234567");
      return;
    }

    setError("");
    setIsLoading(true);
    // Simulates the SMS round-trip.
    window.setTimeout(() => {
      setIsLoading(false);
      setStep("otp");
    }, 500);
  }

  function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (otp !== MOCK_OTP) {
      setError("קוד שגוי. במצב דמה הקוד הוא 123456.");
      return;
    }

    setError("");
    setIsLoading(true);
    window.setTimeout(() => router.push(roleHome[role]), 400);
  }

  return (
    <main className="auth-background">
      <Card>
        <form className="login-card" onSubmit={step === "phone" ? handleSendCode : handleLogin} noValidate>
          <div style={{ display: "grid", justifyItems: "center", gap: 10, textAlign: "center" }}>
            <BrandMark name={mockCompany.name} logoUrl={mockCompany.logoUrl} />
            <h1 className="section-title" style={{ marginTop: 10 }}>
              ברוכים הבאים לפורטל פינוי-בינוי
            </h1>
            <p className="muted" style={{ margin: 0 }}>
              {step === "phone" ? "הזינו את מספר הטלפון ונשלח אליכם קוד ב-SMS." : `שלחנו קוד בן 6 ספרות למספר ${phone}`}
            </p>
          </div>

          {step === "phone" ? (
            <label className="field-label">
              מספר טלפון
              <input
                className={`field ${error ? "invalid" : ""}`}
                type="tel"
                dir="ltr"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                aria-invalid={Boolean(error)}
              />
            </label>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              <span className="field-label">קוד אימות</span>
              <OtpInput
                value={otp}
                invalid={Boolean(error)}
                onChange={(value) => {
                  setOtp(value);
                  setError("");
                }}
              />
              <button
                type="button"
                className="link-button"
                onClick={() => {
                  setStep("phone");
                  setOtp("");
                  setError("");
                }}
              >
                שינוי מספר טלפון
              </button>
            </div>
          )}

          <label className="field-label">
            תפקיד בדמו
            <select className="field" value={role} onChange={(event) => setRole(event.target.value as Role)}>
              <option value="resident">דייר</option>
              <option value="developer">יזם</option>
              <option value="admin">אדמין</option>
            </select>
          </label>

          {error ? (
            <p role="alert" className="form-error">
              {error}
            </p>
          ) : null}

          <Button type="submit" disabled={isLoading || (step === "otp" && otp.length < 6)}>
            {isLoading ? <span className="button-spinner" aria-label="טוען" /> : step === "phone" ? "שלח קוד" : "היכנס"}
          </Button>

          <p className="muted" style={{ margin: 0, textAlign: "center", fontSize: ".85rem" }}>
            מצב דמה · קוד: 123456 · Powered by Renewal Platform
          </p>
        </form>
      </Card>
    </main>
  );
}
