"use client";

import { useAuth } from "@/lib/frontend/context/AuthContext";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogContent,
  Link,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useState } from "react";

interface LoginDialogProps {
  onClose: () => void;
  /** Sign in again as this account; the name can't be changed. */
  fixedUsername?: string;
  /** Opened for data only a Splinterlands login unlocks: stay open when SPL gave none. */
  requireSplLogin?: boolean;
}

/** Keychain sign-in. Mount it to open it, so every opening starts clean. */
export default function LoginDialog({
  onClose,
  fixedUsername,
  requireSplLogin = false,
}: Readonly<LoginDialogProps>) {
  const { login, clearError } = useAuth();
  const [username, setUsername] = useState(fixedUsername ?? "");
  const [error, setError] = useState<string | null>(null);
  const [signingInProgress, setSigningInProgress] = useState(false);

  const handleClose = () => {
    clearError();
    onClose();
  };

  const handleLogin = async () => {
    setError(null);
    setSigningInProgress(true);
    try {
      const splLoggedIn = await login(username.trim().toLowerCase());
      if (splLoggedIn || !requireSplLogin) {
        handleClose();
        return;
      }
      setError("Splinterlands did not confirm the login. Please try again in a moment.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    }
    setSigningInProgress(false);
  };

  return (
    <Dialog open onClose={handleClose} maxWidth="sm" fullWidth>
      <Box sx={{ pt: 3, px: 3 }}>
        <Typography variant="h6" textAlign="center">
          Sign In with Hive Keychain
        </Typography>
        <Typography variant="body2" color="text.secondary" textAlign="center">
          Sign in with your Hive account using Keychain
        </Typography>
      </Box>

      <DialogContent>
        <Stack spacing={3} sx={{ mt: 1 }}>
          <TextField
            label="Hive Username"
            value={username}
            onChange={(e) => setUsername(e.target.value.toLowerCase())}
            onKeyDown={(e) => e.key === "Enter" && username.trim() && handleLogin()}
            disabled={signingInProgress || fixedUsername !== undefined}
            fullWidth
            autoFocus
            placeholder="Enter your Hive username"
            slotProps={{ htmlInput: { style: { textTransform: "lowercase" } } }}
          />

          {error && (
            <Alert severity="error" variant="outlined">
              {error}
            </Alert>
          )}

          {signingInProgress && (
            <Stack direction="row" spacing={2} alignItems="center" justifyContent="center">
              <CircularProgress size={20} />
              <Typography variant="body2" color="text.secondary">
                Waiting for Keychain signature...
              </Typography>
            </Stack>
          )}

          <Button
            onClick={handleLogin}
            variant="contained"
            size="large"
            disabled={signingInProgress || !username.trim()}
            fullWidth
          >
            {signingInProgress ? "Signing..." : "Sign In with Keychain"}
          </Button>

          <Typography variant="caption" color="text.secondary" textAlign="center">
            By continuing, you agree to our{" "}
            <Link
              suppressHydrationWarning
              href="https://spl-stats.com/terms"
              target="_blank"
              rel="noopener noreferrer"
              variant="caption"
            >
              Terms of Service
            </Link>
            .
          </Typography>
        </Stack>
      </DialogContent>
    </Dialog>
  );
}
