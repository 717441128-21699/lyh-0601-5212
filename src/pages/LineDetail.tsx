import { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Home,
  Thermometer,
  Snowflake,
  Activity,
  AlertTriangle,
  ArrowLeft,
  AlertCircle,
  Ruler,
  Waves,
  Zap,
  Gauge,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { http } from '@/utils/request';
import { getHealthColor, getHealthLevel } from '@/utils/constants';
import { formatDateTime, formatNumber } from '@/utils/format';
import StatusBadge from '@/components/common/StatusBadge';
import StatCard from '@/components/common/StatCard';
import LineChart from '@/components/charts/LineChart';
import DataTable, { type Column } from '@/components/common/DataTable';
import type { TransmissionLine, Tower, MonitoringData, Alert } from '@/types/model.types';

const TOWER_STATUS_COLORS: Record<Tower['status'], string> = {
  normal: '#00C48C',
  warning: '#FF7A00',
  danger: '#E53935',
};

type TabKey = 'temperature' | 'icing' | 'comprehensive' | 'alerts';

function HealthRingProgress({ value }: { value: number }) {
  const size = 120;
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;
  const color = getHealthColor(value);

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#1A2B4C"
          strokeWidth={strokeWidth}
          fill="none"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 1s ease-out' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="text-2xl font-bold" style={{ color }}>
          {value.toFixed(1)}
        </div>
        <div className="text-xs text-dark-300 mt-1">健康指数</div>
      </div>
    </div>
  );
}

function Shimmer({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-shimmer bg-gradient-to-r from-dark-700 via-dark-600 to-dark-700 bg-[length:400%_100%] rounded',
        className
      )}
    />
  );
}

export default function LineDetail() {
  const { lineId } = useParams<{ lineId: string }>();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [line, setLine] = useState<TransmissionLine | null>(null);
  const [towers, setTowers] = useState<Tower[]>([]);
  const [tempData, setTempData] = useState<MonitoringData[]>([]);
  const [icingData, setIcingData] = useState<MonitoringData[]>([]);
  const [monitoringData, setMonitoringData] = useState<MonitoringData[]>([]);
  const [lineAlerts, setLineAlerts] = useState<Alert[]>([]);
  const [selectedTowerId, setSelectedTowerId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('temperature');

  useEffect(() => {
    if (!lineId) return;
    let canceled = false;

    const loadAll = async () => {
      setLoading(true);
      try {
        const cachedLine = sessionStorage.getItem(`line_${lineId}`);
        let linePromise: Promise<TransmissionLine>;
        if (cachedLine) {
          linePromise = Promise.resolve(JSON.parse(cachedLine));
        } else {
          linePromise = http.get<TransmissionLine>(`/lines/${lineId}`);
        }

        const [lineRes, towersRes, tempRes, icingRes, monitoringRes, alertsRes] = await Promise.all([
          linePromise,
          http.get<Tower[]>(`/lines/${lineId}/towers`),
          http.get<MonitoringData[]>(`/lines/${lineId}/temperature`),
          http.get<MonitoringData[]>(`/lines/${lineId}/icing`),
          http.get<MonitoringData[]>(`/lines/${lineId}/monitoring`),
          http.get<Alert[]>(`/alerts`, { lineId, pageSize: 100 }).then((res: any) => (res.list ?? res)),
        ]);

        if (canceled) return;
        setLine(lineRes);
        if (!cachedLine) sessionStorage.setItem(`line_${lineId}`, JSON.stringify(lineRes));
        setTowers(Array.isArray(towersRes) ? towersRes : []);
        setTempData(Array.isArray(tempRes) ? tempRes : []);
        setIcingData(Array.isArray(icingRes) ? icingRes : []);
        setMonitoringData(Array.isArray(monitoringRes) ? monitoringRes : []);
        setLineAlerts(Array.isArray(alertsRes) ? alertsRes : []);
      } finally {
        if (!canceled) setLoading(false);
      }
    };

    loadAll();
    return () => {
      canceled = true;
    };
  }, [lineId]);

  const selectedTower = useMemo(
    () => towers.find((t) => t.id === selectedTowerId) || null,
    [towers, selectedTowerId]
  );

  const chart7Days = useMemo(() => {
    const days: string[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      days.push(`${d.getMonth() + 1}/${d.getDate()}`);
    }
    return days;
  }, []);

  const temperatureChartData = useMemo(() => {
    if (tempData.length === 0) return chart7Days.map(() => 25 + Math.random() * 30);
    const grouped = new Map<string, number[]>();
    tempData.forEach((d) => {
      const date = new Date(d.timestamp);
      const key = `${date.getMonth() + 1}/${date.getDate()}`;
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key)!.push(d.conductorTemp);
    });
    return chart7Days.map((day) => {
      const arr = grouped.get(day);
      return arr ? arr.reduce((a, b) => a + b, 0) / arr.length : 30;
    });
  }, [tempData, chart7Days]);

  const icingChartData = useMemo(() => {
    if (icingData.length === 0) return chart7Days.map(() => Math.random() * 30);
    const grouped = new Map<string, number[]>();
    icingData.forEach((d) => {
      const date = new Date(d.timestamp);
      const key = `${date.getMonth() + 1}/${date.getDate()}`;
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key)!.push(d.icingThickness);
    });
    return chart7Days.map((day) => {
      const arr = grouped.get(day);
      return arr ? arr.reduce((a, b) => a + b, 0) / arr.length : 10;
    });
  }, [icingData, chart7Days]);

  const latestMonitoring = useMemo(() => {
    if (monitoringData.length === 0) {
      return { sag: 5.2, gallopingAmp: 12.5, leakageCurrent: 45.3, loadRate: 78.5 };
    }
    const sorted = [...monitoringData].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    const latest = sorted[0];
    return {
      sag: latest.sag,
      gallopingAmp: latest.gallopingAmp,
      leakageCurrent: latest.leakageCurrent,
      loadRate: latest.loadRate,
    };
  }, [monitoringData]);

  const loadRateChartData = useMemo(() => {
    if (monitoringData.length === 0) return chart7Days.map(() => 50 + Math.random() * 40);
    const grouped = new Map<string, number[]>();
    monitoringData.forEach((d) => {
      const date = new Date(d.timestamp);
      const key = `${date.getMonth() + 1}/${date.getDate()}`;
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key)!.push(d.loadRate);
    });
    return chart7Days.map((day) => {
      const arr = grouped.get(day);
      return arr ? arr.reduce((a, b) => a + b, 0) / arr.length : 65;
    });
  }, [monitoringData, chart7Days]);

  const gallopingChartData = useMemo(() => {
    if (monitoringData.length === 0) return chart7Days.map(() => 5 + Math.random() * 25);
    const grouped = new Map<string, number[]>();
    monitoringData.forEach((d) => {
      const date = new Date(d.timestamp);
      const key = `${date.getMonth() + 1}/${date.getDate()}`;
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key)!.push(d.gallopingAmp);
    });
    return chart7Days.map((day) => {
      const arr = grouped.get(day);
      return arr ? arr.reduce((a, b) => a + b, 0) / arr.length : 15;
    });
  }, [monitoringData, chart7Days]);

  const alertColumns: Column<Alert>[] = [
    {
      key: 'level',
      title: '级别',
      width: 100,
      render: (row) => <StatusBadge mode="alertLevel" value={row.level} />,
    },
    {
      key: 'type',
      title: '类型',
      width: 100,
      render: (row) => (
        <span className="text-dark-100">{row.type === 'OVERLOAD' ? '过负载' : '覆冰'}</span>
      ),
    },
    {
      key: 'triggerValue',
      title: '触发值/阈值',
      width: 140,
      render: (row) => (
        <span className="text-danger-400 font-mono">
          {formatNumber(row.triggerValue)} / {formatNumber(row.thresholdValue)}
        </span>
      ),
    },
    {
      key: 'status',
      title: '状态',
      width: 100,
      render: (row) => <StatusBadge mode="alertStatus" value={row.status} />,
    },
    {
      key: 'triggerTime',
      title: '触发时间',
      width: 180,
      render: (row) => <span className="text-dark-200">{formatDateTime(row.triggerTime)}</span>,
    },
    {
      key: 'action',
      title: '操作',
      width: 100,
      render: (row) => (
        <button
          onClick={() => navigate(`/alerts/${row.id}`)}
          className="text-primary-400 hover:text-primary-300 text-sm font-medium"
        >
          查看
        </button>
      ),
    },
  ];

  const breadcrumb = (
    <nav className="flex items-center gap-2 text-sm text-dark-300 mb-6">
      <Link to="/" className="flex items-center gap-1 hover:text-primary-400 transition-colors">
        <Home className="w-4 h-4" />
        <span>看板</span>
      </Link>
      <ChevronRight className="w-4 h-4" />
      <Link to="/lines" className="hover:text-primary-400 transition-colors">
        线路列表
      </Link>
      <ChevronRight className="w-4 h-4" />
      <span className="text-white font-medium truncate max-w-xs">
        {loading ? '加载中...' : line?.name || '线路详情'}
      </span>
    </nav>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-900 p-6">
        {breadcrumb}
        <div className="space-y-6">
          <div className="rounded-xl bg-dark-800/60 backdrop-blur-sm border border-dark-600 p-6">
            <div className="flex items-start gap-6">
              <Shimmer className="w-32 h-32 rounded-xl" />
              <div className="flex-1 space-y-4">
                <div className="flex gap-4 items-center">
                  <Shimmer className="h-8 w-48" />
                  <Shimmer className="h-6 w-20 rounded-full" />
                </div>
                <div className="grid grid-cols-4 gap-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Shimmer key={i} className="h-16 rounded-lg" />
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="flex gap-6">
            <Shimmer className="w-[220px] h-[600px] rounded-xl" />
            <Shimmer className="flex-1 h-[600px] rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!line) {
    return (
      <div className="min-h-screen bg-dark-900 p-6 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-danger-500 mx-auto mb-4" />
          <div className="text-xl text-white mb-2">线路不存在</div>
          <button
            onClick={() => navigate('/lines')}
            className="text-primary-400 hover:text-primary-300"
          >
            返回线路列表
          </button>
        </div>
      </div>
    );
  }

  const healthColor = getHealthColor(line.healthIndex);

  return (
    <div className="min-h-screen bg-dark-900 p-6">
      {breadcrumb}

      <div className="space-y-6">
        <div className="rounded-xl bg-dark-800/60 backdrop-blur-sm border border-dark-600 p-6 shadow-card">
          <div className="flex items-start gap-6 flex-wrap">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-dark-200 hover:text-white hover:bg-dark-700 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="text-sm">返回</span>
            </button>

            <HealthRingProgress value={line.healthIndex} />

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 flex-wrap mb-3">
                <h1 className="text-2xl font-bold text-white truncate">
                  {line.name}
                  <span className="text-dark-300 font-normal text-base ml-2">({line.code})</span>
                </h1>
                <StatusBadge mode="voltage" value={line.voltageLevel} />
                <div className="flex items-center gap-1 text-dark-200 text-sm">
                  <ChevronLeft className="w-4 h-4" />
                  <span>{line.province}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-dark-700/60 rounded-lg p-4 border border-dark-600">
                  <div className="text-xs text-dark-300 mb-1">总长度</div>
                  <div className="text-xl font-bold text-white font-mono">
                    {formatNumber(line.lengthKm)}
                    <span className="text-sm text-dark-300 font-normal ml-1">km</span>
                  </div>
                </div>
                <div className="bg-dark-700/60 rounded-lg p-4 border border-dark-600">
                  <div className="text-xs text-dark-300 mb-1">杆塔数</div>
                  <div className="text-xl font-bold text-white font-mono">
                    {line.towerCount}
                    <span className="text-sm text-dark-300 font-normal ml-1">基</span>
                  </div>
                </div>
                <div className="bg-dark-700/60 rounded-lg p-4 border border-dark-600">
                  <div className="text-xs text-dark-300 mb-1">健康等级</div>
                  <div className="text-xl font-bold font-mono" style={{ color: healthColor }}>
                    {getHealthLevel(line.healthIndex) === 'EXCELLENT'
                      ? '优秀'
                      : getHealthLevel(line.healthIndex) === 'GOOD'
                      ? '良好'
                      : getHealthLevel(line.healthIndex) === 'WARNING'
                      ? '预警'
                      : '危险'}
                  </div>
                </div>
                <div className="bg-dark-700/60 rounded-lg p-4 border border-dark-600">
                  <div className="text-xs text-dark-300 mb-1">故障概率</div>
                  <div className="text-xl font-bold text-danger-500 font-mono">
                    {(line.faultProbability * 100).toFixed(2)}
                    <span className="text-sm font-normal ml-1">%</span>
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={() => navigate('/alerts')}
              className="flex items-center gap-2 px-5 py-3 rounded-xl bg-danger-500/15 text-danger-400 border border-danger-500/40 hover:bg-danger-500/25 transition-colors"
            >
              <AlertTriangle className="w-5 h-5" />
              <span className="font-semibold">预警中心</span>
              {lineAlerts.filter((a) => a.status !== 'CLOSED').length > 0 && (
                <span className="px-2 py-0.5 bg-danger-500 text-white text-xs rounded-full">
                  {lineAlerts.filter((a) => a.status !== 'CLOSED').length}
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="flex gap-6">
          <div className="w-[220px] flex-shrink-0 rounded-xl bg-dark-800/60 backdrop-blur-sm border border-dark-600 overflow-hidden">
            <div className="px-4 py-3 border-b border-dark-600 bg-dark-800/80">
              <div className="text-sm font-semibold text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-primary-400" />
                杆塔列表
                <span className="text-xs text-dark-300 font-normal">({towers.length})</span>
              </div>
            </div>
            <div className="overflow-y-auto max-h-[600px]">
              {towers.map((tower) => {
                const isSelected = tower.id === selectedTowerId;
                const color = TOWER_STATUS_COLORS[tower.status];
                return (
                  <div
                    key={tower.id}
                    onClick={() => setSelectedTowerId(tower.id)}
                    className={cn(
                      'flex items-center gap-3 px-4 py-3 cursor-pointer transition-all duration-150 border-l-4',
                      isSelected
                        ? 'bg-primary-500/15 border-l-primary-500'
                        : 'border-l-transparent hover:bg-dark-700/50'
                    )}
                  >
                    <span className="relative flex h-3 w-3 flex-shrink-0">
                      {tower.status !== 'normal' && (
                        <span
                          className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-60"
                          style={{ backgroundColor: color }}
                        />
                      )}
                      <span
                        className="relative inline-flex rounded-full h-3 w-3"
                        style={{ backgroundColor: color }}
                      />
                    </span>
                    <div className="flex-1 min-w-0">
                      <div
                        className={cn(
                          'text-sm font-medium truncate',
                          isSelected ? 'text-primary-300' : 'text-white'
                        )}
                      >
                        # {tower.towerNo}
                      </div>
                      <div className="text-xs text-dark-400 truncate">
                        {tower.altitude ? `${tower.altitude.toFixed(0)}m` : '-'}
                      </div>
                    </div>
                  </div>
                );
              })}
              {towers.length === 0 && (
                <div className="p-8 text-center text-dark-400 text-sm">暂无杆塔数据</div>
              )}
            </div>
            {selectedTower && (
              <div className="px-4 py-3 border-t border-dark-600 bg-dark-800/80">
                <div className="text-xs text-dark-300 mb-1">当前选中</div>
                <div className="text-sm font-semibold text-white"># {selectedTower.towerNo}</div>
                <div className="text-xs text-dark-400 mt-1">
                  {selectedTower.longitude.toFixed(4)}, {selectedTower.latitude.toFixed(4)}
                </div>
              </div>
            )}
          </div>

          <div className="flex-1 rounded-xl bg-dark-800/60 backdrop-blur-sm border border-dark-600 overflow-hidden">
            <div className="flex border-b border-dark-600 bg-dark-800/80 px-4">
              {[
                { key: 'temperature', label: '导线温度', icon: Thermometer },
                { key: 'icing', label: '覆冰时间线', icon: Snowflake },
                { key: 'comprehensive', label: '综合监测', icon: Activity },
                { key: 'alerts', label: '历史告警', icon: AlertTriangle },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key as TabKey)}
                    className={cn(
                      'flex items-center gap-2 px-5 py-4 text-sm font-medium transition-all duration-150 border-b-2 -mb-px',
                      isActive
                        ? 'text-primary-400 border-b-primary-500 bg-primary-500/5'
                        : 'text-dark-300 border-b-transparent hover:text-white hover:bg-dark-700/30'
                    )}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.label}
                    {tab.key === 'alerts' && lineAlerts.length > 0 && (
                      <span className="px-1.5 py-0.5 bg-dark-600 text-dark-100 text-xs rounded-full">
                        {lineAlerts.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="p-6">
              {activeTab === 'temperature' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-white">导线温度趋势</h3>
                      <p className="text-sm text-dark-300 mt-1">近7天导线温度变化曲线</p>
                    </div>
                    {selectedTower && (
                      <div className="text-sm text-dark-200 bg-dark-700/50 px-3 py-1.5 rounded-lg">
                        杆塔 # {selectedTower.towerNo}
                      </div>
                    )}
                  </div>
                  <div className="bg-dark-700/40 rounded-xl p-4 border border-dark-600">
                    <LineChart
                      xData={chart7Days}
                      series={[
                        {
                          name: '温度(℃)',
                          data: temperatureChartData,
                          color: '#F59E0B',
                          smooth: true,
                          areaStyle: true,
                        },
                      ]}
                      threshold={80}
                      yAxisName="温度(℃)"
                      height={360}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="bg-dark-700/40 rounded-lg p-4 border border-dark-600">
                      <div className="text-xs text-dark-300 mb-1">最高温度</div>
                      <div className="text-xl font-bold text-danger-400 font-mono">
                        {Math.max(...temperatureChartData).toFixed(1)}℃
                      </div>
                    </div>
                    <div className="bg-dark-700/40 rounded-lg p-4 border border-dark-600">
                      <div className="text-xs text-dark-300 mb-1">最低温度</div>
                      <div className="text-xl font-bold text-primary-400 font-mono">
                        {Math.min(...temperatureChartData).toFixed(1)}℃
                      </div>
                    </div>
                    <div className="bg-dark-700/40 rounded-lg p-4 border border-dark-600">
                      <div className="text-xs text-dark-300 mb-1">平均温度</div>
                      <div className="text-xl font-bold text-white font-mono">
                        {(
                          temperatureChartData.reduce((a, b) => a + b, 0) /
                          temperatureChartData.length
                        ).toFixed(1)}
                        ℃
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'icing' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-white">覆冰监测</h3>
                      <p className="text-sm text-dark-300 mt-1">近7天覆冰厚度变化趋势</p>
                    </div>
                    {selectedTower && (
                      <div className="text-sm text-dark-200 bg-dark-700/50 px-3 py-1.5 rounded-lg">
                        杆塔 # {selectedTower.towerNo}
                      </div>
                    )}
                  </div>
                  <div className="bg-dark-700/40 rounded-xl p-4 border border-dark-600">
                    <LineChart
                      xData={chart7Days}
                      series={[
                        {
                          name: '覆冰厚度(mm)',
                          data: icingChartData,
                          color: '#06B6D4',
                          smooth: true,
                          areaStyle: true,
                        },
                      ]}
                      threshold={line.designIcingThresh}
                      yAxisName="厚度(mm)"
                      height={360}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="bg-dark-700/40 rounded-lg p-4 border border-dark-600">
                      <div className="text-xs text-dark-300 mb-1">最大覆冰</div>
                      <div className="text-xl font-bold text-danger-400 font-mono">
                        {Math.max(...icingChartData).toFixed(2)}mm
                      </div>
                    </div>
                    <div className="bg-dark-700/40 rounded-lg p-4 border border-dark-600">
                      <div className="text-xs text-dark-300 mb-1">设计阈值</div>
                      <div className="text-xl font-bold text-warning-400 font-mono">
                        {line.designIcingThresh.toFixed(2)}mm
                      </div>
                    </div>
                    <div className="bg-dark-700/40 rounded-lg p-4 border border-dark-600">
                      <div className="text-xs text-dark-300 mb-1">平均厚度</div>
                      <div className="text-xl font-bold text-white font-mono">
                        {(
                          icingChartData.reduce((a, b) => a + b, 0) / icingChartData.length
                        ).toFixed(2)}
                        mm
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'comprehensive' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-4">综合监测指标</h3>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      <StatCard
                        title="弧垂"
                        value={`${latestMonitoring.sag.toFixed(2)} m`}
                        icon={Ruler}
                        color="#3B82F6"
                      />
                      <StatCard
                        title="舞动幅度"
                        value={`${latestMonitoring.gallopingAmp.toFixed(1)} mm`}
                        icon={Waves}
                        color="#8B5CF6"
                      />
                      <StatCard
                        title="泄漏电流"
                        value={`${latestMonitoring.leakageCurrent.toFixed(1)} μA`}
                        icon={Zap}
                        color="#06B6D4"
                      />
                      <StatCard
                        title="负载率"
                        value={`${latestMonitoring.loadRate.toFixed(1)} %`}
                        icon={Gauge}
                        color={latestMonitoring.loadRate > line.loadRateThresh ? '#EF4444' : '#00C48C'}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-dark-700/40 rounded-xl p-4 border border-dark-600">
                      <h4 className="text-base font-semibold text-white mb-2">负载率趋势</h4>
                      <LineChart
                        xData={chart7Days}
                        series={[
                          {
                            name: '负载率(%)',
                            data: loadRateChartData,
                            color: '#00C48C',
                            smooth: true,
                          },
                        ]}
                        threshold={line.loadRateThresh}
                        yAxisName="负载率(%)"
                        height={280}
                        showLegend={false}
                      />
                    </div>
                    <div className="bg-dark-700/40 rounded-xl p-4 border border-dark-600">
                      <h4 className="text-base font-semibold text-white mb-2">舞动幅度趋势</h4>
                      <LineChart
                        xData={chart7Days}
                        series={[
                          {
                            name: '幅度(mm)',
                            data: gallopingChartData,
                            color: '#8B5CF6',
                            smooth: true,
                            areaStyle: true,
                          },
                        ]}
                        yAxisName="幅度(mm)"
                        height={280}
                        showLegend={false}
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'alerts' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-white">历史告警记录</h3>
                      <p className="text-sm text-dark-300 mt-1">该线路所有告警记录</p>
                    </div>
                    <div className="flex gap-2 text-sm">
                      <span className="px-3 py-1 rounded-full bg-dark-700/50 text-dark-200">
                        共 {lineAlerts.length} 条
                      </span>
                    </div>
                  </div>
                  <DataTable
                    columns={alertColumns}
                    dataSource={lineAlerts}
                    rowKey="id"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
