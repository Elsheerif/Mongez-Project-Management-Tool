import { useState, useEffect } from "react";
import { useOutletContext } from "react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import approvalsService from "../../services/api/approvalsService";
import workflowService from "../../services/api/workflowService";
import { useAppContext } from "../AppContext";
import { useLocaleDirection } from "../../hooks/useLocaleDirection";

export default function ApprovalsPage() {
  const { setPath } = useOutletContext() || {};
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const { isRTL } = useLocaleDirection();
  const { activeSpaceId } = useAppContext();
  const [notes, setNotes] = useState({});

  useEffect(() => {
    setPath?.([
      {
        name: t("common.workspace"),
        color: "text-slate-400",
        ref: "/dashboard",
      },
      {
        name: t("approvalsPage.breadcrumb"),
        color: "text-slate-800",
        ref: "",
      },
    ]);
  }, [setPath, t]);

  // Fetch pending task-level approvals for the current user
  const { data: taskApprovalsData, isLoading: loadingTasks, isError: errorTasks, error: errTasks } = useQuery({
    queryKey: ["approvals", "pending"],
    queryFn: () => approvalsService.getPending(),
  });

  // Fetch pending workflow-level approvals for the current user
  const { data: workflowApprovalsData, isLoading: loadingWorkflows, isError: errorWorkflows, error: errWorkflows } = useQuery({
    queryKey: ["workflow", "pending", activeSpaceId],
    queryFn: () => workflowService.getPending(activeSpaceId),
    enabled: !!activeSpaceId,
  });

  const resolveMutation = useMutation({
    mutationFn: ({ id, type, decision, note }) => {
      if (type === "WORKFLOW_APPROVAL") {
        if (decision === "APPROVED") {
          return workflowService.approve(id, note);
        } else {
          return workflowService.reject(id, note);
        }
      } else {
        return approvalsService.resolve(id, { status: decision, reason: note });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["approvals", "pending"] });
      queryClient.invalidateQueries({ queryKey: ["workflow", "pending", activeSpaceId] });
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });

  const handleResolve = async (id, type, decision) => {
    const note = notes[id] || "";
    try {
      await resolveMutation.mutateAsync({ id, type, decision, note });
      // Clear notes input for this approval item
      setNotes((prev) => {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
    } catch (err) {
      console.error("Failed to resolve approval:", err);
    }
  };

  const isLoading = loadingTasks || (loadingWorkflows && !!activeSpaceId);
  const isError = errorTasks || errorWorkflows;
  const error = errTasks || errWorkflows;

  const taskApprovals = taskApprovalsData?.data || taskApprovalsData?.items || taskApprovalsData || [];
  const workflowApprovals = workflowApprovalsData?.data || workflowApprovalsData?.items || workflowApprovalsData || [];

  const pendingApprovals = [
    ...taskApprovals.map(approval => ({
      id: approval.id,
      type: "TASK_APPROVAL",
      title: approval.task?.title || t("approvalsPage.untitledTask"),
      subtitle: t("approvalsPage.requestedBy", { name: approval.requester?.name || t("approvalsPage.workspaceMember") }),
      meta: "Task Approval",
      raw: approval
    })),
    ...workflowApprovals.map(wf => ({
      id: wf.id,
      type: "WORKFLOW_APPROVAL",
      title: wf.entityDetails?.title || wf.definition?.name || "Workflow Instance",
      subtitle: `${t("approvalsPage.requestedBy", { name: wf.requester?.name || t("approvalsPage.workspaceMember") })} · Step "${wf.definition?.steps?.[wf.currentStep]?.name || 'Review'}"`,
      meta: wf.definition?.name || "Workflow Approval",
      raw: wf
    }))
  ];

  if (isLoading) {
    return (
      <div className="flex min-h-full flex-1 items-center justify-center bg-slate-50 px-4 py-8 dark:bg-slate-900">
        <div className="flex flex-col items-center gap-2">
          <svg className="h-8 w-8 animate-spin text-indigo-500" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <span className="text-sm text-slate-500">{t("approvalsPage.loading")}</span>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex min-h-full flex-1 items-center justify-center bg-slate-50 px-4 py-8 dark:bg-slate-900">
        <div className="w-full max-w-md rounded-2xl border border-red-200 bg-red-50 p-5 text-center text-red-700 sm:p-6">
          <h3 className="font-bold text-lg mb-2">{t("approvalsPage.failedTitle")}</h3>
          <p className="text-sm">{error?.message || t("approvalsPage.unavailable")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 overflow-hidden bg-slate-50 font-sans dark:bg-slate-900" dir={isRTL ? "rtl" : "ltr"}>
      <div className="flex-1 flex flex-col overflow-hidden">
        <main className={`flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6 ${isRTL ? "text-right" : "text-left"}`} aria-label={t("approvalsPage.aria")}>
          <div className="max-w-[1000px] mx-auto">
            <h1 className="flex items-center gap-2.5 text-[20px] font-bold text-slate-800 dark:text-slate-100 mb-1">
              <i className="fa-solid fa-stamp text-indigo-500" aria-hidden="true" />
              {t("approvalsPage.title")}
            </h1>
            <p className="text-[13px] text-slate-400 dark:text-slate-500 mb-6">
              {t("approvalsPage.description", { count: pendingApprovals.length })}
            </p>

            {/* Statistics Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
                <div className="text-[11px] font-bold uppercase tracking-[0.1em] text-slate-400 mb-1">{t("approvalsPage.pendingSignoff")}</div>
                <div className="text-2xl font-black text-amber-500">{pendingApprovals.length}</div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
                <div className="text-[11px] font-bold uppercase tracking-[0.1em] text-slate-400 mb-1">{t("approvalsPage.approvedThisWeek")}</div>
                <div className="text-2xl font-black text-emerald-500">0</div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
                <div className="text-[11px] font-bold uppercase tracking-[0.1em] text-slate-400 mb-1">{t("approvalsPage.decisionsMade")}</div>
                <div className="text-2xl font-black text-slate-500">0</div>
              </div>
            </div>

            {/* Main Approvals Queue */}
            <div className="space-y-4">
              {pendingApprovals.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-[28px] border border-dashed border-slate-200 bg-white p-6 text-center dark:border-slate-800 dark:bg-slate-950 sm:p-12">
                  <div className="rounded-full bg-slate-50 p-4 mb-4 dark:bg-slate-900">
                    <i className="fa-solid fa-stamp text-slate-300 text-3xl" />
                  </div>
                  <h3 className="font-bold text-slate-700 dark:text-slate-300 mb-1">{t("approvalsPage.emptyTitle")}</h3>
                  <p className="text-xs text-slate-400">{t("approvalsPage.emptyDescription")}</p>
                </div>
              ) : (
                pendingApprovals.map((item) => (
                  <div
                    key={`${item.type}-${item.id}`}
                    className="flex min-w-0 flex-col justify-between gap-5 rounded-[24px] border border-slate-200 bg-white p-4 shadow-[0_4px_20px_rgba(15,23,42,0.02)] dark:border-slate-800 dark:bg-slate-950 sm:p-5 md:flex-row md:gap-6"
                  >
                    <div className="min-w-0 flex-1 space-y-3">
                      <div>
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          item.type === "WORKFLOW_APPROVAL"
                            ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300"
                            : "bg-amber-50 text-amber-700 dark:bg-amber-955/20 dark:text-amber-300"
                        }`}>
                          {item.type === "WORKFLOW_APPROVAL" ? `${item.meta} (Workflow)` : t("approvalsPage.pendingReview")}
                        </span>
                      </div>
                      <div>
                        <h3 className="break-words text-base font-bold text-slate-800 dark:text-slate-100">
                          {item.title}
                        </h3>
                        <p className="mt-1 break-words text-xs text-slate-400">
                          {item.subtitle}
                        </p>
                      </div>
                      
                      {/* Optional Note Input */}
                      <div className="pt-2">
                        <textarea
                          placeholder={t("approvalsPage.notePlaceholder")}
                          value={notes[item.id] || ""}
                          onChange={(e) =>
                            setNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                          className="w-full min-h-[60px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 placeholder-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:flex md:w-[150px] md:flex-col md:justify-end">
                      <button
                        type="button"
                        onClick={() => handleResolve(item.id, item.type, "APPROVED")}
                        disabled={resolveMutation.isPending}
                        className="flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                      >
                        <i className="fa-solid fa-check" />
                        {t("approvalsPage.approve")}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResolve(item.id, item.type, "REJECTED")}
                        disabled={resolveMutation.isPending}
                        className="flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                      >
                        <i className="fa-solid fa-xmark" />
                        {t("approvalsPage.reject")}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
