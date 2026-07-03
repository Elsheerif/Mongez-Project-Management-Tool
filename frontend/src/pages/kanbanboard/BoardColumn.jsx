import React from 'react';
import { useTranslation } from "react-i18next";
import TaskCard from './TaskCard';
import { useSortable, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import CreateTaskModal from './CreateTaskModal';
import { useAppContext } from '../AppContext';
import { useCreateTask } from '../../hooks/api/useTasks';
import useLocaleDirection from '../../hooks/useLocaleDirection';
import { useBoard } from '../../hooks/api/useBoards';

const BoardColumn = ({ column, tasks = [], readOnly = false }) => {
  const { t } = useTranslation();
  const { dir } = useLocaleDirection();
  const { id, name, color, boardId } = column;
  const [showCreateTaskModal, setShowCreateTaskModal] = React.useState(false);
  
  const { activeSpace } = useAppContext();
  const { data: boardData } = useBoard(boardId);

  const createTask = useCreateTask();

  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id,
    disabled: readOnly,
  });
  const style = { transition, transform: CSS.Transform.toString(transform) };

  const handleTaskSubmit = async (taskData) => {
    const board = boardData || { id: boardId };
    createTask.mutate({
      board,
      taskData: {
        ...taskData,
        columnId: column.id,
      },
    });
    setShowCreateTaskModal(false);
  };

  const dragHandleProps = readOnly ? {} : { ...attributes, ...listeners };

  return (
    <section ref={setNodeRef} style={style} className="w-[300px] min-w-[300px] flex flex-col gap-2 shrink-0" dir={dir}>
      <div
        {...dragHandleProps}
        className={`flex items-center justify-between mb-2 select-none ${readOnly ? "" : "cursor-grab active:cursor-grabbing"}`}
      >
        <span style={color ? { color } : {}} className="font-bold text-[14px]">{name}</span>
      </div>

      <div role="list" className="flex flex-col gap-2 flex-1 overflow-y-auto">
        <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
          {tasks?.map((task) => (
            <TaskCard key={task.id} task={task} readOnly={readOnly} />
          ))}
        </SortableContext>
      </div>

      {!readOnly ? (
        <button
          type="button"
          className="py-2 rounded-lg text-[12px] text-slate-400 border border-dashed border-slate-200 hover:border-sky-400 hover:text-sky-500 transition-all cursor-pointer"
          onClick={() => setShowCreateTaskModal(true)}
        >
          <i className="fa-solid fa-plus" /> {t("kanbanPage.addTask")}
        </button>
      ) : null}

      {showCreateTaskModal && (
        <CreateTaskModal
          boardId={boardId}
          columnId={id}
          spaceId={activeSpace?.id || ""}
          spacePrefix={activeSpace?.prefix || activeSpace?.code || ""}
          onSubmit={handleTaskSubmit}
          onClose={() => setShowCreateTaskModal(false)}
        />
      )}
    </section>
  );
};

export default BoardColumn;
