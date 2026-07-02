export const REPORT_PERIODS = ["month", "quarter", "year", "custom"];

export function buildAnalyticsParams(filters = {}) {
  const {
    spaceId,
    departmentId,
    boardId,
    memberId,
    period = "month",
    customRange = {},
  } = filters;

  const params = {};
  if (spaceId) params.spaceId = spaceId;
  if (departmentId) params.departmentId = departmentId;
  if (boardId) params.boardId = boardId;
  if (memberId) params.userId = memberId;

  if (period === "custom" && customRange.from && customRange.to) {
    params.period = "custom";
    params.from = customRange.from;
    params.to = customRange.to;
  } else if (period && period !== "custom") {
    params.period = period;
  }

  return params;
}

export function parseScopeValue(scopeValue) {
  if (!scopeValue || scopeValue === "space") {
    return { departmentId: null, boardId: null };
  }

  if (scopeValue.startsWith("dept:")) {
    return { departmentId: scopeValue.slice(5), boardId: null };
  }

  if (scopeValue.startsWith("board:")) {
    return { boardId: scopeValue.slice(6), departmentId: null };
  }

  return { departmentId: null, boardId: null };
}

export function buildScopeValue({ departmentId, boardId }) {
  if (boardId) return `board:${boardId}`;
  if (departmentId) return `dept:${departmentId}`;
  return "space";
}

export function flattenReportScopeOptions(space, departments = [], t) {
  if (!space?.id) return { groups: [], flat: [] };

  const groups = [
    {
      label: t("reportsPage.scopeGroups.space"),
      items: [
        {
          value: "space",
          label: space.name,
          description: t("reportsPage.entireSpaceHint"),
          kind: "space",
        },
      ],
    },
  ];

  const flat = [...groups[0].items];

  departments.forEach((department) => {
    const items = [
      {
        value: `dept:${department.id}`,
        label: t("reportsPage.allBoardsShort"),
        description: department.name,
        kind: "department",
      },
      ...(department.boards || []).map((board) => ({
        value: `board:${board.id}`,
        label: board.name,
        description: department.name,
        kind: "board",
      })),
    ];

    groups.push({
      label: department.name,
      items,
    });

    flat.push(...items);
  });

  return { groups, flat };
}

export function getScopeDisplayLabel(filters, space, departments = [], t) {
  if (!space?.name) {
    return t("common.workspace");
  }

  if (filters.boardId) {
    for (const department of departments) {
      const board = (department.boards || []).find((item) => item.id === filters.boardId);
      if (board) {
        return board.name;
      }
    }
  }

  if (filters.departmentId) {
    const department = departments.find((item) => item.id === filters.departmentId);
    if (department) {
      return department.name;
    }
  }

  return space.name;
}

export function resolveScopeLabel(scopeValue, space, departments = [], t) {
  if (!space) return t("common.workspace");

  if (!scopeValue || scopeValue === "space") {
    return space.name;
  }

  if (scopeValue.startsWith("dept:")) {
    const departmentId = scopeValue.slice(5);
    const department = departments.find((item) => item.id === departmentId);
    return department?.name || space.name;
  }

  if (scopeValue.startsWith("board:")) {
    const boardId = scopeValue.slice(6);
    for (const department of departments) {
      const board = (department.boards || []).find((item) => item.id === boardId);
      if (board) {
        return `${department.name} / ${board.name}`;
      }
    }
  }

  return space.name;
}
