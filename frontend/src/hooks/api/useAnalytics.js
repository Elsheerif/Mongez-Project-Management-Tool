import { useQuery } from '@tanstack/react-query';
import analyticsService from '../../services/api/analyticsService';

const analyticsEnabled = (filters) => Boolean(filters?.spaceId);

export const useDashboardStats = (filters) => {
  return useQuery({
    queryKey: ['SpaceAnalytics', filters, 'stats'],
    queryFn: () => analyticsService.getDashboardStats(filters),
    enabled: analyticsEnabled(filters),
    staleTime: 1000 * 60 * 5,
  });
};

export const useCompletion = (filters) => {
  return useQuery({
    queryKey: ['SpaceAnalytics', filters, 'task-completion'],
    queryFn: () => analyticsService.getDashboardTaskCompletion(filters),
    enabled: analyticsEnabled(filters),
    staleTime: 1000 * 60 * 5,
  });
};

export const usePriorityBreakdown = (filters) => {
  return useQuery({
    queryKey: ['SpaceAnalytics', filters, 'priority-breakdown'],
    queryFn: async () => {
      const data = await analyticsService.getDashboardPriorityBreakdown(filters);
      return Array.isArray(data) ? data : [];
    },
    enabled: analyticsEnabled(filters),
    staleTime: 1000 * 60 * 5,
  });
};

export const useCumulativeFlow = (filters) => {
  return useQuery({
    queryKey: ['SpaceAnalytics', filters, 'cumulative-flow'],
    queryFn: () => analyticsService.getDashboardFlow(filters),
    enabled: analyticsEnabled(filters),
    staleTime: 1000 * 60 * 5,
  });
};

export const useTopPerformers = (filters) => {
  return useQuery({
    queryKey: ['SpaceAnalytics', filters, 'top-performers'],
    queryFn: () => analyticsService.getDashboardPerformers(filters),
    enabled: analyticsEnabled(filters),
    staleTime: 1000 * 60 * 5,
  });
};

export const useAiInsights = (filters) => {
  return useQuery({
    queryKey: ['SpaceAnalytics', filters, 'ai-insights'],
    queryFn: () => analyticsService.getDashboardInsights(filters),
    enabled: analyticsEnabled(filters),
    staleTime: 1000 * 60 * 5,
  });
};

export const useReportMembers = (spaceId) => {
  return useQuery({
    queryKey: ['SpaceAnalytics', spaceId, 'members'],
    queryFn: () => analyticsService.getDashboardTeamLoad({ spaceId, period: 'month' }),
    enabled: Boolean(spaceId),
    staleTime: 1000 * 60 * 5,
    select: (members) =>
      (members || []).map((member) => ({
        id: member.id || member.userId,
        name: member.name || 'Unknown',
      })),
  });
};
