"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PrimaryButton } from "@/components/form-controls";
import { RegisterPanel } from "@/components/register-panel";
import { ISSUE_LOG_STATUSES, PROB_IMPACTS } from "@/lib/pmbok";

type IssueLogPanelProps = {
  projectId: string;
  initialItems: Record<string, unknown>[];
  wbsOptions: { value: string; label: string }[];
  milestoneOptions: { value: string; label: string }[];
  riskOptions: { value: string; label: string }[];
};

export function IssueLogPanel({
  projectId,
  initialItems,
  wbsOptions,
  milestoneOptions,
  riskOptions,
}: IssueLogPanelProps) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);

  async function promote(id: string) {
    setPendingId(id);
    try {
      await fetch(`/api/projects/${projectId}/issue-logs/${id}/promote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      router.refresh();
    } finally {
      setPendingId(null);
    }
  }

  return (
    <RegisterPanel
      projectId={projectId}
      kind="issue-logs"
      title="Issue / blocker log"
      description="Promote an issue to create (or link) a risk register entry."
      fields={[
        { name: "title", label: "Title", required: true },
        { name: "description", label: "Description", type: "textarea" },
        {
          name: "status",
          label: "Status",
          type: "select",
          options: ISSUE_LOG_STATUSES.map((status) => ({
            value: status,
            label: status,
          })),
        },
        {
          name: "severity",
          label: "Severity",
          type: "select",
          options: PROB_IMPACTS.map((value) => ({ value, label: value })),
        },
        { name: "owner", label: "Owner" },
        {
          name: "riskId",
          label: "Link existing risk",
          type: "select",
          options: [{ value: "", label: "None" }, ...riskOptions],
        },
        {
          name: "wbsItemId",
          label: "WBS link",
          type: "select",
          options: [{ value: "", label: "None" }, ...wbsOptions],
        },
        {
          name: "milestoneId",
          label: "Milestone link",
          type: "select",
          options: [{ value: "", label: "None" }, ...milestoneOptions],
        },
      ]}
      initialItems={initialItems}
      columns={[
        { key: "title", label: "Title" },
        { key: "status", label: "Status" },
        { key: "severity", label: "Severity" },
        {
          key: "risk",
          label: "Risk",
          render: (item) => {
            const risk = item.risk as { title?: string } | null;
            return risk?.title ?? "—";
          },
        },
      ]}
      rowActions={(item) =>
        item.riskId ? null : (
          <PrimaryButton
            type="button"
            disabled={pendingId === String(item.id)}
            onClick={() => promote(String(item.id))}
          >
            {pendingId === String(item.id) ? "Promoting…" : "Promote → risk"}
          </PrimaryButton>
        )
      }
    />
  );
}
