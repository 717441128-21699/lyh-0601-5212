import { useState, useEffect, useRef } from 'react';
import {
  Play,
  Upload,
  FileSpreadsheet,
  AlertTriangle,
  MapPin,
  Navigation,
  Plane,
  Zap,
  Clock,
  Battery,
  Mountain,
  CheckCircle2,
  Send,
  Info,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import PageContainer from '@/components/layout/PageContainer';
import DataTable, { type Column } from '@/components/common/DataTable';
import FileUpload from '@/components/form/FileUpload';
import { http } from '@/utils/request';
import type {
  RiskForecastItem,
  OptimalRoute,
  DronePlan,
} from '@/types/model.types';

interface PlanPreviewRow {
  id: string;
  lineName: string;
  startTower: string;
  endTower: string;
  cycle: string;
  planDate: string;
  manager: string;
}

interface Toast {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}

const TABS = [
  { key: 'plan', label: '巡检计划导入', icon: FileSpreadsheet },
  { key: 'risk', label: '风险预测矩阵', icon: AlertTriangle },
  { key: 'route', label: '最优路线推荐', icon: Navigation },
  { key: 'drone', label: '无人机部署方案', icon: Plane },
] as const;

type TabKey = (typeof TABS)[number]['key'];

function ToastContainer({ toasts }: { toasts: Toast[] }) {
  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            'animate-slide-in-right flex items-center gap-3 px-4 py-3 rounded-lg shadow-2xl border min-w-[280px]',
            t.type === 'success' &&
              'bg-success-500/15 border-success-500/40 text-success-300',
            t.type === 'error' &&
              'bg-danger-500/15 border-danger-500/40 text-danger-300',
            t.type === 'info' &&
              'bg-primary-500/15 border-primary-500/40 text-primary-300'
          )}
        >
          {t.type === 'success' && <CheckCircle2 className="w-5 h-5 flex-shrink-0" />}
          {t.type === 'error' && <AlertTriangle className="w-5 h-5 flex-shrink-0" />}
          {t.type === 'info' && <Info className="w-5 h-5 flex-shrink-0" />}
          <span className="text-sm font-medium">{t.message}</span>
        </div>
      ))}
    </div>
  );
}

function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const idRef = useRef(0);
  const push = (message: string, type: Toast['type'] = 'success') => {
    const id = ++idRef.current;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };
  return { toasts, push };
}

const dayLabels = ['今天', '明天', '+3天', '+4天', '+5天', '+6天', '+7天'];
const riskKeys = ['day1', 'day2', 'day3', 'day4', 'day5', 'day6', 'day7'] as const;

function getRiskColor(value: number): { bg: string; text: string; border: string } {
  if (value < 5) return { bg: 'bg-success-500/20', text: 'text-success-300', border: 'border-success-500/30' };
  if (value < 15) return { bg: 'bg-primary-500/20', text: 'text-primary-300', border: 'border-primary-500/30' };
  if (value < 30) return { bg: 'bg-warning-500/20', text: 'text-warning-300', border: 'border-warning-500/30' };
  return { bg: 'bg-danger-500/25', text: 'text-danger-300', border: 'border-danger-500/40' };
}

function RiskCell({ value }: { value: number }) {
  const [hover, setHover] = useState(false);
  const color = getRiskColor(value);
  return (
    <div
      className="relative w-full h-full flex items-center justify-center py-2"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div
        className={cn(
          'w-full h-10 rounded-md border flex items-center justify-center font-semibold text-sm transition-all',
          color.bg,
          color.text,
          color.border,
          hover && 'scale-[1.04] shadow-lg'
        )}
      >
        {value.toFixed(1)}%
      </div>
      {hover && (
        <div className="absolute z-20 top-full left-1/2 -translate-x-1/2 mt-2 w-48 p-3 rounded-lg bg-dark-900/95 border border-dark-500 shadow-2xl text-xs">
          <div className="text-dark-100 font-semibold mb-1">故障概率 {value.toFixed(2)}%</div>
          <div className="text-dark-300">
            {value < 5 && '低风险：常规巡检即可'}
            {value >= 5 && value < 15 && '中低风险：加强关注'}
            {value >= 15 && value < 30 && '中高风险：建议专项巡检'}
            {value >= 30 && '高风险：需立即派工处置'}
          </div>
        </div>
      )}
    </div>
  );
}

function mockPlanData(): PlanPreviewRow[] {
  const cycles = ['月度', '季度', '年度'];
  const managers = ['李主任', '王工', '赵班长', '张队长', '陈工'];
  return [
    { id: '1', lineName: '南京-镇江500kV双回线', startTower: '#0001', endTower: '#0286', cycle: '月度', planDate: '2026-06-20', manager: managers[0] },
    { id: '2', lineName: '苏州-无锡220kV线路', startTower: '#0101', endTower: '#0185', cycle: '季度', planDate: '2026-06-22', manager: managers[1] },
    { id: '3', lineName: '徐州-连云港500kV甲线', startTower: '#0001', endTower: '#0312', cycle: '月度', planDate: '2026-06-25', manager: managers[2] },
    { id: '4', lineName: '常州-南通110kV双回线', startTower: '#0045', endTower: '#0167', cycle: '年度', planDate: '2026-07-01', manager: managers[3] },
    { id: '5', lineName: '扬州-泰州220kV线路', startTower: '#0089', endTower: '#0210', cycle: '季度', planDate: '2026-07-03', manager: managers[4] },
    { id: '6', lineName: '淮安-盐城500kV乙线', startTower: '#0012', endTower: '#0278', cycle: '月度', planDate: '2026-07-05', manager: managers[0] },
  ];
}

function mockRiskData(): RiskForecastItem[] {
  const lines = [
    '南京-镇江500kV双回线',
    '苏州-无锡220kV线路',
    '徐州-连云港500kV甲线',
    '常州-南通110kV双回线',
    '扬州-泰州220kV线路',
    '淮安-盐城500kV乙线',
    '镇江-扬州±800kV特高压',
    '无锡-常州1000kV交流',
  ];
  return lines.map((line, idx) => {
    const base = 3 + idx * 3.2;
    return {
      lineId: `L${idx + 1}`,
      lineName: line,
      day1: Math.max(0.5, base + Math.random() * 8),
      day2: Math.max(0.5, base + 1.5 + Math.random() * 9),
      day3: Math.max(0.5, base + 3 + Math.random() * 10),
      day4: Math.max(0.5, base + 4 + Math.random() * 11),
      day5: Math.max(0.5, base + 5 + Math.random() * 12),
      day6: Math.max(0.5, base + 6 + Math.random() * 13),
      day7: Math.max(0.5, base + 7 + Math.random() * 14),
    };
  });
}

function mockRoutes(): OptimalRoute[] {
  return [
    {
      id: 'R1',
      name: '南京东北环线路线A',
      date: '2026-06-17',
      startPoint: '运维一班基地',
      waypoints: ['#0023杆塔', '#0089杆塔', '#0145变电站'],
      endPoint: '汤山巡检站',
      totalDistanceKm: 48.5,
      estimatedHours: 6.5,
      towerCount: 86,
      priorityLines: ['南京-镇江500kV双回线', '句容-江宁220kV甲线'],
    },
    {
      id: 'R2',
      name: '苏州东西贯穿路线B',
      date: '2026-06-18',
      startPoint: '苏州运维中心',
      waypoints: ['金鸡湖变电站', '#0067杆塔群', '昆山巡检点'],
      endPoint: '花桥枢纽站',
      totalDistanceKm: 62.3,
      estimatedHours: 8.0,
      towerCount: 112,
      priorityLines: ['苏州-无锡220kV线路', '园区-新区110kV双回线'],
    },
    {
      id: 'R3',
      name: '徐连山区特高压路线C',
      date: '2026-06-19',
      startPoint: '徐州检修基地',
      waypoints: ['云台山#0045', '云台变电站', '东海县换流站'],
      endPoint: '连云港运维站',
      totalDistanceKm: 89.7,
      estimatedHours: 10.5,
      towerCount: 156,
      priorityLines: ['徐州-连云港500kV甲线', '云台-东海±800kV特高压'],
    },
  ];
}

function mockDrones(): DronePlan[] {
  return [
    {
      id: 'D1',
      name: '紫金山-汤山无人机航测方案',
      takeoffPoint: { lng: 118.92, lat: 32.08, name: '紫金山起降场' },
      landingPoint: { lng: 119.02, lat: 32.04, name: '汤山回收点' },
      waypoints: [
        { lng: 118.95, lat: 32.07 },
        { lng: 118.98, lat: 32.06 },
        { lng: 119.00, lat: 32.05 },
      ],
      flightPathKm: 15.2,
      estimatedMin: 42,
      batteryRequired: 2,
      coverageTowers: Array.from({ length: 18 }, (_, i) => i + 23),
      altitudeM: 80,
    },
  ];
}

function MiniMap({ routes }: { routes: OptimalRoute[] }) {
  const colors = ['#1E6FFF', '#00C48C', '#FF7A00'];
  const W = 1000;
  const H = 360;

  const paths = routes.map((r, idx) => {
    const offsetY = idx * 60 - 60;
    const points = [
      { x: 80 + idx * 30, y: H / 2 + offsetY + 20 },
      { x: 260 + idx * 40, y: H / 2 + offsetY - 40 + idx * 15 },
      { x: 480 + idx * 20, y: H / 2 + offsetY + 30 - idx * 10 },
      { x: 700 + idx * 30, y: H / 2 + offsetY - 25 },
      { x: 900 - idx * 20, y: H / 2 + offsetY + 10 },
    ];
    return { points, color: colors[idx % colors.length], name: r.name };
  });

  return (
    <div className="relative w-full h-[360px] rounded-xl overflow-hidden border border-dark-600 bg-dark-900/50">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="absolute inset-0 w-full h-full"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <linearGradient id="mapBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0A1628" />
            <stop offset="50%" stopColor="#0F1E38" />
            <stop offset="100%" stopColor="#0A1628" />
          </linearGradient>
          <linearGradient id="gridGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E6FFF" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#1E6FFF" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <rect width={W} height={H} fill="url(#mapBg)" />

        {Array.from({ length: 12 }).map((_, i) => (
          <line
            key={`v-${i}`}
            x1={(i * W) / 12}
            y1={0}
            x2={(i * W) / 12}
            y2={H}
            stroke="#2A3F66"
            strokeOpacity="0.3"
            strokeDasharray="4 6"
          />
        ))}
        {Array.from({ length: 6 }).map((_, i) => (
          <line
            key={`h-${i}`}
            x1={0}
            y1={(i * H) / 6}
            x2={W}
            y2={(i * H) / 6}
            stroke="#2A3F66"
            strokeOpacity="0.3"
            strokeDasharray="4 6"
          />
        ))}

        {paths.map((p, pi) => {
          const pathD = p.points
            .map((pt, i, arr) =>
              i === 0
                ? `M ${pt.x} ${pt.y}`
                : `Q ${(arr[i - 1].x + pt.x) / 2 + (i % 2 ? 15 : -15)} ${(arr[i - 1].y + pt.y) / 2 + (i % 2 ? -15 : 15)} ${pt.x} ${pt.y}`
            )
            .join(' ');
          return (
            <g key={pi}>
              <path
                d={pathD}
                fill="none"
                stroke={p.color}
                strokeOpacity="0.25"
                strokeWidth="10"
                strokeLinecap="round"
              />
              <path
                d={pathD}
                fill="none"
                stroke={p.color}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray="10 5"
                className="animate-shimmer"
                style={{ strokeDashoffset: 0 }}
              />
              {p.points.map((pt, ni) => (
                <g key={ni}>
                  <circle cx={pt.x} cy={pt.y} r="8" fill={p.color} fillOpacity="0.2" />
                  <circle cx={pt.x} cy={pt.y} r="4" fill={p.color} stroke="#0A1628" strokeWidth="2" />
                </g>
              ))}
              <circle cx={p.points[0].x} cy={p.points[0].y} r="14" fill="none" stroke={p.color} strokeWidth="2" strokeOpacity="0.6">
                <animate attributeName="r" from="8" to="20" dur="2s" repeatCount="indefinite" />
                <animate attributeName="opacity" from="0.8" to="0" dur="2s" repeatCount="indefinite" />
              </circle>
            </g>
          );
        })}
      </svg>
      <div className="absolute bottom-3 left-3 flex gap-3 text-xs">
        {paths.map((p, i) => (
          <div key={i} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-dark-800/80 border border-dark-600">
            <span className="w-3 h-3 rounded-full" style={{ background: p.color }} />
            <span className="text-dark-100">{p.name}</span>
          </div>
        ))}
      </div>
      <div className="absolute top-3 right-3 px-3 py-1.5 rounded-md bg-primary-500/10 border border-primary-500/30 text-primary-300 text-xs flex items-center gap-1.5">
        <MapPin className="w-3.5 h-3.5" />
        模拟地理路径图
      </div>
    </div>
  );
}

function DronePathVisualization({ plan }: { plan: DronePlan }) {
  const W = 600;
  const H = 400;
  const mapLng = (lng: number) => ((lng - 118.9) / 0.15) * W;
  const mapLat = (lat: number) => H - ((lat - 32.02) / 0.08) * H;

  const takeoff = { x: mapLng(plan.takeoffPoint.lng), y: mapLat(plan.takeoffPoint.lat) };
  const landing = { x: mapLng(plan.landingPoint.lng), y: mapLat(plan.landingPoint.lat) };
  const waypoints = plan.waypoints.map((w) => ({
    x: mapLng(w.lng),
    y: mapLat(w.lat),
  }));

  const allPts = [takeoff, ...waypoints, landing];
  const pathD = allPts
    .map((pt, i, arr) =>
      i === 0
        ? `M ${pt.x} ${pt.y}`
        : `L ${pt.x} ${pt.y}`
    )
    .join(' ');

  return (
    <div className="relative w-full rounded-xl overflow-hidden border border-dark-600 bg-dark-900/50" style={{ aspectRatio: '3/2' }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="droneBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0F1E38" />
            <stop offset="100%" stopColor="#06111F" />
          </linearGradient>
          <linearGradient id="droneLine" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#1E6FFF" />
            <stop offset="50%" stopColor="#00B8D9" />
            <stop offset="100%" stopColor="#7B61FF" />
          </linearGradient>
        </defs>
        <rect width={W} height={H} fill="url(#droneBg)" />
        {Array.from({ length: 10 }).map((_, i) => (
          <g key={`grid-${i}`}>
            <line x1={(i * W) / 10} y1={0} x2={(i * W) / 10} y2={H} stroke="#2A3F66" strokeOpacity="0.25" strokeDasharray="3 4" />
            <line x1={0} y1={(i * H) / 10} x2={W} y2={(i * H) / 10} stroke="#2A3F66" strokeOpacity="0.25" strokeDasharray="3 4" />
          </g>
        ))}
        {plan.coverageTowers.filter((_, i) => i % 2 === 0).map((_, i) => {
          const t = (i + 1) / (plan.coverageTowers.filter((_, j) => j % 2 === 0).length + 1);
          const px = takeoff.x + (landing.x - takeoff.x) * t + (Math.sin(i * 1.7) * 40);
          const py = takeoff.y + (landing.y - takeoff.y) * t + (Math.cos(i * 2.1) * 30);
          return (
            <g key={`tower-${i}`}>
              <rect x={px - 3} y={py - 8} width="6" height="16" fill="#6B7FA2" opacity="0.7" rx="1" />
              <circle cx={px} cy={py - 10} r="3" fill="#06B6D4" opacity="0.9" />
            </g>
          );
        })}
        <path d={pathD} fill="none" stroke="url(#droneLine)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="12 6" opacity="0.9" />
        {waypoints.map((pt, i) => (
          <g key={`wp-${i}`}>
            <circle cx={pt.x} cy={pt.y} r="10" fill="#7B61FF" fillOpacity="0.2" />
            <circle cx={pt.x} cy={pt.y} r="5" fill="#7B61FF" stroke="#0A1628" strokeWidth="2" />
          </g>
        ))}
        <g>
          <circle cx={takeoff.x} cy={takeoff.y} r="16" fill="#00C48C" fillOpacity="0.15" />
          <circle cx={takeoff.x} cy={takeoff.y} r="8" fill="#00C48C" stroke="#0A1628" strokeWidth="2.5" />
          <text x={takeoff.x} y={takeoff.y + 32} textAnchor="middle" fill="#00C48C" fontSize="11" fontWeight="600">
            ↑ 起飞 {plan.takeoffPoint.name}
          </text>
        </g>
        <g>
          <circle cx={landing.x} cy={landing.y} r="16" fill="#FF7A00" fillOpacity="0.15" />
          <circle cx={landing.x} cy={landing.y} r="8" fill="#FF7A00" stroke="#0A1628" strokeWidth="2.5" />
          <text x={landing.x} y={landing.y + 32} textAnchor="middle" fill="#FF7A00" fontSize="11" fontWeight="600">
            ↓ 降落 {plan.landingPoint.name}
          </text>
        </g>
      </svg>
      <div className="absolute top-3 left-3 flex items-center gap-2 px-3 py-1.5 rounded-md bg-dark-800/85 border border-dark-600 text-xs text-dark-100">
        <Plane className="w-3.5 h-3.5 text-primary-400" />
        飞行路径：{plan.flightPathKm}km · {plan.estimatedMin}分钟
      </div>
    </div>
  );
}

export default function Inspection() {
  const [activeTab, setActiveTab] = useState<TabKey>('plan');
  const { toasts, push } = useToasts();

  const [previewRows, setPreviewRows] = useState<PlanPreviewRow[]>([]);
  const [fileUploaded, setFileUploaded] = useState(false);
  const [extracting, setExtracting] = useState(false);

  const [riskData, setRiskData] = useState<RiskForecastItem[]>([]);
  const [riskLoading, setRiskLoading] = useState(false);

  const [routes, setRoutes] = useState<OptimalRoute[]>([]);

  const [dronePlans] = useState<DronePlan[]>(mockDrones());

  useEffect(() => {
    if (activeTab === 'risk' && riskData.length === 0) {
      setRiskLoading(true);
      http.get<RiskForecastItem[]>('/inspection/risk-forecast')
        .then((data) => setRiskData(data))
        .catch(() => setRiskData(mockRiskData()))
        .finally(() => setRiskLoading(false));
    }
    if (activeTab === 'route' && routes.length === 0) {
      setRoutes(mockRoutes());
    }
  }, [activeTab]);

  const handleFileUpload = () => {
    setFileUploaded(true);
    setPreviewRows(mockPlanData());
  };

  const handleExtract = async () => {
    setExtracting(true);
    try {
      await http.post('/inspection/upload-plan', { file: 'mock.xlsx' });
      push('巡检计划信息提取成功，共解析 6 条记录', 'success');
    } catch {
      push('提取成功（模拟数据）', 'success');
    } finally {
      setExtracting(false);
    }
  };

  const handleGenerateTask = () => {
    push('已触发巡检任务生成引擎', 'info');
    setTimeout(() => push('巡检任务生成完成，已下发至对应班组', 'success'), 1200);
  };

  const handleDispatch = (routeName: string) => {
    push(`路线「${routeName}」任务已派发至巡检班组`, 'success');
  };

  const planColumns: Column<PlanPreviewRow>[] = [
    { key: 'lineName', title: '线路名称', width: 260 },
    { key: 'startTower', title: '起始杆塔', align: 'center' },
    { key: 'endTower', title: '终止杆塔', align: 'center' },
    {
      key: 'cycle',
      title: '巡检周期',
      align: 'center',
      render: (row) => (
        <span className={cn(
          'inline-flex px-2.5 py-1 rounded-md text-xs font-medium border',
          row.cycle === '月度' && 'bg-primary-500/15 border-primary-500/40 text-primary-300',
          row.cycle === '季度' && 'bg-accent-purple/15 border-accent-purple/40 text-[#A78BFA]',
          row.cycle === '年度' && 'bg-warning-500/15 border-warning-500/40 text-warning-300',
        )}>
          {row.cycle}
        </span>
      ),
    },
    { key: 'planDate', title: '计划日期', align: 'center' },
    { key: 'manager', title: '负责人', align: 'center' },
  ];

  const riskColumns: Column<RiskForecastItem>[] = [
    { key: 'lineName', title: '线路名称', width: 280 },
    ...riskKeys.map((key, i) => ({
      key,
      title: dayLabels[i],
      align: 'center' as const,
      width: 110,
      render: (row: RiskForecastItem) => <RiskCell value={row[key]} />,
    })),
  ];

  return (
    <PageContainer
      title="智能巡检管理"
      action={
        <button
          onClick={handleGenerateTask}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-primary-500 to-accent-cyan text-white text-sm font-medium shadow-glow-sm hover:shadow-glow transition-all duration-200"
        >
          <Play className="w-4 h-4" />
          生成巡检任务
        </button>
      }
    >
      <ToastContainer toasts={toasts} />

      <div className="flex gap-1 mb-6 p-1.5 rounded-xl bg-dark-900/60 border border-dark-600 w-fit">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200',
                active
                  ? 'bg-primary-500 text-white shadow-md'
                  : 'text-dark-200 hover:text-white hover:bg-dark-700'
              )}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'plan' && (
        <div className="space-y-6">
          <FileUpload
            accept=".xlsx,.xls"
            label="年度巡检计划"
            tips="支持 .xlsx / .xls 格式，请上传年度巡检计划Excel模板"
            onFileUpload={handleFileUpload}
          />

          {fileUploaded && (
            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-white">解析预览</h3>
                  <p className="text-xs text-dark-300 mt-1">确认关键信息无误后点击"提取关键信息"</p>
                </div>
                <button
                  onClick={handleExtract}
                  disabled={extracting}
                  className={cn(
                    'inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all',
                    extracting
                      ? 'bg-dark-700 text-dark-200 cursor-not-allowed'
                      : 'bg-success-500 hover:bg-success-600 text-white shadow-glow-sm'
                  )}
                >
                  {extracting ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      提取中...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      提取关键信息
                    </>
                  )}
                </button>
              </div>
              <DataTable columns={planColumns} dataSource={previewRows} rowKey="id" />
            </div>
          )}
        </div>
      )}

      {activeTab === 'risk' && (
        <div className="space-y-5">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-warning-400" />
                未来7天高风险线路预测
              </h3>
              <p className="text-sm text-dark-300 mt-1.5 leading-relaxed">
                基于历史故障数据、气象预报、设备老化模型综合预测，辅助制定差异化巡检策略。
                颜色分级：<span className="text-success-400">绿色 {'<'}5%</span>、
                <span className="text-primary-400"> 蓝色 5-15%</span>、
                <span className="text-warning-400"> 橙色 15-30%</span>、
                <span className="text-danger-400"> 红色 {'>'}30%</span>
              </p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-dark-700 border border-dark-600 text-xs text-dark-200">
              <Clock className="w-3.5 h-3.5" />
              更新时间：{new Date().toLocaleString('zh-CN')}
            </div>
          </div>
          {riskLoading ? (
            <div className="h-[400px] flex items-center justify-center">
              <div className="flex flex-col items-center gap-3">
                <span className="w-8 h-8 border-3 border-primary-500/30 border-t-primary-500 rounded-full animate-spin" />
                <span className="text-sm text-dark-300">正在加载风险预测数据...</span>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <DataTable columns={riskColumns} dataSource={riskData} rowKey="lineId" />
            </div>
          )}
        </div>
      )}

      {activeTab === 'route' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {routes.map((route, idx) => (
              <div
                key={route.id}
                className="group relative rounded-xl bg-dark-700/60 border border-dark-600 p-5 hover:border-primary-500/50 hover:shadow-card transition-all duration-300"
                style={{ animationDelay: `${idx * 80}ms` }}
              >
                <div className="absolute top-0 right-0 w-32 h-32 rounded-bl-full opacity-10 blur-2xl"
                  style={{ background: idx === 0 ? '#1E6FFF' : idx === 1 ? '#00C48C' : '#FF7A00' }}
                />
                <div className="relative">
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="text-xl font-bold text-white leading-tight">{route.name}</h3>
                    <span className="inline-flex px-2.5 py-1 rounded-md bg-primary-500/15 border border-primary-500/40 text-primary-300 text-xs font-medium flex-shrink-0 ml-2">
                      {route.date}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-success-500/10 text-success-300 text-xs border border-success-500/30">
                      <MapPin className="w-3 h-3" /> {route.startPoint}
                    </span>
                    {route.waypoints.map((wp, i) => (
                      <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-dark-600/60 text-dark-100 text-xs border border-dark-500/60">
                        <Navigation className="w-3 h-3" /> {wp}
                      </span>
                    ))}
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-warning-500/10 text-warning-300 text-xs border border-warning-500/30">
                      <MapPin className="w-3 h-3" /> {route.endPoint}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 mb-4">
                    <div className="p-3 rounded-lg bg-dark-800/60 border border-dark-600/60 text-center">
                      <div className="text-xs text-dark-300 mb-1 flex items-center justify-center gap-1">
                        <Navigation className="w-3 h-3" /> 总里程
                      </div>
                      <div className="text-lg font-bold text-white font-mono">{route.totalDistanceKm}<span className="text-xs font-normal text-dark-300 ml-0.5">km</span></div>
                    </div>
                    <div className="p-3 rounded-lg bg-dark-800/60 border border-dark-600/60 text-center">
                      <div className="text-xs text-dark-300 mb-1 flex items-center justify-center gap-1">
                        <Clock className="w-3 h-3" /> 预计
                      </div>
                      <div className="text-lg font-bold text-white font-mono">{route.estimatedHours}<span className="text-xs font-normal text-dark-300 ml-0.5">h</span></div>
                    </div>
                    <div className="p-3 rounded-lg bg-dark-800/60 border border-dark-600/60 text-center">
                      <div className="text-xs text-dark-300 mb-1 flex items-center justify-center gap-1">
                        <Zap className="w-3 h-3" /> 杆塔
                      </div>
                      <div className="text-lg font-bold text-white font-mono">{route.towerCount}<span className="text-xs font-normal text-dark-300 ml-0.5">基</span></div>
                    </div>
                  </div>
                  <div className="mb-4">
                    <div className="text-xs text-dark-300 mb-2 font-medium">重点巡检线路：</div>
                    <ul className="space-y-1.5">
                      {route.priorityLines.map((pl, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-danger-400 flex-shrink-0" />
                          <span className="text-dark-100">{pl}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    onClick={() => handleDispatch(route.name)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary-500 hover:bg-primary-600 text-white text-sm font-medium transition-colors duration-200"
                  >
                    <Send className="w-4 h-4" />
                    派发任务
                  </button>
                </div>
              </div>
            ))}
          </div>
          <MiniMap routes={routes} />
        </div>
      )}

      {activeTab === 'drone' && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {dronePlans.map((plan) => (
            <>
              <div key={`${plan.id}-info`} className="lg:col-span-2 rounded-xl bg-dark-700/60 border border-dark-600 p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-xl bg-primary-500/15 border border-primary-500/40 flex items-center justify-center flex-shrink-0">
                    <Plane className="w-6 h-6 text-primary-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">{plan.name}</h3>
                    <p className="text-xs text-dark-300 mt-1">自动生成的无人机精细巡检方案</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-dark-800/60 border border-dark-600/60">
                    <div className="text-xs text-dark-300 mb-1 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-success-400" /> 起飞点
                    </div>
                    <div className="text-sm font-semibold text-white">{plan.takeoffPoint.name}</div>
                    <div className="text-[11px] text-dark-400 mt-0.5 font-mono">{plan.takeoffPoint.lng.toFixed(2)}, {plan.takeoffPoint.lat.toFixed(2)}</div>
                  </div>
                  <div className="p-3 rounded-lg bg-dark-800/60 border border-dark-600/60">
                    <div className="text-xs text-dark-300 mb-1 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-warning-400" /> 降落点
                    </div>
                    <div className="text-sm font-semibold text-white">{plan.landingPoint.name}</div>
                    <div className="text-[11px] text-dark-400 mt-0.5 font-mono">{plan.landingPoint.lng.toFixed(2)}, {plan.landingPoint.lat.toFixed(2)}</div>
                  </div>
                  <div className="p-3 rounded-lg bg-dark-800/60 border border-dark-600/60">
                    <div className="text-xs text-dark-300 mb-1 flex items-center gap-1.5">
                      <Navigation className="w-3.5 h-3.5 text-primary-400" /> 航程
                    </div>
                    <div className="text-xl font-bold text-white font-mono">{plan.flightPathKm}<span className="text-xs font-normal text-dark-300 ml-0.5">km</span></div>
                  </div>
                  <div className="p-3 rounded-lg bg-dark-800/60 border border-dark-600/60">
                    <div className="text-xs text-dark-300 mb-1 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-accent-purple" /> 续航
                    </div>
                    <div className="text-xl font-bold text-white font-mono">{plan.estimatedMin}<span className="text-xs font-normal text-dark-300 ml-0.5">min</span></div>
                  </div>
                  <div className="p-3 rounded-lg bg-dark-800/60 border border-dark-600/60">
                    <div className="text-xs text-dark-300 mb-1 flex items-center gap-1.5">
                      <Battery className="w-3.5 h-3.5 text-success-400" /> 需电池
                    </div>
                    <div className="text-xl font-bold text-white font-mono">{plan.batteryRequired}<span className="text-xs font-normal text-dark-300 ml-0.5">组</span></div>
                  </div>
                  <div className="p-3 rounded-lg bg-dark-800/60 border border-dark-600/60">
                    <div className="text-xs text-dark-300 mb-1 flex items-center gap-1.5">
                      <Mountain className="w-3.5 h-3.5 text-[#06B6D4]" /> 飞行高度
                    </div>
                    <div className="text-xl font-bold text-white font-mono">{plan.altitudeM}<span className="text-xs font-normal text-dark-300 ml-0.5">m</span></div>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-dark-300 mb-2 font-medium flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5" /> 覆盖杆塔（共 {plan.coverageTowers.length} 基）
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-[100px] overflow-y-auto p-2 rounded-lg bg-dark-800/40 border border-dark-600/40">
                    {plan.coverageTowers.map((t) => (
                      <span key={t} className="inline-flex px-2 py-0.5 rounded text-xs bg-dark-600/60 text-dark-100 border border-dark-500/50 font-mono">
                        #{t.toString().padStart(4, '0')}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => push('无人机任务下发成功', 'success')}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary-500 hover:bg-primary-600 text-white text-sm font-medium transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    下发任务
                  </button>
                  <button
                    onClick={() => push('正在导出KML航点文件...', 'info')}
                    className="px-4 py-2.5 rounded-lg bg-dark-700 hover:bg-dark-600 text-dark-100 text-sm font-medium border border-dark-600 transition-colors"
                  >
                    导出航点
                  </button>
                </div>
              </div>
              <div key={`${plan.id}-viz`} className="lg:col-span-3">
                <DronePathVisualization plan={plan} />
              </div>
            </>
          ))}
        </div>
      )}
    </PageContainer>
  );
}
