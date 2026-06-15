import { type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string | number;
  change?: number;
  icon: LucideIcon;
  color: string;
  delay?: number;
}

export default function StatCard({
  title,
  value,
  change,
  icon: Icon,
  color,
  delay = 0,
}: StatCardProps) {
  const isPositive = change !== undefined && change >= 0;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl p-6",
        "bg-dark-700/60 backdrop-blur-xl border border-white/10",
        "shadow-card animate-fade-in-up"
      )}
      style={{
        animationDelay: `${delay}ms`,
        boxShadow: `0 0 30px ${color}15, 0 4px 24px rgba(0, 0, 0, 0.35)`,
      }}
    >
      <div
        className="absolute -right-12 -bottom-12 w-40 h-40 rounded-full opacity-15 blur-2xl"
        style={{ backgroundColor: color }}
      />

      <div className="relative z-10">
        <div className="flex items-start justify-between mb-4">
          <span className="text-dark-100 text-sm font-medium">{title}</span>
          <div
            className="w-11 h-11 rounded-lg flex items-center justify-center"
            style={{
              backgroundColor: `${color}20`,
              border: `1px solid ${color}40`,
            }}
          >
            <Icon className="w-5 h-5" style={{ color }} />
          </div>
        </div>

        <div className="flex items-end justify-between">
          <div className="font-mono text-3xl font-bold text-white">
            {value}
          </div>
          {change !== undefined && (
            <div
              className={cn(
                "flex items-center gap-1 text-sm font-semibold px-2 py-1 rounded-md",
                isPositive
                  ? "text-success-400 bg-success-500/10"
                  : "text-danger-400 bg-danger-500/10"
              )}
            >
              <span>{isPositive ? "↑" : "↓"}</span>
              <span>{Math.abs(change).toFixed(1)}%</span>
            </div>
          )}
        </div>
      </div>

      <div
        className="absolute right-0 bottom-0 w-24 h-24 rounded-tl-full opacity-20"
        style={{
          background: `linear-gradient(135deg, ${color}00 0%, ${color}60 100%)`,
        }}
      />
    </div>
  );
}
