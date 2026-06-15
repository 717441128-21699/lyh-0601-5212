import type { VoltageLevel, UserRole, AlertLevel, AlertStatus, HealthLevel } from "@/types/model.types";

export const VOLTAGE_LEVELS: VoltageLevel[] = [
  "10kV",
  "35kV",
  "110kV",
  "220kV",
  "500kV",
  "±800kV",
  "1000kV",
];

export const VOLTAGE_COLORS: Record<VoltageLevel, string> = {
  "10kV": "#94A3B8",
  "35kV": "#06B6D4",
  "110kV": "#3B82F6",
  "220kV": "#8B5CF6",
  "500kV": "#F59E0B",
  "±800kV": "#EF4444",
  "1000kV": "#DC2626",
};

export const PROVINCE_LIST = [
  "北京市",
  "天津市",
  "河北省",
  "山西省",
  "内蒙古自治区",
  "辽宁省",
  "吉林省",
  "黑龙江省",
  "上海市",
  "江苏省",
  "浙江省",
  "安徽省",
  "福建省",
  "江西省",
  "山东省",
  "河南省",
  "湖北省",
  "湖南省",
  "广东省",
  "广西壮族自治区",
  "海南省",
  "重庆市",
  "四川省",
  "贵州省",
  "云南省",
  "西藏自治区",
  "陕西省",
  "甘肃省",
  "青海省",
  "宁夏回族自治区",
  "新疆维吾尔自治区",
];

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  state_admin: "国家电网管理员",
  province_admin: "省电力公司管理员",
  city_user: "地市供电公司用户",
  inspector: "一线巡检员",
};

export const ALERT_LEVEL_LABELS: Record<AlertLevel, string> = {
  L1: "一级预警",
  L2: "二级预警",
};

export const ALERT_LEVEL_COLORS: Record<AlertLevel, string> = {
  L1: "#FF7A00",
  L2: "#E53935",
};

export const ALERT_STATUS_LABELS: Record<AlertStatus, string> = {
  PENDING: "待处置",
  IN_PROGRESS: "处置中",
  APPROVING: "审批中",
  EXECUTING: "执行中",
  CLOSED: "已关闭",
};

export const ALERT_STATUS_COLORS: Record<AlertStatus, string> = {
  PENDING: "#FF7A00",
  IN_PROGRESS: "#3B82F6",
  APPROVING: "#8B5CF6",
  EXECUTING: "#F59E0B",
  CLOSED: "#00C48C",
};

export const HEALTH_LEVEL_CONFIG: Record<HealthLevel, { label: string; min: number; max: number; color: string }> = {
  EXCELLENT: { label: "优秀", min: 90, max: 100, color: "#00C48C" },
  GOOD: { label: "良好", min: 70, max: 89.99, color: "#3B82F6" },
  WARNING: { label: "预警", min: 50, max: 69.99, color: "#FF7A00" },
  DANGER: { label: "危险", min: 0, max: 49.99, color: "#E53935" },
};

export const getHealthLevel = (index: number): HealthLevel => {
  if (index >= 90) return "EXCELLENT";
  if (index >= 70) return "GOOD";
  if (index >= 50) return "WARNING";
  return "DANGER";
};

export const getHealthColor = (index: number): string => {
  return HEALTH_LEVEL_CONFIG[getHealthLevel(index)].color;
};

export const ALERT_TYPE_LABELS: Record<string, string> = {
  OVERLOAD: "线路过载",
  ICING: "覆冰预警",
};

export const MOCK_LOGIN_USERS = [
  { username: "state_admin", password: "123456", role: "state_admin" as UserRole, realName: "张主任", orgName: "国家电网总部" },
  { username: "province_admin", password: "123456", role: "province_admin" as UserRole, realName: "李经理", orgName: "江苏省电力公司" },
  { username: "city_user", password: "123456", role: "city_user" as UserRole, realName: "王工", orgName: "南京市供电公司" },
  { username: "inspector", password: "123456", role: "inspector" as UserRole, realName: "赵巡检", orgName: "南京运维一班" },
];
