import { useState } from "react";
import { Check, Clock, X, User } from "lucide-react";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/model.types";

export type StepStatus = "pending" | "active" | "done" | "rejected";

export interface StepItem {
  title: string;
  status: StepStatus;
  time?: string;
  comment?: string;
  user?: string;
  requiredRole?: UserRole;
  roleName?: string;
}

interface StepperProps {
  steps: StepItem[];
  currentUserRole?: UserRole;
  onSubmit?: (index: number, action: "approved" | "rejected", comment: string) => void;
  enableAction?: boolean;
}

const STATUS_CONFIG: Record<StepStatus, { color: string; bg: string; border: string }> = {
  done: { color: "#00C48C", bg: "#00C48C20", border: "#00C48C" },
  active: { color: "#3B82F6", bg: "#3B82F620", border: "#3B82F6" },
  pending: { color: "#6B7FA2", bg: "#1A2B4C", border: "#475C82" },
  rejected: { color: "#E53935", bg: "#E5393520", border: "#E53935" },
};

function StepIcon({ status }: { status: StepStatus }) {
  const config = STATUS_CONFIG[status];
  const Icon = status === "done" ? Check : status === "rejected" ? X : Clock;

  return (
    <div className="relative">
      <div
        className={cn(
          "w-10 h-10 rounded-full flex items-center justify-center border-2 flex-shrink-0 z-10 relative",
          status === "active" && "animate-pulse-ring"
        )}
        style={{
          backgroundColor: config.bg,
          borderColor: config.border,
          color: config.color,
        }}
      >
        <Icon className="w-5 h-5" />
      </div>
      {status === "active" && (
        <div
          className="absolute inset-0 rounded-full animate-pulse opacity-60"
          style={{ backgroundColor: config.color }}
        />
      )}
    </div>
  );
}

export default function Stepper({
  steps,
  currentUserRole,
  onSubmit,
  enableAction = true,
}: StepperProps) {
  const [comments, setComments] = useState<Record<number, string>>({});

  const handleSubmit = (index: number, action: "approved" | "rejected") => {
    onSubmit?.(index, action, comments[index] ?? "");
  };

  const isCurrentStepForUser = (step: StepItem) => {
    if (!currentUserRole || !enableAction) return false;
    return step.status === "active" && step.requiredRole === currentUserRole;
  };

  return (
    <div className="relative">
      {steps.map((step, index) => {
        const config = STATUS_CONFIG[step.status];
        const isLast = index === steps.length - 1;
        const canAction = isCurrentStepForUser(step);

        return (
          <div key={index} className="relative flex gap-4 pb-6 last:pb-0">
            <div className="flex flex-col items-center">
              <StepIcon status={step.status} />
              {!isLast && (
                <div
                  className="flex-1 w-0.5 mt-2"
                  style={{
                    background: step.status === "done" || step.status === "active"
                      ? `linear-gradient(to bottom, ${config.border} 0%, ${STATUS_CONFIG[steps[index + 1].status].border} 100%)`
                      : "#2A3F66",
                  }}
                />
              )}
            </div>

            <div className="flex-1 min-w-0 pb-2">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white text-base">
                      {step.title}
                    </span>
                    {step.roleName && (
                      <span
                        className="text-xs px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor: `${config.color}15`,
                          color: config.color,
                          border: `1px solid ${config.color}40`,
                        }}
                      >
                        {step.roleName}
                      </span>
                    )}
                  </div>
                  {step.user && (
                    <div className="flex items-center gap-1 mt-1 text-sm text-dark-200">
                      <User className="w-3.5 h-3.5" />
                      <span>{step.user}</span>
                    </div>
                  )}
                </div>
                {step.time && (
                  <span className="text-xs text-dark-300 whitespace-nowrap">
                    {step.time}
                  </span>
                )}
              </div>

              {step.comment && (
                <div
                  className="mt-3 p-3 rounded-lg text-sm text-dark-100"
                  style={{
                    backgroundColor: step.status === "rejected"
                      ? "#E5393510"
                      : "#0F1E38",
                    border: `1px solid ${step.status === "rejected" ? "#E5393530" : "#2A3F66"}`,
                  }}
                >
                  {step.comment}
                </div>
              )}

              {canAction && (
                <div className="mt-4 space-y-3">
                  <textarea
                    value={comments[index] ?? ""}
                    onChange={(e) =>
                      setComments({ ...comments, [index]: e.target.value })
                    }
                    placeholder="请输入审批意见..."
                    rows={3}
                    className={cn(
                      "w-full px-3 py-2 rounded-lg text-sm text-white",
                      "bg-dark-700 border border-dark-600 placeholder-dark-400",
                      "focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30",
                      "resize-none transition-colors duration-150"
                    )}
                  />
                  <div className="flex gap-3">
                    <button
                      onClick={() => handleSubmit(index, "rejected")}
                      className={cn(
                        "px-4 py-2 rounded-md text-sm font-medium",
                        "bg-danger-500/15 text-danger-400 hover:bg-danger-500/25",
                        "border border-danger-500/40 transition-colors duration-150"
                      )}
                    >
                      驳回
                    </button>
                    <button
                      onClick={() => handleSubmit(index, "approved")}
                      className={cn(
                        "px-4 py-2 rounded-md text-sm font-medium",
                        "bg-success-500 text-white hover:bg-success-600",
                        "transition-colors duration-150"
                      )}
                    >
                      通过
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
