"use client";

import LoginDialog from "@/components/top-bar/LoginDialog";
import { useAuth } from "@/lib/frontend/context/AuthContext";
import { Logout as LogoutIcon } from "@mui/icons-material";
import { Avatar, Box, Button, CircularProgress, Menu, MenuItem, Typography } from "@mui/material";
import Image from "next/image";
import { useState } from "react";

export default function LoginComponent() {
  const { user, loading: authLoading, logout } = useAuth();

  const [loginDialogOpen, setLoginDialogOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const handleLoginClick = (event: React.MouseEvent<HTMLElement>) => {
    if (user) {
      setAnchorEl(event.currentTarget);
    } else {
      setLoginDialogOpen(true);
    }
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = async () => {
    handleMenuClose();
    await logout();
  };

  // Show loading state from useAuth on initial app load
  if (authLoading) {
    return (
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          p: 1,
        }}
      >
        <CircularProgress size={20} />
      </Box>
    );
  }

  return (
    <>
      <Box
        onClick={handleLoginClick}
        sx={{
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          gap: 1,
          p: 1,
          borderRadius: 1,
          outline: "none",
          "&:hover": {
            backgroundColor: "action.hover",
          },
          "&:focus": {
            boxShadow: "none",
            outline: "none",
          },
        }}
        tabIndex={0}
      >
        {user?.username ? (
          <>
            <Avatar sx={{ width: 32, height: 32 }}>
              <Image
                src={`https://images.hive.blog/u/${user.username}/avatar`}
                alt={user.username}
                width={32}
                height={32}
              />
            </Avatar>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
                {user.username}
              </Box>
            </Typography>
          </>
        ) : (
          <Button variant="outlined" size="small">
            Login
          </Button>
        )}
      </Box>

      {/* User Menu (when logged in) */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
        transformOrigin={{
          vertical: "top",
          horizontal: "right",
        }}
      >
        <MenuItem onClick={handleLogout}>
          <LogoutIcon sx={{ mr: 1 }} fontSize="small" />
          Logout
        </MenuItem>
      </Menu>

      {loginDialogOpen && <LoginDialog onClose={() => setLoginDialogOpen(false)} />}
    </>
  );
}
