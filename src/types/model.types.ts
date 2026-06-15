export type VoltageLevel =
  | "10kV"
  | "35kV"
  | "110kV"
  | "220kV"
  | "500kV"
  | "±800kV"
  | "1000kV";

export type OrgLevel = "state" | "province" | "city";

export type UserRole = "state_admin" | "province_admin" | "city_user" | "inspector";

export type AlertLevel = "L1" | "L2";

export type AlertType = "OVERLOAD" | "ICING";

export type AlertStatus =
  | "PENDING"
  | "IN_PROGRESS"
  | "APPROVING"
  | "EXECUTING"
  | "CLOSED";

export type ApprovalAction = "PENDING" | "APPROVED" | "REJECTED";

export type HealthLevel = "EXCELLENT" | "GOOD" | "WARNING" | "DANGER";

export type InspectionCycle = "月度" | "季度" | "年度";

export type TaskStatus = "未开始" | "进行中" | "已完成" | "已逾期";

export interface Organization {
  id: string;
  name: string;
  level: OrgLevel;
  parentId?: string;
  province?: string;
  city?: string;
}

export interface User {
  id: string;
  username: string;
  password?: string;
  realName: string;
  role: UserRole;
  orgId: string;
  phone: string;
  avatar?: string;
}

export interface TransmissionLine {
  id: string;
  name: string;
  code: string;
  voltageLevel: VoltageLevel;
  lengthKm: number;
  orgId: string;
  province: string;
  towerCount: number;
  designIcingThresh: number;
  loadRateThresh: number;
  healthIndex: number;
  faultProbability: number;
  inspectionCoverage: number;
}

export interface Tower {
  id: string;
  lineId: string;
  towerNo: number;
  longitude: number;
  latitude: number;
  status: "normal" | "warning" | "danger";
  altitude?: number;
}

export interface MonitoringData {
  id?: string;
  lineId: string;
  towerId?: string;
  timestamp: string;
  conductorTemp: number;
  sag: number;
  icingThickness: number;
  gallopingAmp: number;
  leakageCurrent: number;
  loadRate: number;
}

export interface Alert {
  id: string;
  lineId: string;
  lineName?: string;
  level: AlertLevel;
  type: AlertType;
  triggerTime: string;
  status: AlertStatus;
  triggerValue: number;
  thresholdValue: number;
  description: string;
  province: string;
  voltageLevel: VoltageLevel;
  escalationTime?: string;
  closeTime?: string;
  executionType?: "融冰" | "降压" | "其他";
}

export interface ApprovalStep {
  id: string;
  alertId: string;
  stepNo: 1 | 2 | 3;
  roleName: string;
  requiredRole: UserRole;
  userId?: string;
  userName?: string;
  action: ApprovalAction;
  comment?: string;
  time?: string;
}

export interface ProvinceHealthData {
  province: string;
  avgHealthIndex: number;
  lineCount: number;
  alertCount: number;
  dangerCount: number;
  warningCount: number;
}

export interface TopRiskLine {
  id: string;
  name: string;
  code: string;
  province: string;
  voltageLevel: VoltageLevel;
  faultProbability: number;
  healthIndex: number;
  alertCount: number;
}

export interface RiskForecastItem {
  lineId: string;
  lineName: string;
  day1: number;
  day2: number;
  day3: number;
  day4: number;
  day5: number;
  day6: number;
  day7: number;
}

export interface OptimalRoute {
  id: string;
  name: string;
  startPoint: string;
  waypoints: string[];
  endPoint: string;
  totalDistanceKm: number;
  estimatedHours: number;
  towerCount: number;
  priorityLines: string[];
  date: string;
}

export interface DronePlan {
  id: string;
  name: string;
  takeoffPoint: { lng: number; lat: number; name: string };
  landingPoint: { lng: number; lat: number; name: string };
  waypoints: { lng: number; lat: number }[];
  flightPathKm: number;
  estimatedMin: number;
  batteryRequired: number;
  coverageTowers: number[];
  altitudeM: number;
}

export interface WeeklyReport {
  id: string;
  weekNo: string;
  year: number;
  orgId: string;
  orgName: string;
  generateTime: string;
  summary: {
    totalLines: number;
    avgHealthIndex: number;
    healthIndexChange: number;
    faultRate: number;
    faultRateYoY: number;
    faultRateMoM: number;
    inspectionRate: number;
    inspectionRateChange: number;
    alertCount: number;
    alertCountChange: number;
  };
  hazardDistribution: { type: string; count: number; percentage: number }[];
  topRiskLines: { name: string; risk: number }[];
  recommendations: string[];
}

export interface DashboardSummary {
  totalLines: number;
  totalLengthKm: number;
  avgHealthIndex: number;
  healthIndexChange: number;
  activeAlerts: number;
  alertsL1: number;
  alertsL2: number;
  inspectionCoverage: number;
  coverageChange: number;
  totalTowers: number;
}
