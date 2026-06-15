import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Download,
  Search,
  RotateCcw,
  AlertTriangle,
  Clock,
  Activity,
  CheckCircle2,
  Eye,
  PlayCircle,
  ChevronLeft,
  ChevronRight,
  Calendar,
  MapPin,
  Power,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAlertStore } from '@/store/alertStore';
import PageContainer from '@/components/layout/PageContainer';
import StatusBadge from '@/components/common/StatusBadge';
import StatCard from '@/components/common/StatCard';
import DataTable, { type Column } from '@/components/common/DataTable';
import Drawer from '@/components/common/Drawer';
import { PROVINCE_LIST, ALERT_STATUS_LABELS } from '@/utils/constants';
import { formatDateTime, formatNumber } from '@/utils/format';
import type { Alert, AlertStatus, AlertLevel } from '@/types/model.types';
import type { AlertQueryParams } from '@/types/api.types';
import * as XLSX from 'xlsx';

const ALERT_STATUS_OPTIONS: { value: AlertStatus; label: string }[] = [
  { value: 'PENDING', label: '待处置' },
  { value: 'IN_PROGRESS', label: '处置中' },
  { value: 'APPROVING', label: '审批中' },
  { value: 'EXECUTING', label: '执行中' },
  { value: 'CLOSED', label: '已关闭' },
];

const ALERT_LEVEL_OPTIONS: { value: '' | AlertLevel; label: string }[] = [
  { value: '', label: '全部' },
  { value: 'L1', label: 'L1 一级预警' },
  { value: 'L2', label: 'L2 二级预警' },
];

export default function AlertCenter() {
  const navigate = useNavigate();
  const { alerts, loading, fetchAlerts, acknowledge } = useAlertStore();

  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [keyword, setKeyword] = useState('');
  const [levelFilter, setLevelFilter] = useState<'' | AlertLevel>('');
  const [statusFilter, setStatusFilter] = useState<AlertStatus[]>([]);
  const [provinceFilter, setProvinceFilter] = useState('');
  const [lineNameFilter, setLineNameFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [drawerAlert, setDrawerAlert] = useState<Alert | null>(null);

  const buildParams = (): AlertQueryParams => {
    const params: AlertQueryParams = {
      page,
      pageSize,
    };
    if (keyword) params.keyword = keyword;
    if (levelFilter) params.level = levelFilter;
    if (statusFilter.length > 0) params.status = statusFilter.join(',');
    if (provinceFilter) params.province = provinceFilter;
    return params;
  };

  useEffect(() => {
    fetchAlerts(buildParams());
  }, [page, pageSize]);

  const handleSearch = () => {
    setPage(1);
    fetchAlerts({ ...buildParams(), page: 1 });
  };

  const handleReset = () => {
    setKeyword('');
    setLevelFilter('');
    setStatusFilter([]);
    setProvinceFilter('');
    setLineNameFilter('');
    setStartDate('');
    setEndDate('');
    setPage(1);
    fetchAlerts({ page: 1, pageSize });
  };

  const toggleStatusFilter = (status: AlertStatus) => {
    setStatusFilter((prev) =>
      prev.includes(status) ? prev.filter((s) => s !== status) : [...prev, status]
    );
  };

  const summaryStats = useMemo(() => {
    const list = alerts?.list ?? [];
    return {
      total: alerts?.total ?? list.length,
      pending: list.filter((a) => a.status === 'PENDING').length,
      inProgress: list.filter(
        (a) => a.status === 'IN_PROGRESS' || a.status === 'APPROVING' || a.status === 'EXECUTING'
      ).length,
      closed: list.filter((a) => a.status === 'CLOSED').length,
    };
  }, [alerts]);

  const handleExport = () => {
    const list = alerts?.list ?? [];
    const exportData = list.map((a) => ({
      预警编号: a.id,
      级别: a.level === 'L1' ? '一级预警' : '二级预警',
      类型: a.type === 'OVERLOAD' ? '过负载' : '覆冰',
      线路名称: a.lineName ?? '-',
      电压等级: a.voltageLevel,
      省份: a.province,
      触发值: a.triggerValue,
      阈值: a.thresholdValue,
      状态: ALERT_STATUS_LABELS[a.status],
      描述: a.description,
      触发时间: formatDateTime(a.triggerTime),
      关闭时间: a.closeTime ? formatDateTime(a.closeTime) : '-',
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '预警列表');
    XLSX.writeFile(wb, `预警列表_${new Date().toISOString().slice(0, 10)}.csv`);
  };

  const handleAcknowledge = async (alert: Alert) => {
    if (alert.status !== 'PENDING') return;
    await acknowledge(alert.id);
    fetchAlerts(buildParams());
  };

  const alertColumns: Column<Alert>[] = [
    {
      key: 'level',
      title: '级别',
      width: 110,
      render: (row) => <StatusBadge mode="alertLevel" value={row.level} />,
    },
    {
      key: 'type',
      title: '类型',
      width: 100,
      render: (row) => (
        <span className="inline-flex items-center gap-1.5 text-dark-100 text-sm">
          {row.type === 'OVERLOAD' ? (
            <Power className="w-4 h-4 text-warning-400" />
          ) : (
            <SnowflakeIcon />
          )}
          {row.type === 'OVERLOAD' ? '过负载' : '覆冰'}
        </span>
      ),
    },
    {
      key: 'lineName',
      title: '线路名称',
      width: 180,
      render: (row) => (
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className="text-white text-sm font-medium cursor-pointer hover:text-primary-400 transition-colors"
            onClick={() => navigate(`/lines/${row.lineId}`)}
          >
            {row.lineName ?? '-'}
          </span>
          <StatusBadge mode="voltage" value={row.voltageLevel} showLabel={false} pulse={false} />
        </div>
      ),
    },
    {
      key: 'province',
      title: '省份',
      width: 100,
      render: (row) => (
        <span className="flex items-center gap-1.5 text-dark-200 text-sm">
          <MapPin className="w-3.5 h-3.5 text-dark-400" />
          {row.province}
        </span>
      ),
    },
    {
      key: 'triggerValue',
      title: '触发值/阈值',
      width: 140,
      render: (row) => (
        <div className="text-sm">
          <div className="text-danger-400 font-mono font-semibold">
            {formatNumber(row.triggerValue)}
          </div>
          <div className="text-dark-400 font-mono text-xs">
            / {formatNumber(row.thresholdValue)}
          </div>
        </div>
      ),
    },
    {
      key: 'triggerTime',
      title: '触发时间',
      width: 160,
      render: (row) => (
        <span className="text-dark-200 text-sm font-mono">{formatDateTime(row.triggerTime)}</span>
      ),
    },
    {
      key: 'status',
      title: '状态',
      width: 100,
      render: (row) => <StatusBadge mode="alertStatus" value={row.status} />,
    },
    {
      key: 'action',
      title: '操作',
      width: 180,
      align: 'center',
      render: (row) => (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => navigate(`/alerts/${row.id}`)}
            className={cn(
              'flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium transition-colors',
              'bg-primary-500/15 text-primary-400 border border-primary-500/30 hover:bg-primary-500/25'
            )}
          >
            <Eye className="w-3.5 h-3.5" />
            详情
          </button>
          {row.status === 'PENDING' && (
            <button
              onClick={() => handleAcknowledge(row)}
              disabled={loading.action}
              className={cn(
                'flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium transition-colors',
                'bg-success-500/15 text-success-400 border border-success-500/30 hover:bg-success-500/25',
                loading.action && 'opacity-60 cursor-not-allowed'
              )}
            >
              <PlayCircle className="w-3.5 h-3.5" />
              处置
            </button>
          )}
        </div>
      ),
    },
  ];

  const totalPages = Math.ceil((alerts?.total ?? 0) / pageSize);

  return (
    <PageContainer
      title={
        <div className="flex items-center gap-3">
          <AlertTriangle className="w-7 h-7 text-warning-400" />
          <span>预警中心</span>
        </div>
      }
      action={
        <button
          onClick={handleExport}
          className={cn(
            'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium',
            'bg-dark-700 text-dark-100 border border-dark-600 hover:bg-dark-600',
            'transition-colors duration-150'
          )}
        >
          <Download className="w-4 h-4" />
          导出CSV
        </button>
      }
    >
      <div className="space-y-6">
        <div className="bg-dark-700/40 rounded-xl p-5 border border-dark-600">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="总预警数"
              value={summaryStats.total}
              icon={AlertTriangle}
              color="#EF4444"
              delay={0}
            />
            <StatCard
              title="待处置"
              value={summaryStats.pending}
              icon={Clock}
              color="#FF7A00"
              delay={100}
            />
            <StatCard
              title="处置中"
              value={summaryStats.inProgress}
              icon={Activity}
              color="#3B82F6"
              delay={200}
            />
            <StatCard
              title="已关闭"
              value={summaryStats.closed}
              icon={CheckCircle2}
              color="#00C48C"
              delay={300}
            />
          </div>
        </div>

        <div className="bg-dark-700/40 rounded-xl p-5 border border-dark-600">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            <div>
              <label className="block text-xs text-dark-300 mb-1.5">关键字搜索</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="预警编号/描述..."
                  className={cn(
                    'w-full pl-10 pr-3 py-2 rounded-lg text-sm text-white',
                    'bg-dark-800 border border-dark-600 placeholder-dark-400',
                    'focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30',
                    'transition-colors duration-150'
                  )}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-dark-300 mb-1.5">预警级别</label>
              <div className="flex gap-1">
                {ALERT_LEVEL_OPTIONS.map((opt) => (
                  <button
                    key={opt.value || 'all'}
                    onClick={() => setLevelFilter(opt.value)}
                    className={cn(
                      'flex-1 px-2 py-2 rounded-lg text-xs font-medium transition-all duration-150 border',
                      levelFilter === opt.value
                        ? 'bg-primary-500/20 text-primary-400 border-primary-500/40'
                        : 'bg-dark-800 text-dark-300 border-dark-600 hover:bg-dark-700 hover:text-white'
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs text-dark-300 mb-1.5">省份</label>
              <select
                value={provinceFilter}
                onChange={(e) => setProvinceFilter(e.target.value)}
                className={cn(
                  'w-full px-3 py-2 rounded-lg text-sm text-white',
                  'bg-dark-800 border border-dark-600',
                  'focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30',
                  'transition-colors duration-150'
                )}
              >
                <option value="">全部省份</option>
                {PROVINCE_LIST.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-dark-300 mb-1.5">线路名称</label>
              <input
                type="text"
                value={lineNameFilter}
                onChange={(e) => setLineNameFilter(e.target.value)}
                placeholder="输入线路名称..."
                className={cn(
                  'w-full px-3 py-2 rounded-lg text-sm text-white',
                  'bg-dark-800 border border-dark-600 placeholder-dark-400',
                  'focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30',
                  'transition-colors duration-150'
                )}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
            <div className="lg:col-span-2">
              <label className="block text-xs text-dark-300 mb-1.5">预警状态</label>
              <div className="flex flex-wrap gap-2">
                {ALERT_STATUS_OPTIONS.map((opt) => {
                  const isSelected = statusFilter.includes(opt.value);
                  return (
                    <button
                      key={opt.value}
                      onClick={() => toggleStatusFilter(opt.value)}
                      className={cn(
                        'px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 border',
                        isSelected
                          ? 'bg-primary-500/20 text-primary-400 border-primary-500/40'
                          : 'bg-dark-800 text-dark-300 border-dark-600 hover:bg-dark-700 hover:text-white'
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs text-dark-300 mb-1.5">时间范围</label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Calendar className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-dark-400" />
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className={cn(
                      'w-full pl-8 pr-2 py-2 rounded-lg text-xs text-white',
                      'bg-dark-800 border border-dark-600',
                      'focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30',
                      'transition-colors duration-150 [color-scheme:dark]'
                    )}
                  />
                </div>
                <span className="text-dark-400 text-xs">至</span>
                <div className="relative flex-1">
                  <Calendar className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-dark-400" />
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className={cn(
                      'w-full pl-8 pr-2 py-2 rounded-lg text-xs text-white',
                      'bg-dark-800 border border-dark-600',
                      'focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30',
                      'transition-colors duration-150 [color-scheme:dark]'
                    )}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              onClick={handleReset}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium',
                'bg-dark-800 text-dark-200 border border-dark-600 hover:bg-dark-700 hover:text-white',
                'transition-colors duration-150'
              )}
            >
              <RotateCcw className="w-4 h-4" />
              重置
            </button>
            <button
              onClick={handleSearch}
              disabled={loading.list}
              className={cn(
                'flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium',
                'bg-primary-500 text-white hover:bg-primary-600',
                'transition-colors duration-150',
                loading.list && 'opacity-60 cursor-not-allowed'
              )}
            >
              <Search className="w-4 h-4" />
              搜索
            </button>
          </div>
        </div>

        <div className="relative">
          {loading.list && (
            <div className="absolute inset-0 bg-dark-900/50 backdrop-blur-sm rounded-xl z-10 flex items-center justify-center">
              <div className="flex items-center gap-3 text-dark-200">
                <div className="w-5 h-5 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
                <span className="text-sm">加载中...</span>
              </div>
            </div>
          )}
          <div
            onClick={(e) => {
              const row = (e.target as HTMLElement).closest('tr');
              if (!row) return;
              const rowKey = row.getAttribute('data-row-key');
              const alert = (alerts?.list ?? []).find((a) => a.id === rowKey);
              if (alert) setDrawerAlert(alert);
            }}
          >
            <DataTable
              columns={alertColumns}
              dataSource={alerts?.list ?? []}
              rowKey="id"
            />
          </div>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-2">
            <div className="text-sm text-dark-300">
              共 <span className="text-white font-semibold">{alerts?.total ?? 0}</span> 条，
              第 <span className="text-white font-semibold">{page}</span> / {totalPages} 页
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className={cn(
                  'w-9 h-9 rounded-lg flex items-center justify-center transition-colors',
                  page <= 1
                    ? 'bg-dark-800 text-dark-500 cursor-not-allowed'
                    : 'bg-dark-800 text-dark-200 hover:bg-dark-700 hover:text-white border border-dark-600'
                )}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum = page - 2 + i;
                if (pageNum < 1) pageNum = i + 1;
                if (pageNum > totalPages) pageNum = totalPages - (4 - i);
                if (pageNum < 1 || pageNum > totalPages) return null;
                return (
                  <button
                    key={pageNum}
                    onClick={() => setPage(pageNum)}
                    className={cn(
                      'w-9 h-9 rounded-lg text-sm font-medium transition-colors border',
                      page === pageNum
                        ? 'bg-primary-500 text-white border-primary-500'
                        : 'bg-dark-800 text-dark-200 hover:bg-dark-700 hover:text-white border-dark-600'
                    )}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className={cn(
                  'w-9 h-9 rounded-lg flex items-center justify-center transition-colors',
                  page >= totalPages
                    ? 'bg-dark-800 text-dark-500 cursor-not-allowed'
                    : 'bg-dark-800 text-dark-200 hover:bg-dark-700 hover:text-white border border-dark-600'
                )}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      <Drawer
        open={!!drawerAlert}
        onClose={() => setDrawerAlert(null)}
        title={
          drawerAlert && (
            <div className="flex items-center gap-3">
              <StatusBadge mode="alertLevel" value={drawerAlert.level} />
              <span>预警详情</span>
            </div>
          )
        }
        width={560}
        footer={
          drawerAlert && (
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setDrawerAlert(null)}
                className={cn(
                  'px-4 py-2 rounded-lg text-sm font-medium',
                  'bg-dark-700 text-dark-200 border border-dark-600 hover:bg-dark-600',
                  'transition-colors duration-150'
                )}
              >
                关闭
              </button>
              <button
                onClick={() => {
                  if (drawerAlert) navigate(`/alerts/${drawerAlert.id}`);
                }}
                className={cn(
                  'px-5 py-2 rounded-lg text-sm font-medium',
                  'bg-primary-500 text-white hover:bg-primary-600',
                  'transition-colors duration-150'
                )}
              >
                查看完整详情
              </button>
            </div>
          )
        }
      >
        {drawerAlert && (
          <div className="space-y-5">
            <div>
              <div className="text-xs text-dark-400 mb-1">预警编号</div>
              <div className="text-lg font-mono font-semibold text-white">{drawerAlert.id}</div>
            </div>

            <div>
              <div className="text-xs text-dark-400 mb-1">预警描述</div>
              <div className="text-sm text-dark-100 bg-dark-700/60 rounded-lg p-4 border border-dark-600">
                {drawerAlert.description}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <InfoItem label="预警级别" value={drawerAlert.level === 'L1' ? '一级预警' : '二级预警'} />
              <InfoItem label="预警类型" value={drawerAlert.type === 'OVERLOAD' ? '过负载' : '覆冰'} />
              <InfoItem label="线路名称" value={drawerAlert.lineName ?? '-'} />
              <InfoItem label="电压等级" value={drawerAlert.voltageLevel} />
              <InfoItem label="所在省份" value={drawerAlert.province} />
              <InfoItem label="当前状态" value={ALERT_STATUS_LABELS[drawerAlert.status]} />
              <InfoItem label="触发值" value={`${formatNumber(drawerAlert.triggerValue)}`} highlight />
              <InfoItem label="阈值" value={`${formatNumber(drawerAlert.thresholdValue)}`} />
            </div>

            <div className="pt-3 border-t border-dark-600">
              <div className="grid grid-cols-2 gap-4">
                <InfoItem label="触发时间" value={formatDateTime(drawerAlert.triggerTime)} />
                {drawerAlert.escalationTime && (
                  <InfoItem label="升级时间" value={formatDateTime(drawerAlert.escalationTime)} />
                )}
                {drawerAlert.closeTime && (
                  <InfoItem label="关闭时间" value={formatDateTime(drawerAlert.closeTime)} />
                )}
                {drawerAlert.executionType && (
                  <InfoItem label="处置方式" value={drawerAlert.executionType} />
                )}
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </PageContainer>
  );
}

function InfoItem({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="bg-dark-700/40 rounded-lg p-3 border border-dark-600">
      <div className="text-xs text-dark-400 mb-1">{label}</div>
      <div
        className={cn(
          'text-sm font-medium',
          highlight ? 'text-danger-400 font-mono' : 'text-white'
        )}
      >
        {value}
      </div>
    </div>
  );
}

function SnowflakeIcon() {
  return (
    <svg
      className="w-4 h-4 text-info-400"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="12" y1="2" x2="12" y2="22" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <path d="m20 16-4-4 4-4" />
      <path d="m4 8 4 4-4 4" />
      <path d="m16 4-4 4-4-4" />
      <path d="m8 20 4-4 4 4" />
    </svg>
  );
}
