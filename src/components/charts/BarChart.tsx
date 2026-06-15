import ReactECharts from "echarts-for-react";
import type { EChartsOption } from "echarts";

export interface BarDataItem {
  name: string;
  value: number;
  extraInfo?: string | number;
}

interface BarChartProps {
  data: BarDataItem[];
  colorFn?: (rank: number) => string;
  showRankMedal?: boolean;
  height?: number | string;
  title?: string;
  sortDescending?: boolean;
}

const DEFAULT_COLORS = ["#1E6FFF", "#00C48C", "#FF7A00", "#8B5CF6", "#EF4444", "#06B6D4", "#FFAB00", "#7B61FF"];
const MEDALS = ["🥇", "🥈", "🥉"];

const defaultColorFn = (rank: number) => DEFAULT_COLORS[(rank - 1) % DEFAULT_COLORS.length];

export default function BarChart({
  data,
  colorFn = defaultColorFn,
  showRankMedal = true,
  height,
  title,
  sortDescending = true,
}: BarChartProps) {
  const sortedData = [...data].sort((a, b) =>
    sortDescending ? b.value - a.value : a.value - b.value
  );

  const labels = sortedData.map((item, index) => {
    if (showRankMedal && index < 3) {
      return `${MEDALS[index]} ${item.name}`;
    }
    return `${index + 1}. ${item.name}`;
  });

  const values = sortedData.map((item) => item.value);
  const maxValue = Math.max(...values, 1);
  const colors = sortedData.map((_, i) => colorFn(sortDescending ? i + 1 : sortedData.length - i));

  const chartHeight = height ?? Math.max(320, sortedData.length * 50 + 80);

  const option: EChartsOption = {
    backgroundColor: "transparent",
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
      trigger: "axis",
      axisPointer: {
        type: "shadow",
      },
      backgroundColor: "rgba(10, 22, 40, 0.95)",
      borderColor: "#2A3F66",
      borderWidth: 1,
      textStyle: {
        color: "#E4E8EF",
      },
      formatter: (params: unknown) => {
        const p = (params as { name: string; data: number; color: string; dataIndex: number }[])[0];
        const idx = p.dataIndex;
        const extra = sortedData[idx].extraInfo;
        return `
          <div style="font-weight:600;margin-bottom:4px">${sortedData[idx].name}</div>
          <div style="display:flex;align-items:center;gap:8px">
            <span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${p.color}"></span>
            <span>数值：<b>${p.data}</b></span>
          </div>
          ${extra !== undefined ? `<div style="margin-top:4px;color:#95A3BC">${extra}</div>` : ""}
        `;
      },
    },
    grid: {
      left: 100,
      right: 60,
      top: title ? 50 : 20,
      bottom: 20,
      containLabel: false,
    },
    xAxis: {
      type: "value",
      max: maxValue * 1.15,
      axisLine: {
        show: false,
      },
      axisLabel: {
        color: "#95A3BC",
        fontSize: 12,
      },
      axisTick: {
        show: false,
      },
      splitLine: {
        lineStyle: {
          color: "#1A2B4C",
          type: "dashed",
        },
      },
    },
    yAxis: {
      type: "category",
      data: labels,
      inverse: true,
      axisLine: {
        lineStyle: {
          color: "#2A3F66",
        },
      },
      axisLabel: {
        color: "#E4E8EF",
        fontSize: 13,
        align: "right",
        margin: 12,
      },
      axisTick: {
        show: false,
      },
    },
    series: [
      {
        type: "bar",
        data: sortedData.map((item, i) => ({
          value: item.value,
          itemStyle: {
            color: {
              type: "linear",
              x: 0,
              y: 0,
              x2: 1,
              y2: 0,
              colorStops: [
                { offset: 0, color: `${colors[i]}FF` },
                { offset: 1, color: `${colors[i]}60` },
              ],
            },
            borderRadius: [0, 4, 4, 0],
          },
        })),
        barWidth: "60%",
        label: {
          show: true,
          position: "right",
          color: "#E4E8EF",
          fontSize: 13,
          fontWeight: 600,
          distance: 10,
          formatter: (params: unknown) => {
            const p = params as { data: number | { value: number } };
            const v = typeof p.data === "number" ? p.data : p.data.value;
            return String(v);
          },
        },
        emphasis: {
          focus: "series",
          itemStyle: {
            shadowBlur: 10,
            shadowColor: "rgba(30, 111, 255, 0.5)",
          },
        },
      },
    ],
  };

  return (
    <ReactECharts
      option={option}
      style={{ height: chartHeight, width: "100%" }}
      opts={{ renderer: "canvas" }}
      notMerge={true}
    />
  );
}
