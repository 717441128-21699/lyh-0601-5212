import type {
  TransmissionLine,
  Tower,
  MonitoringData,
  Alert,
  ApprovalStep,
  Organization,
  User,
  ProvinceHealthData,
  TopRiskLine,
  RiskForecastItem,
  OptimalRoute,
  DronePlan,
  WeeklyReport,
  DashboardSummary,
  VoltageLevel,
} from "../../src/types/model.types";
import { PROVINCE_LIST, VOLTAGE_LEVELS, getHealthLevel } from "../../src/utils/constants";

const voltageList: VoltageLevel[] = VOLTAGE_LEVELS;

const seededRandom = (seed: number) => {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
};

const rand = seededRandom(42);

const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];

const randBetween = (min: number, max: number, decimals = 2) => {
  return Number((min + rand() * (max - min)).toFixed(decimals));
};

const formatDate = (d: Date): string => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

export const generateOrganizations = (): Organization[] => {
  const orgs: Organization[] = [];
  orgs.push({
    id: "org-state",
    name: "国家电网公司",
    level: "state",
    province: "全国",
  });
  PROVINCE_LIST.slice(0, 15).forEach((p, i) => {
    const shortName = p.replace("省", "").replace("市", "").replace("自治区", "");
    orgs.push({
      id: `org-province-${i}`,
      name: `${shortName}电力公司`,
      level: "province",
      parentId: "org-state",
      province: p,
    });
  });
  return orgs;
};

export const generateUsers = (): User[] => {
  return [
    {
      id: "user-1",
      username: "state_admin",
      password: "123456",
      realName: "张主任",
      role: "state_admin",
      orgId: "org-state",
      phone: "13800000001",
    },
    {
      id: "user-2",
      username: "province_admin",
      password: "123456",
      realName: "李经理",
      role: "province_admin",
      orgId: "org-province-9",
      phone: "13800000002",
    },
    {
      id: "user-3",
      username: "city_user",
      password: "123456",
      realName: "王工",
      role: "city_user",
      orgId: "org-province-9",
      phone: "13800000003",
    },
    {
      id: "user-4",
      username: "inspector",
      password: "123456",
      realName: "赵巡检",
      role: "inspector",
      orgId: "org-province-9",
      phone: "13800000004",
    },
  ];
};

export const generateLines = (): TransmissionLine[] => {
  const lines: TransmissionLine[] = [];
  const lineNames = [
    "徐连", "云港", "苏沪", "锡常", "浙北", "皖南", "金陵", "姑苏",
    "京口", "彭城", "江海", "淮水", "钱塘", "瓯江", "徽杭", "闽江",
    "珠江", "岭南", "荆楚", "潇湘", "巴蜀", "天府", "滇池", "洱海",
    "秦川", "陇原", "辽河", "松嫩", "三江",
  ];

  for (let i = 0; i < 120; i++) {
    const voltage = pick(voltageList);
    const provinceIdx = i % 15;
    const province = PROVINCE_LIST[provinceIdx];
    const healthIndex = randBetween(45, 98);
    const faultProb = healthIndex < 60
      ? randBetween(15, 40)
      : healthIndex < 80
      ? randBetween(5, 15)
      : randBetween(0.5, 5);
    const suffix = voltage.includes("800") ? "直流线" : "线";
    lines.push({
      id: `line-${i + 1}`,
      name: `${lineNames[i % lineNames.length]}${i + 1}号${suffix}`,
      code: `HX-${String(i + 1001)}`,
      voltageLevel: voltage,
      lengthKm: randBetween(15, voltage.includes("10") ? 5 : voltage.includes("±") ? 450 : 280, 1),
      orgId: `org-province-${provinceIdx}`,
      province: province,
      towerCount: Math.floor(randBetween(30, 250)),
      designIcingThresh: randBetween(10, 30),
      loadRateThresh: 80,
      healthIndex,
      faultProbability: faultProb,
      inspectionCoverage: randBetween(60, 99),
    });
  }
  return lines;
};

export const generateTowers = (lines: TransmissionLine[]): Tower[] => {
  const towers: Tower[] = [];
  lines.forEach((line) => {
    const baseLng = 100 + PROVINCE_LIST.indexOf(line.province) * 0.5;
    const baseLat = 30 + (PROVINCE_LIST.indexOf(line.province) % 5) * 1.2;
    for (let i = 1; i <= Math.min(line.towerCount, 15); i++) {
      const statusRand = rand();
      towers.push({
        id: `tower-${line.id}-${i}`,
        lineId: line.id,
        towerNo: i,
        longitude: baseLng + randBetween(-0.8, 0.8),
        latitude: baseLat + randBetween(-0.6, 0.6),
        status: statusRand < 0.7 ? "normal" : statusRand < 0.9 ? "warning" : "danger",
        altitude: randBetween(10, 800),
      });
    }
  });
  return towers;
};

export const generateMonitoringData = (lineId: string, days = 7): MonitoringData[] => {
  const data: MonitoringData[] = [];
  const now = new Date();
  for (let d = days - 1; d >= 0; d--) {
    for (let h = 0; h < 24; h += 2) {
      const time = new Date(now);
      time.setDate(time.getDate() - d);
      time.setHours(h, 0, 0, 0);
      const isWinter = now.getMonth() < 3 || now.getMonth() > 9;
      const baseTemp = isWinter ? randBetween(-10, 5) : randBetween(15, 38);
      data.push({
        lineId,
        timestamp: formatDate(time),
        conductorTemp: baseTemp + randBetween(5, 30),
        sag: randBetween(2, 12),
        icingThickness: isWinter ? randBetween(0, 28) : 0,
        gallopingAmp: randBetween(0, 45),
        leakageCurrent: randBetween(50, 300),
        loadRate: randBetween(20, 95),
      });
    }
  }
  return data;
};

export const generateAlerts = (lines: TransmissionLine[]): Alert[] => {
  const alerts: Alert[] = [];
  const highRiskLines = lines.filter((l) => l.healthIndex < 75);
  highRiskLines.slice(0, 20).forEach((line, idx) => {
    const isIcing = rand() > 0.5;
    const hoursAgo = Math.floor(randBetween(0.5, 48));
    const triggerTime = new Date();
    triggerTime.setHours(triggerTime.getHours() - hoursAgo);
    const level: "L1" | "L2" = hoursAgo > 2 ? "L2" : "L1";
    const statuses = ["PENDING", "IN_PROGRESS", "APPROVING", "EXECUTING", "CLOSED"];
    const status = level === "L2"
      ? ["APPROVING", "EXECUTING", "IN_PROGRESS"][Math.floor(rand() * 3)]
      : pick(statuses);
    const triggerValue = isIcing ? randBetween(12, 35) : randBetween(82, 98);
    alerts.push({
      id: `alert-${idx + 1}`,
      lineId: line.id,
      lineName: line.name,
      level,
      type: isIcing ? "ICING" : "OVERLOAD",
      triggerTime: formatDate(triggerTime),
      status: status as any,
      triggerValue,
      thresholdValue: isIcing ? line.designIcingThresh : 80,
      description: isIcing
        ? `${line.name} 覆冰厚度超过设计阈值 ${line.designIcingThresh}mm，当前值 ${triggerValue.toFixed(1)}mm，需关注杆塔区域巡检确认`
        : `${line.name} 连续30分钟负载率超过80%，当前值 ${triggerValue.toFixed(1)}%，请运维人员检查过载原因`,
      province: line.province,
      voltageLevel: line.voltageLevel,
      escalationTime: level === "L2"
        ? formatDate(new Date(triggerTime.getTime() + 2 * 60 * 60 * 1000))
        : undefined,
      executionType: status === "EXECUTING" ? pick(["融冰", "降压"]) : undefined,
    });
  });
  return alerts;
};

export const generateApprovalSteps = (alertId: string, status: string): ApprovalStep[] => {
  const steps: ApprovalStep[] = [
    {
      id: `${alertId}-step-1`,
      alertId,
      stepNo: 1,
      roleName: "巡检员现场确认",
      requiredRole: "inspector",
      action: "PENDING",
    },
    {
      id: `${alertId}-step-2`,
      alertId,
      stepNo: 2,
      roleName: "运维中心主任复核",
      requiredRole: "city_user",
      action: "PENDING",
    },
    {
      id: `${alertId}-step-3`,
      alertId,
      stepNo: 3,
      roleName: "省电力公司调度中心批准",
      requiredRole: "province_admin",
      action: "PENDING",
    },
  ];
  if (status === "CLOSED" || status === "EXECUTING") {
    steps.forEach((s) => (s.action = "APPROVED"));
    steps[0].userName = "赵巡检";
    steps[0].time = formatDate(new Date());
    steps[0].comment = "现场确认告警信息真实，需立即采取措施";
    steps[1].userName = "王工";
    steps[1].time = formatDate(new Date());
    steps[1].comment = "建议启动直流融冰装置";
    steps[2].userName = "李经理";
    steps[2].time = formatDate(new Date());
    steps[2].comment = "批准执行融冰方案";
  } else if (status === "APPROVING") {
    steps[0].action = "APPROVED";
    steps[0].userName = "赵巡检";
    steps[0].comment = "已到达现场，覆冰情况属实";
    steps[0].time = formatDate(new Date());
    steps[1].action = "APPROVED";
    steps[1].userName = "王工";
    steps[1].comment = "复核无误，拟采用降压运行方案";
    steps[1].time = formatDate(new Date());
  } else if (status === "IN_PROGRESS") {
    steps[0].action = "APPROVED";
    steps[0].userName = "赵巡检";
    steps[0].comment = "已派发现场覆冰情况确认中";
    steps[0].time = formatDate(new Date());
  }
  return steps;
};

export const generateProvinceHealth = (lines: TransmissionLine[]): ProvinceHealthData[] => {
  const provinceMap = new Map<string, TransmissionLine[]>();
  lines.forEach((l) => {
    if (!provinceMap.has(l.province)) provinceMap.set(l.province, []);
    provinceMap.get(l.province)!.push(l);
  });
  const result: ProvinceHealthData[] = [];
  provinceMap.forEach((plines, province) => {
    const avgHealth = plines.reduce((s, l) => s + l.healthIndex, 0) / plines.length;
    const danger = plines.filter((l) => getHealthLevel(l.healthIndex) === "DANGER").length;
    const warning = plines.filter((l) => getHealthLevel(l.healthIndex) === "WARNING").length;
    result.push({
      province: province.replace("省", "").replace("市", "").replace("自治区", ""),
      avgHealthIndex: Number(avgHealth.toFixed(1)),
      lineCount: plines.length,
      alertCount: danger + warning,
      dangerCount: danger,
      warningCount: warning,
    });
  });
  return result;
};

export const generateTopRisks = (lines: TransmissionLine[]): TopRiskLine[] => {
  return [...lines]
    .sort((a, b) => b.faultProbability - a.faultProbability)
    .slice(0, 10)
    .map((l) => ({
      id: l.id,
      name: l.name,
      code: l.code,
      province: l.province.replace("省", ""),
      voltageLevel: l.voltageLevel,
      faultProbability: l.faultProbability,
      healthIndex: l.healthIndex,
      alertCount: l.healthIndex < 70 ? Math.floor(randBetween(1, 5)) : 0,
    }));
};

export const generateRecentAlerts = (alerts: Alert[]) => {
  return [...alerts]
    .sort((a, b) => new Date(b.triggerTime).getTime() - new Date(a.triggerTime).getTime())
    .slice(0, 8);
};

export const generateRiskForecast = (lines: TransmissionLine[]): RiskForecastItem[] => {
  const risky = lines.filter((l) => l.healthIndex < 85).slice(0, 15);
  return risky.map((l) => ({
    lineId: l.id,
    lineName: l.name,
    day1: randBetween(l.faultProbability * 0.8, l.faultProbability * 1.1),
    day2: randBetween(l.faultProbability * 0.7, l.faultProbability * 1.2),
    day3: randBetween(l.faultProbability * 0.9, l.faultProbability * 1.0),
    day4: randBetween(l.faultProbability * 0.6, l.faultProbability * 1.3),
    day5: randBetween(l.faultProbability * 0.85, l.faultProbability * 1.15),
    day6: randBetween(l.faultProbability * 0.75, l.faultProbability * 1.1),
    day7: randBetween(l.faultProbability * 0.9, l.faultProbability * 1.25),
  }));
};

export const generateOptimalRoutes = (): OptimalRoute[] => [
  {
    id: "route-1",
    name: "苏北巡检路线A（北线）",
    startPoint: "南京运维基地",
    waypoints: ["徐州段", "淮塔#25-#58号", "连云港区段"],
    endPoint: "连云港运维站",
    totalDistanceKm: 326.5,
    estimatedHours: 8.5,
    towerCount: 186,
    priorityLines: ["徐连220kV线", "彭城500kV线", "淮水110kV线"],
    date: "2026-06-17",
  },
  {
    id: "route-2",
    name: "苏南巡检路线B（南线）",
    startPoint: "苏州运维基地",
    waypoints: ["无锡段", "常州段", "镇江段"],
    endPoint: "南京运维基地",
    totalDistanceKm: 289.3,
    estimatedHours: 7.0,
    towerCount: 142,
    priorityLines: ["姑苏±800kV直流线", "锡常220kV线", "京口500kV线"],
    date: "2026-06-18",
  },
  {
    id: "route-3",
    name: "沿海巡检路线C",
    startPoint: "南通运维站",
    waypoints: ["盐城段", "南通段"],
    endPoint: "上海换流站",
    totalDistanceKm: 412.8,
    estimatedHours: 10.5,
    towerCount: 215,
    priorityLines: ["江海1000kV特高压线", "苏沪500kV双线"],
    date: "2026-06-19",
  },
];

export const generateDronePlans = (): DronePlan[] => [
  {
    id: "drone-1",
    name: "无人机班组-1号线路",
    takeoffPoint: { lng: 118.78, lat: 32.07, name: "南京江北起降场" },
    landingPoint: { lng: 119.5, lat: 34.6, name: "徐州应急场" },
    waypoints: [
      { lng: 118.9, lat: 32.5 },
      { lng: 119.1, lat: 33.0 },
      { lng: 119.3, lat: 33.8 },
      { lng: 119.4, lat: 34.2 },
    ],
    flightPathKm: 345.2,
    estimatedMin: 85,
    batteryRequired: 2.5,
    coverageTowers: Array.from({ length: 30 }, (_, i) => i + 1),
    altitudeM: 80,
  },
];

export const generateWeeklyReports = (): WeeklyReport[] => {
  const reports: WeeklyReport[] = [];
  for (let w = 24; w >= 20; w--) {
    const year = 2026;
    const faultRate = randBetween(0.5, 3.5);
    reports.push({
      id: `report-${w}`,
      weekNo: `第${w}周`,
      year,
      orgId: "org-state",
      orgName: "国家电网公司",
      generateTime: formatDate(new Date(2026, 5, 15 - (24 - w) * 7)),
      summary: {
        totalLines: 120,
        avgHealthIndex: randBetween(82, 88),
        healthIndexChange: randBetween(-1.5, 2.1),
        faultRate,
        faultRateYoY: randBetween(-12.5, 5.2),
        faultRateMoM: randBetween(-8.3, 4.1),
        inspectionRate: randBetween(88, 97),
        inspectionRateChange: randBetween(-2, 3.5),
        alertCount: Math.floor(randBetween(12, 35)),
        alertCountChange: randBetween(-15, 20),
      },
      hazardDistribution: [
        { type: "覆冰隐患", count: Math.floor(randBetween(8, 20)), percentage: randBetween(25, 35) },
        { type: "导线过载", count: Math.floor(randBetween(5, 15)), percentage: randBetween(18, 28) },
        { type: "绝缘子污秽", count: Math.floor(randBetween(4, 12)), percentage: randBetween(12, 22) },
        { type: "异物悬挂", count: Math.floor(randBetween(3, 10)), percentage: randBetween(10, 18) },
        { type: "基础冲刷", count: Math.floor(randBetween(2, 8)), percentage: randBetween(5, 15) },
      ],
      topRiskLines: [
        { name: "徐连220kV线", risk: randBetween(20, 40) },
        { name: "姑苏±800kV直流线", risk: randBetween(15, 35) },
        { name: "彭城500kV线", risk: randBetween(12, 30) },
      ],
      recommendations: [
        "建议增加苏北区域覆冰观测频次由月度调整为双周一次",
        "苏南重载线路建议增加夜间红外测温频次",
        "500kV及以上线路建议配置无人机常态化巡检",
      ],
    });
  }
  return reports;
};

export const generateDashboardSummary = (lines: TransmissionLine[], alerts: Alert[]): DashboardSummary => {
  const totalTowers = lines.reduce((s, l) => s + l.towerCount, 0);
  const totalLength = lines.reduce((s, l) => s + l.lengthKm, 0);
  const avgHealth = lines.reduce((s, l) => s + l.healthIndex, 0) / lines.length;
  const avgCoverage = lines.reduce((s, l) => s + l.inspectionCoverage, 0) / lines.length;
  const activeAlerts = alerts.filter((a) => a.status !== "CLOSED").length;
  return {
    totalLines: lines.length,
    totalLengthKm: Number(totalLength.toFixed(0)),
    avgHealthIndex: Number(avgHealth.toFixed(1)),
    healthIndexChange: randBetween(-0.8, 1.5),
    activeAlerts,
    alertsL1: alerts.filter((a) => a.level === "L1" && a.status !== "CLOSED").length,
    alertsL2: alerts.filter((a) => a.level === "L2" && a.status !== "CLOSED").length,
    inspectionCoverage: Number(avgCoverage.toFixed(1)),
    coverageChange: randBetween(-1.2, 2.3),
    totalTowers,
  };
};
