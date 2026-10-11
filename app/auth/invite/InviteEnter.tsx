"use client";

import { useState } from "react";
import { APP_NAME, BrandMark } from "@/components/ui/BrandMark";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { enterWithLoginLink } from "@/lib/auth/actions";

export function InviteEnter({ token, valid, name }: { token: string; valid: boolean; name: string }) {
  const [error, setError] = useState(valid ? "" : "הקישור כבר שומש או שפג תוקפו. בקשו מהחברה קישור חדש.");
  const [isEntering, setIsEntering] = useState(false);

  async function handleEnter() {
    setIsEntering(true);
    const result = await enterWithLoginLink(token);
    if (!result.ok) {
      setIsEntering(false);
      setError(result.error);
      return;
    }
    // Full navigation so the root layout re-renders with the new session.
    window.location.assign(result.home);
  }

  return (
    <main className="auth-background">
      <Card>
        <div className="login-card">
          <div style={{ display: "grid", justifyItems: "center", gap: 10, textAlign: "center" }}>
            <span className="brand">
              <BrandMark name={APP_NAME} />
            </span>
            <h1 className="section-title" style={{ marginTop: 10 }}>
              {name ? `שלום ${name}, ברוכים הבאים` : "ברוכים הבאים לפורטל פינוי-בינוי"}
            </h1>
            <p className="muted" style={{ margin: 0 }}>
              {error ? "" : "קיבלתם קישור כניסה אישי. לחצו כדי להיכנס — הקישור עובד פעם אחת."}
            </p>
          </div>
          {error ? (
            <>
              <p role="alert" className="form-error" style={{ textAlign: "center" }}>
                {error}
              </p>
              <LinkButton href="/login" variant="secondary">
                לכניסה עם קוד במייל
              </LinkButton>
            </>
          ) : (
            <Button type="button" onClick={handleEnter} disabled={isEntering}>
              {isEntering ? "נכנסים..." : "כניסה לפורטל"}
            </Button>
          )}
        </div>
      </Card>
    </main>
  );
}
