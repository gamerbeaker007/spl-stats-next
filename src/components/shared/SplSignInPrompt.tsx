"use client";

import LoginDialog from "@/components/top-bar/LoginDialog";
import { useAuth } from "@/lib/frontend/context/AuthContext";
import { Alert, Button } from "@mui/material";
import { useState } from "react";

/**
 * Shown instead of data SPL only returns to a logged-in player, while
 * `useSplSession()` is null: for guests, and for users whose SPL token expired
 * or who logged in before the site kept one.
 */
export default function SplSignInPrompt({ what }: Readonly<{ what: string }>) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Alert
        severity="info"
        action={
          <Button color="inherit" size="small" onClick={() => setOpen(true)}>
            Sign in
          </Button>
        }
      >
        Splinterlands only shows {what} to logged-in players.
        {user ? ` Sign in once more as ${user.username} to load this.` : " Sign in to load this."}
      </Alert>
      {open && (
        <LoginDialog
          onClose={() => setOpen(false)}
          fixedUsername={user?.username}
          requireSplLogin
        />
      )}
    </>
  );
}
