export interface DashboardKPIs {
  totalLeads: number;
  qualifiedLeads: number;
  convertedLeads: number;
  followUpsDueToday: number;
  aiCallSuccessRate: number; // percentage
  newLeads: number;
  leadsUploadedToday: number;
  leadsPendingAICall: number;
  leadsCalledByAI: number;
  disqualifiedLeads: number;
  leadsTransferredToSales: number;
  leadsLost: number;
  aiCallFailureRate: number; // percentage
}

export interface LeadStatusData {
  status: string;
  count: number;
  color: string;
}

export interface RecentActivity {
  id: string;
  type: 'CREATED' | 'UPLOADED' | 'ASSIGNED' | 'STATUS_CHANGED' | 'FOLLOW_UP_SCHEDULED' | 'CONVERTED';
  description: string;
  timestamp: string;
  user: string;
}

export interface FollowUpTask {
  id: string;
  leadName: string;
  assignedUser: string;
  followUpDate: string;
  followUpTime: string;
  currentStatus: string;
}

export interface UserPerformance {
  userId: string;
  userName: string;
  assignedLeads: number;
  qualifiedLeads: number;
  convertedLeads: number;
  conversionRate: number; // percentage
}

export interface AICallSummary {
  callsAttempted: number;
  callsAnswered: number;
  callsNotAnswered: number;
  invalidNumbers: number;
  qualifiedLeads: number;
  disqualifiedLeads: number;
  averageCallDurationSeconds: number;
}

export const DashboardService = {
  getKPIs: async (): Promise<DashboardKPIs> => {
    // Mock implementation for UI binding
    return {
      totalLeads: 0,
      qualifiedLeads: 0,
      convertedLeads: 0,
      followUpsDueToday: 0,
      aiCallSuccessRate: 0,
      newLeads: 0,
      leadsUploadedToday: 0,
      leadsPendingAICall: 0,
      leadsCalledByAI: 0,
      disqualifiedLeads: 0,
      leadsTransferredToSales: 0,
      leadsLost: 0,
      aiCallFailureRate: 0
    };
  },

  getLeadStatusOverview: async (): Promise<LeadStatusData[]> => {
    return [];
  },

  getRecentActivity: async (): Promise<RecentActivity[]> => {
    return [];
  },

  getFollowUpsDue: async (): Promise<FollowUpTask[]> => {
    return [];
  },

  getUserPerformance: async (): Promise<UserPerformance[]> => {
    return [];
  },

  getAICallSummary: async (): Promise<AICallSummary> => {
    return {
      callsAttempted: 0,
      callsAnswered: 0,
      callsNotAnswered: 0,
      invalidNumbers: 0,
      qualifiedLeads: 0,
      disqualifiedLeads: 0,
      averageCallDurationSeconds: 0
    };
  }
};
