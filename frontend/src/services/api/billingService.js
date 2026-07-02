import apiClient from "./apiClient";

export const getSpaceBilling = async (spaceId) => {
  const [plan, usage, aiUsage, transactions] = await Promise.allSettled([
    apiClient.get("/subscriptions/plan", { params: { spaceId } }),
    apiClient.get("/subscriptions/usage", { params: { spaceId, periodDays: 30 } }),
    apiClient.get("/analytics/ai", { params: { spaceId, period: "month" } }),
    apiClient.get("/payments/transactions", { params: { spaceId } }),
  ]);

  const planData = plan.status === "fulfilled" ? plan.value.data || {} : null;
  const usageData = usage.status === "fulfilled" ? usage.value.data || {} : {};
  const aiData = aiUsage.status === "fulfilled" ? aiUsage.value.data || {} : {};
  const transactionData = transactions.status === "fulfilled" ? transactions.value.data || [] : [];

  return {
    currentPlan: {
      id: planData?.tier || "",
      name: planData?.tier || "",
      limits: planData?.limits || {},
      features: Array.isArray(planData?.limits?.features) ? planData.limits.features : [],
    },
    usageStats: usageData,
    aiUsage: aiData,
    transactions: Array.isArray(transactionData) ? transactionData : [],
    hasPlanData: Boolean(planData),
  };
};

export const checkoutPlan = async ({ spaceId, tier, currency = "EGP" }) => {
  const response = await apiClient.post("/payments/checkout", { spaceId, tier, currency });
  return response.data;
};

const billingService = {
  getSpaceBilling,
  checkoutPlan,
};

export default billingService;
