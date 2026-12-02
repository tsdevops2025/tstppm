import { prisma } from "@/lib/prisma";
import type { WidgetTypeValue } from "@/lib/dashboards/types";

export type MetricsScope = {
  projectIds: string[];
  portfolioId?: string | null;
};

export type RagLevel = "green" | "amber" | "red" | "unknown";

export type CfdPoint = {
  week: string;
  todo: number;
  in_progress: number;
  done: number;
  other: number;
};

export type BurnPoint = {
  week: string;
  scope: number;
  completed: number;
  remaining: number;
};

export type VelocityPoint = { week: string; completed: number };

export type DashboardMetricsPayload = {
  generatedAt: string;
  projectIds: string[];
  projects: { id: string; key: string; name: string }[];
  RAG_HEALTH: {
    areas: { key: string; label: string; status: RagLevel; detail: string }[];
    projectCount: number;
  };
  CR_BASELINE_DRIFT: {
    openChangeRequests: number;
    byStatus: Record<string, number>;
    lockedBaselines: {
      id: string;
      projectId: string;
      kind: string;
      name: string;
      lockedAt: Date | string | null;
    }[];
    recentCrs: {
      id: string;
      number: number;
      title: string;
      status: string;
      projectId: string;
    }[];
  };
  WBS_COMPLETION: {
    overallAvg: number;
    totalItems: number;
    completeItems: number;
    roots: {
      id: string;
      code: string;
      name: string;
      percentComplete: number;
      childCount: number;
      projectId: string;
    }[];
  };
  BURN_CHART: { series: BurnPoint[]; mode: string };
  CFD: { series: CfdPoint[] };
  EVM: {
    bac: number;
    pv: number;
    ev: number;
    ac: number;
    spi: number | null;
    sv: number;
    cpi: number | null;
    eac: number;
    etc: number;
    slippageDays: number;
    plannedPct: number;
    earnedPct: number;
  };
  MILESTONE_COUNTDOWN: {
    items: {
      id: string;
      name: string;
      status: string;
      targetDate: Date | string | null;
      daysRemaining: number | null;
      slipped: boolean;
      projectId: string;
    }[];
  };
  BUDGET_ACTUALS: {
    budget: number;
    actual: number;
    remaining: number;
    burnPct: number;
    cpi: number | null;
    eac: number;
    etc: number;
    byCategory: { key: string; value: number }[];
  };
  VENDOR_SPEND: {
    vendors: {
      id: string;
      name: string;
      sow: number;
      po: number;
      invoice: number;
      total: number;
    }[];
  };
  RISK_HEATMAP: {
    grid: number[][];
    cells: { probability: number; impact: number; title: string; id: string }[];
    openCount: number;
  };
  ISSUE_AGING: {
    openCount: number;
    blockedCount: number;
    mttrDays: number | null;
    agingBuckets: Record<string, number>;
    blockedWbs: { id: string; code: string; name: string; projectId: string }[];
    oldest: {
      id: string;
      title: string;
      status: string;
      ageDays: number;
      projectId: string;
    }[];
  };
  WORKLOAD_HEATMAP: {
    people: {
      name: string;
      availableHrs: number;
      allocatedHrs: number;
      utilizationPct: number;
      band: string;
    }[];
  };
  VELOCITY: { series: VelocityPoint[] };
  NARRATIVE: null;
};

function dec(value: unknown): number {
  if (value == null) return 0;
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function daysBetween(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

function startOfDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function addDays(d: Date, n: number): Date {
  const next = new Date(d);
  next.setUTCDate(next.getUTCDate() + n);
  return next;
}

function weekKey(d: Date): string {
  const day = startOfDay(d);
  const dow = day.getUTCDay();
  const mondayOffset = dow === 0 ? -6 : 1 - dow;
  const monday = addDays(day, mondayOffset);
  return monday.toISOString().slice(0, 10);
}

function mapProbImpact(level: string): number {
  if (level === "LOW") return 1;
  if (level === "HIGH") return 5;
  return 3;
}

function ragFromRatio(good: number, total: number, amberAt = 0.85, redAt = 0.65): RagLevel {
  if (total <= 0) return "unknown";
  const ratio = good / total;
  if (ratio >= amberAt) return "green";
  if (ratio >= redAt) return "amber";
  return "red";
}

async function resolveProjectIds(scope: MetricsScope): Promise<string[]> {
  if (scope.projectIds.length > 0) return scope.projectIds;
  if (scope.portfolioId) {
    const projects = await prisma.project.findMany({
      where: { portfolioId: scope.portfolioId },
      select: { id: true },
    });
    return projects.map((p) => p.id);
  }
  const all = await prisma.project.findMany({ select: { id: true } });
  return all.map((p) => p.id);
}

export async function computeAllMetrics(scope: MetricsScope): Promise<DashboardMetricsPayload> {
  const projectIds = await resolveProjectIds(scope);
  const now = new Date();

  if (projectIds.length === 0) {
    return emptyMetrics(now);
  }

  const where = { projectId: { in: projectIds } };

  const [
    projects,
    wbsItems,
    issues,
    milestones,
    changeRequests,
    baselines,
    budgetLines,
    expenses,
    invoices,
    risks,
    issueLogs,
    qaLogs,
    dodItems,
    capacity,
    teams,
    sows,
    pos,
    vendors,
  ] = await Promise.all([
    prisma.project.findMany({
      where: { id: { in: projectIds } },
      select: { id: true, key: true, name: true, startDate: true, dueDate: true },
    }),
    prisma.wbsItem.findMany({
      where,
      select: {
        id: true,
        projectId: true,
        parentId: true,
        code: true,
        name: true,
        percentComplete: true,
        startDate: true,
        endDate: true,
        assigneeName: true,
        teamId: true,
      },
      orderBy: { code: "asc" },
    }),
    prisma.issue.findMany({
      where,
      select: {
        id: true,
        projectId: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        dueDate: true,
        wbsItemId: true,
        type: true,
      },
    }),
    prisma.milestone.findMany({
      where,
      select: {
        id: true,
        projectId: true,
        name: true,
        targetDate: true,
        status: true,
      },
      orderBy: { targetDate: "asc" },
    }),
    prisma.changeRequest.findMany({
      where,
      select: { id: true, projectId: true, number: true, title: true, status: true, createdAt: true },
    }),
    prisma.projectBaseline.findMany({
      where,
      select: { id: true, projectId: true, kind: true, locked: true, lockedAt: true, snapshot: true, name: true },
    }),
    prisma.budgetLine.findMany({ where, select: { amount: true, projectId: true, category: true } }),
    prisma.expenseEntry.findMany({
      where,
      select: { amount: true, projectId: true, spentOn: true, createdAt: true, category: true },
    }),
    prisma.invoiceLogEntry.findMany({
      where,
      select: { amount: true, projectId: true, vendorName: true, status: true },
    }),
    prisma.riskRegisterEntry.findMany({
      where,
      select: {
        id: true,
        projectId: true,
        title: true,
        probability: true,
        impact: true,
        status: true,
      },
    }),
    prisma.issueLogEntry.findMany({
      where,
      select: {
        id: true,
        projectId: true,
        title: true,
        status: true,
        severity: true,
        wbsItemId: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.qaTestLog.findMany({ where, select: { result: true, projectId: true } }),
    prisma.dodChecklistItem.findMany({
      where: { checklist: { projectId: { in: projectIds } } },
      select: { done: true },
    }),
    prisma.capacityStub.findMany({
      where,
      select: { personName: true, weekLabel: true, availableHrs: true, allocatedHrs: true, projectId: true },
    }),
    prisma.team.findMany({
      where,
      include: {
        members: {
          select: {
            allocationPct: true,
            roleTitle: true,
            stakeholder: { select: { name: true } },
          },
        },
      },
    }),
    prisma.statementOfWork.findMany({
      where,
      select: { value: true, vendorId: true, projectId: true, status: true },
    }),
    prisma.purchaseOrderStub.findMany({
      where,
      select: { amount: true, vendorId: true, projectId: true, status: true },
    }),
    prisma.projectVendor.findMany({
      where,
      select: { id: true, name: true, projectId: true },
    }),
  ]);

  // --- RAG health ---------------------------------------------------------
  const doneStatuses = new Set(["done", "closed", "resolved", "complete", "completed"]);
  const openIssues = issues.filter((i) => !doneStatuses.has(i.status.toLowerCase()));
  const wbsAvg =
    wbsItems.length === 0
      ? null
      : wbsItems.reduce((sum, w) => sum + w.percentComplete, 0) / wbsItems.length;

  const scheduleRag: RagLevel =
    wbsAvg == null ? "unknown" : wbsAvg >= 70 ? "green" : wbsAvg >= 40 ? "amber" : "red";

  const scopeRag = ragFromRatio(
    wbsItems.filter((w) => w.percentComplete >= 100).length,
    wbsItems.length || 1,
    0.5,
    0.25,
  );

  const budgetTotal = budgetLines.reduce((s, b) => s + dec(b.amount), 0);
  const actualTotal = expenses.reduce((s, e) => s + dec(e.amount), 0);
  const costRag: RagLevel =
    budgetTotal <= 0
      ? "unknown"
      : actualTotal / budgetTotal <= 0.9
        ? "green"
        : actualTotal / budgetTotal <= 1.05
          ? "amber"
          : "red";

  const qaPass = qaLogs.filter((q) => q.result.toLowerCase() === "pass").length;
  const dodDone = dodItems.filter((d) => d.done).length;
  const qualityDenom = Math.max(1, qaLogs.length + dodItems.length);
  const qualityRag = ragFromRatio(qaPass + dodDone, qualityDenom, 0.8, 0.5);

  const openRisks = risks.filter((r) => r.status === "OPEN" || r.status === "MITIGATING");
  const highRisks = openRisks.filter(
    (r) => mapProbImpact(r.probability) * mapProbImpact(r.impact) >= 15,
  );
  const riskRag: RagLevel =
    risks.length === 0
      ? "unknown"
      : highRisks.length === 0
        ? "green"
        : highRisks.length <= 2
          ? "amber"
          : "red";

  const ragHealth = {
    areas: [
      { key: "scope", label: "Scope", status: scopeRag, detail: `${wbsItems.filter((w) => w.percentComplete >= 100).length}/${wbsItems.length} WBS complete` },
      { key: "schedule", label: "Schedule", status: scheduleRag, detail: wbsAvg == null ? "No WBS" : `${wbsAvg.toFixed(0)}% avg complete` },
      { key: "cost", label: "Cost", status: costRag, detail: budgetTotal ? `${((actualTotal / budgetTotal) * 100).toFixed(0)}% of budget` : "No budget" },
      { key: "quality", label: "Quality", status: qualityRag, detail: `${qaPass} QA pass · ${dodDone} DoD done` },
      { key: "risk", label: "Risk", status: riskRag, detail: `${highRisks.length} high · ${openRisks.length} open` },
    ],
    projectCount: projects.length,
  };

  // --- CR & baseline drift ------------------------------------------------
  const openCrs = changeRequests.filter((c) =>
    ["DRAFT", "SUBMITTED", "APPROVED"].includes(c.status),
  );
  const lockedBaselines = baselines.filter((b) => b.locked);
  const crBaselineDrift = {
    openChangeRequests: openCrs.length,
    byStatus: Object.fromEntries(
      ["DRAFT", "SUBMITTED", "APPROVED", "REJECTED", "IMPLEMENTED"].map((s) => [
        s,
        changeRequests.filter((c) => c.status === s).length,
      ]),
    ),
    lockedBaselines: lockedBaselines.map((b) => ({
      id: b.id,
      projectId: b.projectId,
      kind: b.kind,
      name: b.name,
      lockedAt: b.lockedAt,
    })),
    recentCrs: openCrs.slice(0, 8).map((c) => ({
      id: c.id,
      number: c.number,
      title: c.title,
      status: c.status,
      projectId: c.projectId,
    })),
  };

  // --- WBS completion roll-up ---------------------------------------------
  const childrenByParent = new Map<string | null, typeof wbsItems>();
  for (const item of wbsItems) {
    const key = item.parentId;
    const list = childrenByParent.get(key) ?? [];
    list.push(item);
    childrenByParent.set(key, list);
  }
  const roots = childrenByParent.get(null) ?? wbsItems.filter((w) => !w.parentId);
  const wbsCompletion = {
    overallAvg: wbsAvg ?? 0,
    totalItems: wbsItems.length,
    completeItems: wbsItems.filter((w) => w.percentComplete >= 100).length,
    roots: roots.slice(0, 24).map((root) => {
      const descendants = wbsItems.filter(
        (w) => w.code === root.code || w.code.startsWith(`${root.code}.`),
      );
      const avg =
        descendants.length === 0
          ? root.percentComplete
          : descendants.reduce((s, d) => s + d.percentComplete, 0) / descendants.length;
      return {
        id: root.id,
        code: root.code,
        name: root.name,
        percentComplete: Math.round(avg),
        childCount: descendants.length - 1,
        projectId: root.projectId,
      };
    }),
  };

  // --- Burn / CFD / velocity from issues ----------------------------------
  const weeks: string[] = [];
  for (let i = 7; i >= 0; i -= 1) {
    weeks.push(weekKey(addDays(now, -i * 7)));
  }

  const burnSeries = weeks.map((wk) => {
    const cutoff = addDays(new Date(`${wk}T00:00:00.000Z`), 7);
    const created = issues.filter((i) => i.createdAt < cutoff).length;
    const completed = issues.filter(
      (i) => doneStatuses.has(i.status.toLowerCase()) && i.updatedAt < cutoff,
    ).length;
    return {
      week: wk,
      scope: created,
      completed,
      remaining: Math.max(0, created - completed),
    };
  });

  const cfdSeries: CfdPoint[] = weeks.map((wk) => {
    const cutoff = addDays(new Date(`${wk}T00:00:00.000Z`), 7);
    const cohort = issues.filter((i) => i.createdAt < cutoff);
    const point: CfdPoint = { week: wk, todo: 0, in_progress: 0, done: 0, other: 0 };
    for (const issue of cohort) {
      const s = issue.status.toLowerCase();
      if (doneStatuses.has(s)) point.done += 1;
      else if (s.includes("progress") || s === "doing" || s === "in_progress") point.in_progress += 1;
      else if (s === "todo" || s === "backlog" || s === "open") point.todo += 1;
      else point.other += 1;
    }
    return point;
  });

  const velocity = weeks.slice(-6).map((wk) => {
    const start = new Date(`${wk}T00:00:00.000Z`);
    const end = addDays(start, 7);
    const completed = issues.filter(
      (i) =>
        doneStatuses.has(i.status.toLowerCase()) &&
        i.updatedAt >= start &&
        i.updatedAt < end,
    ).length;
    return { week: wk, completed };
  });

  // --- EVM (lightweight) --------------------------------------------------
  const plannedPct =
    projects.length === 0
      ? 0
      : (() => {
          let sum = 0;
          let n = 0;
          for (const p of projects) {
            if (!p.startDate || !p.dueDate) continue;
            const total = Math.max(1, daysBetween(p.startDate, p.dueDate));
            const elapsed = Math.min(total, Math.max(0, daysBetween(p.startDate, now)));
            sum += elapsed / total;
            n += 1;
          }
          return n === 0 ? (wbsAvg ?? 0) / 100 : sum / n;
        })();
  const earnedPct = (wbsAvg ?? 0) / 100;
  const bac = budgetTotal > 0 ? budgetTotal : 100;
  const pv = bac * plannedPct;
  const ev = bac * earnedPct;
  const ac = actualTotal;
  const spi = pv > 0 ? ev / pv : null;
  const sv = ev - pv;
  const cpi = ac > 0 ? ev / ac : null;
  const eac = cpi && cpi > 0 ? bac / cpi : bac;
  const etc = Math.max(0, eac - ac);
  const slippageDays =
    spi == null || spi >= 1
      ? 0
      : Math.round((1 - spi) * 30);

  const evm = {
    bac,
    pv: round2(pv),
    ev: round2(ev),
    ac: round2(ac),
    spi: spi == null ? null : round2(spi),
    sv: round2(sv),
    cpi: cpi == null ? null : round2(cpi),
    eac: round2(eac),
    etc: round2(etc),
    slippageDays,
    plannedPct: round2(plannedPct * 100),
    earnedPct: round2(earnedPct * 100),
  };

  // --- Milestones ---------------------------------------------------------
  const milestoneCountdown = milestones.slice(0, 20).map((m) => {
    const days = m.targetDate ? daysBetween(startOfDay(now), startOfDay(m.targetDate)) : null;
    const slipped =
      m.targetDate != null &&
      days != null &&
      days < 0 &&
      !["done", "complete", "completed", "achieved"].includes(m.status.toLowerCase());
    return {
      id: m.id,
      name: m.name,
      status: m.status,
      targetDate: m.targetDate,
      daysRemaining: days,
      slipped,
      projectId: m.projectId,
    };
  });

  // --- Budget / vendor ----------------------------------------------------
  const budgetActuals = {
    budget: round2(budgetTotal),
    actual: round2(actualTotal),
    remaining: round2(budgetTotal - actualTotal),
    burnPct: budgetTotal > 0 ? round2((actualTotal / budgetTotal) * 100) : 0,
    cpi: evm.cpi,
    eac: evm.eac,
    etc: evm.etc,
    byCategory: summarizeBy(
      budgetLines.map((b) => ({ key: b.category ?? "Uncategorized", value: dec(b.amount) })),
    ),
  };

  const vendorMap = new Map(vendors.map((v) => [v.id, v.name]));
  const vendorSpendMap = new Map<string, { name: string; sow: number; po: number; invoice: number }>();
  function bumpVendor(key: string, name: string, field: "sow" | "po" | "invoice", amount: number) {
    const row = vendorSpendMap.get(key) ?? { name, sow: 0, po: 0, invoice: 0 };
    row[field] += amount;
    vendorSpendMap.set(key, row);
  }
  for (const s of sows) {
    bumpVendor(s.vendorId ?? `proj:${s.projectId}`, vendorMap.get(s.vendorId ?? "") ?? "Unassigned", "sow", dec(s.value));
  }
  for (const p of pos) {
    bumpVendor(p.vendorId ?? `proj:${p.projectId}`, vendorMap.get(p.vendorId ?? "") ?? "Unassigned", "po", dec(p.amount));
  }
  for (const inv of invoices) {
    bumpVendor(inv.vendorName ?? "Unassigned", inv.vendorName ?? "Unassigned", "invoice", dec(inv.amount));
  }
  const vendorSpend = [...vendorSpendMap.entries()]
    .map(([id, row]) => ({
      id,
      ...row,
      total: round2(row.sow + row.po + row.invoice),
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 12);

  // --- Risk heatmap 5x5 ---------------------------------------------------
  const grid: number[][] = Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => 0));
  const riskCells: { probability: number; impact: number; title: string; id: string }[] = [];
  for (const risk of openRisks) {
    const p = mapProbImpact(risk.probability);
    const i = mapProbImpact(risk.impact);
    grid[5 - p][i - 1] += 1;
    riskCells.push({ id: risk.id, probability: p, impact: i, title: risk.title });
  }
  const riskHeatmap = { grid, cells: riskCells.slice(0, 40), openCount: openRisks.length };

  // --- Issue aging / MTTR -------------------------------------------------
  const openLogs = issueLogs.filter((i) => !["RESOLVED", "CLOSED"].includes(i.status));
  const closedLogs = issueLogs.filter((i) => ["RESOLVED", "CLOSED"].includes(i.status));
  const mttrDays =
    closedLogs.length === 0
      ? null
      : closedLogs.reduce((s, i) => s + daysBetween(i.createdAt, i.updatedAt), 0) /
        closedLogs.length;
  const blockedWbsIds = new Set(
    issueLogs.filter((i) => i.status === "BLOCKED" && i.wbsItemId).map((i) => i.wbsItemId as string),
  );
  const issueAging = {
    openCount: openLogs.length + openIssues.length,
    blockedCount: issueLogs.filter((i) => i.status === "BLOCKED").length,
    mttrDays: mttrDays == null ? null : round2(mttrDays),
    agingBuckets: {
      "0-7d": openLogs.filter((i) => daysBetween(i.createdAt, now) <= 7).length,
      "8-30d": openLogs.filter((i) => {
        const d = daysBetween(i.createdAt, now);
        return d > 7 && d <= 30;
      }).length,
      "30d+": openLogs.filter((i) => daysBetween(i.createdAt, now) > 30).length,
    },
    blockedWbs: wbsItems
      .filter((w) => blockedWbsIds.has(w.id))
      .slice(0, 12)
      .map((w) => ({ id: w.id, code: w.code, name: w.name, projectId: w.projectId })),
    oldest: openLogs
      .slice()
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .slice(0, 8)
      .map((i) => ({
        id: i.id,
        title: i.title,
        status: i.status,
        ageDays: daysBetween(i.createdAt, now),
        projectId: i.projectId,
      })),
  };

  // --- Workload heatmap ---------------------------------------------------
  const people = new Map<string, { available: number; allocated: number; sources: string[] }>();
  for (const c of capacity) {
    const row = people.get(c.personName) ?? { available: 0, allocated: 0, sources: [] };
    row.available += c.availableHrs;
    row.allocated += c.allocatedHrs;
    row.sources.push(c.weekLabel ?? "capacity");
    people.set(c.personName, row);
  }
  for (const team of teams) {
    for (const member of team.members) {
      const name = member.stakeholder.name;
      const row = people.get(name) ?? { available: 40, allocated: 0, sources: [] };
      row.allocated += (40 * member.allocationPct) / 100;
      if (row.available <= 0) row.available = 40;
      row.sources.push(team.name);
      people.set(name, row);
    }
  }
  const workloadHeatmap = [...people.entries()]
    .map(([name, row]) => {
      const util = row.available > 0 ? row.allocated / row.available : 0;
      return {
        name,
        availableHrs: round2(row.available),
        allocatedHrs: round2(row.allocated),
        utilizationPct: round2(util * 100),
        band: util >= 1.1 ? "over" : util >= 0.85 ? "high" : util >= 0.5 ? "ok" : "low",
      };
    })
    .sort((a, b) => b.utilizationPct - a.utilizationPct)
    .slice(0, 24);

  return {
    generatedAt: now.toISOString(),
    projectIds,
    projects: projects.map((p) => ({ id: p.id, key: p.key, name: p.name })),
    RAG_HEALTH: ragHealth,
    CR_BASELINE_DRIFT: crBaselineDrift,
    WBS_COMPLETION: wbsCompletion,
    BURN_CHART: { series: burnSeries, mode: "both" },
    CFD: { series: cfdSeries },
    EVM: evm,
    MILESTONE_COUNTDOWN: { items: milestoneCountdown },
    BUDGET_ACTUALS: budgetActuals,
    VENDOR_SPEND: { vendors: vendorSpend },
    RISK_HEATMAP: riskHeatmap,
    ISSUE_AGING: issueAging,
    WORKLOAD_HEATMAP: { people: workloadHeatmap },
    VELOCITY: { series: velocity },
    NARRATIVE: null,
  };
}

export type DashboardMetrics = DashboardMetricsPayload;

export function pickWidgetMetric(metrics: DashboardMetrics, type: WidgetTypeValue) {
  if (type === "NARRATIVE") return null;
  return metrics[type];
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function summarizeBy(rows: { key: string; value: number }[]) {
  const map = new Map<string, number>();
  for (const row of rows) {
    map.set(row.key, (map.get(row.key) ?? 0) + row.value);
  }
  return [...map.entries()]
    .map(([key, value]) => ({ key, value: round2(value) }))
    .sort((a, b) => b.value - a.value);
}

function emptyMetrics(now: Date): DashboardMetricsPayload {
  return {
    generatedAt: now.toISOString(),
    projectIds: [],
    projects: [],
    RAG_HEALTH: {
      areas: [
        { key: "scope", label: "Scope", status: "unknown", detail: "No projects" },
        { key: "schedule", label: "Schedule", status: "unknown", detail: "No projects" },
        { key: "cost", label: "Cost", status: "unknown", detail: "No projects" },
        { key: "quality", label: "Quality", status: "unknown", detail: "No projects" },
        { key: "risk", label: "Risk", status: "unknown", detail: "No projects" },
      ],
      projectCount: 0,
    },
    CR_BASELINE_DRIFT: {
      openChangeRequests: 0,
      byStatus: {},
      lockedBaselines: [],
      recentCrs: [],
    },
    WBS_COMPLETION: { overallAvg: 0, totalItems: 0, completeItems: 0, roots: [] },
    BURN_CHART: { series: [], mode: "both" },
    CFD: { series: [] },
    EVM: {
      bac: 0,
      pv: 0,
      ev: 0,
      ac: 0,
      spi: null,
      sv: 0,
      cpi: null,
      eac: 0,
      etc: 0,
      slippageDays: 0,
      plannedPct: 0,
      earnedPct: 0,
    },
    MILESTONE_COUNTDOWN: { items: [] },
    BUDGET_ACTUALS: {
      budget: 0,
      actual: 0,
      remaining: 0,
      burnPct: 0,
      cpi: null,
      eac: 0,
      etc: 0,
      byCategory: [],
    },
    VENDOR_SPEND: { vendors: [] },
    RISK_HEATMAP: {
      grid: Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => 0)),
      cells: [],
      openCount: 0,
    },
    ISSUE_AGING: {
      openCount: 0,
      blockedCount: 0,
      mttrDays: null,
      agingBuckets: { "0-7d": 0, "8-30d": 0, "30d+": 0 },
      blockedWbs: [],
      oldest: [],
    },
    WORKLOAD_HEATMAP: { people: [] },
    VELOCITY: { series: [] },
    NARRATIVE: null,
  };
}
