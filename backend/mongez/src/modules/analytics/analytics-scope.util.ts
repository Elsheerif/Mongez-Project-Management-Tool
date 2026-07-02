import { Prisma } from '@prisma/client';

export interface AnalyticsScope {
  spaceId: string;
  departmentId?: string;
  boardId?: string;
  userId?: string;
}

export function buildTaskWhere(
  scope: AnalyticsScope,
  extra?: Prisma.TaskWhereInput,
): Prisma.TaskWhereInput {
  const departmentWhere: Prisma.DepartmentWhereInput = {
    spaceId: scope.spaceId,
    ...(scope.departmentId ? { id: scope.departmentId } : {}),
  };

  const boardWhere: Prisma.BoardWhereInput = {
    department: departmentWhere,
    ...(scope.boardId ? { id: scope.boardId } : {}),
  };

  return {
    isArchived: false,
    board: boardWhere,
    ...(scope.userId
      ? {
          assignments: {
            some: { userId: scope.userId },
          },
        }
      : {}),
    ...extra,
  };
}

export function resolveAnalyticsScope(
  spaceId: string,
  departmentId?: string,
  boardId?: string,
  userId?: string,
): AnalyticsScope {
  return {
    spaceId,
    ...(departmentId ? { departmentId } : {}),
    ...(boardId ? { boardId } : {}),
    ...(userId ? { userId } : {}),
  };
}
