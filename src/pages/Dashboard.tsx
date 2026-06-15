import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Zap,
  Activity,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  ChevronDown,
  Eye,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import PageContainer from '@/components/layout/PageContainer';
import StatCard from '@/components/common/StatCard';
import HeatMapChart, { type HeatMapDataItem } from '@/components/charts/HeatMapChart';
import BarChart, { type BarDataItem } from '@/components/charts/BarChart';
import PieChart, { type PieDataItem } from '@/components/charts/PieChart';
import DataTable, { type Column } from '@/components/common/DataTable';
import StatusBadge from '@/components/common/StatusBadge';
import { useDashboardStore } from '@/store/dashboardStore';
import {
  PROVINCE_LIST,
  VOLTAGE_LEVELS,
  ALERT_LEVEL_COLORS,
  ALERT_STATUS_LABELS,
  ALERT_STATUS_COLORS,
  ALERT_TYPE_LABELS,
  getHealthColor,
} from '@/utils/constants';
import { formatNumber, formatDateTime } from '@/utils/format';
import type { Alert, VoltageLevel } from '@/types/model.types';

const TIME_RANGES = [
  { key: 'today', label: '今日' },
  { key: 'yesterday', label: '昨日' },
  { key: '7d', label: '近7天' },
  { key: '30d', label: '近30天' },
] as const;

const HAZARD_TYPES = [
  { key: 'icing', label: '覆冰', color: '#06B6D4' },
  { key: 'overload', label: '过载', color: '#EF4444' },
  { key: 'insulator', label: '绝缘子', color: '#8B5CF6' },
  { key: 'foreign', label: '异物', color: '#FF7A00' },
  { key: 'foundation', label: '基础', color: '#00C48C' },
];

function SkeletonCard({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'rounded-xl bg-dark-700/60 border border-white/10 overflow-hidden',
        className
      )}
    >
      <div
        className="h-full w-full animate-shimmer"
        style={{
          background:
            'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.04) 50%, rgba(255,255,255,0) 100%)',
          backgroundSize: '1000px 100%',
        }}
      />
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const {
    summary,
    provinceHealth,
    topRisks,
    recentAlerts,
    loading,
    fetchAll,
  } = useDashboardStore();

  const [selectedProvince, setSelectedProvince] = useState<string>('全国');
  const [selectedVoltages, setSelectedVoltages] = useState<VoltageLevel[]>([]);
  const [timeRange, setTimeRange] = useState<(typeof TIME_RANGES)[number]['key']>('7d');
  const [provinceDropdownOpen, setProvinceDropdownOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchAll();
    } finally {
      setTimeout(() => setRefreshing(false), 600);
    }
  };

  const toggleVoltage = (v: VoltageLevel) => {
    setSelectedVoltages((prev) =>
      prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v]
    );
  };

  const heatmapData: HeatMapDataItem[] = useMemo(
    () =>
      provinceHealth.map((p) => ({
        province: p.province,
        value: p.avgHealthIndex,
        lineCount: p.lineCount,
        alertCount: p.alertCount,
        danger: p.dangerCount,
        warning: p.warningCount,
      })),
    [provinceHealth]
  );

  const handleProvinceClick = (p: HeatMapDataItem) => {
    console.log('Province clicked:', p);
    setSelectedProvince(p.province);
  };

  const barData: BarDataItem[] = useMemo(
    () =>
      topRisks.slice(0, 10).map((line) => ({
        name: line.name,
        value: Math.round(line.faultProbability * 100),
        extraInfo: `${line.province} · ${line.voltageLevel} · 健康指数 ${line.healthIndex.toFixed(1)}`,
      })),
    [topRisks]
  );

  const pieData: PieDataItem[] = useMemo(() => {
    const total = recentAlerts.length || 1;
    const base = Math.max(1, Math.floor(total / 5));
    return HAZARD_TYPES.map((t, i) => ({
      name: t.label,
      value: base + Math.floor(Math.random() * base) + i,
      color: t.color,
    }));
  }, [recentAlerts]);

  const alertColumns: Column<Alert>[] = [
    {
      key: 'level',
      title: '级别',
      width: 100,
      render: (row) => (
        <StatusBadge mode="alertLevel" value={row.level} />
      ),
    },
    {
      key: 'lineName',
      title: '线路名称',
      render: (row) => (
        <span className="text-white font-medium">{row.lineName}</span>
      ),
    },
    {
      key: 'voltageLevel',
      title: '电压等级',
      width: 100,
      render: (row) => (
        <StatusBadge mode="voltage" value={row.voltageLevel} showLabel={true} pulse={false} />
      ),
    },
    {
      key: 'type',
      title: '预警类型',
      width: 110,
      render: (row) => (
        <span
          className="px-2 py-1 rounded text-xs font-medium"
          style={{
            backgroundColor:
              row.type === 'OVERLOAD' ? 'rgba(239, 68, 68, 0.12)' : 'rgba(6, 182, 212, 0.12)',
            color: row.type === 'OVERLOAD' ? '#F06262' : '#06B6D4',
          }}
        >
          {ALERT_TYPE_LABELS[row.type] || row.type}
        </span>
      ),
    },
    {
      key: 'triggerTime',
      title: '触发时间',
      width: 160,
      render: (row) => (
        <span className="text-dark-200 font-mono text-xs">
          {formatDateTime(row.triggerTime)}
        </span>
      ),
    },
    {
      key: 'status',
      title: '状态',
      width: 100,
      render: (row) => (
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border"
          style={{
            backgroundColor: `${ALERT_STATUS_COLORS[row.status]}15`,
            borderColor: `${ALERT_STATUS_COLORS[row.status]}40`,
            color: ALERT_STATUS_COLORS[row.status],
          }}
        >
          {ALERT_STATUS_LABELS[row.status]}
        </span>
      ),
    },
    {
      key: 'action',
      title: '操作',
      width: 110,
      align: 'center',
      render: (row) => (
        <button
          onClick={() => navigate(`/alerts/${row.id}`)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-primary-500/15 text-primary-400 hover:bg-primary-500/25 border border-primary-500/30 hover:border-primary-500/50 transition-all"
        >
          <Eye className="w-3.5 h-3.5" />
          查看详情
        </button>
      ),
    },
  ];

  return (
    <PageContainer
      title={
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-glow-sm">
            <Activity className="w-4 h-4 text-white" />
          </div>
          <span>全国输电线路健康监测看板</span>
        </div>
      }
    >
      <div className="flex flex-wrap items-center gap-3 mb-6 animate-fade-in-up">
        <div className="relative">
          <button
            onClick={() => setProvinceDropdownOpen(!provinceDropdownOpen)}
            className="flex items-center gap-2 px-4 h-10 rounded-lg bg-dark-700/80 border border-dark-600 hover:border-dark-500 text-dark-100 text-sm transition-colors"
          >
            <span className={selectedProvince !== '全国' ? 'text-white font-medium' : ''}>
              {selectedProvince}
            </span>
            <ChevronDown className={cn('w-4 h-4 text-dark-300 transition-transform', provinceDropdownOpen && 'rotate-180')} />
          </button>
          {provinceDropdownOpen && (
            <div className="absolute top-full left-0 mt-2 w-56 max-h-72 overflow-y-auto rounded-xl bg-dark-700 border border-dark-600 shadow-card z-50 py-1 animate-fade-in-up">
              <button
                onClick={() => {
                  setSelectedProvince('全国');
                  setProvinceDropdownOpen(false);
                }}
                className={cn(
                  'w-full px-4 py-2 text-left text-sm transition-colors',
                  selectedProvince === '全国'
                    ? 'bg-primary-500/15 text-primary-300'
                    : 'text-dark-100 hover:bg-dark-600'
                )}
              >
                全国
              </button>
              {PROVINCE_LIST.map((p) => (
                <button
                  key={p}
                  onClick={() => {
                    setSelectedProvince(p);
                    setProvinceDropdownOpen(false);
                  }}
                  className={cn(
                    'w-full px-4 py-2 text-left text-sm transition-colors',
                    selectedProvince === p
                      ? 'bg-primary-500/15 text-primary-300'
                      : 'text-dark-100 hover:bg-dark-600'
                  )}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {VOLTAGE_LEVELS.slice(0, 5).map((v) => {
            const selected = selectedVoltages.includes(v);
            return (
              <button
                key={v}
                onClick={() => toggleVoltage(v)}
                className={cn(
                  'px-3 h-8 rounded-full text-xs font-medium border transition-all',
                  selected
                    ? 'bg-primary-500/20 border-primary-500/50 text-primary-300'
                    : 'bg-dark-700/60 border-dark-600 text-dark-200 hover:border-dark-500 hover:text-dark-100'
                )}
              >
                {v}
              </button>
            );
          })}
        </div>

        <div className="flex items-center p-1 rounded-lg bg-dark-700/60 border border-dark-600">
          {TIME_RANGES.map((t) => (
            <button
              key={t.key}
              onClick={() => setTimeRange(t.key)}
              className={cn(
                'px-3 h-7 rounded-md text-xs font-medium transition-all',
                timeRange === t.key
                  ? 'bg-primary-500 text-white shadow-glow-sm'
                  : 'text-dark-200 hover:text-white'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1" />

        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 h-10 rounded-lg bg-dark-700/80 border border-dark-600 hover:border-dark-500 text-dark-100 text-sm transition-all disabled:opacity-60"
        >
          <RefreshCw className={cn('w-4 h-4', refreshing && 'animate-spin')} />
          刷新
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {loading.summary ? (
          Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} className="h-[140px]" />
          ))
        ) : (
          <>
            <StatCard
              title="总线路数 / 总里程"
              value={`${summary?.totalLines ?? 0} 条 · ${formatNumber(summary?.totalLengthKm ?? 0, 0)} km`}
              icon={Zap}
              color="#1E6FFF"
              delay={0}
            />
            <StatCard
              title="平均健康指数"
              value={summary?.avgHealthIndex?.toFixed(1) ?? '-'}
              change={summary?.healthIndexChange}
              icon={Activity}
              color={
                (summary?.avgHealthIndex ?? 0) >= 70 ? '#00C48C' : '#FF7A00'
              }
              delay={100}
            />
            <StatCard
              title={`在途预警 (L1 ${summary?.alertsL1 ?? 0} · L2 ${summary?.alertsL2 ?? 0})`}
              value={summary?.activeAlerts ?? 0}
              icon={AlertTriangle}
              color="#FF7A00"
              delay={200}
            />
            <StatCard
              title="巡检覆盖率"
              value={`${((summary?.inspectionCoverage ?? 0) * 100).toFixed(1)}%`}
              change={summary?.coverageChange}
              icon={CheckCircle}
              color="#06B6D4"
              delay={300}
            />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-6">
        <div className="xl:col-span-2 rounded-xl bg-dark-700/40 border border-dark-600 p-4 animate-fade-in-up" style={{ animationDelay: '200ms' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-white font-semibold flex items-center gap-2">
              <span className="w-1 h-4 rounded-full bg-primary-500" />
              全国线路健康热力图
            </h3>
          </div>
          {loading.heatmap ? (
            <SkeletonCard className="h-[500px]" />
          ) : (
            <HeatMapChart
              data={heatmapData}
              onProvinceClick={handleProvinceClick}
              height={500}
            />
          )}
        </div>

        <div className="rounded-xl bg-dark-700/40 border border-dark-600 p-4 animate-fade-in-up" style={{ animationDelay: '300ms' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-white font-semibold flex items-center gap-2">
              <span className="w-1 h-4 rounded-full bg-warning-500" />
              高风险线路 TOP10
            </h3>
            <span className="text-xs text-dark-300">单位：%</span>
          </div>
          {loading.topRisks ? (
            <SkeletonCard className="h-[500px]" />
          ) : (
            <BarChart
              data={barData}
              height={500}
              colorFn={(rank) =>
                rank <= 3 ? '#EF4444' : rank <= 6 ? '#FF7A00' : '#F59E0B'
              }
            />
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-10 gap-4">
        <div className="xl:col-span-7 rounded-xl bg-dark-700/40 border border-dark-600 p-4 animate-fade-in-up" style={{ animationDelay: '400ms' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-white font-semibold flex items-center gap-2">
              <span className="w-1 h-4 rounded-full bg-danger-500" />
              近期预警记录
              <span className="text-xs text-dark-400 font-normal ml-2">
                共 {recentAlerts.length} 条
              </span>
            </h3>
          </div>
          {loading.recentAlerts ? (
            <SkeletonCard className="h-[420px]" />
          ) : (
            <DataTable<Alert>
              columns={alertColumns}
              dataSource={recentAlerts}
              rowKey="id"
              rowClassName={(row) =>
                cn(
                  row.level === 'L2' && 'bg-danger-500/5',
                  row.status === 'CLOSED' && 'opacity-70'
                )
              }
            />
          )}
        </div>

        <div className="xl:col-span-3 rounded-xl bg-dark-700/40 border border-dark-600 p-4 animate-fade-in-up" style={{ animationDelay: '500ms' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-white font-semibold flex items-center gap-2">
              <span className="w-1 h-4 rounded-full bg-accent-purple" />
              隐患类型分布
            </h3>
          </div>
          <PieChart data={pieData} height={420} />
        </div>
      </div>
    </PageContainer>
  );
}
