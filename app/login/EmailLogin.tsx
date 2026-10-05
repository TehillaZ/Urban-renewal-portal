"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { BrandMark } from "@/components/ui/BrandMark";
import { Card } from "@/components/ui/Card";
import { OtpInput } from "@/components/ui/OtpInput";
import { requestLoginCode, verifyLoginCode } from "@/lib/auth/actions";
import { mockCompany } from "@/lib/mock/data";

// Must match Supabase → Authentication → Sign In / Providers → Email → "Email OTP Length".
const CODE_LENGTH = 6;

// Real login (Supabase Auth): email → one-time code by email → session cookie. The role comes from the database.
export function EmailLogin({ initialError = "" }: { initialError?: string }) {
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState(initialError);
  const [isLoading, setIsLoading] = useState(false);
  // Local dev only: the email couldn't be sent (Resend test mode), so the server returned the code to show here.
  const [devCode, setDevCode] = useState("");

  async function handleSendCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsLoading(true);
    const result = await requestLoginCode(email);
    setIsLoading(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }
    setCode("");
    setDevCode(result.devCode ?? "");
    setStep("code");
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsLoading(true);
    const result = await verifyLoginCode(email, code);

    if (!result.ok) {
      setIsLoading(false);
      setError(result.error);
      return;
    }
    // Full navigation so the root layout re-renders with the new session.
    window.location.assign(result.home);
  }

  return (
    <main className="auth-background">
      <Card>
        <form className="login-card" onSubmit={step === "email" ? handleSendCode : handleLogin} noValidate>
          <div style={{ display: "grid", justifyItems: "center", gap: 10, textAlign: "center" }}>
            <BrandMark name={mockCompany.name} logoUrl={mockCompany.logoUrl} />
            <h1 className="section-title" style={{ marginTop: 10 }}>
              ברוכים הבאים לפורטל פינוי-בינוי
            </h1>
            <p className="muted" style={{ margin: 0 }}>
              {step === "email" ? "הזינו את כתובת המייל ונשלח אליכם קוד כניסה." : `שלחנו קוד בן ${CODE_LENGTH} ספרות ל-${email}`}
            </p>
          </div>

          {step === "email" ? (
            <label className="field-label">
              מייל
              <input
                className={`field ${error ? "invalid" : ""}`}
                type="email"
                dir="ltr"
                inputMode="email"
                autoComplete="email"
                placeholder="name@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                aria-invalid={Boolean(error)}
                required
              />
            </label>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              <span className="field-label">קוד אימות</span>
              <OtpInput
                value={code}
                length={CODE_LENGTH}
                invalid={Boolean(error)}
                onChange={(value) => {
                  setCode(value);
                  setError("");
                }}
              />
              {devCode ? (
                <p className="form-error" style={{ margin: 0 }}>
                  מצב פיתוח: המייל לא נשלח (Resend במצב בדיקה). הקוד: <strong dir="ltr">{devCode}</strong>
                </p>
              ) : (
                <p className="muted" style={{ margin: 0, fontSize: ".85rem" }}>
                  אפשר גם ללחוץ על הקישור שבמייל.
                </p>
              )}
              <button
                type="button"
                className="link-button"
                onClick={() => {
                  setStep("email");
                  setError("");
                }}
              >
                שינוי מייל
              </button>
            </div>
          )}

          {error ? (
            <p role="alert" className="form-error">
              {error}
            </p>
          ) : null}

          <Button type="submit" disabled={isLoading || (step === "email" ? !email.trim() : code.length < CODE_LENGTH)}>
            {isLoading ? <span className="button-spinner" aria-label="טוען" /> : step === "email" ? "שלח קוד" : "היכנס"}
          </Button>

          <p className="muted" style={{ margin: 0, textAlign: "center", fontSize: ".85rem" }}>
            Powered by Renewal Platform
          </p>
        </form>
      </Card>
    </main>
  );
}
