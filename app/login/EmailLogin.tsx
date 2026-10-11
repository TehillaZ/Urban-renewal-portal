"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { APP_NAME, BrandMark } from "@/components/ui/BrandMark";
import { Card } from "@/components/ui/Card";
import { OtpInput } from "@/components/ui/OtpInput";
import { demoLogin, requestLoginCode, verifyLoginCode } from "@/lib/auth/actions";
import type { Role } from "@/lib/auth/roles";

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
  // Emails in MULTI_ROLE_EMAILS pick the role they enter as.
  const [canPickRole, setCanPickRole] = useState(false);
  const [role, setRole] = useState<Role>("resident");
  // A no-code demo email (DEMO_LOGIN_EMAILS, until DEMO_LOGIN_UNTIL): no code is sent — pick a role and enter.
  const [isDemo, setIsDemo] = useState(false);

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
    setCanPickRole(Boolean(result.canPickRole));
    setIsDemo(Boolean(result.demo));
    setStep("code");
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsLoading(true);
    const result = isDemo ? await demoLogin(email, role) : await verifyLoginCode(email, code, canPickRole ? role : undefined);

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
            <span className="brand"><BrandMark name={APP_NAME} /></span>
            <h1 className="section-title" style={{ marginTop: 10 }}>
              ברוכים הבאים לפורטל פינוי-בינוי
            </h1>
            <p className="muted" style={{ margin: 0 }}>
              {step === "email"
                ? "הזינו את כתובת המייל ונשלח אליכם קוד כניסה."
                : isDemo
                  ? "כניסת הדגמה — בחרו תפקיד ולחצו היכנס."
                  : `שלחנו קוד בן ${CODE_LENGTH} ספרות ל-${email}`}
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
          ) : isDemo ? (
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
                  {/* The email link can't carry the role picked here, so it logs in with the last role used. */}
                  {canPickRole ? "הקישור שבמייל נכנס בתפקיד האחרון שבחרת." : "אפשר גם ללחוץ על הקישור שבמייל."}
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

          {step === "code" && canPickRole ? (
            <label className="field-label">
              היכנס בתור
              <select className="field" value={role} onChange={(event) => setRole(event.target.value as Role)}>
                <option value="resident">דייר</option>
                <option value="developer">יזם</option>
                <option value="admin">אדמין</option>
              </select>
            </label>
          ) : null}

          {error ? (
            <p role="alert" className="form-error">
              {error}
            </p>
          ) : null}

          <Button type="submit" disabled={isLoading || (step === "email" ? !email.trim() : !isDemo && code.length < CODE_LENGTH)}>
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
