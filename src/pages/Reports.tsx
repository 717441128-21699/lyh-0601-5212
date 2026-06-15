import { useState, useEffect, useRef } from 'react';
import {
  FileText,
  Download,
  Building2,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Activity,
  Zap,
  Target,
  CheckCircle2,
  Lightbulb,
  Calendar,
  Search,
  Info,
  X,
  Minus,
  ChevronDown,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import PageContainer from '@/components/layout/PageContainer';
import StatCard from '@/components/common/StatCard';
import DataTable, { type Column } from '@/components/common/DataTable';
import LineChart from '@/components/charts/LineChart';
import PieChart, { type PieDataItem } from '@/components/charts/PieChart';
import BarChart, { type BarDataItem } from '@/components/charts/BarChart';
import { http } from '@/utils/request';
import { PROVINCE_LIST } from '@/utils/constants';
import type { WeeklyReport } from '@/types/model.types';

interface Toast {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface ReportListItem {
  id: string;
  weekNo: string;
  year: number;
  generateTime: string;
  avgHealthIndex: number;
  healthIndexChange: number;
  alertCount: number;
  totalLines: number;
  orgName: string;
}

const YEAR_OPTIONS = [2024, 2025, 2026];
const WEEK_OPTIONS = Array.from({ length: 52 }, (_, i) => i + 1);
const ORG_OPTIONS = ['全部机构', '国家电网总部', ...PROVINCE_LIST.slice(0, 8).map((p) => p + '电力公司')];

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

function SelectInput({
  value,
  onChange,
  options,
  placeholder,
  icon: Icon,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  placeholder: string;
  icon?: typeof Calendar;
}) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={wrapperRef} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          'w-full inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-dark-700 border border-dark-600',
          'text-sm text-dark-100 hover:border-primary-500/50 transition-colors justify-between'
        )}
      >
        <span className="inline-flex items-center gap-2 truncate">
          {Icon && <Icon className="w-4 h-4 text-dark-300 flex-shrink-0" />}
          <span className={cn(!value && 'text-dark-400')}>{value || placeholder}</span>
        </span>
        <ChevronDown className={cn('w-4 h-4 text-dark-300 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="absolute z-30 top-full left-0 right-0 mt-1.5 max-h-[240px] overflow-y-auto rounded-lg bg-dark-800 border border-dark-600 shadow-2xl">
          {options.map((opt) => (
            <button
              key={opt}
              onClick={() => {
                onChange(opt);
                setOpen(false);
              }}
              className={cn(
                'w-full text-left px-3.5 py-2 text-sm transition-colors',
                opt === value
                  ? 'bg-primary-500/15 text-primary-300'
                  : 'text-dark-100 hover:bg-dark-700'
              )}
            >
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function TrendArrow({ value }: { value: number }) {
  if (Math.abs(value) < 0.01) return <Minus className="w-4 h-4 text-dark-300" />;
  if (value > 0) return <TrendingUp className="w-4 h-4 text-success-400" />;
  return <TrendingDown className="w-4 h-4 text-danger-400" />;
}

function mockReportList(): ReportListItem[] {
  const list: ReportListItem[] = [];
  for (let i = 0; i < 12; i++) {
    const weekNo = 24 - i;
    const baseHealth = 78 + Math.sin(i * 0.7) * 6 + Math.random() * 4;
    list.push({
      id: `WR-2026-${weekNo}`,
      weekNo: String(weekNo).padStart(2, '0'),
      year: 2026,
      generateTime: `2026-06-${16 - i} 08:30:0${i}`,
      avgHealthIndex: baseHealth,
      healthIndexChange: Math.round((Math.random() * 4 - 2) * 10) / 10,
      alertCount: Math.floor(5 + Math.random() * 35),
      totalLines: 128 + Math.floor(Math.random() * 10),
      orgName: i % 3 === 0 ? '江苏省电力公司' : '国家电网总部',
    });
  }
  return list;
}

function buildWeeklyReport(id: string): WeeklyReport {
  const weekNo = id.split('-').pop() || '24';
  return {
    id,
    weekNo,
    year: 2026,
    orgId: 'org-js',
    orgName: '江苏省电力公司',
    generateTime: `2026-06-${25 - parseInt(weekNo) > 0 ? 25 - parseInt(weekNo) : 10} 08:30:00`,
    summary: {
      totalLines: 132,
      avgHealthIndex: 82.6,
      healthIndexChange: 1.8,
      faultRate: 1.24,
      faultRateYoY: -12.5,
      faultRateMoM: -4.3,
      inspectionRate: 96.4,
      inspectionRateChange: 2.1,
      alertCount: 28,
      alertCountChange: -8,
    },
    hazardDistribution: [
      { type: '覆冰隐患', count: 9, percentage: 32.1 },
      { type: '过载风险', count: 7, percentage: 25.0 },
      { type: '绝缘子污秽', count: 5, percentage: 17.9 },
      { type: '金具锈蚀', count: 3, percentage: 10.7 },
      { type: '通道隐患', count: 2, percentage: 7.1 },
      { type: '基础异常', count: 2, percentage: 7.2 },
    ],
    topRiskLines: [
      { name: '南京-镇江500kV双回线', risk: 38.2 },
      { name: '徐州-连云港500kV甲线', risk: 29.6 },
      { name: '镇江-扬州±800kV特高压', risk: 24.1 },
    ],
    recommendations: [
      '建议对南京-镇江500kV双回线开展专项巡检，重点关注#0145-#0210区段覆冰情况。',
      '针对徐州-连云港山区线路，提前部署融冰装置应急队伍，准备2组备用电池。',
      '±800kV特高压换流站冷却系统加强温控监测，增加红外测温频次至每周2次。',
      '近期雷暴天气频发，建议对绝缘子污秽等级3级以上线路安排清扫作业。',
      '优化巡检排班，将高风险区段优先安排至晴好天气窗口，确保人员安全。',
    ],
  };
}

function faultRateTrendData() {
  const xData: string[] = [];
  const data1: number[] = [];
  const data2: number[] = [];
  for (let i = 11; i >= 0; i--) {
    const w = 24 - i;
    xData.push(`第${w}周`);
    data1.push(+(1.0 + Math.random() * 0.9 + Math.sin(i * 0.8) * 0.3).toFixed(2));
    data2.push(+(1.2 + Math.random() * 1.0 + Math.cos(i * 0.6) * 0.2).toFixed(2));
  }
  return { xData, data1, data2 };
}

const HAZARD_COLORS: Record<string, string> = {
  覆冰隐患: '#00B8D9',
  过载风险: '#FF7A00',
  绝缘子污秽: '#1E6FFF',
  金具锈蚀: '#8B5CF6',
  通道隐患: '#00C48C',
  基础异常: '#EF4444',
};

export default function Reports() {
  const { toasts, push } = useToasts();

  const [orgFilter, setOrgFilter] = useState(ORG_OPTIONS[0]);
  const [yearFilter, setYearFilter] = useState('2026');
  const [weekFilter, setWeekFilter] = useState('全部周次');

  const [reportList, setReportList] = useState<ReportListItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [currentReport, setCurrentReport] = useState<WeeklyReport | null>(null);
  const [loading, setLoading] = useState(false);

  const [downloading, setDownloading] = useState(false);

  const trendData = faultRateTrendData();

  useEffect(() => {
    setReportList(mockReportList());
  }, []);

  useEffect(() => {
    if (reportList.length > 0 && !selectedId) {
      setSelectedId(reportList[0].id);
    }
  }, [reportList]);

  useEffect(() => {
    if (selectedId) {
      setLoading(true);
      setTimeout(() => {
        setCurrentReport(buildWeeklyReport(selectedId));
        setLoading(false);
      }, 300);
    }
  }, [selectedId]);

  const handleDownload = () => {
    setDownloading(true);
    setTimeout(() => {
      setDownloading(false);
      push('周报 PDF 已开始下载', 'success');
    }, 1500);
  };

  const summary = currentReport?.summary;

  const pieData: PieDataItem[] =
    currentReport?.hazardDistribution.map((h) => ({
      name: h.type,
      value: h.count,
      color: HAZARD_COLORS[h.type] || '#1E6FFF',
    })) || [];

  const hazardColumns: Column<{ type: string; count: number; percentage: number }>[] = [
    { key: 'type', title: '隐患类型', width: 180, render: (row) => (
      <div className="flex items-center gap-2">
        <span className="w-3 h-3 rounded-sm" style={{ background: HAZARD_COLORS[row.type] || '#1E6FFF' }} />
        <span className="text-dark-50">{row.type}</span>
      </div>
    ) },
    { key: 'count', title: '数量', align: 'center', width: 100, render: (row) => (
      <span className="font-semibold text-white font-mono">{row.count}</span>
    ) },
    { key: 'percentage', title: '占比', align: 'center', render: (row) => (
      <div className="flex items-center justify-center gap-2">
        <div className="w-24 h-2 rounded-full bg-dark-600 overflow-hidden">
          <div
            className="h-full rounded-full"
            style={{ width: `${row.percentage}%`, background: HAZARD_COLORS[row.type] || '#1E6FFF' }}
          />
        </div>
        <span className="text-xs text-dark-200 font-mono w-12 text-right">{row.percentage.toFixed(1)}%</span>
      </div>
    ) },
  ];

  const topRiskBarData: BarDataItem[] =
    currentReport?.topRiskLines.map((l) => ({
      name: l.name,
      value: l.risk,
    })) || [];

  return (
    <PageContainer title="线路健康周报中心">
      <ToastContainer toasts={toasts} />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-6">
        <SelectInput
          value={orgFilter}
          onChange={setOrgFilter}
          options={ORG_OPTIONS}
          placeholder="选择机构"
          icon={Building2}
        />
        <SelectInput
          value={yearFilter}
          onChange={setYearFilter}
          options={YEAR_OPTIONS.map((y) => String(y))}
          placeholder="选择年份"
          icon={Calendar}
        />
        <SelectInput
          value={weekFilter}
          onChange={setWeekFilter}
          options={['全部周次', ...WEEK_OPTIONS.map((w) => `第 ${w} 周`)]}
          placeholder="选择周次"
          icon={Calendar}
        />
        <div className="relative">
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
            <Search className="w-4 h-4 text-dark-300" />
          </div>
          <input
            type="text"
            placeholder="搜索报告编号..."
            className="w-full pl-10 pr-3.5 py-2 rounded-lg bg-dark-700 border border-dark-600 text-sm text-white placeholder-dark-400 focus:outline-none focus:border-primary-500/60 transition-colors"
          />
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6 min-h-[720px]">
        <div className="col-span-12 lg:col-span-4 xl:col-span-3 space-y-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-dark-100 flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary-400" />
              周报列表
            </h3>
            <span className="text-xs text-dark-400">{reportList.length} 份报告</span>
          </div>
          <div className="space-y-2 max-h-[720px] overflow-y-auto pr-1">
            {reportList.map((item) => {
              const active = selectedId === item.id;
              const healthColor =
                item.avgHealthIndex >= 85
                  ? 'text-success-400'
                  : item.avgHealthIndex >= 70
                  ? 'text-primary-400'
                  : item.avgHealthIndex >= 55
                  ? 'text-warning-400'
                  : 'text-danger-400';
              return (
                <button
                  key={item.id}
                  onClick={() => setSelectedId(item.id)}
                  className={cn(
                    'w-full text-left p-4 rounded-xl border transition-all duration-200 group',
                    active
                      ? 'bg-primary-500/10 border-primary-500/50 shadow-glow-sm'
                      : 'bg-dark-700/60 border-dark-600 hover:border-primary-500/40 hover:bg-dark-700'
                  )}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <div className={cn('text-base font-bold', active ? 'text-primary-300' : 'text-white')}>
                        {item.year}年 第{item.weekNo}周
                      </div>
                      <div className="text-[11px] text-dark-400 mt-0.5 font-mono">{item.id}</div>
                    </div>
                    <div className="flex items-center gap-1">
                      <TrendArrow value={item.healthIndexChange} />
                    </div>
                  </div>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex items-baseline gap-1">
                      <span className={cn('text-2xl font-bold font-mono', healthColor)}>
                        {item.avgHealthIndex.toFixed(1)}
                      </span>
                      <span className="text-[10px] text-dark-400">健康指数</span>
                    </div>
                    <div className="flex-1 h-1.5 rounded-full bg-dark-600 overflow-hidden">
                      <div
                        className={cn(
                          'h-full rounded-full',
                          item.avgHealthIndex >= 85
                            ? 'bg-success-500'
                            : item.avgHealthIndex >= 70
                            ? 'bg-primary-500'
                            : item.avgHealthIndex >= 55
                            ? 'bg-warning-500'
                            : 'bg-danger-500'
                        )}
                        style={{ width: `${item.avgHealthIndex}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-dark-300">
                    <span className="inline-flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-warning-400" />
                      <span className="font-semibold text-warning-300">{item.alertCount}</span> 预警
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5 text-primary-400" />
                      <span className="font-semibold text-primary-300">{item.totalLines}</span> 线路
                    </span>
                  </div>
                  <div className="mt-2 pt-2 border-t border-dark-600/50 text-[11px] text-dark-400 flex items-center justify-between">
                    <span>{item.orgName}</span>
                    <span className="font-mono">{item.generateTime.slice(0, 10)}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="col-span-12 lg:col-span-8 xl:col-span-9">
          {loading || !currentReport ? (
            <div className="h-full min-h-[600px] flex items-center justify-center rounded-xl bg-dark-700/40 border border-dark-600">
              <div className="flex flex-col items-center gap-3">
                <span className="w-10 h-10 border-3 border-primary-500/30 border-t-primary-500 rounded-full animate-spin" />
                <span className="text-sm text-dark-300">正在加载周报详情...</span>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 p-5 rounded-xl bg-gradient-to-r from-dark-700/80 via-dark-700/40 to-dark-700/80 border border-dark-600">
                <div>
                  <h2 className="text-2xl font-bold text-white">
                    {currentReport.year}年第{currentReport.weekNo}周 输电线路健康诊断报告
                  </h2>
                  <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-dark-200">
                    <span className="inline-flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-primary-400" />
                      生成机构：<span className="font-medium text-white">{currentReport.orgName}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-accent-purple" />
                      生成时间：<span className="font-mono">{currentReport.generateTime}</span>
                    </span>
                  </div>
                </div>
                <button
                  onClick={handleDownload}
                  disabled={downloading}
                  className={cn(
                    'inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all',
                    downloading
                      ? 'bg-dark-700 text-dark-200 cursor-not-allowed'
                      : 'bg-gradient-to-r from-accent-purple to-primary-500 text-white shadow-glow-sm hover:shadow-glow'
                  )}
                >
                  {downloading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      生成中...
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      下载 PDF
                    </>
                  )}
                </button>
              </div>

              <div>
                <h3 className="text-base font-semibold text-white mb-3 flex items-center gap-2">
                  <Target className="w-4 h-4 text-primary-400" />
                  一、核心指标总览
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <StatCard title="监测线路总数" value={summary!.totalLines} icon={Zap} color="#1E6FFF" delay={0} />
                  <StatCard
                    title="平均健康指数"
                    value={summary!.avgHealthIndex.toFixed(1)}
                    change={summary!.healthIndexChange}
                    icon={Activity}
                    color="#00C48C"
                    delay={60}
                  />
                  <StatCard
                    title="线路故障率 (%)"
                    value={summary!.faultRate.toFixed(2)}
                    change={-Math.abs(summary!.faultRateMoM)}
                    icon={AlertTriangle}
                    color="#FF7A00"
                    delay={120}
                  />
                  <StatCard
                    title="同比去年"
                    value={`${summary!.faultRateYoY > 0 ? '+' : ''}${summary!.faultRateYoY.toFixed(1)}%`}
                    icon={TrendingDown}
                    color={summary!.faultRateYoY <= 0 ? '#00C48C' : '#EF4444'}
                    delay={180}
                  />
                  <StatCard
                    title="环比上周"
                    value={`${summary!.faultRateMoM > 0 ? '+' : ''}${summary!.faultRateMoM.toFixed(1)}%`}
                    icon={TrendingDown}
                    color={summary!.faultRateMoM <= 0 ? '#00C48C' : '#EF4444'}
                    delay={240}
                  />
                  <StatCard
                    title="巡检完成率"
                    value={`${summary!.inspectionRate.toFixed(1)}%`}
                    change={summary!.inspectionRateChange}
                    icon={CheckCircle2}
                    color="#7B61FF"
                    delay={300}
                  />
                  <StatCard
                    title="预警总数"
                    value={summary!.alertCount}
                    change={summary!.alertCountChange}
                    icon={AlertTriangle}
                    color="#EF4444"
                    delay={360}
                  />
                  <StatCard
                    title="整体趋势"
                    value={summary!.healthIndexChange >= 0 ? '稳步向好' : '略有波动'}
                    change={summary!.healthIndexChange}
                    icon={summary!.healthIndexChange >= 0 ? TrendingUp : TrendingDown}
                    color={summary!.healthIndexChange >= 0 ? '#00C48C' : '#FF7A00'}
                    delay={420}
                  />
                </div>
              </div>

              <div className="p-5 rounded-xl bg-dark-700/60 border border-dark-600">
                <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-accent-cyan" />
                  二、近12周故障率趋势分析
                </h3>
                <LineChart
                  xData={trendData.xData}
                  series={[
                    { name: '本期故障率(%)', data: trendData.data1, color: '#1E6FFF', areaStyle: true },
                    { name: '同期故障率(%)', data: trendData.data2, color: '#FF7A00', areaStyle: false },
                  ]}
                  yAxisName="故障/百公里"
                  threshold={1.8}
                  height={300}
                  showLegend
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
                <div className="lg:col-span-2 p-5 rounded-xl bg-dark-700/60 border border-dark-600">
                  <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                    <Zap className="w-4 h-4 text-warning-400" />
                    三、隐患类型分布
                  </h3>
                  <PieChart data={pieData} height={280} legend="bottom" showLabel={false} />
                </div>
                <div className="lg:col-span-3 p-5 rounded-xl bg-dark-700/60 border border-dark-600">
                  <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-accent-purple" />
                    隐患明细表
                  </h3>
                  <DataTable
                    columns={hazardColumns}
                    dataSource={currentReport.hazardDistribution}
                    rowKey="type"
                  />
                </div>
              </div>

              <div className="p-5 rounded-xl bg-dark-700/60 border border-dark-600">
                <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-danger-400" />
                  四、TOP3 高风险线路
                </h3>
                <BarChart data={topRiskBarData} height={260} showRankMedal sortDescending />
              </div>

              <div>
                <h3 className="text-base font-semibold text-white mb-3 flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-accent-gold" />
                  五、专家策略建议
                </h3>
                <div className="space-y-2.5">
                  {currentReport.recommendations.map((rec, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-3 p-4 rounded-xl border border-success-500/30 bg-success-500/5 hover:bg-success-500/10 transition-colors"
                    >
                      <div className="w-9 h-9 rounded-lg bg-success-500/20 border border-success-500/40 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Lightbulb className="w-5 h-5 text-success-300" />
                      </div>
                      <div className="flex-1">
                        <div className="text-xs font-semibold text-success-400 mb-1">建议 #{i + 1}</div>
                        <div className="text-sm text-dark-50 leading-relaxed">{rec}</div>
                      </div>
                      <button
                        onClick={() => push(`建议 #${i + 1} 已采纳并纳入下周巡检计划`, 'success')}
                        className="flex-shrink-0 px-3 py-1.5 rounded-md bg-success-500/15 text-success-300 text-xs font-medium border border-success-500/40 hover:bg-success-500/25 transition-colors"
                      >
                        采纳
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
