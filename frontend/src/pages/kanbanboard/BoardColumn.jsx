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
    <section ref={setNodeRef} style={style} className="flex max-h-full w-[min(84vw,300px)] min-w-[min(84vw,300px)] shrink-0 snap-start flex-col gap-2" dir={dir}>
      <div
        {...dragHandleProps}
        className={`mb-2 flex min-h-10 items-center justify-between select-none ${readOnly ? "" : "cursor-grab active:cursor-grabbing"}`}
      >
        <span style={color ? { color } : {}} className="font-bold text-[14px]">{name}</span>
      </div>

      <div role="list" className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
        <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
          {tasks?.map((task) => (
            <TaskCard key={task.id} task={task} readOnly={readOnly} />
          ))}
        </SortableContext>
      </div>

      {!readOnly ? (
        <button
          type="button"
          className="min-h-10 rounded-lg border border-dashed border-slate-200 py-2 text-[12px] text-slate-400 transition-all hover:border-sky-400 hover:text-sky-500 cursor-pointer"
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
