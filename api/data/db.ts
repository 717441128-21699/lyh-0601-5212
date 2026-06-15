import type {
  Organization,
  User,
  TransmissionLine,
  Tower,
  Alert,
  ApprovalStep,
  ProvinceHealthData,
  TopRiskLine,
  RiskForecastItem,
  OptimalRoute,
  DronePlan,
  WeeklyReport,
  DashboardSummary,
  MonitoringData,
  UserRole,
  AlertStatus,
} from "../../src/types/model.types";
import {
  generateOrganizations,
  generateUsers,
  generateLines,
  generateTowers,
  generateAlerts,
  generateApprovalSteps,
  generateProvinceHealth,
  generateTopRisks,
  generateRecentAlerts,
  generateRiskForecast,
  generateOptimalRoutes,
  generateDronePlans,
  generateWeeklyReports,
  generateDashboardSummary,
  generateMonitoringData,
} from "./seedData.js";

interface DataStore {
  orgs: Organization[];
  users: User[];
  lines: TransmissionLine[];
  towers: Tower[];
  alerts: Alert[];
  approvalSteps: Map<string, ApprovalStep[]>;
  reports: WeeklyReport[];
  routes: OptimalRoute[];
  dronePlans: DronePlan[];
  riskForecast: RiskForecastItem[];
  provinceHealth: ProvinceHealthData[];
  topRisks: TopRiskLine[];
  recentAlerts: Alert[];
  dashboardSummary: DashboardSummary;
  monitoringCache: Map<string, MonitoringData[]>;
}

let dataStore: DataStore;

const initData = (): DataStore => {
  const orgs = generateOrganizations();
  const users = generateUsers();
  const lines = generateLines();
  const towers = generateTowers(lines);
  const alerts = generateAlerts(lines);
  const approvalSteps = new Map<string, ApprovalStep[]>();
  alerts.forEach((alert) => {
    approvalSteps.set(alert.id, generateApprovalSteps(alert.id, alert.status));
  });
  const reports = generateWeeklyReports();
  const routes = generateOptimalRoutes();
  const dronePlans = generateDronePlans();
  const riskForecast = generateRiskForecast(lines);
  const provinceHealth = generateProvinceHealth(lines);
  const topRisks = generateTopRisks(lines);
  const recentAlerts = generateRecentAlerts(alerts);
  const dashboardSummary = generateDashboardSummary(lines, alerts);
  const monitoringCache = new Map<string, MonitoringData[]>();

  return {
    orgs,
    users,
    lines,
    towers,
    alerts,
    approvalSteps,
    reports,
    routes,
    dronePlans,
    riskForecast,
    provinceHealth,
    topRisks,
    recentAlerts,
    dashboardSummary,
    monitoringCache,
  };
};

export const initDB = (): void => {
  dataStore = initData();
};

initDB();

const formatDate = (d: Date): string => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

export const getOrgs = (): Organization[] => dataStore.orgs;

export const getOrgById = (id: string): Organization | undefined =>
  dataStore.orgs.find((o) => o.id === id);

export const getUsers = (): User[] =>
  dataStore.users.map((u) => {
    const { password, ...rest } = u;
    return rest;
  });

export const getUserById = (id: string): User | undefined =>
  dataStore.users.find((u) => u.id === id);

export const getUserByUsername = (username: string): User | undefined =>
  dataStore.users.find((u) => u.username === username);

export const verifyUser = (username: string, password: string): User | null => {
  const user = dataStore.users.find(
    (u) => u.username === username && u.password === password
  );
  return user || null;
};

export const createUser = (userData: Omit<User, "id"> & { id?: string }): User => {
  const id = userData.id || `user-${Date.now()}`;
  const newUser: User = {
    ...userData,
    id,
  } as User;
  dataStore.users.push(newUser);
  return newUser;
};

export const updateUser = (
  id: string,
  userData: Partial<User>
): User | null => {
  const idx = dataStore.users.findIndex((u) => u.id === id);
  if (idx === -1) return null;
  dataStore.users[idx] = { ...dataStore.users[idx], ...userData };
  return dataStore.users[idx];
};

export const deleteUser = (id: string): boolean => {
  const idx = dataStore.users.findIndex((u) => u.id === id);
  if (idx === -1) return false;
  dataStore.users.splice(idx, 1);
  return true;
};

export const getLines = (
  filters?: { voltageLevel?: string; province?: string }
): TransmissionLine[] => {
  let result = [...dataStore.lines];
  if (filters?.voltageLevel) {
    result = result.filter((l) => l.voltageLevel === filters.voltageLevel);
  }
  if (filters?.province) {
    result = result.filter((l) => l.province.includes(filters.province));
  }
  return result;
};

export const getLineById = (id: string): TransmissionLine | undefined =>
  dataStore.lines.find((l) => l.id === id);

export const getTowersByLineId = (lineId: string): Tower[] =>
  dataStore.towers.filter((t) => t.lineId === lineId);

export const getMonitoringData = (lineId: string): MonitoringData[] => {
  if (!dataStore.monitoringCache.has(lineId)) {
    dataStore.monitoringCache.set(lineId, generateMonitoringData(lineId));
  }
  return dataStore.monitoringCache.get(lineId)!;
};

export const getTemperatureData = (lineId: string): MonitoringData[] => {
  return getMonitoringData(lineId);
};

export const getIcingData = (lineId: string): MonitoringData[] => {
  return getMonitoringData(lineId);
};

export const getAlerts = (
  options?: {
    page?: number;
    pageSize?: number;
    status?: AlertStatus;
    level?: string;
    type?: string;
    province?: string;
    lineId?: string;
  }
): { data: Alert[]; total: number; page: number; pageSize: number } => {
  let result = [...dataStore.alerts];
  if (options?.status) {
    result = result.filter((a) => a.status === options.status);
  }
  if (options?.level) {
    result = result.filter((a) => a.level === options.level);
  }
  if (options?.type) {
    result = result.filter((a) => a.type === options.type);
  }
  if (options?.province) {
    result = result.filter((a) => a.province.includes(options.province));
  }
  if (options?.lineId) {
    result = result.filter((a) => a.lineId === options.lineId);
  }
  const total = result.length;
  const page = options?.page || 1;
  const pageSize = options?.pageSize || 10;
  const start = (page - 1) * pageSize;
  const paginated = result.slice(start, start + pageSize);
  return { data: paginated, total, page, pageSize };
};

export const getAlertById = (id: string): Alert | undefined =>
  dataStore.alerts.find((a) => a.id === id);

export const getApprovalStepsByAlertId = (alertId: string): ApprovalStep[] =>
  dataStore.approvalSteps.get(alertId) || [];

const roleToName: Record<UserRole, string> = {
  state_admin: "国家管理员",
  province_admin: "省公司管理员",
  city_user: "运维中心用户",
  inspector: "巡检员",
};

export const updateAlertStatus = (
  id: string,
  step: number,
  role: UserRole,
  userName: string,
  comment?: string
): { alert: Alert | null; steps: ApprovalStep[] } => {
  const alert = dataStore.alerts.find((a) => a.id === id);
  if (!alert) return { alert: null, steps: [] };

  const steps = dataStore.approvalSteps.get(id) || [];
  const targetStep = steps.find((s) => s.stepNo === step);
  if (targetStep) {
    targetStep.action = "APPROVED";
    targetStep.userId = undefined;
    targetStep.userName = userName;
    targetStep.comment = comment || `已${targetStep.roleName}`;
    targetStep.time = formatDate(new Date());
  }

  const allApproved = steps.every((s) => s.action === "APPROVED");
  if (allApproved) {
    alert.status = "EXECUTING";
  } else if (step === 1) {
    alert.status = "IN_PROGRESS";
  } else if (step === 2 || step === 3) {
    alert.status = "APPROVING";
  }

  dataStore.approvalSteps.set(id, steps);

  const idx = dataStore.alerts.findIndex((a) => a.id === id);
  if (idx !== -1) dataStore.alerts[idx] = alert;

  return { alert, steps };
};

export const executeAlert = (
  id: string,
  executionType: "融冰" | "降压" | "其他"
): { alert: Alert | null; success: boolean } => {
  const idx = dataStore.alerts.findIndex((a) => a.id === id);
  if (idx === -1) return { alert: null, success: false };

  const alert = { ...dataStore.alerts[idx] };
  alert.status = "CLOSED";
  alert.executionType = executionType;
  alert.closeTime = formatDate(new Date());
  dataStore.alerts[idx] = alert;

  return { alert, success: true };
};

export const getReports = (): WeeklyReport[] => dataStore.reports;

export const getReportById = (id: string): WeeklyReport | undefined =>
  dataStore.reports.find((r) => r.id === id);

export const generateReport = (): WeeklyReport => {
  const lastReport = dataStore.reports[0];
  const newWeekNo = lastReport ? parseInt(lastReport.weekNo.replace(/\D/g, "")) + 1 : 1;
  const newReport: WeeklyReport = {
    id: `report-${newWeekNo}`,
    weekNo: `第${newWeekNo}周`,
    year: 2026,
    orgId: "org-state",
    orgName: "国家电网公司",
    generateTime: formatDate(new Date()),
    summary: lastReport?.summary || {
      totalLines: 120,
      avgHealthIndex: 85,
      healthIndexChange: 0.5,
      faultRate: 2,
      faultRateYoY: -5,
      faultRateMoM: -2,
      inspectionRate: 92,
      inspectionRateChange: 1,
      alertCount: 20,
      alertCountChange: -10,
    },
    hazardDistribution: lastReport?.hazardDistribution || [],
    topRiskLines: lastReport?.topRiskLines || [],
    recommendations: lastReport?.recommendations || [],
  };
  dataStore.reports.unshift(newReport);
  return newReport;
};

export const getRiskForecast = (): RiskForecastItem[] => dataStore.riskForecast;

export const getOptimalRoutes = (): OptimalRoute[] => dataStore.routes;

export const getDronePlans = (): DronePlan[] => dataStore.dronePlans;

export const getProvinceHealth = (): ProvinceHealthData[] =>
  dataStore.provinceHealth;

export const getTopRisks = (): TopRiskLine[] => dataStore.topRisks;

export const getRecentAlerts = (): Alert[] => dataStore.recentAlerts;

export const getDashboardSummary = (): DashboardSummary =>
  dataStore.dashboardSummary;

export const getUserOrgName = (orgId: string): string => {
  const org = getOrgById(orgId);
  return org?.name || "";
};
