import {
  ApprovalStatus,
  AttachmentProvider,
  BoardType,
  CalendarEventSource,
  CalendarEventVisibility,
  CalendarType,
  DependencyType,
  EmbeddingStatus,
  NotificationChannelType,
  NotificationFunnelStage,
  NotificationPriority,
  NotificationStatus,
  OutboxStatus,
  PaymentStatus,
  Priority,
  PrismaClient,
  SubscriptionTier,
  TaskStatus,
  UserStatus,
} from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';

const connectionString =
  process.env.DATABASE_URL ??
  'postgresql://mongez:mongezpassword@localhost:5434/mongez_db?schema=public';

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const now = new Date();
const daysFromNow = (days: number) =>
  new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
const daysAgo = (days: number) =>
  new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
const hoursAgo = (hours: number) =>
  new Date(now.getTime() - hours * 60 * 60 * 1000);

const roles = [
  { id: 'role-owner', name: 'OWNER', description: 'Space owner' },
  { id: 'role-admin', name: 'ADMIN', description: 'Workspace administrator' },
  { id: 'role-member', name: 'MEMBER', description: 'Standard member' },
  { id: 'role-viewer', name: 'VIEWER', description: 'Read-only access' },
  {
    id: 'role-senior-engineer',
    name: 'SENIOR_ENGINEER',
    description: 'Technical approver',
  },
  {
    id: 'role-qa-lead',
    name: 'QA_LEAD',
    description: 'Quality assurance lead',
  },
  {
    id: 'role-creative-director',
    name: 'CREATIVE_DIRECTOR',
    description: 'Creative approver',
  },
  {
    id: 'role-program-director',
    name: 'PROGRAM_DIRECTOR',
    description: 'Program owner',
  },
  {
    id: 'role-finance-head',
    name: 'FINANCE_HEAD',
    description: 'Finance approver',
  },
];

const users = [
  {
    id: 'user-owner',
    email: 'aisha.mansour@mongez.dev',
    name: 'Aisha Mansour',
    provider: 'local',
    language: 'en',
    status: UserStatus.ACTIVE,
    isVerified: true,
  },
  {
    id: 'user-admin',
    email: 'omar.elsayed@mongez.dev',
    name: 'Omar El-Sayed',
    provider: 'local',
    language: 'en',
    status: UserStatus.ACTIVE,
    isVerified: true,
  },
  {
    id: 'user-engineer',
    email: 'mina.farouk@mongez.dev',
    name: 'Mina Farouk',
    provider: 'local',
    language: 'en',
    status: UserStatus.ACTIVE,
    isVerified: true,
  },
  {
    id: 'user-qa',
    email: 'sara.nabil@mongez.dev',
    name: 'Sara Nabil',
    provider: 'local',
    language: 'en',
    status: UserStatus.ACTIVE,
    isVerified: true,
  },
  {
    id: 'user-viewer',
    email: 'lina.haddad@mongez.dev',
    name: 'Lina Haddad',
    provider: 'local',
    language: 'en',
    status: UserStatus.ACTIVE,
    isVerified: true,
  },
  {
    id: 'user-creative',
    email: 'noura.salem@mongez.dev',
    name: 'Noura Salem',
    provider: 'local',
    language: 'en',
    status: UserStatus.ACTIVE,
    isVerified: true,
  },
  {
    id: 'user-finance',
    email: 'karim.mostafa@mongez.dev',
    name: 'Karim Mostafa',
    provider: 'local',
    language: 'en',
    status: UserStatus.ACTIVE,
    isVerified: true,
  },
  {
    id: 'user-program',
    email: 'leila.hassan@mongez.dev',
    name: 'Leila Hassan',
    provider: 'local',
    language: 'en',
    status: UserStatus.ACTIVE,
    isVerified: true,
  },
  {
    id: 'user-ops',
    email: 'youssef.adel@mongez.dev',
    name: 'Youssef Adel',
    provider: 'local',
    language: 'en',
    status: UserStatus.ACTIVE,
    isVerified: true,
  },
];

const permissions = [
  {
    id: 'perm-task-read',
    action: 'read',
    resource: 'task',
    description: 'Read tasks',
  },
  {
    id: 'perm-task-create',
    action: 'create',
    resource: 'task',
    description: 'Create tasks',
  },
  {
    id: 'perm-task-update',
    action: 'update',
    resource: 'task',
    description: 'Update tasks',
  },
  {
    id: 'perm-task-delete',
    action: 'delete',
    resource: 'task',
    description: 'Delete tasks',
  },
  {
    id: 'perm-board-read',
    action: 'read',
    resource: 'board',
    description: 'Read boards',
  },
  {
    id: 'perm-board-create',
    action: 'create',
    resource: 'board',
    description: 'Create boards',
  },
  {
    id: 'perm-board-update',
    action: 'update',
    resource: 'board',
    description: 'Update boards',
  },
  {
    id: 'perm-space-read',
    action: 'read',
    resource: 'space',
    description: 'Read spaces',
  },
  {
    id: 'perm-space-update',
    action: 'update',
    resource: 'space',
    description: 'Update spaces',
  },
  {
    id: 'perm-approval-create',
    action: 'approve',
    resource: 'task',
    description: 'Approve tasks',
  },
  {
    id: 'perm-report-read',
    action: 'read',
    resource: 'report',
    description: 'Read reports',
  },
  {
    id: 'perm-analytics-read',
    action: 'read',
    resource: 'analytics',
    description: 'Read analytics',
  },
  {
    id: 'perm-ai-use',
    action: 'use',
    resource: 'ai',
    description: 'Use AI assistance',
  },
  {
    id: 'perm-workflow-manage',
    action: 'manage',
    resource: 'workflow',
    description: 'Manage workflows',
  },
  {
    id: 'perm-members-manage',
    action: 'manage',
    resource: 'members',
    description: 'Manage members',
  },
  {
    id: 'perm-billing-manage',
    action: 'manage',
    resource: 'billing',
    description: 'Manage billing',
  },
];

const plans = [
  {
    id: 'plan-free',
    name: 'FREE',
    maxSpaces: 1,
    maxUsers: 5,
    maxBoards: 2,
    aiEnabled: false,
    price: 0,
  },
  {
    id: 'plan-pro',
    name: 'PRO',
    maxSpaces: 10,
    maxUsers: 75,
    maxBoards: 40,
    aiEnabled: true,
    price: 29,
  },
  {
    id: 'plan-enterprise',
    name: 'ENTERPRISE',
    maxSpaces: 100,
    maxUsers: 1500,
    maxBoards: 750,
    aiEnabled: true,
    price: 199,
  },
];

const spaces = [
  {
    id: 'space-acme',
    name: 'Acme Platform',
    description: 'Product engineering workspace',
    icon: '🚀',
    color: '#2563EB',
    prefix: 'ACM',
    isPublic: false,
    subscriptionPlanName: 'PRO',
  },
  {
    id: 'space-growth',
    name: 'Growth Studio',
    description: 'Campaign planning and delivery workspace',
    icon: '📣',
    color: '#DC2626',
    prefix: 'GST',
    isPublic: true,
    subscriptionPlanName: 'PRO',
  },
];

const departments = [
  {
    id: 'dept-acme-engineering',
    spaceId: 'space-acme',
    name: 'Engineering',
    description: 'Core product delivery',
    color: '#2563EB',
  },
  {
    id: 'dept-acme-qa',
    spaceId: 'space-acme',
    name: 'QA',
    description: 'Testing and release validation',
    color: '#8B5CF6',
  },
  {
    id: 'dept-growth-creative',
    spaceId: 'space-growth',
    name: 'Creative',
    description: 'Content and design production',
    color: '#DC2626',
  },
  {
    id: 'dept-growth-ops',
    spaceId: 'space-growth',
    name: 'Operations',
    description: 'Campaign coordination and launch tracking',
    color: '#059669',
  },
];

const boards = [
  {
    id: 'board-acme-sprint',
    departmentId: 'dept-acme-engineering',
    name: 'Sprint Board',
    description: 'Active sprint execution',
    type: BoardType.KANBAN,
    position: 0,
    color: '#2563EB',
    icon: '⚙️',
  },
  {
    id: 'board-acme-bugs',
    departmentId: 'dept-acme-qa',
    name: 'Bug Tracker',
    description: 'Defect triage and resolution',
    type: BoardType.KANBAN,
    position: 1,
    color: '#8B5CF6',
    icon: '🐛',
  },
  {
    id: 'board-growth-calendar',
    departmentId: 'dept-growth-creative',
    name: 'Content Calendar',
    description: 'Editorial and social pipeline',
    type: BoardType.KANBAN,
    position: 0,
    color: '#DC2626',
    icon: '🗓️',
  },
  {
    id: 'board-growth-campaigns',
    departmentId: 'dept-growth-ops',
    name: 'Campaign Ops',
    description: 'Launch planning and execution',
    type: BoardType.LIST,
    position: 1,
    color: '#059669',
    icon: '📈',
  },
];

const columns = [
  {
    id: 'col-acme-sprint-backlog',
    boardId: 'board-acme-sprint',
    name: 'Backlog',
    position: 0,
    color: '#9CA3AF',
  },
  {
    id: 'col-acme-sprint-todo',
    boardId: 'board-acme-sprint',
    name: 'To Do',
    position: 1,
    color: '#3B82F6',
  },
  {
    id: 'col-acme-sprint-progress',
    boardId: 'board-acme-sprint',
    name: 'In Progress',
    position: 2,
    color: '#F59E0B',
  },
  {
    id: 'col-acme-sprint-review',
    boardId: 'board-acme-sprint',
    name: 'Review',
    position: 3,
    color: '#8B5CF6',
  },
  {
    id: 'col-acme-bugs-reported',
    boardId: 'board-acme-bugs',
    name: 'Reported',
    position: 0,
    color: '#EF4444',
  },
  {
    id: 'col-acme-bugs-triaged',
    boardId: 'board-acme-bugs',
    name: 'Triaged',
    position: 1,
    color: '#F59E0B',
  },
  {
    id: 'col-acme-bugs-fixing',
    boardId: 'board-acme-bugs',
    name: 'Fixing',
    position: 2,
    color: '#3B82F6',
  },
  {
    id: 'col-acme-bugs-verified',
    boardId: 'board-acme-bugs',
    name: 'Verified',
    position: 3,
    color: '#10B981',
  },
  {
    id: 'col-growth-calendar-ideas',
    boardId: 'board-growth-calendar',
    name: 'Ideas',
    position: 0,
    color: '#9CA3AF',
  },
  {
    id: 'col-growth-calendar-draft',
    boardId: 'board-growth-calendar',
    name: 'Drafting',
    position: 1,
    color: '#3B82F6',
  },
  {
    id: 'col-growth-calendar-review',
    boardId: 'board-growth-calendar',
    name: 'Client Review',
    position: 2,
    color: '#8B5CF6',
  },
  {
    id: 'col-growth-calendar-live',
    boardId: 'board-growth-calendar',
    name: 'Live',
    position: 3,
    color: '#10B981',
  },
  {
    id: 'col-growth-campaigns-backlog',
    boardId: 'board-growth-campaigns',
    name: 'Queued',
    position: 0,
    color: '#9CA3AF',
  },
  {
    id: 'col-growth-campaigns-production',
    boardId: 'board-growth-campaigns',
    name: 'Production',
    position: 1,
    color: '#3B82F6',
  },
  {
    id: 'col-growth-campaigns-launch',
    boardId: 'board-growth-campaigns',
    name: 'Launch',
    position: 2,
    color: '#F59E0B',
  },
  {
    id: 'col-growth-campaigns-complete',
    boardId: 'board-growth-campaigns',
    name: 'Complete',
    position: 3,
    color: '#10B981',
  },
];

const views = [
  {
    id: 'view-acme-sprint-default',
    boardId: 'board-acme-sprint',
    name: 'Board View',
    type: BoardType.KANBAN,
    filters: { status: 'open' },
    groupBy: 'status',
    sortBy: 'position',
    sortOrder: 'asc',
    isDefault: true,
    createdById: 'user-owner',
  },
  {
    id: 'view-growth-calendar-default',
    boardId: 'board-growth-calendar',
    name: 'Editorial View',
    type: BoardType.KANBAN,
    filters: { tags: ['content'] },
    groupBy: 'priority',
    sortBy: 'dueDate',
    sortOrder: 'asc',
    isDefault: true,
    createdById: 'user-admin',
  },
];

const tasks = [
  {
    id: 'task-acme-001',
    identifier: 'ACM-001',
    title: 'Ship login refresh flow',
    description: 'Harden token refresh and session expiry handling.',
    boardId: 'board-acme-sprint',
    columnId: 'col-acme-sprint-progress',
    status: TaskStatus.IN_PROGRESS,
    priority: Priority.HIGH,
    type: 'Feature',
    position: 0,
    estimatedHours: 12,
    percentDone: 55,
    dueDate: daysFromNow(3),
    startDate: daysAgo(1),
    tags: ['auth', 'frontend'],
    createdById: 'user-owner',
  },
  {
    id: 'task-acme-002',
    identifier: 'ACM-002',
    title: 'Add task board filters',
    description: 'Filter by assignee, status, and due date.',
    boardId: 'board-acme-sprint',
    columnId: 'col-acme-sprint-todo',
    status: TaskStatus.TODO,
    priority: Priority.MEDIUM,
    type: 'Feature',
    position: 1,
    estimatedHours: 8,
    percentDone: 0,
    dueDate: daysFromNow(5),
    tags: ['board', 'ux'],
    createdById: 'user-admin',
  },
  {
    id: 'task-acme-003',
    identifier: 'ACM-003',
    title: 'Review webhook retry logic',
    description: 'Prepare code review before QA handoff.',
    boardId: 'board-acme-sprint',
    columnId: 'col-acme-sprint-review',
    status: TaskStatus.IN_REVIEW,
    priority: Priority.HIGH,
    type: 'Task',
    position: 2,
    estimatedHours: 4,
    percentDone: 80,
    dueDate: daysFromNow(2),
    tags: ['backend', 'review'],
    createdById: 'user-engineer',
  },
  {
    id: 'task-acme-004',
    identifier: 'ACM-004',
    title: 'Document onboarding flow',
    description: 'Write setup steps for new workspace members.',
    boardId: 'board-acme-sprint',
    columnId: 'col-acme-sprint-backlog',
    status: TaskStatus.BACKLOG,
    priority: Priority.LOW,
    type: 'Task',
    position: 3,
    estimatedHours: 6,
    percentDone: 0,
    dueDate: daysFromNow(7),
    tags: ['docs'],
    createdById: 'user-viewer',
  },
  {
    id: 'task-acme-101',
    identifier: 'ACM-101',
    title: 'Fix notification badge jitter',
    description: 'Badge flickers on rapid message updates.',
    boardId: 'board-acme-bugs',
    columnId: 'col-acme-bugs-fixing',
    status: TaskStatus.IN_PROGRESS,
    priority: Priority.HIGH,
    type: 'Bug',
    position: 0,
    estimatedHours: 5,
    percentDone: 35,
    dueDate: daysFromNow(1),
    tags: ['ui', 'notifications'],
    createdById: 'user-engineer',
  },
  {
    id: 'task-acme-102',
    identifier: 'ACM-102',
    title: 'Resolve mobile message scroll bug',
    description: 'Conversation list jumps after new incoming messages.',
    boardId: 'board-acme-bugs',
    columnId: 'col-acme-bugs-triaged',
    status: TaskStatus.TODO,
    priority: Priority.URGENT,
    type: 'Bug',
    position: 1,
    estimatedHours: 3,
    percentDone: 0,
    dueDate: daysFromNow(1),
    tags: ['mobile', 'chat'],
    createdById: 'user-qa',
  },
  {
    id: 'task-acme-103',
    identifier: 'ACM-103',
    title: 'Investigate calendar sync race',
    description: 'Calendar updates sometimes arrive out of order.',
    boardId: 'board-acme-bugs',
    columnId: 'col-acme-bugs-reported',
    status: TaskStatus.BLOCKED,
    priority: Priority.URGENT,
    type: 'Bug',
    position: 2,
    estimatedHours: 6,
    percentDone: 20,
    dueDate: daysFromNow(2),
    tags: ['calendar', 'sync'],
    createdById: 'user-owner',
  },
  {
    id: 'task-acme-104',
    identifier: 'ACM-104',
    title: 'Patch CSV export encoding',
    description: 'Non-ASCII characters break exports in Excel.',
    boardId: 'board-acme-bugs',
    columnId: 'col-acme-bugs-verified',
    status: TaskStatus.DONE,
    priority: Priority.MEDIUM,
    type: 'Bug',
    position: 3,
    estimatedHours: 2,
    percentDone: 100,
    dueDate: daysAgo(1),
    tags: ['export'],
    createdById: 'user-admin',
  },
  {
    id: 'task-growth-001',
    identifier: 'GST-001',
    title: 'Draft Q3 campaign brief',
    description: 'Prepare the creative direction and launch narrative.',
    boardId: 'board-growth-calendar',
    columnId: 'col-growth-calendar-draft',
    status: TaskStatus.IN_PROGRESS,
    priority: Priority.HIGH,
    type: 'Task',
    position: 0,
    estimatedHours: 10,
    percentDone: 60,
    dueDate: daysFromNow(4),
    tags: ['content', 'campaign'],
    createdById: 'user-admin',
  },
  {
    id: 'task-growth-002',
    identifier: 'GST-002',
    title: 'Collect launch assets',
    description: 'Gather visuals, copy, and social variants.',
    boardId: 'board-growth-calendar',
    columnId: 'col-growth-calendar-ideas',
    status: TaskStatus.TODO,
    priority: Priority.MEDIUM,
    type: 'Task',
    position: 1,
    estimatedHours: 7,
    percentDone: 10,
    dueDate: daysFromNow(6),
    tags: ['assets'],
    createdById: 'user-viewer',
  },
  {
    id: 'task-growth-003',
    identifier: 'GST-003',
    title: 'Client review feedback round',
    description: 'Close the loop on review comments before publishing.',
    boardId: 'board-growth-calendar',
    columnId: 'col-growth-calendar-review',
    status: TaskStatus.IN_REVIEW,
    priority: Priority.HIGH,
    type: 'Task',
    position: 2,
    estimatedHours: 4,
    percentDone: 70,
    dueDate: daysFromNow(2),
    tags: ['client', 'review'],
    createdById: 'user-owner',
  },
  {
    id: 'task-growth-004',
    identifier: 'GST-004',
    title: 'Move campaign live',
    description: 'Publish across the selected channels.',
    boardId: 'board-growth-calendar',
    columnId: 'col-growth-calendar-live',
    status: TaskStatus.DONE,
    priority: Priority.HIGH,
    type: 'Task',
    position: 3,
    estimatedHours: 2,
    percentDone: 100,
    dueDate: daysAgo(2),
    tags: ['launch'],
    createdById: 'user-engineer',
  },
  {
    id: 'task-growth-101',
    identifier: 'GST-101',
    title: 'Build launch checklist',
    description: 'Create a simple go-live checklist for the team.',
    boardId: 'board-growth-campaigns',
    columnId: 'col-growth-campaigns-production',
    status: TaskStatus.IN_PROGRESS,
    priority: Priority.MEDIUM,
    type: 'Task',
    position: 0,
    estimatedHours: 5,
    percentDone: 40,
    dueDate: daysFromNow(3),
    tags: ['ops'],
    createdById: 'user-owner',
  },
  {
    id: 'task-growth-102',
    identifier: 'GST-102',
    title: 'Schedule ad placements',
    description: 'Book inventory across paid channels.',
    boardId: 'board-growth-campaigns',
    columnId: 'col-growth-campaigns-launch',
    status: TaskStatus.TODO,
    priority: Priority.HIGH,
    type: 'Task',
    position: 1,
    estimatedHours: 4,
    percentDone: 0,
    dueDate: daysFromNow(5),
    tags: ['ads'],
    createdById: 'user-admin',
  },
  {
    id: 'task-growth-103',
    identifier: 'GST-103',
    title: 'Close campaign retrospective',
    description: 'Summarize launch outcomes and learnings.',
    boardId: 'board-growth-campaigns',
    columnId: 'col-growth-campaigns-backlog',
    status: TaskStatus.BACKLOG,
    priority: Priority.LOW,
    type: 'Task',
    position: 2,
    estimatedHours: 3,
    percentDone: 0,
    dueDate: daysFromNow(8),
    tags: ['retro'],
    createdById: 'user-viewer',
  },
  {
    id: 'task-growth-104',
    identifier: 'GST-104',
    title: 'Finalize reporting dashboard',
    description: 'Track post-launch metrics in one place.',
    boardId: 'board-growth-campaigns',
    columnId: 'col-growth-campaigns-complete',
    status: TaskStatus.DONE,
    priority: Priority.MEDIUM,
    type: 'Task',
    position: 3,
    estimatedHours: 6,
    percentDone: 100,
    dueDate: daysAgo(1),
    tags: ['reporting'],
    createdById: 'user-engineer',
  },
];

const memberships = [
  {
    id: 'membership-acme-owner',
    userId: 'user-owner',
    spaceId: 'space-acme',
    roleName: 'OWNER',
    acceptedAt: now,
  },
  {
    id: 'membership-acme-admin',
    userId: 'user-admin',
    spaceId: 'space-acme',
    roleName: 'ADMIN',
    acceptedAt: now,
  },
  {
    id: 'membership-acme-engineer',
    userId: 'user-engineer',
    spaceId: 'space-acme',
    roleName: 'SENIOR_ENGINEER',
    acceptedAt: now,
  },
  {
    id: 'membership-acme-qa',
    userId: 'user-qa',
    spaceId: 'space-acme',
    roleName: 'QA_LEAD',
    acceptedAt: now,
  },
  {
    id: 'membership-acme-finance',
    userId: 'user-finance',
    spaceId: 'space-acme',
    roleName: 'FINANCE_HEAD',
    acceptedAt: now,
  },
  {
    id: 'membership-growth-owner',
    userId: 'user-owner',
    spaceId: 'space-growth',
    roleName: 'OWNER',
    acceptedAt: now,
  },
  {
    id: 'membership-growth-admin',
    userId: 'user-admin',
    spaceId: 'space-growth',
    roleName: 'ADMIN',
    acceptedAt: now,
  },
  {
    id: 'membership-growth-creative',
    userId: 'user-creative',
    spaceId: 'space-growth',
    roleName: 'CREATIVE_DIRECTOR',
    acceptedAt: now,
  },
  {
    id: 'membership-growth-program',
    userId: 'user-program',
    spaceId: 'space-growth',
    roleName: 'PROGRAM_DIRECTOR',
    acceptedAt: now,
  },
  {
    id: 'membership-growth-finance',
    userId: 'user-finance',
    spaceId: 'space-growth',
    roleName: 'FINANCE_HEAD',
    acceptedAt: now,
  },
  {
    id: 'membership-growth-ops',
    userId: 'user-ops',
    spaceId: 'space-growth',
    roleName: 'MEMBER',
    acceptedAt: now,
  },
  {
    id: 'membership-growth-engineer',
    userId: 'user-engineer',
    spaceId: 'space-growth',
    roleName: 'SENIOR_ENGINEER',
    acceptedAt: now,
  },
  {
    id: 'membership-growth-viewer',
    userId: 'user-viewer',
    spaceId: 'space-growth',
    roleName: 'VIEWER',
    acceptedAt: now,
  },
];

const subscriptions = [
  {
    id: 'subscription-owner',
    userId: 'user-owner',
    tier: SubscriptionTier.ENTERPRISE,
    startsAt: daysAgo(180),
    expiresAt: daysFromNow(185),
    isAutoRenew: true,
  },
  {
    id: 'subscription-admin',
    userId: 'user-admin',
    tier: SubscriptionTier.PRO,
    startsAt: daysAgo(20),
    isAutoRenew: true,
  },
  {
    id: 'subscription-engineer',
    userId: 'user-engineer',
    tier: SubscriptionTier.FREE,
    startsAt: daysAgo(10),
    isAutoRenew: false,
  },
  {
    id: 'subscription-qa',
    userId: 'user-qa',
    tier: SubscriptionTier.FREE,
    startsAt: daysAgo(12),
    isAutoRenew: false,
  },
  {
    id: 'subscription-viewer',
    userId: 'user-viewer',
    tier: SubscriptionTier.FREE,
    startsAt: daysAgo(5),
    isAutoRenew: false,
  },
  {
    id: 'subscription-creative',
    userId: 'user-creative',
    tier: SubscriptionTier.PRO,
    startsAt: daysAgo(45),
    isAutoRenew: true,
  },
  {
    id: 'subscription-finance',
    userId: 'user-finance',
    tier: SubscriptionTier.PRO,
    startsAt: daysAgo(60),
    isAutoRenew: true,
  },
  {
    id: 'subscription-program',
    userId: 'user-program',
    tier: SubscriptionTier.PRO,
    startsAt: daysAgo(50),
    isAutoRenew: true,
  },
  {
    id: 'subscription-ops',
    userId: 'user-ops',
    tier: SubscriptionTier.FREE,
    startsAt: daysAgo(15),
    isAutoRenew: false,
  },
];

const invitations = [
  {
    id: 'invite-acme',
    email: 'new.hire@mongez.dev',
    spaceId: 'space-acme',
    role: 'MEMBER',
    token: 'invite-token-acme',
    expiresAt: daysFromNow(10),
    accepted: false,
  },
  {
    id: 'invite-growth',
    email: 'designer@mongez.dev',
    spaceId: 'space-growth',
    role: 'VIEWER',
    token: 'invite-token-growth',
    expiresAt: daysFromNow(7),
    accepted: true,
  },
];

const spaceCounters = [
  { spaceId: 'space-acme', seq: 104 },
  { spaceId: 'space-growth', seq: 104 },
];

const savedViews = [
  {
    id: 'saved-view-acme',
    spaceId: 'space-acme',
    userId: 'user-owner',
    name: 'High Priority Tasks',
    icon: '🔥',
    filters: { priority: ['HIGH', 'URGENT'] },
    isPublic: true,
  },
  {
    id: 'saved-view-growth',
    spaceId: 'space-growth',
    userId: 'user-admin',
    name: 'Launch Readiness',
    icon: '🚦',
    filters: { status: ['TODO', 'IN_PROGRESS'] },
    isPublic: false,
  },
];

const taskViews = [
  { taskId: 'task-acme-001', userId: 'user-owner' },
  { taskId: 'task-acme-003', userId: 'user-qa' },
  { taskId: 'task-growth-001', userId: 'user-admin' },
  { taskId: 'task-growth-102', userId: 'user-viewer' },
];

const taskAssignments = [
  { taskId: 'task-acme-001', userId: 'user-engineer' },
  { taskId: 'task-acme-002', userId: 'user-owner' },
  { taskId: 'task-acme-003', userId: 'user-engineer' },
  { taskId: 'task-acme-101', userId: 'user-qa' },
  { taskId: 'task-growth-001', userId: 'user-owner' },
  { taskId: 'task-growth-003', userId: 'user-admin' },
  { taskId: 'task-growth-101', userId: 'user-engineer' },
  { taskId: 'task-growth-102', userId: 'user-viewer' },
];

const watchers = [
  { taskId: 'task-acme-001', userId: 'user-owner' },
  { taskId: 'task-acme-003', userId: 'user-qa' },
  { taskId: 'task-growth-001', userId: 'user-owner' },
  { taskId: 'task-growth-104', userId: 'user-admin' },
];

const comments = [
  {
    id: 'comment-acme-001',
    taskId: 'task-acme-003',
    authorId: 'user-engineer',
    content: 'Ready for QA review. I have included the retry edge cases.',
  },
  {
    id: 'comment-acme-002',
    taskId: 'task-acme-101',
    authorId: 'user-qa',
    content: 'I can reproduce this when the socket reconnects quickly.',
  },
  {
    id: 'comment-growth-001',
    taskId: 'task-growth-003',
    authorId: 'user-owner',
    content: 'Client wants a shorter CTA and a stronger launch headline.',
  },
  {
    id: 'comment-growth-002',
    taskId: 'task-growth-102',
    authorId: 'user-admin',
    content: 'Ad placements are confirmed. Waiting on final creative exports.',
  },
];

const mentions = [
  { commentId: 'comment-acme-001', mentionedId: 'user-qa', isRead: false },
  { commentId: 'comment-growth-001', mentionedId: 'user-admin', isRead: true },
];

const reactions = [
  {
    id: 'reaction-acme-001',
    commentId: 'comment-acme-001',
    userId: 'user-qa',
    emoji: '✅',
  },
  {
    id: 'reaction-growth-001',
    commentId: 'comment-growth-001',
    userId: 'user-admin',
    emoji: '👍',
  },
  {
    id: 'reaction-growth-002',
    commentId: 'comment-growth-002',
    userId: 'user-owner',
    emoji: '🚀',
  },
];

const taskDependencies = [
  {
    id: 'dependency-acme-001',
    taskId: 'task-acme-003',
    dependsOnId: 'task-acme-002',
    type: DependencyType.BLOCKS,
  },
  {
    id: 'dependency-growth-001',
    taskId: 'task-growth-003',
    dependsOnId: 'task-growth-002',
    type: DependencyType.REQUIRES,
  },
];

const timeLogs = [
  {
    id: 'timelog-acme-001',
    taskId: 'task-acme-001',
    userId: 'user-engineer',
    hours: 4.5,
    loggedAt: daysAgo(1),
    note: 'Implemented refresh handling and tested reconnects.',
  },
  {
    id: 'timelog-growth-001',
    taskId: 'task-growth-001',
    userId: 'user-admin',
    hours: 3,
    loggedAt: daysAgo(2),
    note: 'Drafted launch brief and initial channel plan.',
  },
];

const attachments = [
  {
    id: 'attachment-acme-001',
    taskId: 'task-acme-003',
    spaceId: 'space-acme',
    fileName: 'retry-plan.md',
    mimeType: 'text/markdown',
    currentVersionId: 'file-version-acme-001',
    uploadedById: 'user-engineer',
  },
  {
    id: 'attachment-growth-001',
    taskId: 'task-growth-003',
    spaceId: 'space-growth',
    fileName: 'client-feedback.pdf',
    mimeType: 'application/pdf',
    currentVersionId: 'file-version-growth-001',
    uploadedById: 'user-owner',
  },
];

const fileVersions = [
  {
    id: 'file-version-acme-001',
    attachmentId: 'attachment-acme-001',
    storageKey: 'seed/acme/retry-plan-v1.md',
    versionNum: 1,
    fileSize: BigInt(4096),
    checksum: 'acme-4096',
    provider: AttachmentProvider.LOCAL,
    embeddingStatus: EmbeddingStatus.COMPLETED,
    uploadedById: 'user-engineer',
    uploadedAt: daysAgo(1),
  },
  {
    id: 'file-version-growth-001',
    attachmentId: 'attachment-growth-001',
    storageKey: 'seed/growth/client-feedback-v1.pdf',
    versionNum: 1,
    fileSize: BigInt(8192),
    checksum: 'growth-8192',
    provider: AttachmentProvider.LOCAL,
    embeddingStatus: EmbeddingStatus.PENDING,
    uploadedById: 'user-owner',
    uploadedAt: daysAgo(1),
  },
];

const approvals = [
  {
    id: 'approval-acme-001',
    taskId: 'task-acme-003',
    requestedById: 'user-owner',
    reviewerId: 'user-qa',
    status: ApprovalStatus.APPROVED,
    comment: 'Code looks good after the retry fix.',
    requestedAt: daysAgo(1),
    resolvedAt: daysAgo(1),
  },
  {
    id: 'approval-growth-001',
    taskId: 'task-growth-003',
    requestedById: 'user-owner',
    reviewerId: 'user-admin',
    status: ApprovalStatus.PENDING,
    comment: 'Waiting on final sign-off.',
    requestedAt: now,
    resolvedAt: null,
  },
];

const notifications = [
  {
    id: 'notification-acme-001',
    userId: 'user-qa',
    spaceId: 'space-acme',
    type: 'TASK_ASSIGNED',
    priority: NotificationPriority.HIGH,
    channel: NotificationChannelType.IN_APP,
    title: 'ACM-003 needs review',
    body: 'Review the webhook retry logic before release.',
    entityType: 'Task',
    entityId: 'task-acme-003',
    status: NotificationStatus.DELIVERED,
    deliveredAt: daysAgo(1),
    readAt: null,
    metadata: { taskId: 'task-acme-003' },
  },
  {
    id: 'notification-acme-002',
    userId: 'user-owner',
    spaceId: 'space-acme',
    type: 'APPROVAL_REQUESTED',
    priority: NotificationPriority.NORMAL,
    channel: NotificationChannelType.IN_APP,
    title: 'Approval requested',
    body: 'A review decision is waiting on the webhook task.',
    entityType: 'Approval',
    entityId: 'approval-acme-001',
    status: NotificationStatus.READ,
    deliveredAt: daysAgo(1),
    readAt: daysAgo(1),
    metadata: { approvalId: 'approval-acme-001' },
  },
  {
    id: 'notification-growth-001',
    userId: 'user-admin',
    spaceId: 'space-growth',
    type: 'TASK_DUE',
    priority: NotificationPriority.NORMAL,
    channel: NotificationChannelType.EMAIL,
    title: 'GST-003 is due soon',
    body: 'Client review feedback round is due soon.',
    entityType: 'Task',
    entityId: 'task-growth-003',
    status: NotificationStatus.DELIVERED,
    deliveredAt: daysAgo(1),
    readAt: null,
    metadata: { taskId: 'task-growth-003' },
  },
  {
    id: 'notification-growth-002',
    userId: 'user-owner',
    spaceId: 'space-growth',
    type: 'TASK_UPDATED',
    priority: NotificationPriority.LOW,
    channel: NotificationChannelType.IN_APP,
    title: 'Campaign brief updated',
    body: 'The launch brief has moved into production.',
    entityType: 'Task',
    entityId: 'task-growth-001',
    status: NotificationStatus.READ,
    deliveredAt: daysAgo(2),
    readAt: daysAgo(2),
    metadata: { taskId: 'task-growth-001' },
  },
];

const auditLogs = [
  {
    id: 'audit-acme-001',
    userId: 'user-owner',
    action: 'TASK_CREATED',
    entityType: 'task',
    entityId: 'task-acme-001',
    diff: { title: 'Ship login refresh flow' },
    ipAddress: '127.0.0.1',
    timestamp: daysAgo(2),
  },
  {
    id: 'audit-acme-002',
    userId: 'user-engineer',
    action: 'TASK_UPDATED',
    entityType: 'task',
    entityId: 'task-acme-003',
    diff: { status: { from: 'TODO', to: 'IN_REVIEW' } },
    ipAddress: '127.0.0.1',
    timestamp: daysAgo(1),
  },
  {
    id: 'audit-acme-003',
    userId: 'user-qa',
    action: 'COMMENT_CREATED',
    entityType: 'comment',
    entityId: 'comment-acme-002',
    diff: {
      content: 'I can reproduce this when the socket reconnects quickly.',
    },
    ipAddress: '127.0.0.1',
    timestamp: daysAgo(1),
  },
  {
    id: 'audit-growth-001',
    userId: 'user-admin',
    action: 'TASK_CREATED',
    entityType: 'task',
    entityId: 'task-growth-001',
    diff: { title: 'Draft Q3 campaign brief' },
    ipAddress: '127.0.0.1',
    timestamp: daysAgo(3),
  },
  {
    id: 'audit-growth-002',
    userId: 'user-owner',
    action: 'APPROVAL_REQUESTED',
    entityType: 'approval',
    entityId: 'approval-growth-001',
    diff: { status: 'PENDING' },
    ipAddress: '127.0.0.1',
    timestamp: now,
  },
  {
    id: 'audit-growth-003',
    userId: 'user-viewer',
    action: 'TASK_VIEWED',
    entityType: 'task',
    entityId: 'task-growth-102',
    diff: { title: 'Schedule ad placements' },
    ipAddress: '127.0.0.1',
    timestamp: daysAgo(1),
  },
];

const notificationEvents = [
  {
    id: 'notification-event-acme-001',
    notificationId: 'notification-acme-001',
    userId: 'user-qa',
    spaceId: 'space-acme',
    channel: NotificationChannelType.IN_APP,
    eventType: 'delivered',
    stage: NotificationFunnelStage.DELIVERED,
    metadata: { taskId: 'task-acme-003' },
  },
  {
    id: 'notification-event-growth-001',
    notificationId: 'notification-growth-001',
    userId: 'user-admin',
    spaceId: 'space-growth',
    channel: NotificationChannelType.EMAIL,
    eventType: 'delivered',
    stage: NotificationFunnelStage.DELIVERED,
    metadata: { taskId: 'task-growth-003' },
  },
];

const notificationPreferences = [
  {
    id: 'notification-pref-owner',
    userId: 'user-owner',
    preferences: { inApp: true, email: true, taskAssigned: true },
    quietHours: { start: '22:00', end: '07:00' },
  },
];

const workflowDefinitions = [
  {
    id: 'workflow-def-acme',
    spaceId: 'space-acme',
    name: 'Code Review & QA Approval',
    triggerType: 'MANUAL',
    isActive: true,
    createdBy: 'user-owner',
  },
  {
    id: 'workflow-def-growth',
    spaceId: 'space-growth',
    name: 'Campaign Review Approval',
    triggerType: 'MANUAL',
    isActive: true,
    createdBy: 'user-admin',
  },
];

const workflowSteps = [
  {
    id: 'workflow-step-acme-1',
    definitionId: 'workflow-def-acme',
    order: 0,
    name: 'Peer Review',
    approverType: 'ROLE',
    approverIds: [],
    approverRole: 'SENIOR_ENGINEER',
    isParallel: true,
    requiresAll: false,
    timeoutHours: 24,
    escalationPolicy: { type: 'AUTO_APPROVE' },
  },
  {
    id: 'workflow-step-acme-2',
    definitionId: 'workflow-def-acme',
    order: 1,
    name: 'QA Verification',
    approverType: 'ROLE',
    approverIds: [],
    approverRole: 'QA_LEAD',
    isParallel: false,
    requiresAll: true,
    timeoutHours: 48,
    escalationPolicy: {
      type: 'ESCALATE_TO_ROLE',
      targetRoleId: 'role-qa-lead',
    },
  },
  {
    id: 'workflow-step-growth-1',
    definitionId: 'workflow-def-growth',
    order: 0,
    name: 'Creative Director Review',
    approverType: 'ROLE',
    approverIds: [],
    approverRole: 'CREATIVE_DIRECTOR',
    isParallel: false,
    requiresAll: true,
    timeoutHours: 12,
    escalationPolicy: {
      type: 'ESCALATE_TO_ROLE',
      targetRoleId: 'role-creative-director',
    },
  },
  {
    id: 'workflow-step-growth-2',
    definitionId: 'workflow-def-growth',
    order: 1,
    name: 'Finance Sign-off',
    approverType: 'ROLE',
    approverIds: [],
    approverRole: 'FINANCE_HEAD',
    isParallel: false,
    requiresAll: true,
    timeoutHours: 24,
    escalationPolicy: {
      type: 'ESCALATE_TO_ROLE',
      targetRoleId: 'role-finance-head',
    },
  },
];

const workflowInstances = [
  {
    id: 'workflow-instance-acme',
    definitionId: 'workflow-def-acme',
    spaceId: 'space-acme',
    entityType: 'TASK',
    entityId: 'task-acme-003',
    requesterId: 'user-owner',
    currentStep: 1,
    status: 'APPROVED',
    context: { taskId: 'task-acme-003' },
    startedAt: daysAgo(1),
    durationMinutes: 240,
    reminderSentAt: null,
    deletedAt: null,
    deletedById: null,
    restoreToken: null,
    resolvedAt: daysAgo(1),
  },
  {
    id: 'workflow-instance-growth',
    definitionId: 'workflow-def-growth',
    spaceId: 'space-growth',
    entityType: 'TASK',
    entityId: 'task-growth-003',
    requesterId: 'user-admin',
    currentStep: 0,
    status: 'PENDING',
    context: { taskId: 'task-growth-003' },
    startedAt: now,
    durationMinutes: null,
    reminderSentAt: null,
    deletedAt: null,
    deletedById: null,
    restoreToken: null,
    resolvedAt: null,
  },
];

const workflowActions = [
  {
    id: 'workflow-action-acme-1',
    instanceId: 'workflow-instance-acme',
    stepOrder: 0,
    actorId: 'user-engineer',
    decision: 'APPROVED',
    note: 'Looks good for release.',
    createdAt: daysAgo(1),
  },
  {
    id: 'workflow-action-growth-1',
    instanceId: 'workflow-instance-growth',
    stepOrder: 0,
    actorId: 'user-owner',
    decision: 'DELEGATED',
    note: 'Passing to finance after creative review.',
    createdAt: now,
  },
];

const decisionRecords = [
  {
    id: 'decision-record-acme',
    spaceId: 'space-acme',
    workflowInstanceId: 'workflow-instance-acme',
    entityType: 'TASK',
    entityId: 'task-acme-003',
    title: 'ACM-003 review decision',
    outcome: 'APPROVED',
    decidedById: 'user-engineer',
    summary: 'Approved after QA review and verification.',
    confidence: 0.98,
    validUntil: daysFromNow(30),
    metadata: { approved: true },
  },
];

const slaMetrics = [
  {
    id: 'sla-metric-acme',
    spaceId: 'space-acme',
    workflowInstanceId: 'workflow-instance-acme',
    stepOrder: 0,
    targetHours: 24,
    actualHours: 4,
    isViolated: false,
  },
  {
    id: 'sla-metric-growth',
    spaceId: 'space-growth',
    workflowInstanceId: 'workflow-instance-growth',
    stepOrder: 0,
    targetHours: 12,
    actualHours: 0.5,
    isViolated: false,
  },
];

const userDelegations = [
  {
    id: 'delegation-acme',
    userId: 'user-owner',
    delegateId: 'user-admin',
    spaceId: 'space-acme',
    startDate: daysAgo(7),
    endDate: daysFromNow(7),
    isActive: true,
  },
];

const usageRecords = [
  {
    id: 'usage-acme-ai',
    spaceId: 'space-acme',
    metric: 'AI_REQUESTS',
    value: 52,
    recordedAt: daysAgo(2),
  },
  {
    id: 'usage-acme-storage',
    spaceId: 'space-acme',
    metric: 'STORAGE_MB',
    value: 1840,
    recordedAt: daysAgo(1),
  },
  {
    id: 'usage-acme-tokens',
    spaceId: 'space-acme',
    metric: 'AI_TOKENS',
    value: 284000,
    recordedAt: daysAgo(1),
  },
  {
    id: 'usage-acme-members',
    spaceId: 'space-acme',
    metric: 'MEMBERS',
    value: 5,
    recordedAt: daysAgo(1),
  },
  {
    id: 'usage-growth-ai',
    spaceId: 'space-growth',
    metric: 'AI_REQUESTS',
    value: 18,
    recordedAt: daysAgo(2),
  },
  {
    id: 'usage-growth-storage',
    spaceId: 'space-growth',
    metric: 'STORAGE_MB',
    value: 960,
    recordedAt: daysAgo(1),
  },
  {
    id: 'usage-growth-tokens',
    spaceId: 'space-growth',
    metric: 'AI_TOKENS',
    value: 91000,
    recordedAt: daysAgo(1),
  },
  {
    id: 'usage-growth-members',
    spaceId: 'space-growth',
    metric: 'MEMBERS',
    value: 7,
    recordedAt: daysAgo(1),
  },
];

const paymentTransactions = [
  {
    id: 'payment-acme-enterprise-success',
    spaceId: 'space-acme',
    userId: 'user-finance',
    provider: 'paymob',
    providerRef: 'PMB-ACME-2026-0001',
    amountCents: 19900,
    currency: 'USD',
    tier: SubscriptionTier.ENTERPRISE,
    status: PaymentStatus.SUCCESS,
    mode: 'mock',
    metadata: { seats: 120, billingCycle: 'monthly', plan: 'ENTERPRISE' },
    createdAt: daysAgo(28),
  },
  {
    id: 'payment-growth-pro-success',
    spaceId: 'space-growth',
    userId: 'user-program',
    provider: 'paymob',
    providerRef: 'PMB-GST-2026-0007',
    amountCents: 2900,
    currency: 'USD',
    tier: SubscriptionTier.PRO,
    status: PaymentStatus.SUCCESS,
    mode: 'mock',
    metadata: { seats: 25, billingCycle: 'monthly', plan: 'PRO' },
    createdAt: daysAgo(20),
  },
  {
    id: 'payment-growth-pro-pending',
    spaceId: 'space-growth',
    userId: 'user-finance',
    provider: 'paymob',
    providerRef: 'PMB-GST-2026-0011',
    amountCents: 2900,
    currency: 'USD',
    tier: SubscriptionTier.PRO,
    status: PaymentStatus.PENDING,
    mode: 'mock',
    metadata: { retryAfter: 'bank_otp' },
    createdAt: hoursAgo(8),
  },
];

const invoices = [
  {
    id: 'invoice-acme-2026-0001',
    spaceId: 'space-acme',
    transactionId: 'payment-acme-enterprise-success',
    number: 'INV-ACME-2026-0001',
    amountCents: 19900,
    currency: 'USD',
    tier: SubscriptionTier.ENTERPRISE,
    status: PaymentStatus.SUCCESS,
    issuedAt: daysAgo(28),
  },
  {
    id: 'invoice-growth-2026-0007',
    spaceId: 'space-growth',
    transactionId: 'payment-growth-pro-success',
    number: 'INV-GST-2026-0007',
    amountCents: 2900,
    currency: 'USD',
    tier: SubscriptionTier.PRO,
    status: PaymentStatus.SUCCESS,
    issuedAt: daysAgo(20),
  },
  {
    id: 'invoice-growth-2026-0011',
    spaceId: 'space-growth',
    transactionId: 'payment-growth-pro-pending',
    number: 'INV-GST-2026-0011',
    amountCents: 2900,
    currency: 'USD',
    tier: SubscriptionTier.PRO,
    status: PaymentStatus.PENDING,
    issuedAt: hoursAgo(8),
  },
];

const userPreferences = [
  {
    id: 'pref-owner',
    userId: 'user-owner',
    language: 'en',
    timezone: 'Africa/Cairo',
    theme: 'system',
    dateFormat: 'DD/MM/YYYY',
    weekStart: 'SUN',
    calendarType: 'GREGORIAN',
    holidayCountry: 'EG',
    sessionTimeout: '60',
    persistentLogin: true,
  },
  {
    id: 'pref-admin',
    userId: 'user-admin',
    language: 'en',
    timezone: 'Africa/Cairo',
    theme: 'dark',
    dateFormat: 'DD/MM/YYYY',
    weekStart: 'SUN',
    calendarType: 'GREGORIAN',
    holidayCountry: 'EG',
    sessionTimeout: '30',
    persistentLogin: true,
  },
  {
    id: 'pref-engineer',
    userId: 'user-engineer',
    language: 'en',
    timezone: 'Africa/Cairo',
    theme: 'light',
    dateFormat: 'YYYY-MM-DD',
    weekStart: 'MON',
    calendarType: 'GREGORIAN',
    holidayCountry: 'EG',
    sessionTimeout: 'never',
    persistentLogin: true,
  },
  {
    id: 'pref-finance',
    userId: 'user-finance',
    language: 'en',
    timezone: 'Africa/Cairo',
    theme: 'system',
    dateFormat: 'DD/MM/YYYY',
    weekStart: 'SUN',
    calendarType: 'GREGORIAN',
    holidayCountry: 'EG',
    sessionTimeout: '15',
    persistentLogin: false,
  },
];

const userSessions = [
  {
    id: 'session-owner-web',
    userId: 'user-owner',
    refreshToken: 'seed-refresh-owner-web',
    ip: '10.10.1.12',
    userAgent: 'Chrome on Windows',
    expiresAt: daysFromNow(30),
    createdAt: hoursAgo(3),
  },
  {
    id: 'session-admin-mobile',
    userId: 'user-admin',
    refreshToken: 'seed-refresh-admin-mobile',
    ip: '10.10.1.34',
    userAgent: 'Safari on iOS',
    expiresAt: daysFromNow(14),
    createdAt: daysAgo(1),
  },
  {
    id: 'session-engineer-web',
    userId: 'user-engineer',
    refreshToken: 'seed-refresh-engineer-web',
    ip: '10.10.2.18',
    userAgent: 'Firefox on Linux',
    expiresAt: daysFromNow(7),
    createdAt: hoursAgo(6),
  },
];

const deviceSessions = [
  {
    id: 'device-owner-web',
    userId: 'user-owner',
    deviceType: 'web',
    pushToken: 'push-owner-web',
    lastSeen: hoursAgo(1),
    revokedAt: null,
  },
  {
    id: 'device-admin-ios',
    userId: 'user-admin',
    deviceType: 'ios',
    pushToken: 'push-admin-ios',
    lastSeen: hoursAgo(5),
    revokedAt: null,
  },
  {
    id: 'device-ops-android-revoked',
    userId: 'user-ops',
    deviceType: 'android',
    pushToken: 'push-ops-android-old',
    lastSeen: daysAgo(10),
    revokedAt: daysAgo(7),
  },
];

const userLogs = [
  {
    id: 'user-log-owner-login',
    userId: 'user-owner',
    action: 'login',
    ipAddress: '10.10.1.12',
    userAgent: 'Chrome on Windows',
    metadata: { method: 'password' },
    createdAt: hoursAgo(3),
  },
  {
    id: 'user-log-finance-2fa',
    userId: 'user-finance',
    action: '2fa.challenge',
    ipAddress: '10.10.3.22',
    userAgent: 'Edge on Windows',
    metadata: { purpose: 'LOGIN' },
    createdAt: hoursAgo(2),
  },
  {
    id: 'user-log-viewer-failed',
    userId: 'user-viewer',
    action: 'login_failed',
    ipAddress: '203.0.113.20',
    userAgent: 'Unknown',
    metadata: { reason: 'bad_password' },
    createdAt: daysAgo(1),
  },
];

const twoFactorCodes = [
  {
    id: 'two-factor-finance-login',
    userId: 'user-finance',
    codeHash: '$2b$10$seededTwoFactorHashForDemoOnly',
    purpose: 'LOGIN',
    expiresAt: daysFromNow(1),
    attempts: 0,
    createdAt: now,
  },
];

const emailVerifications = [
  {
    id: 'email-verification-ops',
    userId: 'user-ops',
    token: 'seed-email-verification-ops',
    expiresAt: daysFromNow(3),
    used: false,
    createdAt: now,
  },
];

const passwordResets = [
  {
    id: 'password-reset-viewer',
    userId: 'user-viewer',
    token: 'seed-password-reset-viewer',
    expiresAt: daysFromNow(1),
    attempts: 0,
    used: false,
    createdAt: hoursAgo(2),
  },
];

const integrations = [
  {
    id: 'integration-owner-google-drive',
    userId: 'user-owner',
    provider: 'google_drive',
    accessToken: 'encrypted-demo-access-token-owner',
    refreshToken: 'encrypted-demo-refresh-token-owner',
    expiresAt: daysFromNow(45),
    createdAt: daysAgo(14),
  },
  {
    id: 'integration-admin-google-drive',
    userId: 'user-admin',
    provider: 'google_drive',
    accessToken: 'encrypted-demo-access-token-admin',
    refreshToken: 'encrypted-demo-refresh-token-admin',
    expiresAt: daysFromNow(40),
    createdAt: daysAgo(10),
  },
];

const driveAttachments = [
  {
    id: 'drive-attachment-acme-001',
    taskId: 'task-acme-003',
    driveFileId: 'drive-file-acme-retry-plan',
    driveLink: 'https://drive.google.com/file/d/drive-file-acme-retry-plan',
    fileName: 'Webhook retry plan',
    mimeType: 'application/vnd.google-apps.document',
    size: BigInt(24576),
    version: 2,
    watchExpiry: daysFromNow(6),
    channelId: 'drive-channel-acme-001',
    createdAt: daysAgo(1),
  },
  {
    id: 'drive-attachment-growth-001',
    taskId: 'task-growth-003',
    driveFileId: 'drive-file-growth-client-feedback',
    driveLink:
      'https://drive.google.com/file/d/drive-file-growth-client-feedback',
    fileName: 'Client feedback round notes',
    mimeType: 'application/pdf',
    size: BigInt(98304),
    version: 1,
    watchExpiry: daysFromNow(5),
    channelId: 'drive-channel-growth-001',
    createdAt: daysAgo(1),
  },
];

const featureFlags = [
  {
    id: 'feature-ai-risk-panel',
    key: 'ai.risk.panel',
    description: 'Enable AI risk panel in workspace dashboards',
    isEnabled: true,
    enabledFor: ['space-acme', 'space-growth'],
    rolloutPercent: 100,
  },
  {
    id: 'feature-calendar-timeline',
    key: 'calendar.unified.timeline',
    description: 'Enable unified calendar and task timeline',
    isEnabled: true,
    enabledFor: ['user-owner', 'user-admin'],
    rolloutPercent: 50,
  },
  {
    id: 'feature-payments-live-mode',
    key: 'payments.live_mode',
    description: 'Allow live payment gateway mode for selected finance users',
    isEnabled: false,
    enabledFor: ['user-finance'],
    rolloutPercent: 0,
  },
];

const aiRequests = [
  {
    id: 'ai-request-acme-risk',
    traceId: 'trace-acme-risk-001',
    userId: 'user-owner',
    spaceId: 'space-acme',
    intent: 'risk',
    rawInput: 'What is putting the Acme release at risk this week?',
    rewrittenQuery:
      'Summarize overdue, blocked, and high priority tasks in Acme Platform.',
    finalResponse:
      'The highest risk is the calendar sync race because it is blocked and urgent. The webhook retry review is close to completion and should be approved today.',
    modelUsed: 'llama-3.3-70b-versatile',
    tokensIn: 612,
    tokensOut: 168,
    latencyMs: 2100,
    ttftMs: 340,
    qualityScore: 0.93,
    userFeedback: 1,
    feedbackNote: 'Accurate and useful.',
    status: 'completed',
    createdAt: hoursAgo(5),
  },
  {
    id: 'ai-request-growth-report',
    traceId: 'trace-growth-report-001',
    userId: 'user-program',
    spaceId: 'space-growth',
    intent: 'report',
    rawInput: 'Create a launch readiness summary for the regional campaign.',
    rewrittenQuery:
      'Generate campaign launch status from Growth Studio tasks and approvals.',
    finalResponse:
      'The campaign is mostly on track. Creative review is pending, ad placement is queued, and reporting dashboard work is complete.',
    modelUsed: 'llama-3.3-70b-versatile',
    tokensIn: 488,
    tokensOut: 132,
    latencyMs: 1850,
    ttftMs: 290,
    qualityScore: 0.9,
    status: 'completed',
    createdAt: daysAgo(1),
  },
  {
    id: 'ai-request-acme-action',
    traceId: 'trace-acme-action-001',
    userId: 'user-engineer',
    spaceId: 'space-acme',
    intent: 'action',
    rawInput: 'Assign the calendar sync race to Sara and escalate it.',
    rewrittenQuery:
      'Propose assigning task ACM-103 to Sara Nabil and escalating priority handling.',
    finalResponse:
      'I prepared an approval-required action to assign Sara Nabil and escalate the blocked calendar issue.',
    modelUsed: 'llama-3.3-70b-versatile',
    tokensIn: 270,
    tokensOut: 74,
    latencyMs: 1220,
    ttftMs: 240,
    qualityScore: 0.88,
    status: 'completed',
    createdAt: hoursAgo(6),
  },
  {
    id: 'ai-request-growth-failed',
    traceId: 'trace-growth-failed-001',
    userId: 'user-creative',
    spaceId: 'space-growth',
    intent: 'chat',
    rawInput: 'Summarize latest brand sentiment from live channels.',
    finalResponse: null,
    status: 'failed',
    errorMessage: 'External sentiment source unavailable in demo mode.',
    createdAt: hoursAgo(10),
  },
];

const aiProposedActions = [
  {
    id: 'ai-action-acme-assign-calendar',
    traceId: 'trace-acme-action-001',
    spaceId: 'space-acme',
    commandType: 'AssignTask',
    payload: {
      taskId: 'task-acme-103',
      userId: 'user-qa',
      reason: 'QA lead owns release validation',
    },
    reason:
      'Calendar sync race blocks release validation and should be owned by QA.',
    status: ApprovalStatus.PENDING,
    createdAt: hoursAgo(6),
  },
  {
    id: 'ai-action-acme-escalate-calendar',
    traceId: 'trace-acme-action-001',
    spaceId: 'space-acme',
    commandType: 'EscalateTask',
    payload: { taskId: 'task-acme-103', escalation: 'release_risk' },
    reason: 'The task is urgent, blocked, and close to the release window.',
    status: ApprovalStatus.APPROVED,
    reviewedById: 'user-owner',
    reviewedAt: hoursAgo(4),
    executedAt: hoursAgo(3),
    executedBy: 'user-admin',
    executionStatus: 'SUCCESS',
    createdAt: hoursAgo(6),
  },
];

const aiConversationTurns = [
  {
    id: 'ai-turn-acme-user-1',
    userId: 'user-owner',
    spaceId: 'space-acme',
    role: 'user',
    content: 'What is putting the Acme release at risk this week?',
    traceId: 'trace-acme-risk-001',
    createdAt: hoursAgo(5),
  },
  {
    id: 'ai-turn-acme-assistant-1',
    userId: 'user-owner',
    spaceId: 'space-acme',
    role: 'assistant',
    content:
      'The highest risk is the blocked calendar sync race, followed by pending webhook retry approval.',
    traceId: 'trace-acme-risk-001',
    createdAt: hoursAgo(5),
  },
  {
    id: 'ai-turn-growth-user-1',
    userId: 'user-program',
    spaceId: 'space-growth',
    role: 'user',
    content: 'Create a launch readiness summary for the regional campaign.',
    traceId: 'trace-growth-report-001',
    createdAt: daysAgo(1),
  },
];

const aiChatSessions = [
  {
    id: 'ai-chat-owner-release-risk',
    userId: 'user-owner',
    title: 'Acme release risk review',
    context: { spaceId: 'space-acme', boardId: 'board-acme-sprint' },
    messages: [
      {
        role: 'user',
        content: 'What is putting the Acme release at risk this week?',
      },
      {
        role: 'assistant',
        content: 'The blocked calendar sync task is the highest release risk.',
      },
    ],
    createdAt: hoursAgo(5),
    updatedAt: hoursAgo(5),
  },
  {
    id: 'ai-chat-program-launch',
    userId: 'user-program',
    title: 'Growth launch readiness',
    context: { spaceId: 'space-growth', boardId: 'board-growth-campaigns' },
    messages: [
      { role: 'user', content: 'Create a launch readiness summary.' },
      {
        role: 'assistant',
        content:
          'Creative review and ad placement are the main remaining items.',
      },
    ],
    createdAt: daysAgo(1),
    updatedAt: daysAgo(1),
  },
];

const aiEvalResults = [
  {
    id: 'ai-eval-risk-f1',
    traceId: 'trace-acme-risk-001',
    evalType: 'manual',
    feature: 'risk_detection',
    metricName: 'rubric_score',
    metricValue: 0.92,
    details: {
      checkedBy: 'user-owner',
      notes: 'Correctly identified release blocker',
    },
    promptVersion: 'risk-v2',
    modelUsed: 'llama-3.3-70b-versatile',
    createdAt: hoursAgo(4),
  },
  {
    id: 'ai-eval-report-faithfulness',
    traceId: 'trace-growth-report-001',
    evalType: 'shadow',
    feature: 'report',
    metricName: 'faithfulness',
    metricValue: 0.89,
    details: { sample: 'launch-readiness' },
    promptVersion: 'report-v3',
    modelUsed: 'llama-3.3-70b-versatile',
    createdAt: hoursAgo(20),
  },
];

const aiMemoryProfiles = [
  {
    id: 'ai-memory-owner',
    userId: 'user-owner',
    language: 'en',
    preferredReportStyle: 'executive_summary',
    timezone: 'Africa/Cairo',
    favoriteBoardIds: ['board-acme-sprint', 'board-acme-bugs'],
    preferences: { includeRisks: true, includeOwners: true },
    importanceScore: 1.4,
    lastAccessed: hoursAgo(2),
    accessCount: 18,
  },
  {
    id: 'ai-memory-program',
    userId: 'user-program',
    language: 'en',
    preferredReportStyle: 'bullet',
    timezone: 'Africa/Cairo',
    favoriteBoardIds: ['board-growth-campaigns'],
    preferences: { includeCreativeStatus: true },
    importanceScore: 1.1,
    lastAccessed: daysAgo(1),
    accessCount: 7,
  },
];

const outboxEvents = [
  {
    id: 'outbox-task-assigned-acme',
    aggregateType: 'Task',
    aggregateId: 'task-acme-003',
    eventType: 'task.assigned',
    payload: { taskId: 'task-acme-003', assigneeId: 'user-engineer' },
    status: OutboxStatus.COMPLETED,
    processedAt: daysAgo(1),
    createdAt: daysAgo(1),
  },
  {
    id: 'outbox-approval-growth-pending',
    aggregateType: 'WorkflowInstance',
    aggregateId: 'workflow-instance-growth',
    eventType: 'approval.requested',
    payload: {
      workflowInstanceId: 'workflow-instance-growth',
      step: 'Creative Director Review',
    },
    status: OutboxStatus.PENDING,
    processedAt: null,
    createdAt: hoursAgo(2),
  },
];

const taskJournals = [
  {
    id: 'journal-acme-003-review',
    taskId: 'task-acme-003',
    userId: 'user-engineer',
    changes: { field: 'status', from: 'IN_PROGRESS', to: 'IN_REVIEW' },
    note: 'Retry behavior covered by unit and integration checks.',
    createdAt: daysAgo(1),
  },
  {
    id: 'journal-acme-103-blocked',
    taskId: 'task-acme-103',
    userId: 'user-qa',
    changes: { field: 'status', from: 'TODO', to: 'BLOCKED' },
    note: 'Waiting for Google watch renewal confirmation.',
    createdAt: hoursAgo(18),
  },
  {
    id: 'journal-growth-003-review',
    taskId: 'task-growth-003',
    userId: 'user-creative',
    changes: { field: 'status', from: 'IN_PROGRESS', to: 'IN_REVIEW' },
    note: 'Creative direction is ready for finance sign-off.',
    createdAt: hoursAgo(9),
  },
];

const activities = [
  {
    id: 'activity-acme-task-created',
    userId: 'user-owner',
    taskId: 'task-acme-001',
    type: 'task.created',
    data: { identifier: 'ACM-001' },
    createdAt: daysAgo(4),
  },
  {
    id: 'activity-acme-approval',
    userId: 'user-engineer',
    taskId: 'task-acme-003',
    type: 'workflow.action.approved',
    data: { workflowInstanceId: 'workflow-instance-acme' },
    createdAt: daysAgo(1),
  },
  {
    id: 'activity-growth-campaign-updated',
    userId: 'user-program',
    taskId: 'task-growth-101',
    type: 'task.updated',
    data: { field: 'percentDone', value: 40 },
    createdAt: hoursAgo(12),
  },
];

const approvalDelegates = [
  {
    id: 'approval-delegate-growth-finance',
    spaceId: 'space-growth',
    fromUserId: 'user-finance',
    toUserId: 'user-program',
    startsAt: daysAgo(2),
    endsAt: daysFromNow(5),
    isActive: true,
    createdAt: daysAgo(2),
  },
];

const whatsAppAccounts = [
  {
    id: 'whatsapp-account-acme',
    spaceId: 'space-acme',
    phoneNumberId: 'wa-phone-acme-001',
    wabaId: 'waba-acme-001',
    accessToken: 'encrypted-wa-token-acme',
    displayName: 'Acme Platform Alerts',
    isActive: true,
    webhookSecret: 'wa-secret-acme',
  },
  {
    id: 'whatsapp-account-growth',
    spaceId: 'space-growth',
    phoneNumberId: 'wa-phone-growth-001',
    wabaId: 'waba-growth-001',
    accessToken: 'encrypted-wa-token-growth',
    displayName: 'Growth Studio Alerts',
    isActive: true,
    webhookSecret: 'wa-secret-growth',
  },
];

const whatsAppContacts = [
  {
    id: 'whatsapp-contact-owner-acme',
    userId: 'user-owner',
    spaceId: 'space-acme',
    phoneNumber: '+201000000001',
    waId: '201000000001',
    isVerified: true,
    optedIn: true,
  },
  {
    id: 'whatsapp-contact-qa-acme',
    userId: 'user-qa',
    spaceId: 'space-acme',
    phoneNumber: '+201000000002',
    waId: '201000000002',
    isVerified: true,
    optedIn: true,
  },
  {
    id: 'whatsapp-contact-program-growth',
    userId: 'user-program',
    spaceId: 'space-growth',
    phoneNumber: '+201000000003',
    waId: '201000000003',
    isVerified: true,
    optedIn: true,
  },
];

const whatsAppMessages = [
  {
    id: 'whatsapp-message-acme-001',
    spaceId: 'space-acme',
    direction: 'OUTBOUND',
    waMessageId: 'wamid.acme.001',
    fromPhone: '+201000000010',
    toPhone: '+201000000002',
    templateName: 'task_due_reminder',
    content: 'ACM-103 is blocked and needs release validation.',
    status: 'DELIVERED',
    metadata: { taskId: 'task-acme-103' },
    createdAt: hoursAgo(12),
  },
  {
    id: 'whatsapp-message-growth-001',
    spaceId: 'space-growth',
    direction: 'INBOUND',
    waMessageId: 'wamid.growth.001',
    fromPhone: '+201000000003',
    toPhone: '+201000000011',
    templateName: null,
    content: 'Please show campaign launch blockers.',
    status: 'READ',
    metadata: { intent: 'dashboard_query' },
    createdAt: hoursAgo(6),
  },
];

const whatsAppOtpCodes = [
  {
    id: 'whatsapp-otp-finance',
    userId: 'user-finance',
    spaceId: 'space-growth',
    phoneNumber: '+201000000004',
    codeHash: '$2b$10$seededWhatsAppOtpHashForDemo',
    attempts: 1,
    expiresAt: daysFromNow(1),
    createdAt: now,
  },
];

const telegramAccounts = [
  {
    id: 'telegram-account-acme',
    spaceId: 'space-acme',
    botToken: 'encrypted-telegram-token-acme',
    botUsername: 'acme_platform_bot',
    isActive: true,
    webhookPathId: 'tg-acme-webhook',
  },
  {
    id: 'telegram-account-growth',
    spaceId: 'space-growth',
    botToken: 'encrypted-telegram-token-growth',
    botUsername: 'growth_studio_bot',
    isActive: true,
    webhookPathId: 'tg-growth-webhook',
  },
];

const telegramContacts = [
  {
    id: 'telegram-contact-owner-acme',
    userId: 'user-owner',
    spaceId: 'space-acme',
    chatId: '700100001',
    username: 'aisha_mansour',
    isVerified: true,
    optedIn: true,
  },
  {
    id: 'telegram-contact-engineer-growth',
    userId: 'user-engineer',
    spaceId: 'space-growth',
    chatId: '700100002',
    username: 'mina_farouk',
    isVerified: true,
    optedIn: true,
  },
];

const telegramMessages = [
  {
    id: 'telegram-message-acme-001',
    spaceId: 'space-acme',
    direction: 'OUTBOUND',
    tgMessageId: 4101,
    chatId: '700100001',
    content: 'Daily release digest: 1 blocked, 2 in review, 2 due this week.',
    status: 'SENT',
    metadata: { digest: true },
    createdAt: hoursAgo(4),
  },
  {
    id: 'telegram-message-growth-001',
    spaceId: 'space-growth',
    direction: 'INBOUND',
    tgMessageId: 5101,
    chatId: '700100002',
    content: '/tasks high priority',
    status: 'SENT',
    metadata: { command: 'tasks' },
    createdAt: hoursAgo(3),
  },
];

const calendarEvents = [
  {
    id: 'calendar-event-acme-release-review',
    spaceId: 'space-acme',
    title: 'Acme release readiness review',
    description: 'Review blockers, approvals, and deployment timeline.',
    startDate: daysFromNow(1),
    endDate: daysFromNow(1),
    allDay: false,
    calendarType: CalendarType.GREGORIAN,
    source: CalendarEventSource.MONGEZ,
    visibility: CalendarEventVisibility.TEAM,
    color: '#2563EB',
    location: 'Google Meet',
    reminders: [{ minutes: 30, method: 'popup' }],
    metadata: { agenda: ['Risks', 'Approvals', 'Rollout'] },
    taskId: 'task-acme-003',
    isTaskGenerated: true,
    entityType: 'Task',
    entityId: 'task-acme-003',
    createdById: 'user-owner',
  },
  {
    id: 'calendar-event-growth-launch',
    spaceId: 'space-growth',
    title: 'Growth campaign launch window',
    description: 'Regional launch coordination and monitoring.',
    startDate: daysFromNow(4),
    endDate: daysFromNow(4),
    allDay: false,
    calendarType: CalendarType.GREGORIAN,
    source: CalendarEventSource.MEETING,
    visibility: CalendarEventVisibility.TEAM,
    color: '#DC2626',
    location: 'War room',
    reminders: [{ minutes: 60, method: 'email' }],
    metadata: { campaign: 'Q3 regional launch' },
    taskId: 'task-growth-004',
    isTaskGenerated: true,
    entityType: 'Task',
    entityId: 'task-growth-004',
    createdById: 'user-program',
  },
  {
    id: 'calendar-event-eg-holiday',
    spaceId: 'space-acme',
    title: 'Egypt Revolution Day',
    description: 'Public holiday in Egypt.',
    startDate: new Date('2026-07-23T00:00:00Z'),
    endDate: new Date('2026-07-23T23:59:59Z'),
    allDay: true,
    calendarType: CalendarType.GREGORIAN,
    source: CalendarEventSource.HOLIDAY,
    visibility: CalendarEventVisibility.PUBLIC,
    color: '#059669',
    location: 'Egypt',
    reminders: [],
    metadata: { country: 'EG' },
    createdById: 'user-admin',
  },
];

const calendarEventParticipants = [
  {
    id: 'calendar-participant-acme-owner',
    eventId: 'calendar-event-acme-release-review',
    userId: 'user-owner',
    email: 'aisha.mansour@mongez.dev',
    displayName: 'Aisha Mansour',
    status: 'ACCEPTED',
  },
  {
    id: 'calendar-participant-acme-engineer',
    eventId: 'calendar-event-acme-release-review',
    userId: 'user-engineer',
    email: 'mina.farouk@mongez.dev',
    displayName: 'Mina Farouk',
    status: 'ACCEPTED',
  },
  {
    id: 'calendar-participant-acme-qa',
    eventId: 'calendar-event-acme-release-review',
    userId: 'user-qa',
    email: 'sara.nabil@mongez.dev',
    displayName: 'Sara Nabil',
    status: 'TENTATIVE',
  },
  {
    id: 'calendar-participant-growth-program',
    eventId: 'calendar-event-growth-launch',
    userId: 'user-program',
    email: 'leila.hassan@mongez.dev',
    displayName: 'Leila Hassan',
    status: 'ACCEPTED',
  },
  {
    id: 'calendar-participant-growth-creative',
    eventId: 'calendar-event-growth-launch',
    userId: 'user-creative',
    email: 'noura.salem@mongez.dev',
    displayName: 'Noura Salem',
    status: 'ACCEPTED',
  },
];

const googleCalendarSyncs = [
  {
    id: 'google-sync-owner-acme',
    userId: 'user-owner',
    spaceId: 'space-acme',
    calendarId: 'primary',
    accessTokenEncrypted: 'encrypted-google-access-owner',
    refreshTokenEncrypted: 'encrypted-google-refresh-owner',
    tokenExpiresAt: daysFromNow(1),
    syncToken: 'sync-token-owner-acme',
    channelId: 'google-channel-owner-acme',
    resourceId: 'google-resource-owner-acme',
    channelExpiry: daysFromNow(6),
    lastSyncAt: hoursAgo(2),
    isActive: true,
  },
  {
    id: 'google-sync-program-growth',
    userId: 'user-program',
    spaceId: 'space-growth',
    calendarId: 'primary',
    accessTokenEncrypted: 'encrypted-google-access-program',
    refreshTokenEncrypted: 'encrypted-google-refresh-program',
    tokenExpiresAt: daysFromNow(1),
    syncToken: 'sync-token-program-growth',
    channelId: 'google-channel-program-growth',
    resourceId: 'google-resource-program-growth',
    channelExpiry: daysFromNow(6),
    lastSyncAt: hoursAgo(5),
    isActive: true,
  },
];

const holidayCaches = [
  {
    id: 'holiday-cache-eg-2026',
    country: 'EG',
    year: 2026,
    holidays: [
      { date: '2026-01-07', name: 'Coptic Christmas' },
      { date: '2026-07-23', name: 'Revolution Day' },
    ],
    fetchedAt: daysAgo(30),
  },
  {
    id: 'holiday-cache-ae-2026',
    country: 'AE',
    year: 2026,
    holidays: [
      { date: '2026-01-01', name: 'New Year' },
      { date: '2026-12-02', name: 'National Day' },
    ],
    fetchedAt: daysAgo(30),
  },
];

const meetings = [
  {
    id: 'meeting-acme-release',
    spaceId: 'space-acme',
    title: 'Release risk triage',
    description: 'Engineering and QA triage for release blockers.',
    audioUrl: 'seed/meetings/acme-release-risk.mp3',
    transcriptUrl: 'seed/meetings/acme-release-risk.txt',
    summary: {
      decisions: ['Keep release date', 'Escalate calendar sync'],
      blockers: ['Google watch renewal'],
    },
    createdById: 'user-owner',
    createdAt: daysAgo(1),
    updatedAt: daysAgo(1),
  },
  {
    id: 'meeting-growth-launch',
    spaceId: 'space-growth',
    title: 'Campaign launch standup',
    description: 'Daily launch readiness sync.',
    audioUrl: 'seed/meetings/growth-launch.mp3',
    transcriptUrl: 'seed/meetings/growth-launch.txt',
    summary: {
      decisions: [
        'Finance sign-off required',
        'Creative approved with minor copy edits',
      ],
    },
    createdById: 'user-program',
    createdAt: hoursAgo(18),
    updatedAt: hoursAgo(18),
  },
];

const proposedTasks = [
  {
    id: 'proposed-task-acme-calendar-runbook',
    meetingId: 'meeting-acme-release',
    spaceId: 'space-acme',
    title: 'Write calendar sync recovery runbook',
    description: 'Document recovery steps for missed Google watch renewals.',
    assigneeId: 'user-engineer',
    dueDate: daysFromNow(3),
    status: ApprovalStatus.PENDING,
    taskId: null,
  },
  {
    id: 'proposed-task-growth-finance-check',
    meetingId: 'meeting-growth-launch',
    spaceId: 'space-growth',
    title: 'Confirm campaign finance sign-off',
    description: 'Get approval for final media spend before launch.',
    assigneeId: 'user-finance',
    dueDate: daysFromNow(2),
    status: ApprovalStatus.APPROVED,
    taskId: 'task-growth-102',
  },
];

const userActivities = [
  {
    id: 'user-activity-owner-ai',
    userId: 'user-owner',
    action: 'ASK_AI',
    feature: 'AI_CHAT',
    spaceId: 'space-acme',
    metadata: { traceId: 'trace-acme-risk-001' },
    timestamp: hoursAgo(5),
  },
  {
    id: 'user-activity-engineer-workflow',
    userId: 'user-engineer',
    action: 'SUBMIT_APPROVAL',
    feature: 'WORKFLOW',
    spaceId: 'space-acme',
    metadata: { workflowInstanceId: 'workflow-instance-acme' },
    timestamp: daysAgo(1),
  },
  {
    id: 'user-activity-program-calendar',
    userId: 'user-program',
    action: 'CREATE_EVENT',
    feature: 'CALENDAR',
    spaceId: 'space-growth',
    metadata: { eventId: 'calendar-event-growth-launch' },
    timestamp: hoursAgo(18),
  },
];

const pushSeed = (target: any[], ...items: any[]) => {
  target.push(...items);
};

pushSeed(spaces,
  {
    id: 'space-meridian',
    name: 'Meridian Auto Group',
    description: 'Always-on dealership marketing and retail launch operations',
    icon: 'M',
    color: '#0F766E',
    prefix: 'MRD',
    isPublic: false,
    subscriptionPlanName: 'ENTERPRISE',
  },
  {
    id: 'space-oasis',
    name: 'Oasis Dental Network',
    description: 'Multi-location healthcare social, video, and local growth delivery',
    icon: 'O',
    color: '#0284C7',
    prefix: 'OAS',
    isPublic: false,
    subscriptionPlanName: 'PRO',
  },
  {
    id: 'space-northstar',
    name: 'Northstar Hospitality',
    description: 'Hotel content engine, performance analytics, and seasonal campaign execution',
    icon: 'N',
    color: '#7C3AED',
    prefix: 'NST',
    isPublic: false,
    subscriptionPlanName: 'ENTERPRISE',
  },
);

pushSeed(departments,
  {
    id: 'dept-meridian-strategy',
    spaceId: 'space-meridian',
    name: 'Strategy',
    description: 'Client strategy, offers, planning, and approvals',
    color: '#0F766E',
  },
  {
    id: 'dept-meridian-creative',
    spaceId: 'space-meridian',
    name: 'Creative',
    description: 'Design, copy, and asset production',
    color: '#EA580C',
  },
  {
    id: 'dept-meridian-media',
    spaceId: 'space-meridian',
    name: 'Paid Media',
    description: 'Budget pacing, optimization, and reporting',
    color: '#2563EB',
  },
  {
    id: 'dept-oasis-social',
    spaceId: 'space-oasis',
    name: 'Social',
    description: 'Organic social and community management',
    color: '#0284C7',
  },
  {
    id: 'dept-oasis-production',
    spaceId: 'space-oasis',
    name: 'Production',
    description: 'Video, editing, and compliance-ready deliverables',
    color: '#14B8A6',
  },
  {
    id: 'dept-northstar-content',
    spaceId: 'space-northstar',
    name: 'Content',
    description: 'Campaign copy, lifecycle, and influencer content',
    color: '#7C3AED',
  },
  {
    id: 'dept-northstar-analytics',
    spaceId: 'space-northstar',
    name: 'Analytics',
    description: 'Dashboards, attribution, and executive reporting',
    color: '#1D4ED8',
  },
);

pushSeed(boards,
  {
    id: 'board-meridian-strategy',
    departmentId: 'dept-meridian-strategy',
    name: 'Client Strategy Room',
    description: 'Offers, launches, and monthly planning',
    type: BoardType.LIST,
    position: 0,
    color: '#0F766E',
    icon: 'target',
  },
  {
    id: 'board-meridian-creative',
    departmentId: 'dept-meridian-creative',
    name: 'Creative Studio',
    description: 'Design, copy, and asset delivery',
    type: BoardType.KANBAN,
    position: 1,
    color: '#EA580C',
    icon: 'palette',
  },
  {
    id: 'board-meridian-media',
    departmentId: 'dept-meridian-media',
    name: 'Paid Media Control',
    description: 'Budget pacing, launch, and optimization',
    type: BoardType.LIST,
    position: 2,
    color: '#2563EB',
    icon: 'chart',
  },
  {
    id: 'board-oasis-social',
    departmentId: 'dept-oasis-social',
    name: 'Social Calendar',
    description: 'Publishing, reviews, and engagement planning',
    type: BoardType.KANBAN,
    position: 0,
    color: '#0284C7',
    icon: 'calendar',
  },
  {
    id: 'board-oasis-production',
    departmentId: 'dept-oasis-production',
    name: 'Video Production',
    description: 'Shoot, edit, review, and release',
    type: BoardType.KANBAN,
    position: 1,
    color: '#14B8A6',
    icon: 'video',
  },
  {
    id: 'board-northstar-content',
    departmentId: 'dept-northstar-content',
    name: 'Content Engine',
    description: 'Content pipeline for hospitality campaigns',
    type: BoardType.KANBAN,
    position: 0,
    color: '#7C3AED',
    icon: 'pen',
  },
  {
    id: 'board-northstar-analytics',
    departmentId: 'dept-northstar-analytics',
    name: 'Reporting Room',
    description: 'Dashboards, KPI decks, and anomaly investigations',
    type: BoardType.LIST,
    position: 1,
    color: '#1D4ED8',
    icon: 'line-chart',
  },
);

pushSeed(columns,
  { id: 'col-meridian-strategy-backlog', boardId: 'board-meridian-strategy', name: 'Backlog', position: 0, color: '#94A3B8' },
  { id: 'col-meridian-strategy-active', boardId: 'board-meridian-strategy', name: 'Active', position: 1, color: '#0EA5E9' },
  { id: 'col-meridian-strategy-review', boardId: 'board-meridian-strategy', name: 'Client Review', position: 2, color: '#8B5CF6' },
  { id: 'col-meridian-strategy-done', boardId: 'board-meridian-strategy', name: 'Done', position: 3, color: '#10B981' },
  { id: 'col-meridian-creative-brief', boardId: 'board-meridian-creative', name: 'Briefed', position: 0, color: '#94A3B8' },
  { id: 'col-meridian-creative-design', boardId: 'board-meridian-creative', name: 'Designing', position: 1, color: '#F97316' },
  { id: 'col-meridian-creative-review', boardId: 'board-meridian-creative', name: 'Internal Review', position: 2, color: '#8B5CF6' },
  { id: 'col-meridian-creative-delivered', boardId: 'board-meridian-creative', name: 'Delivered', position: 3, color: '#10B981' },
  { id: 'col-meridian-media-queued', boardId: 'board-meridian-media', name: 'Queued', position: 0, color: '#94A3B8' },
  { id: 'col-meridian-media-live', boardId: 'board-meridian-media', name: 'Live', position: 1, color: '#2563EB' },
  { id: 'col-meridian-media-optimize', boardId: 'board-meridian-media', name: 'Optimizing', position: 2, color: '#F59E0B' },
  { id: 'col-meridian-media-complete', boardId: 'board-meridian-media', name: 'Complete', position: 3, color: '#10B981' },
  { id: 'col-oasis-social-ideas', boardId: 'board-oasis-social', name: 'Ideas', position: 0, color: '#94A3B8' },
  { id: 'col-oasis-social-production', boardId: 'board-oasis-social', name: 'Producing', position: 1, color: '#0284C7' },
  { id: 'col-oasis-social-review', boardId: 'board-oasis-social', name: 'Medical Review', position: 2, color: '#8B5CF6' },
  { id: 'col-oasis-social-published', boardId: 'board-oasis-social', name: 'Published', position: 3, color: '#10B981' },
  { id: 'col-oasis-production-prepro', boardId: 'board-oasis-production', name: 'Pre-Production', position: 0, color: '#94A3B8' },
  { id: 'col-oasis-production-edit', boardId: 'board-oasis-production', name: 'Editing', position: 1, color: '#14B8A6' },
  { id: 'col-oasis-production-compliance', boardId: 'board-oasis-production', name: 'Compliance', position: 2, color: '#DC2626' },
  { id: 'col-oasis-production-ready', boardId: 'board-oasis-production', name: 'Ready', position: 3, color: '#10B981' },
  { id: 'col-northstar-content-pitch', boardId: 'board-northstar-content', name: 'Pitch', position: 0, color: '#94A3B8' },
  { id: 'col-northstar-content-writing', boardId: 'board-northstar-content', name: 'Writing', position: 1, color: '#7C3AED' },
  { id: 'col-northstar-content-review', boardId: 'board-northstar-content', name: 'Review', position: 2, color: '#8B5CF6' },
  { id: 'col-northstar-content-live', boardId: 'board-northstar-content', name: 'Live', position: 3, color: '#10B981' },
  { id: 'col-northstar-analytics-intake', boardId: 'board-northstar-analytics', name: 'Intake', position: 0, color: '#94A3B8' },
  { id: 'col-northstar-analytics-build', boardId: 'board-northstar-analytics', name: 'Building', position: 1, color: '#1D4ED8' },
  { id: 'col-northstar-analytics-review', boardId: 'board-northstar-analytics', name: 'Exec Review', position: 2, color: '#8B5CF6' },
  { id: 'col-northstar-analytics-shipped', boardId: 'board-northstar-analytics', name: 'Shipped', position: 3, color: '#10B981' },
);

pushSeed(views,
  {
    id: 'view-meridian-strategy-default',
    boardId: 'board-meridian-strategy',
    name: 'Launch Tracker',
    type: BoardType.LIST,
    filters: { priority: ['HIGH', 'URGENT'] },
    groupBy: 'status',
    sortBy: 'dueDate',
    sortOrder: 'asc',
    isDefault: true,
    createdById: 'user-owner',
  },
  {
    id: 'view-northstar-reporting-default',
    boardId: 'board-northstar-analytics',
    name: 'Executive Reporting',
    type: BoardType.LIST,
    filters: { type: ['Report', 'Analytics'] },
    groupBy: 'priority',
    sortBy: 'dueDate',
    sortOrder: 'asc',
    isDefault: true,
    createdById: 'user-owner',
  },
);

pushSeed(tasks,
  {
    id: 'task-meridian-001',
    identifier: 'MRD-001',
    title: 'Complete dealer retention offer workshop',
    description: 'Finalize value props, lead incentives, and dealership rollout notes.',
    boardId: 'board-meridian-strategy',
    columnId: 'col-meridian-strategy-done',
    status: TaskStatus.DONE,
    priority: Priority.HIGH,
    type: 'Workshop',
    position: 0,
    estimatedHours: 8,
    percentDone: 100,
    dueDate: daysAgo(4),
    startDate: daysAgo(8),
    tags: ['strategy', 'retention'],
    createdById: 'user-program',
  },
  {
    id: 'task-meridian-002',
    identifier: 'MRD-002',
    title: 'Draft Q4 SUV campaign brief',
    description: 'Create the cross-channel campaign brief for the new family SUV push.',
    boardId: 'board-meridian-strategy',
    columnId: 'col-meridian-strategy-active',
    status: TaskStatus.IN_PROGRESS,
    priority: Priority.HIGH,
    type: 'Brief',
    position: 1,
    estimatedHours: 14,
    percentDone: 65,
    dueDate: daysFromNow(2),
    startDate: daysAgo(2),
    tags: ['strategy', 'brief', 'launch'],
    createdById: 'user-owner',
  },
  {
    id: 'task-meridian-003',
    identifier: 'MRD-003',
    title: 'Approve regional offer stack',
    description: 'Get final owner sign-off on cashback, CRM nurture, and showroom copy.',
    boardId: 'board-meridian-strategy',
    columnId: 'col-meridian-strategy-review',
    status: TaskStatus.IN_REVIEW,
    priority: Priority.URGENT,
    type: 'Approval',
    position: 2,
    estimatedHours: 5,
    percentDone: 85,
    dueDate: daysFromNow(1),
    startDate: daysAgo(1),
    tags: ['approval', 'offers', 'client'],
    createdById: 'user-program',
  },
  {
    id: 'task-meridian-101',
    identifier: 'MRD-101',
    title: 'Landing page art direction refresh',
    description: 'Refresh headline treatments, vehicle crop system, and CTA hierarchy.',
    boardId: 'board-meridian-creative',
    columnId: 'col-meridian-creative-design',
    status: TaskStatus.IN_PROGRESS,
    priority: Priority.HIGH,
    type: 'Design',
    position: 0,
    estimatedHours: 16,
    percentDone: 50,
    dueDate: daysFromNow(3),
    startDate: daysAgo(2),
    tags: ['design', 'landing-page'],
    createdById: 'user-creative',
  },
  {
    id: 'task-meridian-102',
    identifier: 'MRD-102',
    title: 'Dealer UGC edit queue',
    description: 'Assemble eight short-form testimonial edits for paid social rotation.',
    boardId: 'board-meridian-creative',
    columnId: 'col-meridian-creative-brief',
    status: TaskStatus.TODO,
    priority: Priority.MEDIUM,
    type: 'Video',
    position: 1,
    estimatedHours: 12,
    percentDone: 5,
    dueDate: daysFromNow(5),
    tags: ['ugc', 'video', 'social'],
    createdById: 'user-owner',
  },
  {
    id: 'task-meridian-103',
    identifier: 'MRD-103',
    title: 'Showroom photo retouch approvals',
    description: 'Resolve missing dealer approvals blocking final export delivery.',
    boardId: 'board-meridian-creative',
    columnId: 'col-meridian-creative-review',
    status: TaskStatus.BLOCKED,
    priority: Priority.HIGH,
    type: 'Asset',
    position: 2,
    estimatedHours: 6,
    percentDone: 70,
    dueDate: daysAgo(1),
    startDate: daysAgo(4),
    tags: ['photography', 'approval'],
    createdById: 'user-creative',
  },
  {
    id: 'task-meridian-201',
    identifier: 'MRD-201',
    title: 'Meta lead-gen relaunch',
    description: 'Launch new creative sets and retargeting audiences for the SUV push.',
    boardId: 'board-meridian-media',
    columnId: 'col-meridian-media-live',
    status: TaskStatus.IN_PROGRESS,
    priority: Priority.URGENT,
    type: 'Campaign',
    position: 0,
    estimatedHours: 9,
    percentDone: 58,
    dueDate: daysFromNow(2),
    startDate: daysAgo(1),
    tags: ['meta', 'paid-media', 'lead-gen'],
    createdById: 'user-admin',
  },
  {
    id: 'task-meridian-202',
    identifier: 'MRD-202',
    title: 'Google Search budget pacing review',
    description: 'Review spend drift, CPL spikes, and weekend pacing controls.',
    boardId: 'board-meridian-media',
    columnId: 'col-meridian-media-optimize',
    status: TaskStatus.IN_PROGRESS,
    priority: Priority.HIGH,
    type: 'Budget',
    position: 1,
    estimatedHours: 7,
    percentDone: 35,
    dueDate: daysFromNow(1),
    startDate: daysAgo(1),
    tags: ['google-ads', 'budget', 'analytics'],
    createdById: 'user-finance',
  },
  {
    id: 'task-meridian-203',
    identifier: 'MRD-203',
    title: 'Monthly spend variance report',
    description: 'Package pacing, CPL, and impression share movement into a client-ready report.',
    boardId: 'board-meridian-media',
    columnId: 'col-meridian-media-complete',
    status: TaskStatus.DONE,
    priority: Priority.MEDIUM,
    type: 'Report',
    position: 2,
    estimatedHours: 6,
    percentDone: 100,
    dueDate: daysAgo(2),
    startDate: daysAgo(4),
    tags: ['reporting', 'finance'],
    createdById: 'user-owner',
  },
  {
    id: 'task-oasis-001',
    identifier: 'OAS-001',
    title: 'September smile makeover calendar',
    description: 'Build the monthly social calendar across all clinic locations.',
    boardId: 'board-oasis-social',
    columnId: 'col-oasis-social-production',
    status: TaskStatus.IN_PROGRESS,
    priority: Priority.HIGH,
    type: 'Calendar',
    position: 0,
    estimatedHours: 10,
    percentDone: 45,
    dueDate: daysFromNow(4),
    startDate: daysAgo(2),
    tags: ['social', 'calendar'],
    createdById: 'user-program',
  },
  {
    id: 'task-oasis-002',
    identifier: 'OAS-002',
    title: 'Doctor reels script pack',
    description: 'Prepare short-form scripts for implants, whitening, and pediatric FAQs.',
    boardId: 'board-oasis-social',
    columnId: 'col-oasis-social-review',
    status: TaskStatus.IN_REVIEW,
    priority: Priority.HIGH,
    type: 'Copy',
    position: 1,
    estimatedHours: 8,
    percentDone: 80,
    dueDate: daysFromNow(2),
    startDate: daysAgo(1),
    tags: ['copy', 'medical-review'],
    createdById: 'user-creative',
  },
  {
    id: 'task-oasis-003',
    identifier: 'OAS-003',
    title: 'Community manager coverage plan',
    description: 'Organize response coverage for evenings, Fridays, and lead handoffs.',
    boardId: 'board-oasis-social',
    columnId: 'col-oasis-social-ideas',
    status: TaskStatus.BACKLOG,
    priority: Priority.MEDIUM,
    type: 'Operations',
    position: 2,
    estimatedHours: 4,
    percentDone: 0,
    dueDate: daysFromNow(8),
    tags: ['community', 'ops'],
    createdById: 'user-owner',
  },
  {
    id: 'task-oasis-101',
    identifier: 'OAS-101',
    title: 'Clinic testimonials rough cut',
    description: 'Editing is blocked until patient release forms are verified.',
    boardId: 'board-oasis-production',
    columnId: 'col-oasis-production-compliance',
    status: TaskStatus.BLOCKED,
    priority: Priority.URGENT,
    type: 'Video',
    position: 0,
    estimatedHours: 14,
    percentDone: 60,
    dueDate: daysAgo(1),
    startDate: daysAgo(3),
    tags: ['video', 'compliance'],
    createdById: 'user-program',
  },
  {
    id: 'task-oasis-102',
    identifier: 'OAS-102',
    title: 'TikTok hook testing board',
    description: 'Queue ten first-three-second concepts for paid and organic testing.',
    boardId: 'board-oasis-production',
    columnId: 'col-oasis-production-prepro',
    status: TaskStatus.TODO,
    priority: Priority.MEDIUM,
    type: 'Experiment',
    position: 1,
    estimatedHours: 7,
    percentDone: 0,
    dueDate: daysFromNow(5),
    tags: ['tiktok', 'testing'],
    createdById: 'user-admin',
  },
  {
    id: 'task-oasis-103',
    identifier: 'OAS-103',
    title: 'Before and after compliance review',
    description: 'Complete clinical compliance sign-off for approved patient assets.',
    boardId: 'board-oasis-production',
    columnId: 'col-oasis-production-ready',
    status: TaskStatus.DONE,
    priority: Priority.HIGH,
    type: 'Compliance',
    position: 2,
    estimatedHours: 5,
    percentDone: 100,
    dueDate: daysAgo(3),
    startDate: daysAgo(6),
    tags: ['compliance', 'approvals'],
    createdById: 'user-qa',
  },
  {
    id: 'task-northstar-001',
    identifier: 'NST-001',
    title: 'Winter escape landing copy',
    description: 'Write the landing narrative, family package blocks, and local SEO sections.',
    boardId: 'board-northstar-content',
    columnId: 'col-northstar-content-writing',
    status: TaskStatus.IN_PROGRESS,
    priority: Priority.HIGH,
    type: 'Copy',
    position: 0,
    estimatedHours: 11,
    percentDone: 48,
    dueDate: daysFromNow(3),
    startDate: daysAgo(2),
    tags: ['copywriting', 'seo'],
    createdById: 'user-owner',
  },
  {
    id: 'task-northstar-002',
    identifier: 'NST-002',
    title: 'Influencer welcome kit',
    description: 'Assemble itinerary, talking points, and UGC do/dont guidelines.',
    boardId: 'board-northstar-content',
    columnId: 'col-northstar-content-pitch',
    status: TaskStatus.TODO,
    priority: Priority.MEDIUM,
    type: 'Partnership',
    position: 1,
    estimatedHours: 6,
    percentDone: 10,
    dueDate: daysFromNow(6),
    tags: ['influencer', 'hospitality'],
    createdById: 'user-program',
  },
  {
    id: 'task-northstar-003',
    identifier: 'NST-003',
    title: 'Ramadan staycation email flow',
    description: 'Finalize segmented email content and send calendar for the staycation offer.',
    boardId: 'board-northstar-content',
    columnId: 'col-northstar-content-review',
    status: TaskStatus.IN_REVIEW,
    priority: Priority.HIGH,
    type: 'Lifecycle',
    position: 2,
    estimatedHours: 9,
    percentDone: 82,
    dueDate: daysFromNow(2),
    startDate: daysAgo(2),
    tags: ['email', 'crm'],
    createdById: 'user-creative',
  },
  {
    id: 'task-northstar-101',
    identifier: 'NST-101',
    title: 'Weekly hotel occupancy dashboard',
    description: 'Publish occupancy, direct booking mix, and CAC trend highlights.',
    boardId: 'board-northstar-analytics',
    columnId: 'col-northstar-analytics-shipped',
    status: TaskStatus.DONE,
    priority: Priority.HIGH,
    type: 'Dashboard',
    position: 0,
    estimatedHours: 8,
    percentDone: 100,
    dueDate: daysAgo(1),
    startDate: daysAgo(5),
    tags: ['dashboard', 'occupancy'],
    createdById: 'user-admin',
  },
  {
    id: 'task-northstar-102',
    identifier: 'NST-102',
    title: 'GA4 conversion anomaly investigation',
    description: 'Trace sudden booking drop to channel tagging gaps and landing-page latency.',
    boardId: 'board-northstar-analytics',
    columnId: 'col-northstar-analytics-build',
    status: TaskStatus.IN_PROGRESS,
    priority: Priority.URGENT,
    type: 'Analytics',
    position: 1,
    estimatedHours: 10,
    percentDone: 38,
    dueDate: daysFromNow(1),
    startDate: daysAgo(1),
    tags: ['ga4', 'attribution', 'investigation'],
    createdById: 'user-engineer',
  },
  {
    id: 'task-northstar-103',
    identifier: 'NST-103',
    title: 'Executive KPI deck approval',
    description: 'Approve the board-ready monthly performance deck before client distribution.',
    boardId: 'board-northstar-analytics',
    columnId: 'col-northstar-analytics-review',
    status: TaskStatus.IN_REVIEW,
    priority: Priority.HIGH,
    type: 'Report',
    position: 2,
    estimatedHours: 4,
    percentDone: 90,
    dueDate: daysFromNow(1),
    startDate: daysAgo(1),
    tags: ['reporting', 'approval', 'executive'],
    createdById: 'user-program',
  },
);

pushSeed(memberships,
  { id: 'membership-meridian-owner', userId: 'user-owner', spaceId: 'space-meridian', roleName: 'OWNER', acceptedAt: now },
  { id: 'membership-meridian-admin', userId: 'user-admin', spaceId: 'space-meridian', roleName: 'ADMIN', acceptedAt: now },
  { id: 'membership-meridian-creative', userId: 'user-creative', spaceId: 'space-meridian', roleName: 'CREATIVE_DIRECTOR', acceptedAt: now },
  { id: 'membership-meridian-program', userId: 'user-program', spaceId: 'space-meridian', roleName: 'PROGRAM_DIRECTOR', acceptedAt: now },
  { id: 'membership-meridian-finance', userId: 'user-finance', spaceId: 'space-meridian', roleName: 'FINANCE_HEAD', acceptedAt: now },
  { id: 'membership-meridian-engineer', userId: 'user-engineer', spaceId: 'space-meridian', roleName: 'SENIOR_ENGINEER', acceptedAt: now },
  { id: 'membership-meridian-qa', userId: 'user-qa', spaceId: 'space-meridian', roleName: 'QA_LEAD', acceptedAt: now },
  { id: 'membership-meridian-ops', userId: 'user-ops', spaceId: 'space-meridian', roleName: 'MEMBER', acceptedAt: now },
  { id: 'membership-oasis-owner', userId: 'user-owner', spaceId: 'space-oasis', roleName: 'OWNER', acceptedAt: now },
  { id: 'membership-oasis-admin', userId: 'user-admin', spaceId: 'space-oasis', roleName: 'ADMIN', acceptedAt: now },
  { id: 'membership-oasis-creative', userId: 'user-creative', spaceId: 'space-oasis', roleName: 'CREATIVE_DIRECTOR', acceptedAt: now },
  { id: 'membership-oasis-program', userId: 'user-program', spaceId: 'space-oasis', roleName: 'PROGRAM_DIRECTOR', acceptedAt: now },
  { id: 'membership-oasis-qa', userId: 'user-qa', spaceId: 'space-oasis', roleName: 'QA_LEAD', acceptedAt: now },
  { id: 'membership-oasis-ops', userId: 'user-ops', spaceId: 'space-oasis', roleName: 'MEMBER', acceptedAt: now },
  { id: 'membership-oasis-viewer', userId: 'user-viewer', spaceId: 'space-oasis', roleName: 'VIEWER', acceptedAt: now },
  { id: 'membership-northstar-owner', userId: 'user-owner', spaceId: 'space-northstar', roleName: 'OWNER', acceptedAt: now },
  { id: 'membership-northstar-admin', userId: 'user-admin', spaceId: 'space-northstar', roleName: 'ADMIN', acceptedAt: now },
  { id: 'membership-northstar-creative', userId: 'user-creative', spaceId: 'space-northstar', roleName: 'CREATIVE_DIRECTOR', acceptedAt: now },
  { id: 'membership-northstar-program', userId: 'user-program', spaceId: 'space-northstar', roleName: 'PROGRAM_DIRECTOR', acceptedAt: now },
  { id: 'membership-northstar-finance', userId: 'user-finance', spaceId: 'space-northstar', roleName: 'FINANCE_HEAD', acceptedAt: now },
  { id: 'membership-northstar-engineer', userId: 'user-engineer', spaceId: 'space-northstar', roleName: 'SENIOR_ENGINEER', acceptedAt: now },
  { id: 'membership-northstar-viewer', userId: 'user-viewer', spaceId: 'space-northstar', roleName: 'VIEWER', acceptedAt: now },
);

pushSeed(spaceCounters,
  { spaceId: 'space-meridian', seq: 203 },
  { spaceId: 'space-oasis', seq: 103 },
  { spaceId: 'space-northstar', seq: 103 },
);

pushSeed(savedViews,
  {
    id: 'saved-view-meridian-owner',
    spaceId: 'space-meridian',
    userId: 'user-owner',
    name: 'Launch Risks',
    icon: 'focus',
    filters: { status: ['BLOCKED', 'IN_REVIEW'], priority: ['HIGH', 'URGENT'] },
    isPublic: true,
  },
  {
    id: 'saved-view-oasis-owner',
    spaceId: 'space-oasis',
    userId: 'user-owner',
    name: 'Medical Review Queue',
    icon: 'review',
    filters: { tags: ['medical-review', 'compliance'] },
    isPublic: true,
  },
  {
    id: 'saved-view-northstar-owner',
    spaceId: 'space-northstar',
    userId: 'user-owner',
    name: 'Executive Decks',
    icon: 'deck',
    filters: { type: ['Report', 'Dashboard'] },
    isPublic: false,
  },
);

pushSeed(taskViews,
  { taskId: 'task-meridian-003', userId: 'user-owner' },
  { taskId: 'task-oasis-101', userId: 'user-owner' },
  { taskId: 'task-northstar-103', userId: 'user-owner' },
);

pushSeed(taskAssignments,
  { taskId: 'task-meridian-002', userId: 'user-program' },
  { taskId: 'task-meridian-003', userId: 'user-owner' },
  { taskId: 'task-meridian-101', userId: 'user-creative' },
  { taskId: 'task-meridian-102', userId: 'user-creative' },
  { taskId: 'task-meridian-103', userId: 'user-owner' },
  { taskId: 'task-meridian-201', userId: 'user-admin' },
  { taskId: 'task-meridian-202', userId: 'user-owner' },
  { taskId: 'task-meridian-203', userId: 'user-finance' },
  { taskId: 'task-oasis-001', userId: 'user-admin' },
  { taskId: 'task-oasis-002', userId: 'user-owner' },
  { taskId: 'task-oasis-003', userId: 'user-ops' },
  { taskId: 'task-oasis-101', userId: 'user-owner' },
  { taskId: 'task-oasis-102', userId: 'user-creative' },
  { taskId: 'task-oasis-103', userId: 'user-qa' },
  { taskId: 'task-northstar-001', userId: 'user-owner' },
  { taskId: 'task-northstar-002', userId: 'user-program' },
  { taskId: 'task-northstar-003', userId: 'user-creative' },
  { taskId: 'task-northstar-101', userId: 'user-admin' },
  { taskId: 'task-northstar-102', userId: 'user-owner' },
  { taskId: 'task-northstar-103', userId: 'user-owner' },
);

pushSeed(watchers,
  { taskId: 'task-meridian-003', userId: 'user-program' },
  { taskId: 'task-meridian-202', userId: 'user-finance' },
  { taskId: 'task-oasis-101', userId: 'user-program' },
  { taskId: 'task-oasis-002', userId: 'user-creative' },
  { taskId: 'task-northstar-102', userId: 'user-admin' },
  { taskId: 'task-northstar-103', userId: 'user-program' },
);

pushSeed(comments,
  {
    id: 'comment-meridian-001',
    taskId: 'task-meridian-003',
    authorId: 'user-program',
    content: 'Offer stack is ready. Waiting only on final owner pricing sign-off.',
  },
  {
    id: 'comment-oasis-001',
    taskId: 'task-oasis-101',
    authorId: 'user-qa',
    content: 'Release forms for two patients are still missing. Legal asked for a re-export.',
  },
  {
    id: 'comment-northstar-001',
    taskId: 'task-northstar-102',
    authorId: 'user-engineer',
    content: 'The drop is tied to inconsistent UTM tags from the influencer landing page variants.',
  },
  {
    id: 'comment-northstar-002',
    taskId: 'task-northstar-103',
    authorId: 'user-program',
    content: 'Deck is client-ready after the occupancy footnote update.',
  },
);

pushSeed(mentions,
  { commentId: 'comment-meridian-001', mentionedId: 'user-owner', isRead: false },
  { commentId: 'comment-oasis-001', mentionedId: 'user-owner', isRead: false },
  { commentId: 'comment-northstar-002', mentionedId: 'user-owner', isRead: false },
);

pushSeed(reactions,
  { id: 'reaction-meridian-001', commentId: 'comment-meridian-001', userId: 'user-owner', emoji: 'OK' },
  { id: 'reaction-oasis-001', commentId: 'comment-oasis-001', userId: 'user-program', emoji: 'WARN' },
  { id: 'reaction-northstar-001', commentId: 'comment-northstar-001', userId: 'user-admin', emoji: 'LOOK' },
);

pushSeed(taskDependencies,
  {
    id: 'dependency-meridian-001',
    taskId: 'task-meridian-201',
    dependsOnId: 'task-meridian-101',
    type: DependencyType.REQUIRES,
  },
  {
    id: 'dependency-oasis-001',
    taskId: 'task-oasis-101',
    dependsOnId: 'task-oasis-002',
    type: DependencyType.BLOCKS,
  },
  {
    id: 'dependency-northstar-001',
    taskId: 'task-northstar-103',
    dependsOnId: 'task-northstar-101',
    type: DependencyType.REQUIRES,
  },
);

pushSeed(timeLogs,
  {
    id: 'timelog-meridian-001',
    taskId: 'task-meridian-201',
    userId: 'user-admin',
    hours: 3.5,
    loggedAt: hoursAgo(9),
    note: 'Audience rebuild and creative set QA before relaunch.',
  },
  {
    id: 'timelog-oasis-001',
    taskId: 'task-oasis-001',
    userId: 'user-admin',
    hours: 2.75,
    loggedAt: daysAgo(1),
    note: 'Built monthly posting grid by clinic and service line.',
  },
  {
    id: 'timelog-northstar-001',
    taskId: 'task-northstar-102',
    userId: 'user-engineer',
    hours: 4.25,
    loggedAt: hoursAgo(6),
    note: 'Cross-checked GA4 and landing page events for attribution loss.',
  },
);

pushSeed(attachments,
  {
    id: 'attachment-meridian-001',
    taskId: 'task-meridian-003',
    spaceId: 'space-meridian',
    fileName: 'regional-offer-stack-v4.pdf',
    mimeType: 'application/pdf',
    currentVersionId: 'file-version-meridian-001',
    uploadedById: 'user-program',
  },
  {
    id: 'attachment-oasis-001',
    taskId: 'task-oasis-101',
    spaceId: 'space-oasis',
    fileName: 'patient-release-checklist.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    currentVersionId: 'file-version-oasis-001',
    uploadedById: 'user-qa',
  },
  {
    id: 'attachment-northstar-001',
    taskId: 'task-northstar-103',
    spaceId: 'space-northstar',
    fileName: 'northstar-kpi-deck.pptx',
    mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    currentVersionId: 'file-version-northstar-001',
    uploadedById: 'user-program',
  },
);

pushSeed(fileVersions,
  {
    id: 'file-version-meridian-001',
    attachmentId: 'attachment-meridian-001',
    storageKey: 'seed/meridian/regional-offer-stack-v4.pdf',
    versionNum: 1,
    fileSize: BigInt(18240),
    checksum: 'meridian-offer-18240',
    provider: AttachmentProvider.LOCAL,
    embeddingStatus: EmbeddingStatus.COMPLETED,
    uploadedById: 'user-program',
    uploadedAt: hoursAgo(12),
  },
  {
    id: 'file-version-oasis-001',
    attachmentId: 'attachment-oasis-001',
    storageKey: 'seed/oasis/patient-release-checklist.xlsx',
    versionNum: 1,
    fileSize: BigInt(11264),
    checksum: 'oasis-release-11264',
    provider: AttachmentProvider.LOCAL,
    embeddingStatus: EmbeddingStatus.PENDING,
    uploadedById: 'user-qa',
    uploadedAt: hoursAgo(10),
  },
  {
    id: 'file-version-northstar-001',
    attachmentId: 'attachment-northstar-001',
    storageKey: 'seed/northstar/northstar-kpi-deck.pptx',
    versionNum: 1,
    fileSize: BigInt(24576),
    checksum: 'northstar-kpi-24576',
    provider: AttachmentProvider.LOCAL,
    embeddingStatus: EmbeddingStatus.COMPLETED,
    uploadedById: 'user-program',
    uploadedAt: hoursAgo(8),
  },
);

pushSeed(approvals,
  {
    id: 'approval-meridian-001',
    taskId: 'task-meridian-003',
    requestedById: 'user-program',
    reviewerId: 'user-owner',
    status: ApprovalStatus.PENDING,
    comment: 'Need owner sign-off before client circulation.',
    requestedAt: hoursAgo(5),
    resolvedAt: null,
  },
  {
    id: 'approval-oasis-001',
    taskId: 'task-oasis-002',
    requestedById: 'user-creative',
    reviewerId: 'user-owner',
    status: ApprovalStatus.PENDING,
    comment: 'Scripts are ready for final medical-safe tone review.',
    requestedAt: hoursAgo(4),
    resolvedAt: null,
  },
  {
    id: 'approval-oasis-002',
    taskId: 'task-oasis-101',
    requestedById: 'user-program',
    reviewerId: 'user-owner',
    status: ApprovalStatus.PENDING,
    comment: 'Blocked until release forms are cleared and final cut is approved.',
    requestedAt: hoursAgo(3),
    resolvedAt: null,
  },
  {
    id: 'approval-northstar-001',
    taskId: 'task-northstar-103',
    requestedById: 'user-program',
    reviewerId: 'user-owner',
    status: ApprovalStatus.PENDING,
    comment: 'Deck needs executive approval before delivery.',
    requestedAt: hoursAgo(2),
    resolvedAt: null,
  },
  {
    id: 'approval-meridian-finance-001',
    taskId: 'task-meridian-202',
    requestedById: 'user-admin',
    reviewerId: 'user-finance',
    status: ApprovalStatus.PENDING,
    comment: 'Please confirm pacing changes and reserve budget.',
    requestedAt: hoursAgo(6),
    resolvedAt: null,
  },
);

pushSeed(notifications,
  {
    id: 'notification-meridian-owner-001',
    userId: 'user-owner',
    spaceId: 'space-meridian',
    type: 'APPROVAL_REQUESTED',
    priority: NotificationPriority.HIGH,
    channel: NotificationChannelType.IN_APP,
    title: 'MRD-003 needs approval',
    body: 'Regional offer stack is waiting for final owner sign-off.',
    entityType: 'Approval',
    entityId: 'approval-meridian-001',
    status: NotificationStatus.DELIVERED,
    deliveredAt: hoursAgo(5),
    readAt: null,
    metadata: { taskId: 'task-meridian-003' },
  },
  {
    id: 'notification-oasis-owner-001',
    userId: 'user-owner',
    spaceId: 'space-oasis',
    type: 'TASK_BLOCKED',
    priority: NotificationPriority.HIGH,
    channel: NotificationChannelType.IN_APP,
    title: 'OAS-101 is blocked',
    body: 'Release-form issues are holding the testimonials rough cut.',
    entityType: 'Task',
    entityId: 'task-oasis-101',
    status: NotificationStatus.DELIVERED,
    deliveredAt: hoursAgo(3),
    readAt: null,
    metadata: { taskId: 'task-oasis-101' },
  },
  {
    id: 'notification-oasis-owner-002',
    userId: 'user-owner',
    spaceId: 'space-oasis',
    type: 'APPROVAL_REQUESTED',
    priority: NotificationPriority.NORMAL,
    channel: NotificationChannelType.IN_APP,
    title: 'OAS-002 is ready for review',
    body: 'Doctor reels script pack is waiting for final approval.',
    entityType: 'Approval',
    entityId: 'approval-oasis-001',
    status: NotificationStatus.DELIVERED,
    deliveredAt: hoursAgo(4),
    readAt: null,
    metadata: { taskId: 'task-oasis-002' },
  },
  {
    id: 'notification-northstar-owner-001',
    userId: 'user-owner',
    spaceId: 'space-northstar',
    type: 'TASK_DUE',
    priority: NotificationPriority.NORMAL,
    channel: NotificationChannelType.EMAIL,
    title: 'NST-103 is due today',
    body: 'Executive KPI deck approval is due before the client handoff.',
    entityType: 'Task',
    entityId: 'task-northstar-103',
    status: NotificationStatus.DELIVERED,
    deliveredAt: hoursAgo(2),
    readAt: null,
    metadata: { taskId: 'task-northstar-103' },
  },
  {
    id: 'notification-meridian-admin-001',
    userId: 'user-admin',
    spaceId: 'space-meridian',
    type: 'TASK_ASSIGNED',
    priority: NotificationPriority.NORMAL,
    channel: NotificationChannelType.IN_APP,
    title: 'MRD-201 assigned to you',
    body: 'Meta lead-gen relaunch is now on your queue.',
    entityType: 'Task',
    entityId: 'task-meridian-201',
    status: NotificationStatus.READ,
    deliveredAt: hoursAgo(9),
    readAt: hoursAgo(8),
    metadata: { taskId: 'task-meridian-201' },
  },
  {
    id: 'notification-northstar-owner-002',
    userId: 'user-owner',
    spaceId: 'space-northstar',
    type: 'WORKFLOW_PENDING',
    priority: NotificationPriority.HIGH,
    channel: NotificationChannelType.IN_APP,
    title: 'Workflow review waiting',
    body: 'Northstar reporting workflow is waiting for your decision.',
    entityType: 'WorkflowInstance',
    entityId: 'workflow-instance-northstar',
    status: NotificationStatus.DELIVERED,
    deliveredAt: hoursAgo(1),
    readAt: null,
    metadata: { workflowInstanceId: 'workflow-instance-northstar' },
  },
);

pushSeed(auditLogs,
  {
    id: 'audit-meridian-001',
    userId: 'user-program',
    action: 'TASK_CREATED',
    entityType: 'task',
    entityId: 'task-meridian-002',
    diff: { title: 'Draft Q4 SUV campaign brief' },
    ipAddress: '127.0.0.1',
    timestamp: daysAgo(2),
  },
  {
    id: 'audit-oasis-001',
    userId: 'user-qa',
    action: 'TASK_BLOCKED',
    entityType: 'task',
    entityId: 'task-oasis-101',
    diff: { status: { from: 'IN_PROGRESS', to: 'BLOCKED' } },
    ipAddress: '127.0.0.1',
    timestamp: hoursAgo(9),
  },
  {
    id: 'audit-northstar-001',
    userId: 'user-engineer',
    action: 'TASK_UPDATED',
    entityType: 'task',
    entityId: 'task-northstar-102',
    diff: { percentDone: { from: 15, to: 38 } },
    ipAddress: '127.0.0.1',
    timestamp: hoursAgo(6),
  },
);

pushSeed(notificationEvents,
  {
    id: 'notification-event-meridian-owner-001',
    notificationId: 'notification-meridian-owner-001',
    userId: 'user-owner',
    spaceId: 'space-meridian',
    channel: NotificationChannelType.IN_APP,
    eventType: 'delivered',
    stage: NotificationFunnelStage.DELIVERED,
    metadata: { taskId: 'task-meridian-003' },
  },
  {
    id: 'notification-event-oasis-owner-001',
    notificationId: 'notification-oasis-owner-001',
    userId: 'user-owner',
    spaceId: 'space-oasis',
    channel: NotificationChannelType.IN_APP,
    eventType: 'delivered',
    stage: NotificationFunnelStage.DELIVERED,
    metadata: { taskId: 'task-oasis-101' },
  },
  {
    id: 'notification-event-northstar-owner-001',
    notificationId: 'notification-northstar-owner-001',
    userId: 'user-owner',
    spaceId: 'space-northstar',
    channel: NotificationChannelType.EMAIL,
    eventType: 'delivered',
    stage: NotificationFunnelStage.DELIVERED,
    metadata: { taskId: 'task-northstar-103' },
  },
);

pushSeed(workflowDefinitions,
  {
    id: 'workflow-def-meridian',
    spaceId: 'space-meridian',
    name: 'Meridian Client Sign-off',
    triggerType: 'MANUAL',
    isActive: true,
    createdBy: 'user-owner',
  },
  {
    id: 'workflow-def-oasis',
    spaceId: 'space-oasis',
    name: 'Medical Content Approval',
    triggerType: 'MANUAL',
    isActive: true,
    createdBy: 'user-owner',
  },
  {
    id: 'workflow-def-northstar',
    spaceId: 'space-northstar',
    name: 'Executive Reporting Release',
    triggerType: 'MANUAL',
    isActive: true,
    createdBy: 'user-owner',
  },
);

pushSeed(workflowSteps,
  {
    id: 'workflow-step-meridian-1',
    definitionId: 'workflow-def-meridian',
    order: 0,
    name: 'Owner Commercial Review',
    approverType: 'USER',
    approverIds: ['user-owner'],
    approverRole: 'OWNER',
    isParallel: false,
    requiresAll: true,
    timeoutHours: 12,
    escalationPolicy: { type: 'ESCALATE_TO_ROLE', targetRoleId: 'role-owner' },
  },
  {
    id: 'workflow-step-oasis-1',
    definitionId: 'workflow-def-oasis',
    order: 0,
    name: 'Owner Tone Review',
    approverType: 'USER',
    approverIds: ['user-owner'],
    approverRole: 'OWNER',
    isParallel: false,
    requiresAll: true,
    timeoutHours: 8,
    escalationPolicy: { type: 'REMIND' },
  },
  {
    id: 'workflow-step-oasis-2',
    definitionId: 'workflow-def-oasis',
    order: 1,
    name: 'QA Compliance Check',
    approverType: 'USER',
    approverIds: ['user-qa'],
    approverRole: 'QA_LEAD',
    isParallel: false,
    requiresAll: true,
    timeoutHours: 12,
    escalationPolicy: { type: 'ESCALATE_TO_ROLE', targetRoleId: 'role-qa-lead' },
  },
  {
    id: 'workflow-step-northstar-1',
    definitionId: 'workflow-def-northstar',
    order: 0,
    name: 'Owner Deck Approval',
    approverType: 'USER',
    approverIds: ['user-owner'],
    approverRole: 'OWNER',
    isParallel: false,
    requiresAll: true,
    timeoutHours: 10,
    escalationPolicy: { type: 'ESCALATE_TO_ROLE', targetRoleId: 'role-owner' },
  },
);

pushSeed(workflowInstances,
  {
    id: 'workflow-instance-meridian',
    definitionId: 'workflow-def-meridian',
    spaceId: 'space-meridian',
    entityType: 'TASK',
    entityId: 'task-meridian-003',
    requesterId: 'user-program',
    currentStep: 0,
    status: 'PENDING',
    context: { taskId: 'task-meridian-003' },
    startedAt: hoursAgo(5),
    durationMinutes: null,
    reminderSentAt: null,
    deletedAt: null,
    deletedById: null,
    restoreToken: null,
    resolvedAt: null,
  },
  {
    id: 'workflow-instance-oasis',
    definitionId: 'workflow-def-oasis',
    spaceId: 'space-oasis',
    entityType: 'TASK',
    entityId: 'task-oasis-101',
    requesterId: 'user-program',
    currentStep: 0,
    status: 'PENDING',
    context: { taskId: 'task-oasis-101' },
    startedAt: hoursAgo(3),
    durationMinutes: null,
    reminderSentAt: null,
    deletedAt: null,
    deletedById: null,
    restoreToken: null,
    resolvedAt: null,
  },
  {
    id: 'workflow-instance-northstar',
    definitionId: 'workflow-def-northstar',
    spaceId: 'space-northstar',
    entityType: 'TASK',
    entityId: 'task-northstar-103',
    requesterId: 'user-program',
    currentStep: 0,
    status: 'PENDING',
    context: { taskId: 'task-northstar-103' },
    startedAt: hoursAgo(2),
    durationMinutes: null,
    reminderSentAt: null,
    deletedAt: null,
    deletedById: null,
    restoreToken: null,
    resolvedAt: null,
  },
);

pushSeed(workflowActions,
  {
    id: 'workflow-action-meridian-1',
    instanceId: 'workflow-instance-meridian',
    stepOrder: 0,
    actorId: 'user-program',
    decision: 'SUBMITTED',
    note: 'Ready for owner approval before client send.',
    createdAt: hoursAgo(5),
  },
  {
    id: 'workflow-action-oasis-1',
    instanceId: 'workflow-instance-oasis',
    stepOrder: 0,
    actorId: 'user-program',
    decision: 'SUBMITTED',
    note: 'Compliance blockers documented and ready for review.',
    createdAt: hoursAgo(3),
  },
  {
    id: 'workflow-action-northstar-1',
    instanceId: 'workflow-instance-northstar',
    stepOrder: 0,
    actorId: 'user-program',
    decision: 'SUBMITTED',
    note: 'Deck packaged for final executive release.',
    createdAt: hoursAgo(2),
  },
);

pushSeed(decisionRecords,
  {
    id: 'decision-record-growth-finance',
    spaceId: 'space-growth',
    workflowInstanceId: 'workflow-instance-growth',
    entityType: 'TASK',
    entityId: 'task-growth-003',
    title: 'Growth campaign finance path',
    outcome: 'PENDING',
    decidedById: 'user-owner',
    summary: 'Creative sign-off passed and the request is waiting on finance.',
    confidence: 0.81,
    validUntil: daysFromNow(15),
    metadata: { pendingFinance: true },
  },
);

pushSeed(slaMetrics,
  {
    id: 'sla-metric-meridian',
    spaceId: 'space-meridian',
    workflowInstanceId: 'workflow-instance-meridian',
    stepOrder: 0,
    targetHours: 12,
    actualHours: 5,
    isViolated: false,
  },
  {
    id: 'sla-metric-oasis',
    spaceId: 'space-oasis',
    workflowInstanceId: 'workflow-instance-oasis',
    stepOrder: 0,
    targetHours: 8,
    actualHours: 3,
    isViolated: false,
  },
  {
    id: 'sla-metric-northstar',
    spaceId: 'space-northstar',
    workflowInstanceId: 'workflow-instance-northstar',
    stepOrder: 0,
    targetHours: 10,
    actualHours: 2,
    isViolated: false,
  },
);

pushSeed(usageRecords,
  { id: 'usage-meridian-ai', spaceId: 'space-meridian', metric: 'AI_REQUESTS', value: 143, recordedAt: daysAgo(1) },
  { id: 'usage-meridian-storage', spaceId: 'space-meridian', metric: 'STORAGE_MB', value: 6420, recordedAt: daysAgo(1) },
  { id: 'usage-meridian-tokens', spaceId: 'space-meridian', metric: 'AI_TOKENS', value: 612000, recordedAt: daysAgo(1) },
  { id: 'usage-meridian-members', spaceId: 'space-meridian', metric: 'MEMBERS', value: 8, recordedAt: daysAgo(1) },
  { id: 'usage-oasis-ai', spaceId: 'space-oasis', metric: 'AI_REQUESTS', value: 118, recordedAt: daysAgo(1) },
  { id: 'usage-oasis-storage', spaceId: 'space-oasis', metric: 'STORAGE_MB', value: 3880, recordedAt: daysAgo(1) },
  { id: 'usage-oasis-tokens', spaceId: 'space-oasis', metric: 'AI_TOKENS', value: 418000, recordedAt: daysAgo(1) },
  { id: 'usage-oasis-members', spaceId: 'space-oasis', metric: 'MEMBERS', value: 7, recordedAt: daysAgo(1) },
  { id: 'usage-northstar-ai', spaceId: 'space-northstar', metric: 'AI_REQUESTS', value: 166, recordedAt: daysAgo(1) },
  { id: 'usage-northstar-storage', spaceId: 'space-northstar', metric: 'STORAGE_MB', value: 5250, recordedAt: daysAgo(1) },
  { id: 'usage-northstar-tokens', spaceId: 'space-northstar', metric: 'AI_TOKENS', value: 702000, recordedAt: daysAgo(1) },
  { id: 'usage-northstar-members', spaceId: 'space-northstar', metric: 'MEMBERS', value: 7, recordedAt: daysAgo(1) },
);

pushSeed(paymentTransactions,
  {
    id: 'payment-meridian-enterprise-success',
    spaceId: 'space-meridian',
    userId: 'user-finance',
    provider: 'paymob',
    providerRef: 'PMB-MRD-2026-0003',
    amountCents: 14900,
    currency: 'USD',
    tier: SubscriptionTier.ENTERPRISE,
    status: PaymentStatus.SUCCESS,
    mode: 'mock',
    metadata: { seats: 40, billingCycle: 'monthly', plan: 'ENTERPRISE' },
    createdAt: daysAgo(18),
  },
  {
    id: 'payment-oasis-pro-success',
    spaceId: 'space-oasis',
    userId: 'user-finance',
    provider: 'paymob',
    providerRef: 'PMB-OAS-2026-0005',
    amountCents: 5900,
    currency: 'USD',
    tier: SubscriptionTier.PRO,
    status: PaymentStatus.SUCCESS,
    mode: 'mock',
    metadata: { seats: 22, billingCycle: 'monthly', plan: 'PRO' },
    createdAt: daysAgo(16),
  },
  {
    id: 'payment-northstar-enterprise-success',
    spaceId: 'space-northstar',
    userId: 'user-finance',
    provider: 'paymob',
    providerRef: 'PMB-NST-2026-0004',
    amountCents: 12900,
    currency: 'USD',
    tier: SubscriptionTier.ENTERPRISE,
    status: PaymentStatus.SUCCESS,
    mode: 'mock',
    metadata: { seats: 30, billingCycle: 'monthly', plan: 'ENTERPRISE' },
    createdAt: daysAgo(15),
  },
);

pushSeed(invoices,
  {
    id: 'invoice-meridian-2026-0003',
    spaceId: 'space-meridian',
    transactionId: 'payment-meridian-enterprise-success',
    number: 'INV-MRD-2026-0003',
    amountCents: 14900,
    currency: 'USD',
    tier: SubscriptionTier.ENTERPRISE,
    status: PaymentStatus.SUCCESS,
    issuedAt: daysAgo(18),
  },
  {
    id: 'invoice-oasis-2026-0005',
    spaceId: 'space-oasis',
    transactionId: 'payment-oasis-pro-success',
    number: 'INV-OAS-2026-0005',
    amountCents: 5900,
    currency: 'USD',
    tier: SubscriptionTier.PRO,
    status: PaymentStatus.SUCCESS,
    issuedAt: daysAgo(16),
  },
  {
    id: 'invoice-northstar-2026-0004',
    spaceId: 'space-northstar',
    transactionId: 'payment-northstar-enterprise-success',
    number: 'INV-NST-2026-0004',
    amountCents: 12900,
    currency: 'USD',
    tier: SubscriptionTier.ENTERPRISE,
    status: PaymentStatus.SUCCESS,
    issuedAt: daysAgo(15),
  },
);

pushSeed(aiRequests,
  {
    id: 'ai-request-meridian-report',
    traceId: 'trace-meridian-report-001',
    userId: 'user-owner',
    spaceId: 'space-meridian',
    intent: 'report',
    rawInput: 'Create a launch readiness summary for Meridian Auto Group.',
    rewrittenQuery: 'Summarize urgent tasks, blocked creative, pacing risk, and pending approvals for Meridian.',
    finalResponse: 'Meridian is close to launch, but offer approval and blocked creative retouching remain the main risks.',
    modelUsed: 'llama-3.3-70b-versatile',
    tokensIn: 340,
    tokensOut: 126,
    latencyMs: 1180,
    ttftMs: 210,
    qualityScore: 0.91,
    status: 'completed',
    createdAt: hoursAgo(2),
  },
  {
    id: 'ai-request-oasis-risk',
    traceId: 'trace-oasis-risk-001',
    userId: 'user-owner',
    spaceId: 'space-oasis',
    intent: 'risk',
    rawInput: 'What is slowing Oasis content delivery?',
    rewrittenQuery: 'Identify blocked tasks, pending approvals, and compliance bottlenecks in Oasis Dental Network.',
    finalResponse: 'Patient release forms are the biggest blocker, followed by medical review throughput on short-form scripts.',
    modelUsed: 'llama-3.3-70b-versatile',
    tokensIn: 295,
    tokensOut: 102,
    latencyMs: 1090,
    ttftMs: 205,
    qualityScore: 0.9,
    status: 'completed',
    createdAt: hoursAgo(2),
  },
  {
    id: 'ai-request-northstar-deck',
    traceId: 'trace-northstar-report-001',
    userId: 'user-owner',
    spaceId: 'space-northstar',
    intent: 'report',
    rawInput: 'Summarize Northstar performance for the board deck.',
    rewrittenQuery: 'Summarize occupancy dashboard, anomaly investigation, pending KPI deck approval, and lifecycle campaign status.',
    finalResponse: 'Northstar has healthy reporting coverage, but booking attribution anomalies must be resolved before the final board readout.',
    modelUsed: 'llama-3.3-70b-versatile',
    tokensIn: 360,
    tokensOut: 140,
    latencyMs: 1260,
    ttftMs: 225,
    qualityScore: 0.93,
    status: 'completed',
    createdAt: hoursAgo(1),
  },
);

pushSeed(aiConversationTurns,
  {
    id: 'ai-turn-meridian-owner-1',
    userId: 'user-owner',
    spaceId: 'space-meridian',
    role: 'user',
    content: 'Create a launch readiness summary for Meridian Auto Group.',
    traceId: 'trace-meridian-report-001',
    createdAt: hoursAgo(2),
  },
  {
    id: 'ai-turn-oasis-owner-1',
    userId: 'user-owner',
    spaceId: 'space-oasis',
    role: 'assistant',
    content: 'Release forms and medical review throughput are the top Oasis blockers.',
    traceId: 'trace-oasis-risk-001',
    createdAt: hoursAgo(2),
  },
  {
    id: 'ai-turn-northstar-owner-1',
    userId: 'user-owner',
    spaceId: 'space-northstar',
    role: 'assistant',
    content: 'Northstar is strong on reporting, but attribution cleanup still threatens confidence in the deck.',
    traceId: 'trace-northstar-report-001',
    createdAt: hoursAgo(1),
  },
);

pushSeed(aiChatSessions,
  {
    id: 'ai-chat-owner-meridian',
    userId: 'user-owner',
    title: 'Meridian launch room',
    context: { spaceId: 'space-meridian', boardId: 'board-meridian-strategy' },
    messages: [
      { role: 'user', content: 'Create a launch readiness summary for Meridian Auto Group.' },
      { role: 'assistant', content: 'Offer approval and blocked creative retouching are the main Meridian launch risks.' },
    ],
    createdAt: hoursAgo(2),
    updatedAt: hoursAgo(2),
  },
  {
    id: 'ai-chat-owner-northstar',
    userId: 'user-owner',
    title: 'Northstar board report',
    context: { spaceId: 'space-northstar', boardId: 'board-northstar-analytics' },
    messages: [
      { role: 'user', content: 'Summarize Northstar performance for the board deck.' },
      { role: 'assistant', content: 'Attribution cleanup is the only material risk before the executive readout.' },
    ],
    createdAt: hoursAgo(1),
    updatedAt: hoursAgo(1),
  },
);

pushSeed(aiEvalResults,
  {
    id: 'ai-eval-meridian-report',
    traceId: 'trace-meridian-report-001',
    evalType: 'manual',
    feature: 'report',
    metricName: 'executive_usefulness',
    metricValue: 0.94,
    details: { checkedBy: 'user-owner', notes: 'Useful for launch standup and client call prep' },
    promptVersion: 'report-v4',
    modelUsed: 'llama-3.3-70b-versatile',
    createdAt: hoursAgo(1),
  },
  {
    id: 'ai-eval-northstar-report',
    traceId: 'trace-northstar-report-001',
    evalType: 'shadow',
    feature: 'report',
    metricName: 'faithfulness',
    metricValue: 0.92,
    details: { sample: 'northstar-board-readout' },
    promptVersion: 'report-v4',
    modelUsed: 'llama-3.3-70b-versatile',
    createdAt: hoursAgo(1),
  },
);

pushSeed(outboxEvents,
  {
    id: 'outbox-meridian-approval-requested',
    aggregateType: 'WorkflowInstance',
    aggregateId: 'workflow-instance-meridian',
    eventType: 'approval.requested',
    payload: { workflowInstanceId: 'workflow-instance-meridian', approverId: 'user-owner' },
    status: OutboxStatus.PENDING,
    processedAt: null,
    createdAt: hoursAgo(5),
  },
  {
    id: 'outbox-oasis-blocker-alert',
    aggregateType: 'Task',
    aggregateId: 'task-oasis-101',
    eventType: 'task.blocked',
    payload: { taskId: 'task-oasis-101', severity: 'urgent' },
    status: OutboxStatus.COMPLETED,
    processedAt: hoursAgo(2),
    createdAt: hoursAgo(3),
  },
  {
    id: 'outbox-northstar-deck-review',
    aggregateType: 'WorkflowInstance',
    aggregateId: 'workflow-instance-northstar',
    eventType: 'workflow.pending_review',
    payload: { workflowInstanceId: 'workflow-instance-northstar', approverId: 'user-owner' },
    status: OutboxStatus.PENDING,
    processedAt: null,
    createdAt: hoursAgo(2),
  },
);

pushSeed(taskJournals,
  {
    id: 'journal-meridian-202-pacing',
    taskId: 'task-meridian-202',
    userId: 'user-finance',
    changes: { field: 'percentDone', from: 15, to: 35 },
    note: 'Budget pacing sheet updated with revised weekend caps.',
    createdAt: hoursAgo(6),
  },
  {
    id: 'journal-oasis-101-blocked',
    taskId: 'task-oasis-101',
    userId: 'user-qa',
    changes: { field: 'status', from: 'IN_PROGRESS', to: 'BLOCKED' },
    note: 'Patient consent paperwork missing for two clips.',
    createdAt: hoursAgo(9),
  },
  {
    id: 'journal-northstar-103-review',
    taskId: 'task-northstar-103',
    userId: 'user-program',
    changes: { field: 'status', from: 'IN_PROGRESS', to: 'IN_REVIEW' },
    note: 'Deck is ready for executive sign-off.',
    createdAt: hoursAgo(2),
  },
);

pushSeed(activities,
  {
    id: 'activity-meridian-approval',
    userId: 'user-program',
    taskId: 'task-meridian-003',
    type: 'workflow.started',
    data: { workflowInstanceId: 'workflow-instance-meridian' },
    createdAt: hoursAgo(5),
  },
  {
    id: 'activity-oasis-blocked',
    userId: 'user-qa',
    taskId: 'task-oasis-101',
    type: 'task.blocked',
    data: { cause: 'missing_release_form' },
    createdAt: hoursAgo(9),
  },
  {
    id: 'activity-northstar-reporting',
    userId: 'user-engineer',
    taskId: 'task-northstar-102',
    type: 'task.updated',
    data: { field: 'percentDone', value: 38 },
    createdAt: hoursAgo(6),
  },
);

pushSeed(calendarEvents,
  {
    id: 'calendar-event-meridian-war-room',
    spaceId: 'space-meridian',
    title: 'Meridian launch war room',
    description: 'Client-ready launch checkpoint for offers, assets, and pacing.',
    startDate: daysFromNow(1),
    endDate: daysFromNow(1),
    allDay: false,
    calendarType: CalendarType.GREGORIAN,
    source: CalendarEventSource.MEETING,
    visibility: CalendarEventVisibility.TEAM,
    color: '#0F766E',
    location: 'Agency boardroom',
    reminders: [{ minutes: 30, method: 'popup' }],
    metadata: { workspace: 'Meridian Auto Group' },
    taskId: 'task-meridian-003',
    isTaskGenerated: true,
    entityType: 'Task',
    entityId: 'task-meridian-003',
    createdById: 'user-owner',
  },
  {
    id: 'calendar-event-oasis-review',
    spaceId: 'space-oasis',
    title: 'Oasis medical review',
    description: 'Review blocked patient footage and compliance approvals.',
    startDate: daysFromNow(2),
    endDate: daysFromNow(2),
    allDay: false,
    calendarType: CalendarType.GREGORIAN,
    source: CalendarEventSource.MONGEZ,
    visibility: CalendarEventVisibility.TEAM,
    color: '#0284C7',
    location: 'Zoom',
    reminders: [{ minutes: 45, method: 'email' }],
    metadata: { review: 'video-compliance' },
    taskId: 'task-oasis-101',
    isTaskGenerated: true,
    entityType: 'Task',
    entityId: 'task-oasis-101',
    createdById: 'user-program',
  },
  {
    id: 'calendar-event-northstar-board',
    spaceId: 'space-northstar',
    title: 'Northstar board performance review',
    description: 'Occupancy, attribution, and executive KPI deck review.',
    startDate: daysFromNow(1),
    endDate: daysFromNow(1),
    allDay: false,
    calendarType: CalendarType.GREGORIAN,
    source: CalendarEventSource.MEETING,
    visibility: CalendarEventVisibility.TEAM,
    color: '#7C3AED',
    location: 'Google Meet',
    reminders: [{ minutes: 60, method: 'popup' }],
    metadata: { deck: 'monthly-kpi' },
    taskId: 'task-northstar-103',
    isTaskGenerated: true,
    entityType: 'Task',
    entityId: 'task-northstar-103',
    createdById: 'user-owner',
  },
);

pushSeed(calendarEventParticipants,
  {
    id: 'calendar-participant-meridian-owner',
    eventId: 'calendar-event-meridian-war-room',
    userId: 'user-owner',
    email: 'aisha.mansour@mongez.dev',
    displayName: 'Aisha Mansour',
    status: 'ACCEPTED',
  },
  {
    id: 'calendar-participant-meridian-program',
    eventId: 'calendar-event-meridian-war-room',
    userId: 'user-program',
    email: 'leila.hassan@mongez.dev',
    displayName: 'Leila Hassan',
    status: 'ACCEPTED',
  },
  {
    id: 'calendar-participant-oasis-owner',
    eventId: 'calendar-event-oasis-review',
    userId: 'user-owner',
    email: 'aisha.mansour@mongez.dev',
    displayName: 'Aisha Mansour',
    status: 'ACCEPTED',
  },
  {
    id: 'calendar-participant-oasis-qa',
    eventId: 'calendar-event-oasis-review',
    userId: 'user-qa',
    email: 'sara.nabil@mongez.dev',
    displayName: 'Sara Nabil',
    status: 'ACCEPTED',
  },
  {
    id: 'calendar-participant-northstar-owner',
    eventId: 'calendar-event-northstar-board',
    userId: 'user-owner',
    email: 'aisha.mansour@mongez.dev',
    displayName: 'Aisha Mansour',
    status: 'ACCEPTED',
  },
  {
    id: 'calendar-participant-northstar-admin',
    eventId: 'calendar-event-northstar-board',
    userId: 'user-admin',
    email: 'omar.elsayed@mongez.dev',
    displayName: 'Omar El-Sayed',
    status: 'TENTATIVE',
  },
);

pushSeed(meetings,
  {
    id: 'meeting-meridian-launch',
    spaceId: 'space-meridian',
    title: 'Meridian launch checkpoint',
    description: 'Final agency check before the dealer launch call.',
    audioUrl: 'seed/meetings/meridian-launch.mp3',
    transcriptUrl: 'seed/meetings/meridian-launch.txt',
    summary: {
      decisions: ['Keep launch date', 'Escalate blocked retouch approvals'],
      blockers: ['Owner pricing approval', 'Missing creative sign-offs'],
    },
    createdById: 'user-owner',
    createdAt: hoursAgo(6),
    updatedAt: hoursAgo(6),
  },
  {
    id: 'meeting-oasis-compliance',
    spaceId: 'space-oasis',
    title: 'Oasis compliance sync',
    description: 'Video release-form and medical approval review.',
    audioUrl: 'seed/meetings/oasis-compliance.mp3',
    transcriptUrl: 'seed/meetings/oasis-compliance.txt',
    summary: {
      decisions: ['Hold final exports', 'Re-request patient releases'],
    },
    createdById: 'user-program',
    createdAt: hoursAgo(4),
    updatedAt: hoursAgo(4),
  },
  {
    id: 'meeting-northstar-kpi',
    spaceId: 'space-northstar',
    title: 'Northstar KPI readout',
    description: 'Review board deck and attribution anomalies.',
    audioUrl: 'seed/meetings/northstar-kpi.mp3',
    transcriptUrl: 'seed/meetings/northstar-kpi.txt',
    summary: {
      decisions: ['Approve occupancy deck after anomaly footnote'],
    },
    createdById: 'user-owner',
    createdAt: hoursAgo(2),
    updatedAt: hoursAgo(2),
  },
);

pushSeed(proposedTasks,
  {
    id: 'proposed-task-meridian-retouch',
    meetingId: 'meeting-meridian-launch',
    spaceId: 'space-meridian',
    title: 'Clear Meridian retouch approvals',
    description: 'Collect missing dealer approvals so final image exports can ship.',
    assigneeId: 'user-owner',
    dueDate: daysFromNow(1),
    status: ApprovalStatus.PENDING,
    taskId: 'task-meridian-103',
  },
  {
    id: 'proposed-task-oasis-release',
    meetingId: 'meeting-oasis-compliance',
    spaceId: 'space-oasis',
    title: 'Resolve patient release blockers',
    description: 'Chase release forms and legal confirmation for the remaining clips.',
    assigneeId: 'user-owner',
    dueDate: daysFromNow(1),
    status: ApprovalStatus.PENDING,
    taskId: 'task-oasis-101',
  },
  {
    id: 'proposed-task-northstar-footnote',
    meetingId: 'meeting-northstar-kpi',
    spaceId: 'space-northstar',
    title: 'Add attribution caveat to executive deck',
    description: 'Include GA4 tagging issue context before board delivery.',
    assigneeId: 'user-owner',
    dueDate: daysFromNow(1),
    status: ApprovalStatus.APPROVED,
    taskId: 'task-northstar-103',
  },
);

pushSeed(userActivities,
  {
    id: 'user-activity-owner-meridian-report',
    userId: 'user-owner',
    action: 'ASK_AI',
    feature: 'AI_REPORT',
    spaceId: 'space-meridian',
    metadata: { traceId: 'trace-meridian-report-001' },
    timestamp: hoursAgo(2),
  },
  {
    id: 'user-activity-owner-oasis-approval',
    userId: 'user-owner',
    action: 'OPEN_APPROVAL_QUEUE',
    feature: 'APPROVALS',
    spaceId: 'space-oasis',
    metadata: { approvalId: 'approval-oasis-001' },
    timestamp: hoursAgo(3),
  },
  {
    id: 'user-activity-owner-northstar-calendar',
    userId: 'user-owner',
    action: 'CREATE_EVENT',
    feature: 'CALENDAR',
    spaceId: 'space-northstar',
    metadata: { eventId: 'calendar-event-northstar-board' },
    timestamp: hoursAgo(2),
  },
);

const presentationDemoSpaces = [
  {
    key: 'acme',
    spaceId: 'space-acme',
    prefix: 'ACM',
    color: '#2563EB',
    members: ['user-owner', 'user-admin', 'user-engineer', 'user-qa', 'user-finance'],
    boards: [
      { boardId: 'board-acme-sprint', backlogColumnId: 'col-acme-sprint-backlog', activeColumnId: 'col-acme-sprint-progress', reviewColumnId: 'col-acme-sprint-review', doneColumnId: 'col-acme-sprint-review', themes: ['release hardening', 'API polish', 'mobile QA', 'onboarding automation'] },
      { boardId: 'board-acme-bugs', backlogColumnId: 'col-acme-bugs-reported', activeColumnId: 'col-acme-bugs-fixing', reviewColumnId: 'col-acme-bugs-triaged', doneColumnId: 'col-acme-bugs-verified', themes: ['socket stability', 'permission audit', 'dashboard defects', 'calendar sync'] },
    ],
  },
  {
    key: 'growth',
    spaceId: 'space-growth',
    prefix: 'GST',
    color: '#DC2626',
    members: ['user-owner', 'user-admin', 'user-creative', 'user-program', 'user-finance', 'user-ops'],
    boards: [
      { boardId: 'board-growth-calendar', backlogColumnId: 'col-growth-calendar-ideas', activeColumnId: 'col-growth-calendar-draft', reviewColumnId: 'col-growth-calendar-review', doneColumnId: 'col-growth-calendar-live', themes: ['monthly social plan', 'launch copy', 'creator briefs', 'email sequence'] },
      { boardId: 'board-growth-campaigns', backlogColumnId: 'col-growth-campaigns-backlog', activeColumnId: 'col-growth-campaigns-production', reviewColumnId: 'col-growth-campaigns-launch', doneColumnId: 'col-growth-campaigns-complete', themes: ['paid launch', 'reporting pack', 'client approvals', 'budget pacing'] },
    ],
  },
  {
    key: 'meridian',
    spaceId: 'space-meridian',
    prefix: 'MRD',
    color: '#0F766E',
    members: ['user-owner', 'user-admin', 'user-creative', 'user-program', 'user-finance'],
    boards: [
      { boardId: 'board-meridian-strategy', backlogColumnId: 'col-meridian-strategy-backlog', activeColumnId: 'col-meridian-strategy-active', reviewColumnId: 'col-meridian-strategy-review', doneColumnId: 'col-meridian-strategy-done', themes: ['dealer offer workshop', 'CRM journey', 'showroom launch', 'retention sprint'] },
      { boardId: 'board-meridian-creative', backlogColumnId: 'col-meridian-creative-brief', activeColumnId: 'col-meridian-creative-design', reviewColumnId: 'col-meridian-creative-review', doneColumnId: 'col-meridian-creative-delivered', themes: ['landing page refresh', 'UGC edits', 'vehicle art direction', 'dealer photo approvals'] },
      { boardId: 'board-meridian-media', backlogColumnId: 'col-meridian-media-queued', activeColumnId: 'col-meridian-media-live', reviewColumnId: 'col-meridian-media-optimize', doneColumnId: 'col-meridian-media-complete', themes: ['Meta lead generation', 'Google Search pacing', 'monthly variance report', 'audience rebuild'] },
    ],
  },
  {
    key: 'oasis',
    spaceId: 'space-oasis',
    prefix: 'OAS',
    color: '#0284C7',
    members: ['user-owner', 'user-admin', 'user-creative', 'user-program', 'user-qa', 'user-ops'],
    boards: [
      { boardId: 'board-oasis-social', backlogColumnId: 'col-oasis-social-ideas', activeColumnId: 'col-oasis-social-production', reviewColumnId: 'col-oasis-social-review', doneColumnId: 'col-oasis-social-published', themes: ['clinic social calendar', 'doctor reels', 'community coverage', 'patient education'] },
      { boardId: 'board-oasis-production', backlogColumnId: 'col-oasis-production-prepro', activeColumnId: 'col-oasis-production-edit', reviewColumnId: 'col-oasis-production-compliance', doneColumnId: 'col-oasis-production-ready', themes: ['testimonial cut', 'release forms', 'hygiene series', 'compliance export'] },
    ],
  },
  {
    key: 'northstar',
    spaceId: 'space-northstar',
    prefix: 'NST',
    color: '#7C3AED',
    members: ['user-owner', 'user-admin', 'user-creative', 'user-program', 'user-engineer'],
    boards: [
      { boardId: 'board-northstar-content', backlogColumnId: 'col-northstar-content-pitch', activeColumnId: 'col-northstar-content-writing', reviewColumnId: 'col-northstar-content-review', doneColumnId: 'col-northstar-content-live', themes: ['seasonal hotel campaign', 'influencer itinerary', 'guest lifecycle copy', 'destination guide'] },
      { boardId: 'board-northstar-analytics', backlogColumnId: 'col-northstar-analytics-intake', activeColumnId: 'col-northstar-analytics-build', reviewColumnId: 'col-northstar-analytics-review', doneColumnId: 'col-northstar-analytics-shipped', themes: ['executive KPI deck', 'booking attribution', 'occupancy dashboard', 'channel anomaly review'] },
    ],
  },
];

const presentationStatuses = [
  TaskStatus.DONE,
  TaskStatus.DONE,
  TaskStatus.IN_PROGRESS,
  TaskStatus.IN_REVIEW,
  TaskStatus.TODO,
  TaskStatus.BLOCKED,
];
const presentationPriorities = [Priority.HIGH, Priority.MEDIUM, Priority.URGENT, Priority.LOW];
const presentationTypes = ['Campaign', 'Report', 'Approval', 'Analysis', 'Design', 'Operations'];

for (const space of presentationDemoSpaces) {
  for (let monthOffset = 18; monthOffset >= 0; monthOffset -= 1) {
    const monthAge = monthOffset * 30;

    pushSeed(
      usageRecords,
      { id: `usage-demo-${space.key}-${monthOffset}-ai`, spaceId: space.spaceId, metric: 'AI_REQUESTS', value: 90 + monthOffset * 8 + space.boards.length * 13, recordedAt: daysAgo(monthAge + 2) },
      { id: `usage-demo-${space.key}-${monthOffset}-tokens`, spaceId: space.spaceId, metric: 'AI_TOKENS', value: 180000 + monthOffset * 9500 + space.boards.length * 22000, recordedAt: daysAgo(monthAge + 2) },
      { id: `usage-demo-${space.key}-${monthOffset}-storage`, spaceId: space.spaceId, metric: 'STORAGE_MB', value: 900 + monthOffset * 65 + space.boards.length * 180, recordedAt: daysAgo(monthAge + 2) },
      { id: `usage-demo-${space.key}-${monthOffset}-members`, spaceId: space.spaceId, metric: 'MEMBERS', value: space.members.length, recordedAt: daysAgo(monthAge + 2) },
    );

    if (monthOffset % 2 === 0) {
      const aiTraceId = `trace-demo-${space.key}-${monthOffset}`;
      pushSeed(aiRequests, {
        id: `ai-request-demo-${space.key}-${monthOffset}`,
        traceId: aiTraceId,
        userId: 'user-owner',
        spaceId: space.spaceId,
        intent: monthOffset % 4 === 0 ? 'report' : 'risk',
        rawInput: `Summarize ${space.prefix} performance and blockers for month ${19 - monthOffset}.`,
        rewrittenQuery: `Summarize active, overdue, completed, and high priority work in ${space.spaceId}.`,
        finalResponse: 'The workspace is active across planning, delivery, approvals, and reporting. Most historical work is complete, with current risks concentrated in urgent approvals and blocked handoffs.',
        modelUsed: 'llama-3.3-70b-versatile',
        tokensIn: 420 + monthOffset * 7,
        tokensOut: 130 + monthOffset * 3,
        latencyMs: 1500 + monthOffset * 25,
        ttftMs: 240 + monthOffset * 4,
        qualityScore: 0.87 + (monthOffset % 3) * 0.03,
        userFeedback: monthOffset % 6 === 0 ? 1 : null,
        feedbackNote: monthOffset % 6 === 0 ? 'Useful for the weekly review.' : null,
        status: 'completed',
        createdAt: daysAgo(monthAge + 4),
      });
      pushSeed(userActivities, { id: `user-activity-demo-${space.key}-${monthOffset}-ai`, userId: 'user-owner', action: 'ASK_AI', feature: 'AI_CHAT', spaceId: space.spaceId, metadata: { traceId: aiTraceId }, timestamp: daysAgo(monthAge + 4) });
    }

    space.boards.forEach((board, boardIndex) => {
      const status = monthOffset > 1
        ? presentationStatuses[(monthOffset + boardIndex) % 3]
        : presentationStatuses[(monthOffset + boardIndex + space.boards.length) % presentationStatuses.length];
      const isDone = status === TaskStatus.DONE;
      const isReview = status === TaskStatus.IN_REVIEW;
      const isBacklog = status === TaskStatus.TODO;
      const columnId = isDone
        ? board.doneColumnId
        : isReview
          ? board.reviewColumnId
          : isBacklog
            ? board.backlogColumnId
            : board.activeColumnId;
      const taskId = `task-demo-${space.key}-${monthOffset}-${boardIndex}`;
      const identifierNumber = 700 + monthOffset * 10 + boardIndex;
      const assigneeId = space.members[(monthOffset + boardIndex + 1) % space.members.length];
      const reviewerId = space.members[(monthOffset + boardIndex + 2) % space.members.length];
      const theme = board.themes[(monthOffset + boardIndex) % board.themes.length];
      const createdAt = daysAgo(monthAge + 12 + boardIndex);
      const dueDate = isDone
        ? daysAgo(monthAge + 3 + boardIndex)
        : monthOffset === 0
          ? daysFromNow(boardIndex + 1)
          : daysAgo(Math.max(1, monthAge - 3 + boardIndex));

      pushSeed(tasks, {
        id: taskId,
        identifier: `${space.prefix}-${identifierNumber}`,
        title: `${theme} ${monthOffset === 0 ? 'current cycle' : `month ${19 - monthOffset}`}`,
        description: `Presentation demo history for ${theme}, including planning, execution, review, and reporting data.`,
        boardId: board.boardId,
        columnId,
        status,
        priority: presentationPriorities[(monthOffset + boardIndex) % presentationPriorities.length],
        type: presentationTypes[(monthOffset + boardIndex) % presentationTypes.length],
        position: 50 + monthOffset * 10 + boardIndex,
        estimatedHours: 4 + ((monthOffset + boardIndex) % 12),
        percentDone: isDone ? 100 : status === TaskStatus.IN_REVIEW ? 85 : status === TaskStatus.IN_PROGRESS ? 55 : status === TaskStatus.BLOCKED ? 40 : 0,
        dueDate,
        startDate: daysAgo(monthAge + 18 + boardIndex),
        tags: [space.prefix.toLowerCase(), theme.split(' ')[0], isDone ? 'completed' : 'active'],
        createdById: boardIndex % 2 === 0 ? 'user-owner' : assigneeId,
        createdAt,
      });

      pushSeed(taskAssignments, { taskId, userId: assigneeId }, { taskId, userId: 'user-owner' });
      pushSeed(watchers, { taskId, userId: 'user-owner' }, { taskId, userId: reviewerId });
      pushSeed(timeLogs, { id: `timelog-demo-${space.key}-${monthOffset}-${boardIndex}`, taskId, userId: assigneeId, hours: 1.5 + ((monthOffset + boardIndex) % 6), loggedAt: isDone ? daysAgo(monthAge + 5 + boardIndex) : daysAgo(Math.max(1, monthAge + boardIndex)), note: `Worked on ${theme} deliverables and handoff notes.` });
      pushSeed(taskJournals, { id: `journal-demo-${space.key}-${monthOffset}-${boardIndex}`, taskId, userId: assigneeId, changes: { field: 'status', to: status }, note: `Moved through the ${status.toLowerCase()} step for the presentation data set.`, createdAt: daysAgo(Math.max(1, monthAge + 6 + boardIndex)) });
      pushSeed(activities, { id: `activity-demo-${space.key}-${monthOffset}-${boardIndex}`, userId: assigneeId, taskId, type: isDone ? 'task.completed' : 'task.updated', data: { identifier: `${space.prefix}-${identifierNumber}`, status }, createdAt: daysAgo(Math.max(1, monthAge + 4 + boardIndex)) });
      pushSeed(auditLogs, { id: `audit-demo-${space.key}-${monthOffset}-${boardIndex}`, userId: assigneeId, action: isDone ? 'TASK_COMPLETED' : 'TASK_UPDATED', entityType: 'task', entityId: taskId, diff: { status, percentDone: isDone ? 100 : 55 }, ipAddress: '127.0.0.1', timestamp: daysAgo(Math.max(1, monthAge + 4 + boardIndex)) });

      if (monthOffset <= 5 || (monthOffset + boardIndex) % 4 === 0) {
        const notificationId = `notification-demo-${space.key}-${monthOffset}-${boardIndex}`;
        const deliveredAt = daysAgo(Math.max(1, monthAge + 2 + boardIndex));
        pushSeed(notifications, {
          id: notificationId,
          userId: 'user-owner',
          spaceId: space.spaceId,
          type: isDone ? 'TASK_UPDATED' : status === TaskStatus.BLOCKED ? 'TASK_BLOCKED' : 'TASK_DUE',
          priority: status === TaskStatus.BLOCKED ? NotificationPriority.HIGH : NotificationPriority.NORMAL,
          channel: NotificationChannelType.IN_APP,
          title: `${space.prefix}-${identifierNumber} ${isDone ? 'completed' : 'needs attention'}`,
          body: `${theme} has ${isDone ? 'been completed' : 'new activity for review'}.`,
          entityType: 'Task',
          entityId: taskId,
          status: monthOffset % 3 === 0 ? NotificationStatus.READ : NotificationStatus.DELIVERED,
          deliveredAt,
          readAt: monthOffset % 3 === 0 ? daysAgo(Math.max(1, monthAge + 1 + boardIndex)) : null,
          metadata: { taskId, status },
          createdAt: deliveredAt,
        });
        pushSeed(notificationEvents, { id: `notification-event-demo-${space.key}-${monthOffset}-${boardIndex}`, notificationId, userId: 'user-owner', spaceId: space.spaceId, channel: NotificationChannelType.IN_APP, eventType: 'delivered', stage: NotificationFunnelStage.DELIVERED, metadata: { taskId }, createdAt: deliveredAt });
      }

      if (monthOffset <= 2 && boardIndex === 0) {
        const eventId = `calendar-event-demo-${space.key}-${monthOffset}`;
        pushSeed(calendarEvents, {
          id: eventId,
          spaceId: space.spaceId,
          title: `${space.prefix} ${monthOffset === 0 ? 'weekly' : 'monthly'} operating review`,
          description: `Review active work, approvals, analytics, and owner decisions for ${space.prefix}.`,
          startDate: monthOffset === 0 ? daysFromNow(2) : daysAgo(monthAge - 2),
          endDate: monthOffset === 0 ? daysFromNow(2) : daysAgo(monthAge - 2),
          allDay: false,
          calendarType: CalendarType.GREGORIAN,
          source: CalendarEventSource.MONGEZ,
          visibility: CalendarEventVisibility.TEAM,
          color: space.color,
          location: 'Google Meet',
          reminders: [{ minutes: 30, method: 'popup' }],
          metadata: { spaceId: space.spaceId, recurringDemo: true },
          taskId,
          isTaskGenerated: true,
          entityType: 'Task',
          entityId: taskId,
          createdById: 'user-owner',
        });
        pushSeed(
          calendarEventParticipants,
          { id: `calendar-participant-demo-${space.key}-${monthOffset}-owner`, eventId, userId: 'user-owner', email: 'aisha.mansour@mongez.dev', displayName: 'Aisha Mansour', status: 'ACCEPTED' },
          { id: `calendar-participant-demo-${space.key}-${monthOffset}-lead`, eventId, userId: assigneeId, email: `${assigneeId.replace('user-', '')}@mongez.dev`, displayName: assigneeId, status: 'ACCEPTED' },
        );
      }
    });
  }

  pushSeed(meetings, {
    id: `meeting-demo-${space.key}-quarterly-business-review`,
    spaceId: space.spaceId,
    title: `${space.prefix} quarterly business review`,
    description: 'Presentation-ready meeting history with decisions, risks, and follow-up tasks.',
    audioUrl: `seed/meetings/${space.key}-qbr.mp3`,
    transcriptUrl: `seed/meetings/${space.key}-qbr.txt`,
    summary: {
      decisions: ['Keep the current delivery cadence', 'Prioritize urgent approvals', 'Use analytics summary in client readout'],
      blockers: ['Waiting on selected owner decisions', 'A few current-cycle tasks remain blocked'],
    },
    createdById: 'user-owner',
    createdAt: daysAgo(21),
    updatedAt: daysAgo(20),
  });
}

featureFlags[0].enabledFor.push('space-meridian', 'space-oasis', 'space-northstar');

const rolePermissionMatrix: Array<[string, string[]]> = [
  ['OWNER', permissions.map((permission) => permission.id)],
  [
    'ADMIN',
    [
      'perm-task-read',
      'perm-task-create',
      'perm-task-update',
      'perm-task-delete',
      'perm-board-read',
      'perm-board-create',
      'perm-board-update',
      'perm-space-read',
      'perm-space-update',
      'perm-approval-create',
      'perm-report-read',
      'perm-analytics-read',
      'perm-ai-use',
      'perm-workflow-manage',
      'perm-members-manage',
    ],
  ],
  [
    'MEMBER',
    [
      'perm-task-read',
      'perm-task-create',
      'perm-task-update',
      'perm-board-read',
      'perm-space-read',
      'perm-report-read',
      'perm-ai-use',
    ],
  ],
  [
    'VIEWER',
    [
      'perm-task-read',
      'perm-board-read',
      'perm-space-read',
      'perm-report-read',
      'perm-analytics-read',
    ],
  ],
  [
    'SENIOR_ENGINEER',
    [
      'perm-task-read',
      'perm-task-create',
      'perm-task-update',
      'perm-board-read',
      'perm-board-update',
      'perm-space-read',
      'perm-approval-create',
      'perm-report-read',
      'perm-analytics-read',
      'perm-ai-use',
      'perm-workflow-manage',
    ],
  ],
  [
    'QA_LEAD',
    [
      'perm-task-read',
      'perm-task-create',
      'perm-task-update',
      'perm-board-read',
      'perm-board-update',
      'perm-space-read',
      'perm-approval-create',
      'perm-report-read',
      'perm-analytics-read',
      'perm-ai-use',
    ],
  ],
  [
    'CREATIVE_DIRECTOR',
    [
      'perm-task-read',
      'perm-task-create',
      'perm-task-update',
      'perm-board-read',
      'perm-board-update',
      'perm-space-read',
      'perm-approval-create',
      'perm-report-read',
      'perm-analytics-read',
      'perm-ai-use',
    ],
  ],
  [
    'PROGRAM_DIRECTOR',
    [
      'perm-task-read',
      'perm-task-create',
      'perm-task-update',
      'perm-board-read',
      'perm-board-create',
      'perm-board-update',
      'perm-space-read',
      'perm-space-update',
      'perm-approval-create',
      'perm-report-read',
      'perm-analytics-read',
      'perm-ai-use',
      'perm-workflow-manage',
      'perm-members-manage',
    ],
  ],
  [
    'FINANCE_HEAD',
    [
      'perm-task-read',
      'perm-task-update',
      'perm-board-read',
      'perm-space-read',
      'perm-approval-create',
      'perm-report-read',
      'perm-analytics-read',
      'perm-billing-manage',
    ],
  ],
];

async function deleteSeedData() {
  await prisma.$transaction([
    prisma.proposedTask.deleteMany({
      where: { id: { in: proposedTasks.map((item) => item.id) } },
    }),
    prisma.meeting.deleteMany({
      where: { id: { in: meetings.map((item) => item.id) } },
    }),
    prisma.calendarEventParticipant.deleteMany({
      where: { id: { in: calendarEventParticipants.map((item) => item.id) } },
    }),
    prisma.calendarEvent.deleteMany({
      where: { id: { in: calendarEvents.map((item) => item.id) } },
    }),
    prisma.googleCalendarSync.deleteMany({
      where: { id: { in: googleCalendarSyncs.map((item) => item.id) } },
    }),
    prisma.holidayCache.deleteMany({
      where: { id: { in: holidayCaches.map((item) => item.id) } },
    }),
    prisma.telegramMessage.deleteMany({
      where: { id: { in: telegramMessages.map((item) => item.id) } },
    }),
    prisma.telegramContact.deleteMany({
      where: { id: { in: telegramContacts.map((item) => item.id) } },
    }),
    prisma.telegramAccount.deleteMany({
      where: { id: { in: telegramAccounts.map((item) => item.id) } },
    }),
    prisma.whatsAppOtpCode.deleteMany({
      where: { id: { in: whatsAppOtpCodes.map((item) => item.id) } },
    }),
    prisma.whatsAppMessage.deleteMany({
      where: { id: { in: whatsAppMessages.map((item) => item.id) } },
    }),
    prisma.whatsAppContact.deleteMany({
      where: { id: { in: whatsAppContacts.map((item) => item.id) } },
    }),
    prisma.whatsAppAccount.deleteMany({
      where: { id: { in: whatsAppAccounts.map((item) => item.id) } },
    }),
    prisma.approvalDelegate.deleteMany({
      where: { id: { in: approvalDelegates.map((item) => item.id) } },
    }),
    prisma.userActivity.deleteMany({
      where: { id: { in: userActivities.map((item) => item.id) } },
    }),
    prisma.activity.deleteMany({
      where: { id: { in: activities.map((item) => item.id) } },
    }),
    prisma.taskJournal.deleteMany({
      where: { id: { in: taskJournals.map((item) => item.id) } },
    }),
    prisma.outboxEvent.deleteMany({
      where: { id: { in: outboxEvents.map((item) => item.id) } },
    }),
    prisma.aIEvalResult.deleteMany({
      where: { id: { in: aiEvalResults.map((item) => item.id) } },
    }),
    prisma.aIProposedAction.deleteMany({
      where: { id: { in: aiProposedActions.map((item) => item.id) } },
    }),
    prisma.aIConversationTurn.deleteMany({
      where: { id: { in: aiConversationTurns.map((item) => item.id) } },
    }),
    prisma.aIChatSession.deleteMany({
      where: { id: { in: aiChatSessions.map((item) => item.id) } },
    }),
    prisma.aIMemoryProfile.deleteMany({
      where: { id: { in: aiMemoryProfiles.map((item) => item.id) } },
    }),
    prisma.aIRequest.deleteMany({
      where: { id: { in: aiRequests.map((item) => item.id) } },
    }),
    prisma.featureFlag.deleteMany({
      where: { id: { in: featureFlags.map((item) => item.id) } },
    }),
    prisma.driveAttachment.deleteMany({
      where: { id: { in: driveAttachments.map((item) => item.id) } },
    }),
    prisma.integration.deleteMany({
      where: { id: { in: integrations.map((item) => item.id) } },
    }),
    prisma.invoice.deleteMany({
      where: { id: { in: invoices.map((item) => item.id) } },
    }),
    prisma.paymentTransaction.deleteMany({
      where: { id: { in: paymentTransactions.map((item) => item.id) } },
    }),
    prisma.twoFactorCode.deleteMany({
      where: { id: { in: twoFactorCodes.map((item) => item.id) } },
    }),
    prisma.emailVerification.deleteMany({
      where: { id: { in: emailVerifications.map((item) => item.id) } },
    }),
    prisma.passwordReset.deleteMany({
      where: { id: { in: passwordResets.map((item) => item.id) } },
    }),
    prisma.userSession.deleteMany({
      where: { id: { in: userSessions.map((item) => item.id) } },
    }),
    prisma.deviceSession.deleteMany({
      where: { id: { in: deviceSessions.map((item) => item.id) } },
    }),
    prisma.userLog.deleteMany({
      where: { id: { in: userLogs.map((item) => item.id) } },
    }),
    prisma.userPreference.deleteMany({
      where: { id: { in: userPreferences.map((item) => item.id) } },
    }),
    prisma.notificationEvent.deleteMany({
      where: { id: { in: notificationEvents.map((item) => item.id) } },
    }),
    prisma.notification.deleteMany({
      where: { id: { in: notifications.map((item) => item.id) } },
    }),
    prisma.decisionRecord.deleteMany({
      where: { id: { in: decisionRecords.map((item) => item.id) } },
    }),
    prisma.slaMetric.deleteMany({
      where: { id: { in: slaMetrics.map((item) => item.id) } },
    }),
    prisma.workflowAction.deleteMany({
      where: { id: { in: workflowActions.map((item) => item.id) } },
    }),
    prisma.workflowInstance.deleteMany({
      where: { id: { in: workflowInstances.map((item) => item.id) } },
    }),
    prisma.workflowStep.deleteMany({
      where: { id: { in: workflowSteps.map((item) => item.id) } },
    }),
    prisma.workflowDefinition.deleteMany({
      where: { id: { in: workflowDefinitions.map((item) => item.id) } },
    }),
    prisma.fileVersion.deleteMany({
      where: { id: { in: fileVersions.map((item) => item.id) } },
    }),
    prisma.attachment.deleteMany({
      where: { id: { in: attachments.map((item) => item.id) } },
    }),
    prisma.approval.deleteMany({
      where: { id: { in: approvals.map((item) => item.id) } },
    }),
    prisma.comment.deleteMany({
      where: { id: { in: comments.map((item) => item.id) } },
    }),
    prisma.emojiReaction.deleteMany({
      where: { id: { in: reactions.map((item) => item.id) } },
    }),
    prisma.mention.deleteMany({
      where: { commentId: { in: comments.map((item) => item.id) } },
    }),
    prisma.taskDependency.deleteMany({
      where: { id: { in: taskDependencies.map((item) => item.id) } },
    }),
    prisma.timeLog.deleteMany({
      where: { id: { in: timeLogs.map((item) => item.id) } },
    }),
    prisma.taskAssignment.deleteMany({
      where: { taskId: { in: tasks.map((item) => item.id) } },
    }),
    prisma.watcher.deleteMany({
      where: { taskId: { in: tasks.map((item) => item.id) } },
    }),
    prisma.taskView.deleteMany({
      where: { taskId: { in: tasks.map((item) => item.id) } },
    }),
    prisma.task.deleteMany({
      where: { id: { in: tasks.map((item) => item.id) } },
    }),
    prisma.view.deleteMany({
      where: { id: { in: views.map((item) => item.id) } },
    }),
    prisma.boardColumn.deleteMany({
      where: { id: { in: columns.map((item) => item.id) } },
    }),
    prisma.board.deleteMany({
      where: { id: { in: boards.map((item) => item.id) } },
    }),
    prisma.savedView.deleteMany({
      where: { id: { in: savedViews.map((item) => item.id) } },
    }),
    prisma.userDelegation.deleteMany({
      where: { id: { in: userDelegations.map((item) => item.id) } },
    }),
    prisma.notificationPreference.deleteMany({
      where: { id: { in: notificationPreferences.map((item) => item.id) } },
    }),
    prisma.auditLog.deleteMany({
      where: { id: { in: auditLogs.map((item) => item.id) } },
    }),
    prisma.invitation.deleteMany({
      where: { id: { in: invitations.map((item) => item.id) } },
    }),
    prisma.membership.deleteMany({
      where: { id: { in: memberships.map((item) => item.id) } },
    }),
    prisma.subscription.deleteMany({
      where: { id: { in: subscriptions.map((item) => item.id) } },
    }),
    prisma.usageRecord.deleteMany({
      where: { id: { in: usageRecords.map((item) => item.id) } },
    }),
    prisma.spaceCounter.deleteMany({
      where: { spaceId: { in: spaces.map((item) => item.id) } },
    }),
    prisma.department.deleteMany({
      where: { id: { in: departments.map((item) => item.id) } },
    }),
    prisma.space.deleteMany({
      where: { id: { in: spaces.map((item) => item.id) } },
    }),
    prisma.rolePermission.deleteMany({}),
    prisma.permission.deleteMany({}),
  ]);
}

async function main() {
  await deleteSeedData();

  const demoPassword = 'Mongez123!';
  const demoPasswordHash = await bcrypt.hash(demoPassword, 10);

  const seededRoles = await Promise.all(
    roles.map((role) =>
      prisma.role.upsert({
        where: { name: role.name },
        update: { description: role.description },
        create: role,
      }),
    ),
  );

  const roleIdByName = Object.fromEntries(
    seededRoles.map((role) => [role.name, role.id]),
  ) as Record<string, string>;

  await prisma.permission.createMany({
    data: permissions,
    skipDuplicates: true,
  });

  await prisma.rolePermission.createMany({
    data: rolePermissionMatrix.flatMap(([roleName, permissionIds]) =>
      permissionIds.map((permissionId) => ({
        roleId: roleIdByName[roleName],
        permissionId,
      })),
    ),
    skipDuplicates: true,
  });

  const seededPlans = await Promise.all(
    plans.map((plan) =>
      prisma.subscriptionPlan.upsert({
        where: { name: plan.name },
        update: plan,
        create: plan,
      }),
    ),
  );

  const planIdByName = Object.fromEntries(
    seededPlans.map((plan) => [plan.name, plan.id]),
  ) as Record<string, string>;

  await Promise.all(
    users.map((user) =>
      prisma.user.upsert({
        where: { id: user.id },
        update: { ...user, passwordHash: demoPasswordHash },
        create: { ...user, passwordHash: demoPasswordHash },
      }),
    ),
  );

  await prisma.userPreference.createMany({
    data: userPreferences,
    skipDuplicates: true,
  });

  await prisma.userSession.createMany({
    data: userSessions,
    skipDuplicates: true,
  });

  await prisma.deviceSession.createMany({
    data: deviceSessions,
    skipDuplicates: true,
  });

  await prisma.userLog.createMany({ data: userLogs, skipDuplicates: true });

  await prisma.emailVerification.createMany({
    data: emailVerifications,
    skipDuplicates: true,
  });

  await prisma.passwordReset.createMany({
    data: passwordResets,
    skipDuplicates: true,
  });

  await prisma.twoFactorCode.createMany({
    data: twoFactorCodes,
    skipDuplicates: true,
  });

  await prisma.integration.createMany({
    data: integrations,
    skipDuplicates: true,
  });

  await prisma.aIMemoryProfile.createMany({
    data: aiMemoryProfiles,
    skipDuplicates: true,
  });

  await prisma.space.createMany({
    data: spaces.map(({ subscriptionPlanName, ...space }) => ({
      ...space,
      subscriptionPlanId: planIdByName[subscriptionPlanName],
    })),
    skipDuplicates: true,
  });

  await prisma.spaceCounter.createMany({
    data: spaceCounters,
    skipDuplicates: true,
  });

  await prisma.paymentTransaction.createMany({
    data: paymentTransactions,
    skipDuplicates: true,
  });

  await prisma.invoice.createMany({ data: invoices, skipDuplicates: true });

  await prisma.whatsAppAccount.createMany({
    data: whatsAppAccounts,
    skipDuplicates: true,
  });

  await prisma.whatsAppContact.createMany({
    data: whatsAppContacts,
    skipDuplicates: true,
  });

  await prisma.whatsAppMessage.createMany({
    data: whatsAppMessages,
    skipDuplicates: true,
  });

  await prisma.whatsAppOtpCode.createMany({
    data: whatsAppOtpCodes,
    skipDuplicates: true,
  });

  await prisma.telegramAccount.createMany({
    data: telegramAccounts,
    skipDuplicates: true,
  });

  await prisma.telegramContact.createMany({
    data: telegramContacts,
    skipDuplicates: true,
  });

  await prisma.telegramMessage.createMany({
    data: telegramMessages,
    skipDuplicates: true,
  });

  await prisma.googleCalendarSync.createMany({
    data: googleCalendarSyncs,
    skipDuplicates: true,
  });

  await prisma.holidayCache.createMany({
    data: holidayCaches,
    skipDuplicates: true,
  });

  await prisma.featureFlag.createMany({
    data: featureFlags,
    skipDuplicates: true,
  });

  await prisma.outboxEvent.createMany({
    data: outboxEvents,
    skipDuplicates: true,
  });

  await prisma.department.createMany({
    data: departments,
    skipDuplicates: true,
  });

  await prisma.membership.createMany({
    data: memberships.map((membership) => ({
      id: membership.id,
      userId: membership.userId,
      spaceId: membership.spaceId,
      roleId: roleIdByName[membership.roleName],
      acceptedAt: membership.acceptedAt,
    })),
    skipDuplicates: true,
  });

  await prisma.board.createMany({ data: boards, skipDuplicates: true });

  await prisma.boardColumn.createMany({ data: columns, skipDuplicates: true });

  await prisma.view.createMany({ data: views, skipDuplicates: true });

  await prisma.savedView.createMany({
    data: savedViews.map((view) => ({
      ...view,
      filters: view.filters,
    })),
    skipDuplicates: true,
  });

  await prisma.task.createMany({ data: tasks, skipDuplicates: true });

  await prisma.driveAttachment.createMany({
    data: driveAttachments,
    skipDuplicates: true,
  });

  await prisma.taskAssignment.createMany({
    data: taskAssignments,
    skipDuplicates: true,
  });

  await prisma.watcher.createMany({ data: watchers, skipDuplicates: true });

  await prisma.taskView.createMany({ data: taskViews, skipDuplicates: true });

  await prisma.taskDependency.createMany({
    data: taskDependencies,
    skipDuplicates: true,
  });

  await prisma.timeLog.createMany({ data: timeLogs, skipDuplicates: true });

  await prisma.taskJournal.createMany({
    data: taskJournals,
    skipDuplicates: true,
  });

  await prisma.activity.createMany({ data: activities, skipDuplicates: true });

  await prisma.comment.createMany({ data: comments, skipDuplicates: true });

  await prisma.mention.createMany({ data: mentions, skipDuplicates: true });

  await prisma.emojiReaction.createMany({
    data: reactions,
    skipDuplicates: true,
  });

  await prisma.attachment.createMany({
    data: attachments,
    skipDuplicates: true,
  });

  await prisma.fileVersion.createMany({
    data: fileVersions,
    skipDuplicates: true,
  });

  await prisma.approval.createMany({ data: approvals, skipDuplicates: true });

  await prisma.invitation.createMany({
    data: invitations,
    skipDuplicates: true,
  });

  await prisma.subscription.createMany({
    data: subscriptions,
    skipDuplicates: true,
  });

  await prisma.notificationPreference.createMany({
    data: notificationPreferences,
    skipDuplicates: true,
  });

  await prisma.notification.createMany({
    data: notifications,
    skipDuplicates: true,
  });

  await prisma.notificationEvent.createMany({
    data: notificationEvents,
    skipDuplicates: true,
  });

  await prisma.aIRequest.createMany({ data: aiRequests, skipDuplicates: true });

  await prisma.aIProposedAction.createMany({
    data: aiProposedActions,
    skipDuplicates: true,
  });

  await prisma.aIConversationTurn.createMany({
    data: aiConversationTurns,
    skipDuplicates: true,
  });

  await prisma.aIChatSession.createMany({
    data: aiChatSessions,
    skipDuplicates: true,
  });

  await prisma.aIEvalResult.createMany({
    data: aiEvalResults,
    skipDuplicates: true,
  });

  await prisma.auditLog.createMany({ data: auditLogs, skipDuplicates: true });

  await prisma.workflowDefinition.createMany({
    data: workflowDefinitions,
    skipDuplicates: true,
  });

  await prisma.workflowStep.createMany({
    data: workflowSteps,
    skipDuplicates: true,
  });

  await prisma.workflowInstance.createMany({
    data: workflowInstances,
    skipDuplicates: true,
  });

  await prisma.workflowAction.createMany({
    data: workflowActions,
    skipDuplicates: true,
  });

  await prisma.approvalDelegate.createMany({
    data: approvalDelegates,
    skipDuplicates: true,
  });

  await prisma.decisionRecord.createMany({
    data: decisionRecords,
    skipDuplicates: true,
  });

  await prisma.slaMetric.createMany({ data: slaMetrics, skipDuplicates: true });

  await prisma.userDelegation.createMany({
    data: userDelegations,
    skipDuplicates: true,
  });

  await prisma.usageRecord.createMany({
    data: usageRecords,
    skipDuplicates: true,
  });

  await prisma.calendarEvent.createMany({
    data: calendarEvents,
    skipDuplicates: true,
  });

  await prisma.calendarEventParticipant.createMany({
    data: calendarEventParticipants,
    skipDuplicates: true,
  });

  await prisma.meeting.createMany({ data: meetings, skipDuplicates: true });

  await prisma.proposedTask.createMany({
    data: proposedTasks,
    skipDuplicates: true,
  });

  await prisma.userActivity.createMany({
    data: userActivities,
    skipDuplicates: true,
  });

  console.log(
    'Seed completed with realistic demo users, spaces, boards, tasks, workflow, AI, billing, messaging, and calendar data.',
  );
  console.log('Presentation owner login: aisha.mansour@mongez.dev / Mongez123!');
  console.log('Demo login password: Mongez123!');
}

main()
  .catch((error) => {
    console.error('Seed failed');
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
