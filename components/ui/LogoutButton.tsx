"use client";

import { signOut } from "@/lib/auth/actions";

// Ends the Supabase session (mock mode: just back to /login).
export function LogoutButton({ className, onClick }: { className: string; onClick?: () => void }) {
  return (
    <form action={signOut}>
      <button type="submit" className={className} onClick={onClick}>
        יציאה
      </button>
    </form>
  );
}
