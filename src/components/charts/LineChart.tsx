import ReactECharts from "echarts-for-react";
import type { EChartsOption } from "echarts";

export interface LineSeries {
  name: string;
  data: number[];
  color?: string;
  smooth?: boolean;
  areaStyle?: boolean;
}

interface LineChartProps {
  xData: string[];
  series: LineSeries[];
  yAxisName?: string;
  threshold?: number;
  height?: number | string;
  title?: string;
  showLegend?: boolean;
}

const DEFAULT_COLORS = ["#1E6FFF", "#00C48C", "#FF7A00", "#8B5CF6", "#EF4444", "#06B6D4"];

export default function LineChart({
  xData,
  series,
  yAxisName,
  threshold,
  height = 320,
  title,
  showLegend = true,
}: LineChartProps) {
  const option: EChartsOption = {
    backgroundColor: "transparent",
    color: series.map((s, i) => s.color || DEFAULT_COLORS[i % DEFAULT_COLORS.length]),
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
      backgroundColor: "rgba(10, 22, 40, 0.95)",
      borderColor: "#2A3F66",
      borderWidth: 1,
      textStyle: {
        color: "#E4E8EF",
      },
      axisPointer: {
        type: "cross",
        lineStyle: {
          color: "#475C82",
          type: "dashed",
        },
      },
    },
    legend: showLegend
      ? {
          textStyle: {
            color: "#95A3BC",
          },
          top: title ? 30 : 5,
          right: 10,
          icon: "roundRect",
          itemWidth: 16,
          itemHeight: 8,
          itemGap: 20,
        }
      : undefined,
    grid: {
      left: 50,
      right: 30,
      top: showLegend ? (title ? 70 : 45) : title ? 45 : 20,
      bottom: 40,
      containLabel: true,
    },
    xAxis: {
      type: "category",
      boundaryGap: false,
      data: xData,
      axisLine: {
        lineStyle: {
          color: "#2A3F66",
        },
      },
      axisLabel: {
        color: "#95A3BC",
        fontSize: 12,
      },
      axisTick: {
        show: false,
      },
    },
    yAxis: {
      type: "value",
      name: yAxisName,
      nameTextStyle: {
        color: "#95A3BC",
        fontSize: 12,
      },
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
    series: [
      ...series.map((s, i) => {
        const baseColor = s.color || DEFAULT_COLORS[i % DEFAULT_COLORS.length];
        return {
          name: s.name,
          type: "line",
          data: s.data,
          smooth: s.smooth ?? true,
          symbol: "circle",
          symbolSize: 6,
          showSymbol: false,
          lineStyle: {
            width: 3,
            color: baseColor,
          },
          itemStyle: {
            color: baseColor,
            borderWidth: 2,
            borderColor: "#0A1628",
          },
          emphasis: {
            focus: "series",
            itemStyle: {
              symbolSize: 10,
            },
          },
          areaStyle: s.areaStyle
            ? {
                color: {
                  type: "linear",
                  x: 0,
                  y: 0,
                  x2: 0,
                  y2: 1,
                  colorStops: [
                    { offset: 0, color: `${baseColor}50` },
                    { offset: 1, color: `${baseColor}05` },
                  ],
                },
              }
            : undefined,
        };
      }),
      ...(threshold !== undefined
        ? [
            {
              name: "阈值",
              type: "line",
              data: xData.map(() => threshold),
              symbol: "none",
              lineStyle: {
                color: "#EF4444",
                type: "dashed",
                width: 2,
              },
              markLine: undefined,
            } as EChartsOption["series"],
          ]
        : []),
    ] as EChartsOption["series"],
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
