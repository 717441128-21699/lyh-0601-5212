import { useEffect, useState } from "react";
import * as echarts from "echarts";
import ReactECharts from "echarts-for-react";
import type { EChartsOption } from "echarts";
import { AlertTriangle, MapPin, Zap, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import { getHealthColor, PROVINCE_LIST } from "@/utils/constants";

export interface HeatMapDataItem {
  province: string;
  value: number;
  lineCount: number;
  alertCount: number;
  danger: number;
  warning: number;
}

interface HeatMapChartProps {
  data: HeatMapDataItem[];
  onProvinceClick?: (province: HeatMapDataItem) => void;
  height?: number | string;
  title?: string;
}

function ProvinceFallbackGrid({
  data,
  onProvinceClick,
}: {
  data: HeatMapDataItem[];
  onProvinceClick?: (province: HeatMapDataItem) => void;
}) {
  const dataMap = new Map(data.map((d) => [d.province, d]));

  return (
    <div className="w-full h-full overflow-y-auto p-4">
      <div className="mb-4 flex items-center gap-4 text-xs">
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded" style={{ backgroundColor: "#00C48C" }} />
          <span className="text-dark-200">优秀 (≥90)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded" style={{ backgroundColor: "#3B82F6" }} />
          <span className="text-dark-200">良好 (70-89)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded" style={{ backgroundColor: "#FF7A00" }} />
          <span className="text-dark-200">预警 (50-69)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded" style={{ backgroundColor: "#E53935" }} />
          <span className="text-dark-200">危险 (0-49)</span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
        {PROVINCE_LIST.map((province) => {
          const item = dataMap.get(province);
          const healthIndex = item?.value ?? 85;
          const bgColor = getHealthColor(healthIndex);
          const shortName = province.replace(/省|市|自治区|壮族|回族|维吾尔/g, "");

          return (
            <div
              key={province}
              onClick={() => item && onProvinceClick?.(item)}
              className={cn(
                "relative rounded-lg p-3 transition-all duration-200 cursor-pointer group",
                "border border-white/10 shadow-sm",
                item ? "hover:scale-105 hover:shadow-lg" : "opacity-70"
              )}
              style={{
                backgroundColor: `${bgColor}18`,
                borderColor: `${bgColor}50`,
              }}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" style={{ color: bgColor }} />
                  <span className="text-sm font-semibold text-white">{shortName}</span>
                </div>
                <span
                  className="text-xs font-mono font-bold px-1.5 py-0.5 rounded"
                  style={{ backgroundColor: `${bgColor}30`, color: bgColor }}
                >
                  {healthIndex.toFixed(0)}
                </span>
              </div>

              {item && (
                <div className="space-y-1.5 mt-2 pt-2 border-t border-white/5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1 text-dark-300">
                      <Zap className="w-3 h-3" /> 线路
                    </span>
                    <span className="text-white font-medium">{item.lineCount}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1 text-dark-300">
                      <AlertTriangle className="w-3 h-3 text-warning-500" /> 告警
                    </span>
                    <span
                      className={cn(
                        "font-medium",
                        item.alertCount > 0 ? "text-warning-400" : "text-dark-300"
                      )}
                    >
                      {item.alertCount}
                    </span>
                  </div>
                  {(item.danger > 0 || item.warning > 0) && (
                    <div className="flex items-center gap-2 text-[10px] pt-1">
                      {item.danger > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-danger-500/20 text-danger-400">
                          危{item.danger}
                        </span>
                      )}
                      {item.warning > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-warning-500/20 text-warning-400">
                          警{item.warning}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {!item && (
                <div className="text-[11px] text-dark-400 mt-1">暂无数据</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function HeatMapChart({
  data,
  onProvinceClick,
  height = 500,
  title,
}: HeatMapChartProps) {
  const [useFallback, setUseFallback] = useState(false);
  const [mapLoaded, setMapLoaded] = useState(false);

  useEffect(() => {
    try {
      const registered = echarts.getMap("china");
      if (registered) {
        setMapLoaded(true);
        setUseFallback(false);
        return;
      }
      setUseFallback(true);
    } catch {
      setUseFallback(true);
    }
  }, []);

  const dataMap = new Map(data.map((d) => [d.province, d]));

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
      trigger: "item",
      backgroundColor: "rgba(10, 22, 40, 0.95)",
      borderColor: "#2A3F66",
      borderWidth: 1,
      textStyle: {
        color: "#E4E8EF",
      },
      formatter: (params: unknown) => {
        const p = params as { name: string; value: number | number[]; color?: string };
        const item = dataMap.get(p.name);
        if (!item) {
          return `<div style="font-weight:600">${p.name}</div><div style="color:#95A3BC;margin-top:4px">暂无数据</div>`;
        }
        const healthColor = getHealthColor(item.value);
        return `
          <div style="font-weight:600;font-size:14px;margin-bottom:8px;display:flex;align-items:center;gap:6px">
            <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${healthColor}"></span>
            ${item.province}
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:24px;margin-bottom:4px">
            <span style="color:#95A3BC">健康指数</span>
            <b style="color:${healthColor};font-family:monospace;font-size:16px">${item.value.toFixed(1)}</b>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:24px;margin-bottom:4px">
            <span style="color:#95A3BC">输电线路</span>
            <b style="color:#E4E8EF">${item.lineCount} 条</b>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:24px;margin-bottom:4px">
            <span style="color:#95A3BC">告警总数</span>
            <b style="color:#FF7A00">${item.alertCount}</b>
          </div>
          <div style="border-top:1px solid #2A3F66;margin-top:8px;padding-top:8px;display:flex;gap:12px;font-size:12px">
            <span style="color:#E53935">危险: ${item.danger}</span>
            <span style="color:#FF7A00">预警: ${item.warning}</span>
          </div>
        `;
      },
    },
    visualMap: {
      type: "continuous",
      min: 0,
      max: 100,
      left: 20,
      bottom: 30,
      calculable: true,
      orient: "horizontal",
      itemWidth: 20,
      itemHeight: 140,
      text: ["优秀", "危险"],
      textStyle: {
        color: "#95A3BC",
        fontSize: 12,
      },
      inRange: {
        color: ["#E53935", "#FF7A00", "#FFB800", "#3B82F6", "#00C48C"],
      },
      splitNumber: 4,
      pieces: [
        { gte: 90, lte: 100, label: "优秀", color: "#00C48C" },
        { gte: 70, lt: 90, label: "良好", color: "#3B82F6" },
        { gte: 50, lt: 70, label: "预警", color: "#FF7A00" },
        { gte: 0, lt: 50, label: "危险", color: "#E53935" },
      ],
    },
    geo: {
      map: "china",
      roam: true,
      zoom: 1.2,
      center: [105, 36],
      label: {
        show: false,
      },
      itemStyle: {
        areaColor: "#0F1E38",
        borderColor: "#2A3F66",
        borderWidth: 1,
      },
      emphasis: {
        itemStyle: {
          areaColor: "#1A2B4C",
        },
        label: {
          show: true,
          color: "#E4E8EF",
          fontSize: 12,
        },
      },
    },
    series: [
      {
        name: "健康指数",
        type: "map",
        map: "china",
        geoIndex: 0,
        data: data.map((d) => ({
          name: d.province,
          value: d.value,
          itemStyle: {
            areaColor: getHealthColor(d.value),
          },
        })),
      },
    ],
  };

  const handleEvents = onProvinceClick
    ? {
        click: (params: { name: string }) => {
          const item = dataMap.get(params.name);
          if (item) onProvinceClick(item);
        },
      }
    : undefined;

  return (
    <div
      className="w-full rounded-lg overflow-hidden bg-dark-700/40 border border-dark-600"
      style={{ height }}
    >
      {useFallback || !mapLoaded ? (
        <ProvinceFallbackGrid data={data} onProvinceClick={onProvinceClick} />
      ) : (
        <ReactECharts
          option={option}
          style={{ height: "100%", width: "100%" }}
          opts={{ renderer: "canvas" }}
          onEvents={handleEvents}
          notMerge={true}
        />
      )}

      {!useFallback && mapLoaded && data.length > 0 && (
        <div className="absolute top-4 right-4 flex items-center gap-2 px-3 py-2 rounded-lg bg-dark-800/90 backdrop-blur-sm border border-dark-600">
          <Shield className="w-4 h-4 text-success-400" />
          <span className="text-xs text-dark-100">
            已覆盖 <b className="text-white">{data.length}</b> / {PROVINCE_LIST.length} 省份
          </span>
        </div>
      )}
    </div>
  );
}
