import { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ChevronRight,
  Home,
  ArrowLeft,
  AlertTriangle,
  Activity,
  FileText,
  Camera,
  Snowflake,
  Power,
  MapPin,
  User,
  Clock,
  Flame,
  TrendingDown,
  Wrench,
  AlertCircle,
  Bell,
  CheckCircle2,
  Send,
  Eye,
  Shield,
  Play,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAlertStore } from '@/store/alertStore';
import { useAuth } from '@/hooks/useAuth';
import {
  ALERT_LEVEL_COLORS,
  ALERT_STATUS_LABELS,
  ALERT_STATUS_COLORS,
  USER_ROLE_LABELS,
} from '@/utils/constants';
import { formatDateTime, formatNumber } from '@/utils/format';
import StatusBadge from '@/components/common/StatusBadge';
import Stepper, { type StepItem, type StepStatus } from '@/components/common/Stepper';
import LineChart from '@/components/charts/LineChart';
import type { Alert, ApprovalStep, UserRole } from '@/types/model.types';

type TabKey = 'trigger' | 'timeline' | 'onsite';

const STEP_ROLE_MAP: Record<number, { role: UserRole; title: string }> = {
  1: { role: 'inspector', title: '巡检员现场确认' },
  2: { role: 'city_user', title: '运维主任复核' },
  3: { role: 'province_admin', title: '省调审批' },
};

function getApprovalSteps(
  alert: Alert,
  backendSteps: ApprovalStep[]
): StepItem[] {
  const result: StepItem[] = [];
  const statusOrder: Alert['status'][] = [
    'PENDING',
    'IN_PROGRESS',
    'APPROVING',
    'EXECUTING',
    'CLOSED',
  ];
  const currentStatusIdx = statusOrder.indexOf(alert.status);

  for (let i = 1; i <= 3; i++) {
    const roleInfo = STEP_ROLE_MAP[i];
    const backendStep = backendSteps.find((s) => s.stepNo === i);
    let status: StepStatus = 'pending';

    if (backendStep) {
      if (backendStep.action === 'APPROVED') {
        status = 'done';
      } else if (backendStep.action === 'REJECTED') {
        status = 'rejected';
      } else if (currentStatusIdx >= i) {
        status = 'active';
      }
    } else {
      if (currentStatusIdx > i) {
        status = 'done';
      } else if (currentStatusIdx === i) {
        status = 'active';
      }
    }

    if (i === 1 && alert.status === 'PENDING') {
      status = 'active';
    }

    result.push({
      title: roleInfo.title,
      status,
      time: backendStep?.time,
      comment: backendStep?.comment,
      user: backendStep?.userName,
      requiredRole: roleInfo.role,
      roleName: USER_ROLE_LABELS[roleInfo.role],
    });
  }

  return result;
}

export default function AlertDetail() {
  const { alertId } = useParams<{ alertId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    currentAlert,
    approvalSteps,
    loading,
    fetchAlert,
    clearCurrentAlert,
    acknowledge,
    review,
    approve,
    execute,
  } = useAlertStore();

  const [activeTab, setActiveTab] = useState<TabKey>('trigger');

  useEffect(() => {
    if (alertId) {
      fetchAlert(alertId);
    }
    return () => {
      clearCurrentAlert();
    };
  }, [alertId, fetchAlert, clearCurrentAlert]);

  const steps = useMemo<StepItem[]>(
    () => (currentAlert ? getApprovalSteps(currentAlert, approvalSteps) : []),
    [currentAlert, approvalSteps]
  );

  const allStepsApproved = useMemo(
    () => steps.every((s) => s.status === 'done'),
    [steps]
  );

  const canExecute = useMemo(() => {
    if (!currentAlert) return false;
    return (
      allStepsApproved ||
      currentAlert.status === 'EXECUTING'
    );
  }, [currentAlert, allStepsApproved]);

  const triggerChartData = useMemo(() => {
    const hours: string[] = [];
    const values: number[] = [];
    const now = new Date();
    for (let i = 59; i >= 0; i--) {
      const d = new Date(now);
      d.setMinutes(d.getMinutes() - i);
      hours.push(`${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`);
    }
    if (currentAlert) {
      const threshold = currentAlert.thresholdValue;
      for (let i = 0; i < 60; i++) {
        if (i < 30) {
          values.push(threshold * (0.6 + Math.random() * 0.2));
        } else if (i < 45) {
          values.push(threshold * (0.8 + Math.random() * 0.15));
        } else {
          values.push(threshold * (1.0 + Math.random() * 0.3));
        }
      }
    }
    return { hours, values };
  }, [currentAlert]);

  const timelineEvents = useMemo(() => {
    if (!currentAlert) return [];
    const events: {
      key: string;
      name: string;
      time?: string;
      user?: string;
      comment?: string;
      status: 'done' | 'active' | 'pending';
      icon: typeof Bell;
    }[] = [
      {
        key: 'trigger',
        name: '预警触发',
        time: currentAlert.triggerTime,
        user: '系统自动检测',
        comment: currentAlert.description,
        status: 'done',
        icon: AlertTriangle,
      },
      {
        key: 'push',
        name: '推送通知',
        time: currentAlert.triggerTime,
        user: '系统',
        comment: '已推送至相关负责人及调度中心',
        status: 'done',
        icon: Send,
      },
    ];

    if (currentAlert.escalationTime) {
      events.push({
        key: 'escalation',
        name: '预警升级',
        time: currentAlert.escalationTime,
        user: '系统',
        comment: '达到升级阈值，自动升级预警级别',
        status: 'done',
        icon: TrendingDown,
      });
    }

    approvalSteps.forEach((step) => {
      if (step.action !== 'PENDING' || currentAlert.status !== 'PENDING') {
        events.push({
          key: `step-${step.stepNo}`,
          name: STEP_ROLE_MAP[step.stepNo].title,
          time: step.time,
          user: step.userName,
          comment: step.comment,
          status:
            step.action === 'APPROVED'
              ? 'done'
              : step.action === 'REJECTED'
              ? 'active'
              : 'active',
          icon: Shield,
        });
      }
    });

    if (currentAlert.executionType) {
      events.push({
        key: 'execute',
        name: `处置执行 - ${currentAlert.executionType}`,
        time: currentAlert.closeTime,
        user: '运维团队',
        comment: `已执行${currentAlert.executionType}处置措施`,
        status: 'done',
        icon: Play,
      });
    }

    if (currentAlert.closeTime) {
      events.push({
        key: 'close',
        name: '预警关闭',
        time: currentAlert.closeTime,
        user: '系统',
        comment: '处置完成，预警已关闭归档',
        status: 'done',
        icon: CheckCircle2,
      });
    }

    return events;
  }, [currentAlert, approvalSteps]);

  const handleStepSubmit = async (
    stepIndex: number,
    action: 'approved' | 'rejected',
    comment: string
  ) => {
    if (!alertId) return;
    const stepNo = (stepIndex + 1) as 1 | 2 | 3;
    try {
      if (stepNo === 1) {
        await acknowledge(alertId, comment);
      } else if (stepNo === 2) {
        await review(alertId, comment);
      } else if (stepNo === 3) {
        await approve(alertId, comment);
      }
      if (alertId) await fetchAlert(alertId);
    } catch (err) {
      console.error('审批操作失败:', err);
    }
  };

  const handleExecute = async (type: '融冰' | '降压' | '其他') => {
    if (!alertId || !canExecute) return;
    try {
      await execute(alertId, type);
      if (alertId) await fetchAlert(alertId);
    } catch (err) {
      console.error('执行操作失败:', err);
    }
  };

  if (loading.detail && !currentAlert) {
    return (
      <div className="min-h-screen bg-dark-900 p-6">
        <div className="space-y-6 animate-pulse">
          <div className="h-6 w-80 bg-dark-700 rounded" />
          <div className="h-48 bg-dark-800/60 border border-dark-600 rounded-xl" />
          <div className="grid grid-cols-10 gap-6">
            <div className="col-span-7 h-[600px] bg-dark-800/60 border border-dark-600 rounded-xl" />
            <div className="col-span-3 h-[600px] bg-dark-800/60 border border-dark-600 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!currentAlert) {
    return (
      <div className="min-h-screen bg-dark-900 p-6 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-danger-500 mx-auto mb-4" />
          <div className="text-xl text-white mb-2">预警不存在</div>
          <button
            onClick={() => navigate('/alerts')}
            className="text-primary-400 hover:text-primary-300"
          >
            返回预警中心
          </button>
        </div>
      </div>
    );
  }

  const alert = currentAlert;
  const levelColor = ALERT_LEVEL_COLORS[alert.level];
  const statusColor = ALERT_STATUS_COLORS[alert.status];

  return (
    <div className="min-h-screen bg-dark-900 p-6">
      <nav className="flex items-center gap-2 text-sm text-dark-300 mb-6">
        <Link to="/" className="flex items-center gap-1 hover:text-primary-400 transition-colors">
          <Home className="w-4 h-4" />
          <span>看板</span>
        </Link>
        <ChevronRight className="w-4 h-4" />
        <Link to="/alerts" className="hover:text-primary-400 transition-colors">
          预警中心
        </Link>
        <ChevronRight className="w-4 h-4" />
        <span className="text-white font-medium truncate max-w-xs">{alert.id}</span>
      </nav>

      <div className="space-y-6">
        <div className="rounded-xl bg-dark-800/60 backdrop-blur-sm border border-dark-600 p-6 shadow-card overflow-hidden relative">
          <div
            className="absolute top-0 left-0 w-full h-1"
            style={{
              background: `linear-gradient(90deg, ${levelColor} 0%, ${statusColor} 100%)`,
            }}
          />

          <div className="flex items-start justify-between gap-6 flex-wrap">
            <div className="flex items-start gap-4">
              <button
                onClick={() => navigate(-1)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-dark-200 hover:text-white hover:bg-dark-700 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
                <span className="text-sm">返回</span>
              </button>

              <div className="flex items-start gap-5">
                <div className="relative">
                  <div
                    className="w-20 h-20 rounded-2xl flex items-center justify-center"
                    style={{
                      backgroundColor: `${levelColor}15`,
                      border: `2px solid ${levelColor}40`,
                    }}
                  >
                    {alert.type === 'OVERLOAD' ? (
                      <Power className="w-10 h-10" style={{ color: levelColor }} />
                    ) : (
                      <Snowflake className="w-10 h-10" style={{ color: levelColor }} />
                    )}
                  </div>
                  {alert.level === 'L2' && (
                    <span
                      className="absolute inset-0 rounded-2xl animate-pulse opacity-30"
                      style={{ backgroundColor: levelColor }}
                    />
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-3 flex-wrap mb-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'px-3 py-1.5 rounded-full text-xs font-bold border-2',
                          alert.level === 'L2' && 'animate-pulse'
                        )}
                        style={{
                          backgroundColor: `${levelColor}20`,
                          borderColor: levelColor,
                          color: levelColor,
                        }}
                      >
                        {alert.level === 'L1' ? '⚠️ L1 一级预警' : '🚨 L2 二级预警'}
                      </span>
                      <span
                        className="px-3 py-1.5 rounded-full text-xs font-semibold border"
                        style={{
                          backgroundColor: `${statusColor}15`,
                          borderColor: `${statusColor}40`,
                          color: statusColor,
                        }}
                      >
                        {ALERT_STATUS_LABELS[alert.status]}
                      </span>
                    </div>
                    <span className="text-xs text-dark-400 font-mono bg-dark-700/50 px-3 py-1 rounded-lg">
                      AL-{alert.id}
                    </span>
                  </div>

                  <h1 className="text-2xl font-bold text-white mb-2">{alert.description}</h1>

                  <div className="flex items-center gap-4 flex-wrap text-sm text-dark-200">
                    <span
                      className="flex items-center gap-1.5 cursor-pointer hover:text-primary-400 transition-colors"
                      onClick={() => navigate(`/lines/${alert.lineId}`)}
                    >
                      <Activity className="w-4 h-4 text-primary-400" />
                      {alert.lineName ?? '-'}
                    </span>
                    <StatusBadge mode="voltage" value={alert.voltageLevel} />
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-dark-400" />
                      {alert.province}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-dark-400" />
                      {formatDateTime(alert.triggerTime)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-end gap-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-dark-700/60 rounded-lg px-4 py-3 border border-dark-600 text-center">
                  <div className="text-xs text-dark-400 mb-1">触发值</div>
                  <div className="text-2xl font-bold text-danger-400 font-mono">
                    {formatNumber(alert.triggerValue)}
                  </div>
                </div>
                <div className="bg-dark-700/60 rounded-lg px-4 py-3 border border-dark-600 text-center">
                  <div className="text-xs text-dark-400 mb-1">阈值</div>
                  <div className="text-2xl font-bold text-warning-400 font-mono">
                    {formatNumber(alert.thresholdValue)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-10 gap-6">
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-xl bg-dark-800/60 backdrop-blur-sm border border-dark-600 overflow-hidden">
              <div className="flex border-b border-dark-600 bg-dark-800/80 px-4">
                {[
                  { key: 'trigger', label: '触发数据', icon: Activity },
                  { key: 'timeline', label: '处置流程', icon: FileText },
                  { key: 'onsite', label: '现场信息', icon: Camera },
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
                    </button>
                  );
                })}
              </div>

              <div className="p-6">
                {activeTab === 'trigger' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-dark-700/40 rounded-xl p-5 border border-dark-600">
                        <h4 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-warning-400" />
                          触发条件
                        </h4>
                        <div className="space-y-3">
                          <div className="flex justify-between items-center py-2 border-b border-dark-600/50">
                            <span className="text-sm text-dark-300">预警类型</span>
                            <span className="text-sm font-medium text-white">
                              {alert.type === 'OVERLOAD' ? '过负载预警' : '覆冰预警'}
                            </span>
                          </div>
                          <div className="flex justify-between items-center py-2 border-b border-dark-600/50">
                            <span className="text-sm text-dark-300">监测指标</span>
                            <span className="text-sm font-medium text-white">
                              {alert.type === 'OVERLOAD' ? '线路负载率' : '导线覆冰厚度'}
                            </span>
                          </div>
                          <div className="flex justify-between items-center py-2 border-b border-dark-600/50">
                            <span className="text-sm text-dark-300">阈值设定</span>
                            <span className="text-sm font-medium text-warning-400 font-mono">
                              {formatNumber(alert.thresholdValue)}
                              {alert.type === 'OVERLOAD' ? '%' : ' mm'}
                            </span>
                          </div>
                          <div className="flex justify-between items-center py-2">
                            <span className="text-sm text-dark-300">超出幅度</span>
                            <span className="text-sm font-bold text-danger-400">
                              +{(((alert.triggerValue - alert.thresholdValue) / alert.thresholdValue) * 100).toFixed(1)}%
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-dark-700/40 rounded-xl p-5 border border-dark-600">
                        <h4 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                          <Eye className="w-4 h-4 text-primary-400" />
                          关联线路
                        </h4>
                        <div className="space-y-3">
                          <div className="flex justify-between items-center py-2 border-b border-dark-600/50">
                            <span className="text-sm text-dark-300">线路名称</span>
                            <button
                              onClick={() => navigate(`/lines/${alert.lineId}`)}
                              className="text-sm font-medium text-primary-400 hover:text-primary-300 transition-colors"
                            >
                              {alert.lineName ?? '-'} →
                            </button>
                          </div>
                          <div className="flex justify-between items-center py-2 border-b border-dark-600/50">
                            <span className="text-sm text-dark-300">电压等级</span>
                            <StatusBadge mode="voltage" value={alert.voltageLevel} />
                          </div>
                          <div className="flex justify-between items-center py-2 border-b border-dark-600/50">
                            <span className="text-sm text-dark-300">所属省份</span>
                            <span className="text-sm font-medium text-white flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-dark-400" />
                              {alert.province}
                            </span>
                          </div>
                          <div className="flex justify-between items-center py-2">
                            <span className="text-sm text-dark-300">持续时间</span>
                            <span className="text-sm font-medium text-white font-mono">
                              {alert.closeTime
                                ? `${Math.max(
                                    1,
                                    Math.round(
                                      (new Date(alert.closeTime).getTime() -
                                        new Date(alert.triggerTime).getTime()) /
                                        60000
                                    )
                                  )} 分钟`
                                : `${Math.max(
                                    1,
                                    Math.round(
                                      (Date.now() - new Date(alert.triggerTime).getTime()) /
                                        60000
                                    )
                                  )} 分钟 (进行中)`}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-base font-semibold text-white mb-4">
                        触发数据曲线（近60分钟）
                      </h4>
                      <div className="bg-dark-700/40 rounded-xl p-4 border border-dark-600">
                        <LineChart
                          xData={triggerChartData.hours}
                          series={[
                            {
                              name: alert.type === 'OVERLOAD' ? '负载率(%)' : '覆冰厚度(mm)',
                              data: triggerChartData.values,
                              color: alert.type === 'OVERLOAD' ? '#F59E0B' : '#06B6D4',
                              smooth: true,
                              areaStyle: true,
                            },
                          ]}
                          threshold={alert.thresholdValue}
                          yAxisName={alert.type === 'OVERLOAD' ? '负载率(%)' : '厚度(mm)'}
                          height={320}
                        />
                      </div>
                    </div>

                    <div className="bg-dark-700/40 rounded-xl p-5 border border-dark-600">
                      <h4 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-info-400" />
                        关联杆塔分布
                      </h4>
                      <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
                        {[12, 13, 14, 15, 16, 17, 18, 19, 20, 21].map((no, idx) => {
                          const isHighlight = idx >= 4 && idx <= 7;
                          return (
                            <div
                              key={no}
                              className={cn(
                                'rounded-lg p-3 text-center border transition-all',
                                isHighlight
                                  ? 'bg-danger-500/15 border-danger-500/40'
                                  : 'bg-dark-800/60 border-dark-600'
                              )}
                            >
                              <div
                                className={cn(
                                  'w-6 h-6 rounded-full mx-auto mb-2 flex items-center justify-center text-xs font-bold',
                                  isHighlight
                                    ? 'bg-danger-500 text-white'
                                    : 'bg-dark-700 text-dark-300'
                                )}
                              >
                                {isHighlight ? '!' : '✓'}
                              </div>
                              <div
                                className={cn(
                                  'text-xs font-mono',
                                  isHighlight ? 'text-danger-300' : 'text-dark-200'
                                )}
                              >
                                #{no}
                              </div>
                              <div
                                className={cn(
                                  'text-[10px] mt-0.5',
                                  isHighlight ? 'text-danger-400' : 'text-dark-400'
                                )}
                              >
                                {isHighlight ? '异常' : '正常'}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'timeline' && (
                  <div className="bg-dark-700/30 rounded-xl p-6 border border-dark-600">
                    <h4 className="text-base font-semibold text-white mb-6">处置流程时间轴</h4>
                    <div className="relative">
                      {timelineEvents.map((event, idx) => {
                        const isLast = idx === timelineEvents.length - 1;
                        const Icon = event.icon;
                        const color =
                          event.status === 'done'
                            ? '#00C48C'
                            : event.status === 'active'
                            ? '#3B82F6'
                            : '#6B7FA2';

                        return (
                          <div key={event.key} className="relative flex gap-4 pb-8 last:pb-0">
                            <div className="flex flex-col items-center">
                              <div
                                className={cn(
                                  'w-10 h-10 rounded-full flex items-center justify-center border-2 relative z-10 bg-dark-900',
                                  event.status === 'active' && 'animate-pulse-ring'
                                )}
                                style={{
                                  borderColor: color,
                                  color: color,
                                }}
                              >
                                <Icon className="w-5 h-5" />
                              </div>
                              {!isLast && (
                                <div
                                  className="w-0.5 flex-1 mt-2"
                                  style={{
                                    backgroundColor:
                                      event.status === 'done' ? color : '#2A3F66',
                                    opacity: event.status === 'done' ? 0.6 : 0.3,
                                  }}
                                />
                              )}
                            </div>

                            <div className="flex-1 min-w-0 pb-2">
                              <div className="flex items-start justify-between gap-3 flex-wrap mb-2">
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span
                                      className="font-semibold text-base"
                                      style={{ color }}
                                    >
                                      {event.name}
                                    </span>
                                    {event.status === 'active' && (
                                      <span
                                        className="px-2 py-0.5 rounded-full text-xs font-medium"
                                        style={{
                                          backgroundColor: `${color}15`,
                                          color,
                                          border: `1px solid ${color}40`,
                                        }}
                                      >
                                        进行中
                                      </span>
                                    )}
                                  </div>
                                  {event.user && (
                                    <div className="flex items-center gap-1.5 mt-1 text-sm text-dark-300">
                                      <User className="w-3.5 h-3.5 text-dark-400" />
                                      <span>{event.user}</span>
                                    </div>
                                  )}
                                </div>
                                {event.time && (
                                  <span className="text-xs text-dark-400 font-mono whitespace-nowrap flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    {formatDateTime(event.time)}
                                  </span>
                                )}
                              </div>

                              {event.comment && (
                                <div className="mt-2 p-3 rounded-lg text-sm bg-dark-800/60 border border-dark-600 text-dark-100">
                                  {event.comment}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {activeTab === 'onsite' && (
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-base font-semibold text-white mb-4">现场照片</h4>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        {[1, 2, 3, 4, 5, 6].map((i) => (
                          <div
                            key={i}
                            className="aspect-[4/3] rounded-xl overflow-hidden border border-dark-600 relative group cursor-pointer"
                            style={{
                              background: `linear-gradient(135deg, ${
                                ['#1e3a5f', '#2d4a6f', '#1f4f5f', '#3f3f5f', '#2f5f4f', '#5f3f4f'][i - 1]
                              } 0%, #0A1628 100%)`,
                            }}
                          >
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-dark-300/60 group-hover:text-dark-200/80 transition-colors">
                              <Camera className="w-10 h-10 mb-2" />
                              <span className="text-xs font-mono">现场照片 #{i}</span>
                            </div>
                            <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-dark-950/90 to-transparent">
                              <div className="text-xs text-dark-200 font-medium">
                                杆塔 #{10 + i} 号
                              </div>
                              <div className="text-[10px] text-dark-400 mt-0.5">
                                {new Date(Date.now() - i * 3600000).toLocaleString('zh-CN')}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="bg-dark-700/40 rounded-xl p-5 border border-dark-600">
                      <h4 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-primary-400" />
                        现场备注信息
                      </h4>
                      <div className="space-y-4">
                        <div className="p-4 rounded-lg bg-dark-800/60 border border-dark-600">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-white flex items-center gap-2">
                              <User className="w-4 h-4 text-primary-400" />
                              巡检员现场记录
                            </span>
                            <span className="text-xs text-dark-400 font-mono">
                              {formatDateTime(alert.triggerTime)}
                            </span>
                          </div>
                          <p className="text-sm text-dark-100 leading-relaxed">
                            现场巡检确认：{alert.type === 'OVERLOAD'
                              ? '该段线路负载持续走高，已接近满载运行，连接处有轻微发热现象，建议立即采取降压措施。设备外观无明显损伤，绝缘子状态良好。'
                              : '导地线覆冰情况严重，目测厚度已超过设计阈值，部分杆塔有轻微舞动现象。气象条件恶劣，气温持续零下，短期内覆冰情况不会自然缓解。'}
                          </p>
                        </div>

                        <div className="p-4 rounded-lg bg-dark-800/60 border border-dark-600">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-white flex items-center gap-2">
                              <AlertTriangle className="w-4 h-4 text-warning-400" />
                              风险评估
                            </span>
                            <span
                              className="px-2 py-0.5 rounded-full text-xs font-bold"
                              style={{
                                backgroundColor: '#E5393515',
                                color: '#E53935',
                                border: '1px solid #E5393540',
                              }}
                            >
                              高风险
                            </span>
                          </div>
                          <p className="text-sm text-dark-100 leading-relaxed">
                            当前风险等级：高。若不及时处置，预计在未来{alert.type === 'OVERLOAD' ? '2-4' : '4-8'}小时内可能发生{alert.type === 'OVERLOAD' ? '线路过载跳闸或设备烧毁' : '断线倒塔事故'}，影响范围覆盖周边3个区县约{Math.floor(Math.random() * 20 + 10)}万用户。
                          </p>
                        </div>

                        <div className="p-4 rounded-lg bg-dark-800/60 border border-dark-600">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-white flex items-center gap-2">
                              <Wrench className="w-4 h-4 text-success-400" />
                              处置建议
                            </span>
                          </div>
                          <ul className="space-y-2">
                            {alert.type === 'OVERLOAD' ? (
                              <>
                                <li className="text-sm text-dark-100 flex gap-2">
                                  <span className="text-primary-400 font-bold">1.</span>
                                  立即通知调度中心执行降压运行，将负载率控制在阈值以下
                                </li>
                                <li className="text-sm text-dark-100 flex gap-2">
                                  <span className="text-primary-400 font-bold">2.</span>
                                  转移部分负载至相邻线路，均衡区域供电压力
                                </li>
                                <li className="text-sm text-dark-100 flex gap-2">
                                  <span className="text-primary-400 font-bold">3.</span>
                                  安排检修人员对发热段进行重点检查和红外测温
                                </li>
                              </>
                            ) : (
                              <>
                                <li className="text-sm text-dark-100 flex gap-2">
                                  <span className="text-primary-400 font-bold">1.</span>
                                  启动直流融冰装置，对重点覆冰段执行紧急融冰
                                </li>
                                <li className="text-sm text-dark-100 flex gap-2">
                                  <span className="text-primary-400 font-bold">2.</span>
                                  通知沿线村镇做好临时断电准备，发布停电预警
                                </li>
                                <li className="text-sm text-dark-100 flex gap-2">
                                  <span className="text-primary-400 font-bold">3.</span>
                                  派遣无人机巡检队对重点杆塔进行空中巡查
                                </li>
                              </>
                            )}
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-3 space-y-6">
            <div className="rounded-xl bg-dark-800/60 backdrop-blur-sm border border-dark-600 overflow-hidden">
              <div className="px-5 py-4 border-b border-dark-600 bg-dark-800/80">
                <h3 className="font-semibold text-white flex items-center gap-2">
                  <Shield className="w-5 h-5 text-primary-400" />
                  审批流程
                </h3>
              </div>

              <div className="p-5">
                {loading.action && (
                  <div className="absolute inset-0 bg-dark-900/60 rounded-xl z-10 flex items-center justify-center">
                    <div className="flex items-center gap-3 text-dark-200">
                      <div className="w-5 h-5 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
                      <span className="text-sm">处理中...</span>
                    </div>
                  </div>
                )}

                <Stepper
                  steps={steps}
                  currentUserRole={user?.role}
                  onSubmit={handleStepSubmit}
                  enableAction={!loading.action}
                />
              </div>
            </div>

            <div className="rounded-xl bg-dark-800/60 backdrop-blur-sm border border-dark-600 overflow-hidden">
              <div className="px-5 py-4 border-b border-dark-600 bg-dark-800/80">
                <h3 className="font-semibold text-white flex items-center gap-2">
                  <Play className="w-5 h-5 text-success-400" />
                  处置操作
                </h3>
                {!canExecute && (
                  <p className="text-xs text-dark-400 mt-1">完成所有审批步骤后方可执行</p>
                )}
              </div>

              <div className="p-5 space-y-3">
                <button
                  onClick={() => handleExecute('融冰')}
                  disabled={!canExecute || loading.action}
                  className={cn(
                    'w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-semibold transition-all duration-150 border',
                    canExecute
                      ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40 hover:bg-cyan-500/25 hover:scale-[1.01] active:scale-[0.99]'
                      : 'bg-dark-700/30 text-dark-500 border-dark-600 cursor-not-allowed opacity-50'
                  )}
                >
                  <div
                    className={cn(
                      'w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0',
                      canExecute
                        ? 'bg-cyan-500/20 border border-cyan-500/40'
                        : 'bg-dark-700 border border-dark-600'
                    )}
                  >
                    <Snowflake
                      className={cn('w-5 h-5', canExecute ? 'text-cyan-400' : 'text-dark-500')}
                    />
                  </div>
                  <div className="text-left flex-1">
                    <div>执行紧急融冰</div>
                    <div className={cn('text-xs font-normal mt-0.5', canExecute ? 'text-cyan-400/70' : 'text-dark-500')}>
                      启动直流融冰装置
                    </div>
                  </div>
                </button>

                <button
                  onClick={() => handleExecute('降压')}
                  disabled={!canExecute || loading.action}
                  className={cn(
                    'w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-semibold transition-all duration-150 border',
                    canExecute
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/40 hover:bg-amber-500/25 hover:scale-[1.01] active:scale-[0.99]'
                      : 'bg-dark-700/30 text-dark-500 border-dark-600 cursor-not-allowed opacity-50'
                  )}
                >
                  <div
                    className={cn(
                      'w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0',
                      canExecute
                        ? 'bg-amber-500/20 border border-amber-500/40'
                        : 'bg-dark-700 border border-dark-600'
                    )}
                  >
                    <TrendingDown
                      className={cn('w-5 h-5', canExecute ? 'text-amber-400' : 'text-dark-500')}
                    />
                  </div>
                  <div className="text-left flex-1">
                    <div>降压运行</div>
                    <div className={cn('text-xs font-normal mt-0.5', canExecute ? 'text-amber-400/70' : 'text-dark-500')}>
                      降低线路负载率
                    </div>
                  </div>
                </button>

                <button
                  onClick={() => handleExecute('其他')}
                  disabled={!canExecute || loading.action}
                  className={cn(
                    'w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-semibold transition-all duration-150 border',
                    canExecute
                      ? 'bg-dark-700/60 text-dark-100 border-dark-500 hover:bg-dark-600/60 hover:scale-[1.01] active:scale-[0.99]'
                      : 'bg-dark-700/30 text-dark-500 border-dark-600 cursor-not-allowed opacity-50'
                  )}
                >
                  <div
                    className={cn(
                      'w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0',
                      canExecute
                        ? 'bg-dark-600 border border-dark-500'
                        : 'bg-dark-700 border border-dark-600'
                    )}
                  >
                    <Wrench className={cn('w-5 h-5', canExecute ? 'text-dark-200' : 'text-dark-500')} />
                  </div>
                  <div className="text-left flex-1">
                    <div>其他处置</div>
                    <div className={cn('text-xs font-normal mt-0.5', canExecute ? 'text-dark-400' : 'text-dark-500')}>
                      人工现场处置方案
                    </div>
                  </div>
                </button>

                {alert.executionType && (
                  <div className="mt-4 p-4 rounded-xl bg-success-500/10 border border-success-500/30">
                    <div className="flex items-center gap-2 text-success-400 text-sm font-semibold mb-2">
                      <CheckCircle2 className="w-4 h-4" />
                      处置已执行
                    </div>
                    <div className="text-xs text-dark-200">
                      处置方式：<span className="text-success-300 font-medium">{alert.executionType}</span>
                    </div>
                    {alert.closeTime && (
                      <div className="text-xs text-dark-300 mt-1">
                        完成时间：{formatDateTime(alert.closeTime)}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
