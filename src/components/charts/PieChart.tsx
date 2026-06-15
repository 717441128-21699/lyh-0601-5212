import ReactECharts from "echarts-for-react";
import type { EChartsOption } from "echarts";

export interface PieDataItem {
  name: string;
  value: number;
  color?: string;
}

interface PieChartProps {
  data: PieDataItem[];
  radius?: [string | number, string | number];
  showLabel?: boolean;
  legend?: "top" | "bottom" | "left" | "right" | "none";
  height?: number | string;
  title?: string;
  center?: [string | number, string | number];
  roseType?: boolean;
}

const DEFAULT_COLORS = ["#1E6FFF", "#00C48C", "#FF7A00", "#8B5CF6", "#EF4444", "#06B6D4", "#FFAB00", "#7B61FF", "#94A3B8", "#22D3EE"];

export default function PieChart({
  data,
  radius = ["40%", "70%"],
  showLabel = true,
  legend = "bottom",
  height = 320,
  title,
  center = ["50%", "50%"],
  roseType = false,
}: PieChartProps) {
  const total = data.reduce((sum, d) => sum + d.value, 0);

  const legendOriented = legend === "left" || legend === "right" ? "vertical" : "horizontal";
  const legendPos: Record<string, Partial<{ left: string | number; right: string | number; top: string | number; bottom: string | number; center: string[] }>> = {
    top: { top: 10, left: "center" },
    bottom: { bottom: 10, left: "center" },
    left: { left: 10, top: "center" },
    right: { right: 10, top: "center" },
  };

  const option: EChartsOption = {
    backgroundColor: "transparent",
    color: data.map((d, i) => d.color || DEFAULT_COLORS[i % DEFAULT_COLORS.length]),
    title: title
      ? {
          text: title,
          textStyle: {
            color: "#E4E8EF",
            fontSize: 14,
            fontWeight: 600,
          },
          left: 0,
          top: 0,
        }
      : undefined,
    tooltip: {
      trigger: "item",
      backgroundColor: "rgba(10, 22, 40, 0.95)",
      borderColor: "#2A3F66",
      borderWidth: 1,
      textStyle: {
        color: "#E4E8EF",
      },
      formatter: (params: unknown) => {
        const p = params as { name: string; value: number; percent: number; color: string };
        const pct = total > 0 ? ((p.value / total) * 100).toFixed(1) : "0";
        return `
          <div style="font-weight:600;margin-bottom:4px">${p.name}</div>
          <div style="display:flex;align-items:center;gap:8px">
            <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${p.color}"></span>
            <span>数值：<b>${p.value}</b> (${pct}%)</span>
          </div>
        `;
      },
    },
    legend: legend !== "none"
      ? {
          ...legendPos[legend],
          orient: legendOriented,
          textStyle: {
            color: "#95A3BC",
            fontSize: 12,
          },
          icon: "circle",
          itemWidth: 10,
          itemHeight: 10,
          itemGap: 16,
          type: "scroll",
        }
      : undefined,
    series: [
      {
        type: "pie",
        radius,
        center,
        avoidLabelOverlap: true,
        roseType: roseType ? "area" : undefined,
        itemStyle: {
          borderRadius: 6,
          borderColor: "#0A1628",
          borderWidth: 2,
        },
        label: showLabel
          ? {
              show: true,
              color: "#E4E8EF",
              fontSize: 12,
              formatter: (params: unknown) => {
                const p = params as { name: string; value: number; percent: number };
                const pct = total > 0 ? ((p.value / total) * 100).toFixed(1) : "0";
                return total > 0 && p.value / total > 0.05
                  ? `${p.name}\n${pct}%`
                  : "";
              },
              lineHeight: 18,
            }
          : { show: false },
        labelLine: showLabel
          ? {
              show: true,
              lineStyle: {
                color: "#475C82",
              },
              length: 12,
              length2: 10,
            }
          : { show: false },
        emphasis: {
          scale: true,
          scaleSize: 8,
          label: {
            show: true,
            fontSize: 14,
            fontWeight: 600,
          },
          itemStyle: {
            shadowBlur: 20,
            shadowOffsetX: 0,
            shadowColor: "rgba(0, 0, 0, 0.5)",
          },
        },
        data: data.map((d, i) => ({
          name: d.name,
          value: d.value,
          itemStyle: d.color
            ? {
                color: {
                  type: "radial",
                  x: 0.5,
                  y: 0.5,
                  r: 0.8,
                  colorStops: [
                    { offset: 0, color: `${d.color}DD` },
                    { offset: 1, color: `${d.color}99` },
                  ],
                },
              }
            : {
                color: {
                  type: "radial",
                  x: 0.5,
                  y: 0.5,
                  r: 0.8,
                  colorStops: [
                    { offset: 0, color: `${DEFAULT_COLORS[i % DEFAULT_COLORS.length]}DD` },
                    { offset: 1, color: `${DEFAULT_COLORS[i % DEFAULT_COLORS.length]}99` },
                  ],
                },
              },
        })),
      },
    ],
  };

  return (
    <ReactECharts
      option={option}
      style={{ height, width: "100%" }}
      opts={{ renderer: "canvas" }}
      notMerge={true}
    />
  );
}
