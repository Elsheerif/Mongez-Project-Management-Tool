import apiClient from "./apiClient";
import tasksService from "./tasksService";
import { buildAnalyticsParams } from "../../pages/reports/reportsFilterUtils";

const withAnalyticsParams = (filters, extra = {}) => ({
  ...buildAnalyticsParams(filters),
  ...extra,
});

export const getDashboardStats = async (filters = {}) => {
  const params = withAnalyticsParams(filters);
  const spaceId = filters.spaceId;

  const [overview, stats] = await Promise.allSettled([
    apiClient.get("/analytics/overview", { params }),
    spaceId ? apiClient.get(`/spaces/${spaceId}/stats`) : Promise.resolve({ data: {} }),
  ]);

  return {
    ...(overview.status === "fulfilled" ? overview.value.data || {} : {}),
    ...(stats.status === "fulfilled" ? stats.value.data || {} : {}),
  };
};

export const getDashboardActivity = async (spaceId) => {
  const response = await apiClient.get(`/spaces/${spaceId}/audit-logs`, {
    params: { spaceId, limit: 6 },
  });
  return (
    response.data?.data?.items ||
    response.data?.logs ||
    (Array.isArray(response.data) ? response.data : [])
  );
};

export const getDashboardTaskCompletion = async (filters = {}) => {
  const response = await apiClient.get("/analytics/tasks", {
    params: withAnalyticsParams(filters),
  });
  return response.data?.weeklyCompletion || [];
};

export const getDashboardPriorityBreakdown = async (filters = {}) => {
  if (!filters.spaceId) return [];

  try {
    const response = await apiClient.get("/analytics/tasks", {
      params: withAnalyticsParams(filters, { groupBy: "priority" }),
    });
    const items = response.data?.breakdown?.data?.items;
    if (Array.isArray(items) && items.length > 0) {
      return items;
    }
  } catch {
    // Fall through to client-side counting if analytics endpoint fails
  }

  const tasks = await tasksService.searchTasks("", filters.spaceId, { limit: 100 });
  const counts = tasks.reduce((accumulator, task) => {
    const key = task.priority || "MEDIUM";
    accumulator[key] = (accumulator[key] || 0) + 1;
    return accumulator;
  }, {});

  return Object.entries(counts).map(([label, count]) => ({ label, count }));
};

export const getDashboardTeamLoad = async (filters = {}) => {
  const response = await apiClient.get("/analytics/team", {
    params: withAnalyticsParams(filters),
  });
  return response.data?.members || [];
};

export const getExecutiveMetrics = async (filters = {}) => {
  const response = await apiClient.get("/analytics/executive", {
    params: buildAnalyticsParams(filters),
  });
  return response.data || {};
};

export const getSlaMetrics = async (filters = {}) => {
  const response = await apiClient.get("/analytics/approvals", {
    params: withAnalyticsParams(filters),
  });
  return response.data || {};
};

export const getWorkflowAnalytics = async (filters = {}) => {
  const response = await apiClient.get("/analytics/workflows", {
    params: withAnalyticsParams(filters),
  });
  return response.data || {};
};

export const getApproverPerformance = async (filters = {}) => {
  const response = await apiClient.get("/analytics/team", {
    params: withAnalyticsParams(filters, { role: "APPROVER" }),
  });
  return response.data?.members || [];
};

export const getDashboardFlow = async (filters = {}) => {
  const response = await apiClient.get("/analytics/flow", {
    params: withAnalyticsParams(filters),
  });
  return response.data?.data?.items || [];
};

export const getDashboardPerformers = async (filters = {}) => {
  const response = await apiClient.get("/analytics/performers", {
    params: withAnalyticsParams(filters),
  });
  return response.data?.data?.items || [];
};

export const getDashboardInsights = async (filters = {}) => {
  const response = await apiClient.get("/analytics/insights", {
    params: buildAnalyticsParams(filters),
  });
  return response.data?.data?.items || [];
};

export const exportDashboard = async (spaceId) => {
  const response = await apiClient.get("/analytics/export", { params: { spaceId } });
  return response.data || {};
};

const analyticsService = {
  getDashboardStats,
  getDashboardActivity,
  getDashboardTaskCompletion,
  getDashboardPriorityBreakdown,
  getDashboardTeamLoad,
  getDashboardFlow,
  getDashboardPerformers,
  getDashboardInsights,
  exportDashboard,
  getExecutiveMetrics,
  getSlaMetrics,
  getWorkflowAnalytics,
  getApproverPerformance,
};

export default analyticsService;
