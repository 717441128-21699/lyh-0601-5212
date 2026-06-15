import { cn } from "@/lib/utils";
import type {
  AlertLevel,
  AlertStatus,
  VoltageLevel,
  HealthLevel,
} from "@/types/model.types";
import {
  ALERT_LEVEL_COLORS,
  ALERT_LEVEL_LABELS,
  ALERT_STATUS_COLORS,
  ALERT_STATUS_LABELS,
  VOLTAGE_COLORS,
  HEALTH_LEVEL_CONFIG,
} from "@/utils/constants";

type StatusBadgeMode = "alertLevel" | "alertStatus" | "health" | "voltage";

interface StatusBadgeProps {
  mode: StatusBadgeMode;
  value: AlertLevel | AlertStatus | HealthLevel | VoltageLevel | number;
  showLabel?: boolean;
  pulse?: boolean;
}

function getBadgeConfig(
  mode: StatusBadgeMode,
  value: StatusBadgeProps["value"]
): { color: string; label: string } {
  switch (mode) {
    case "alertLevel": {
      const v = value as AlertLevel;
      return {
        color: ALERT_LEVEL_COLORS[v],
        label: ALERT_LEVEL_LABELS[v],
      };
    }
    case "alertStatus": {
      const v = value as AlertStatus;
      return {
        color: ALERT_STATUS_COLORS[v],
        label: ALERT_STATUS_LABELS[v],
      };
    }
    case "health": {
      if (typeof value === "number") {
        let level: HealthLevel = "DANGER";
        if (value >= 90) level = "EXCELLENT";
        else if (value >= 70) level = "GOOD";
        else if (value >= 50) level = "WARNING";
        const config = HEALTH_LEVEL_CONFIG[level];
        return {
          color: config.color,
          label: `${config.label} ${value.toFixed(1)}`,
        };
      }
      const v = value as HealthLevel;
      const config = HEALTH_LEVEL_CONFIG[v];
      return {
        color: config.color,
        label: config.label,
      };
    }
    case "voltage": {
      const v = value as VoltageLevel;
      return {
        color: VOLTAGE_COLORS[v],
        label: v,
      };
    }
  }
}

export default function StatusBadge({
  mode,
  value,
  showLabel = true,
  pulse = true,
}: StatusBadgeProps) {
  const { color, label } = getBadgeConfig(mode, value);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold",
        "border"
      )}
      style={{
        backgroundColor: `${color}15`,
        borderColor: `${color}40`,
        color,
      }}
    >
      <span className="relative flex h-2 w-2">
        {pulse && (
          <span
            className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full"
            style={{ backgroundColor: color }}
          />
        )}
        <span
          className="relative inline-flex rounded-full h-2 w-2"
          style={{ backgroundColor: color }}
        />
      </span>
      {showLabel && <span>{label}</span>}
    </span>
  );
}
