"use client";

import { useLandNetDec } from "@/hooks/multi-account-dashboard/useLandNetDec";
import { getLandTokenIconUrl } from "@/lib/shared/land-deed-utils";
import { LAND_PRODUCTION_TAX_RATE } from "@/lib/shared/land-net-dec";
import { dec_icon_url } from "@/lib/staticsIconUrls";
import type { LandNetDecSummary } from "@/types/land/landNetDec";
import InfoIcon from "@mui/icons-material/Info";
import { Box, Chip, CircularProgress, Tooltip, Typography } from "@mui/material";
import Divider from "@mui/material/Divider";
import { MdOutlineFactory } from "react-icons/md";

function fmt(value: number, digits = 2): string {
  return value.toLocaleString(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function signed(value: number, digits = 2): string {
  return `${value >= 0 ? "+" : ""}${fmt(value, digits)}`;
}

function TokenIcon({ token, iconUrl }: { token: string; iconUrl?: string | null }) {
  const src = iconUrl ?? getLandTokenIconUrl(token);
  if (!src) return <>{token}</>;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={token} title={token} width={18} height={18} style={{ display: "block" }} />
  );
}

function Breakdown({ data }: { data: LandNetDecSummary }) {
  return (
    <Box sx={{ p: 0.5 }}>
      <Box
        component="table"
        sx={{ borderCollapse: "collapse", "& td, & th": { px: 0.75, textAlign: "right" } }}
      >
        <thead>
          <tr>
            <Box component="th" sx={{ textAlign: "left !important" }}>
              /h
            </Box>
            <th>Produced</th>
            <th>Consumed</th>
            <th>
              <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
                <TokenIcon token="DEC" iconUrl={dec_icon_url} />
              </Box>
            </th>
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row) => (
            <tr key={row.resource}>
              <Box component="td" sx={{ textAlign: "left !important", py: 0.25 }}>
                <TokenIcon token={row.resource} />
              </Box>
              <td>{fmt(row.producedPerHour)}</td>
              <td>{fmt(row.consumedPerHour)}</td>
              <td>{row.netDecPerHour === null ? "n/a" : signed(row.netDecPerHour, 3)}</td>
            </tr>
          ))}
        </tbody>
      </Box>
      <Typography variant="caption" component="div" sx={{ mt: 0.5 }}>
        {data.worksiteCount} worksites ·{" "}
        {data.netDecPerHour === null ? "n/a" : signed(data.netDecPerHour * 24)} DEC/day
      </Typography>
      <Divider sx={{ mt: 0.5 }} />
      <Typography variant="caption" component="div">
        Production after {LAND_PRODUCTION_TAX_RATE * 100}% tax; TRIFOIL is untaxed.
      </Typography>
      <Typography variant="caption" component="div">
        Ore split is a conservative estimate.
      </Typography>
      <Typography variant="caption" component="div">
        No transfer or trade hub fees are applied.
      </Typography>
      <Typography variant="caption" component="div">
        Keep/Castle tax income excluded.
      </Typography>
      <Divider />

      {data.unpricedResources.length > 0 && (
        <Typography variant="caption" component="div">
          No price available: {data.unpricedResources.join(", ")}
        </Typography>
      )}
    </Box>
  );
}

export function LandNetDec({ username }: { username: string }) {
  const { data, loading, error } = useLandNetDec(username);

  const title = (
    <>
      <MdOutlineFactory size={18} style={{ opacity: 0.6 }} />
      <Typography variant="body2" color="text.secondary">
        Land net DEC
      </Typography>
    </>
  );

  if (loading && !data) {
    return (
      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        {title}
        <CircularProgress size={14} />
      </Box>
    );
  }

  if (error && !data) {
    return (
      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        {title}
        <Tooltip title={error}>
          <Chip label="Error" color="error" size="small" variant="outlined" />
        </Tooltip>
      </Box>
    );
  }

  // No developed worksites — nothing to show.
  if (!data || data.worksiteCount === 0) return null;

  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 1 }}>
      {title}
      <Chip
        label={data.netDecPerHour === null ? "n/a DEC/h" : `${signed(data.netDecPerHour)} DEC/h`}
        color={
          data.netDecPerHour === null ? "default" : data.netDecPerHour >= 0 ? "success" : "error"
        }
        size="small"
        sx={{ fontWeight: "bold" }}
      />
      <Tooltip title={<Breakdown data={data} />}>
        <InfoIcon fontSize="small" sx={{ cursor: "help", color: "action.active" }} />
      </Tooltip>
      {loading && <CircularProgress size={12} />}
    </Box>
  );
}
