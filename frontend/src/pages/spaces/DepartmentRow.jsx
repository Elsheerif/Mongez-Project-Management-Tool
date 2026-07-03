import { useState } from "react";
import { useTranslation } from "react-i18next";
import Button from "../../components/ui/Button";
import StatItem from "../../components/ui/StatItem";
import BoardChips from "./BoardChips";
import CreateBoardModal from "./CreateBoardModal";
import CreateDepartmentModal from "./CreateDepartmentModal";
import { useCreateBoard } from "../../hooks/api/useBoards";
import { useUpdateDepartment, useDeleteDepartment } from "../../hooks/api/useSpaces";
import { useToast } from "../../context/ToastContext";
import { getErrorMessage } from "../../utils/errorMessage";

const DepartmentRow = ({ dept, spaceId, canManageStructure = false, canDeleteDepartment = false }) => {
  const { t } = useTranslation();
  const [showCreateBoardModal, setShowCreateBoardModal] = useState(false);
  const [showEditDepartmentModal, setShowEditDepartmentModal] = useState(false);
  const createBoard = useCreateBoard();
  const updateDepartment = useUpdateDepartment();
  const deleteDepartment = useDeleteDepartment();
  const toast = useToast();

  const handleCreateBoard = async (data) => {
    try {
      await createBoard.mutateAsync(data);
      toast.success(t("spacesPage.boardCreated"));
      setShowCreateBoardModal(false);
    } catch (error) {
      toast.error(getErrorMessage(error, t("spacesPage.createBoardFailed")));
    }
  };

  const handleUpdateDepartment = async (data) => {
    try {
      await updateDepartment.mutateAsync({ spaceId, deptId: dept.id, data });
      toast.success(t("spacesPage.departmentUpdated"));
      setShowEditDepartmentModal(false);
    } catch (error) {
      toast.error(getErrorMessage(error, t("spacesPage.updateDepartmentFailed")));
    }
  };

  const handleDeleteDepartment = async () => {
    const confirmed = window.confirm(t("spacesPage.deleteDepartmentConfirm", { name: dept.name }));
    if (!confirmed) return;

    try {
      await deleteDepartment.mutateAsync({ spaceId, deptId: dept.id });
      toast.success(t("spacesPage.departmentDeleted"));
    } catch (error) {
      toast.error(getErrorMessage(error, t("spacesPage.deleteDepartmentFailed")));
    }
  };

  return (
    <div>
      <div
        className="group mt-2.5 flex cursor-pointer items-center gap-4 rounded-lg border border-slate-200 px-4 py-3.5 transition-all duration-200 hover:border-slate-300 hover:shadow-sm dark:border-slate-700 dark:hover:border-slate-600"
        role="button"
        tabIndex={0}
        aria-label={t("spacesPage.departmentAria", { name: dept.name })}
        onKeyDown={(event) => event.key === "Enter" && event.currentTarget.click()}
      >
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${dept.iconBg}`}>
          <i className={`fa-solid ${dept.icon} text-[15px] ${dept.iconColor}`} aria-hidden="true" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold text-slate-800 dark:text-slate-100">{dept.name}</p>
          <p className="truncate text-[12px] text-slate-400 dark:text-slate-500">
            {t("spacesPage.lead", { lead: dept.lead })} · {t("spacesPage.membersShort", { count: dept.memberCount })}
          </p>
        </div>

        <div className="hidden shrink-0 items-center gap-4 text-[12px] text-slate-500 dark:text-slate-400 sm:flex">
          <StatItem icon="fa-table-columns" label={t("spacesPage.boardCount", { count: dept.stats.boards })} />
          <StatItem icon="fa-list-check" label={t("spacesPage.taskCount", { count: dept.stats.tasks })} />
        </div>

        {canManageStructure ? (
          <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <Button
              variant="outline"
              size="sm"
              onClick={(event) => {
                event.stopPropagation();
                setShowEditDepartmentModal(true);
              }}
              aria-label={t("spacesPage.editDepartmentAria", { name: dept.name })}
            >
              <i className="fa-solid fa-pen" />
            </Button>
            {canDeleteDepartment ? (
              <Button
                variant="outline"
                size="sm"
                onClick={(event) => {
                  event.stopPropagation();
                  void handleDeleteDepartment();
                }}
                className="hover:!bg-red-50 hover:!text-red-600 dark:hover:!bg-red-950/20"
                aria-label={t("spacesPage.deleteDepartmentAria", { name: dept.name })}
              >
                <i className="fa-solid fa-trash-can text-red-500" />
              </Button>
            ) : null}
            <Button
              variant="outline"
              size="sm"
              onClick={(event) => {
                event.stopPropagation();
                setShowCreateBoardModal(true);
              }}
              aria-label={t("spacesPage.addBoardTo", { name: dept.name })}
            >
              <i className="fa-solid fa-plus" /> {t("spacesPage.addBoard")}
            </Button>
          </div>
        ) : null}
      </div>

      {dept.boards.length > 0 ? (
        <BoardChips
          boards={dept.boards}
          canManageStructure={canManageStructure}
          onAddBoard={() => setShowCreateBoardModal(true)}
        />
      ) : null}

      {showCreateBoardModal ? (
        <CreateBoardModal
          onSubmit={handleCreateBoard}
          onClose={() => setShowCreateBoardModal(false)}
          dept={dept}
        />
      ) : null}

      {showEditDepartmentModal ? (
        <CreateDepartmentModal
          space={{ id: spaceId, name: dept.spaceName }}
          department={dept}
          isEdit
          onSubmit={handleUpdateDepartment}
          onClose={() => setShowEditDepartmentModal(false)}
        />
      ) : null}
    </div>
  );
};

export default DepartmentRow;
