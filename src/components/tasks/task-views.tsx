"use client";

import { useState } from "react";
import type { TaskView } from "@/lib/task-ui";
import { TaskBoard, type BoardViewer } from "@/components/tasks/task-board";
import { TaskTable } from "@/components/tasks/task-table";
import type { AssigneeOption } from "@/components/tasks/edit-task-controls";

type Mode = "board" | "table";

export function TaskViews({
  tasks,
  viewer,
  showBranch = false,
  defaultMode = "board",
  assigneesByBranch = {},
}: {
  tasks: TaskView[];
  viewer: BoardViewer;
  showBranch?: boolean;
  defaultMode?: Mode;
  /** Branch id → people who can be assigned (for edit UI). */
  assigneesByBranch?: Record<string, AssigneeOption[]>;
}) {
  const [mode, setMode] = useState<Mode>(defaultMode);

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <div className="inline-flex rounded-lg border border-zinc-300 bg-white p-0.5 text-sm">
          <button
            type="button"
            onClick={() => setMode("board")}
            className={`rounded-md px-3 py-1.5 font-medium transition ${
              mode === "board"
                ? "bg-ink text-white"
                : "text-ink-muted hover:bg-brand-soft"
            }`}
          >
            Board
          </button>
          <button
            type="button"
            onClick={() => setMode("table")}
            className={`rounded-md px-3 py-1.5 font-medium transition ${
              mode === "table"
                ? "bg-ink text-white"
                : "text-ink-muted hover:bg-brand-soft"
            }`}
          >
            Table
          </button>
        </div>
      </div>

      {mode === "board" ? (
        <TaskBoard
          tasks={tasks}
          viewer={viewer}
          showBranch={showBranch}
          assigneesByBranch={assigneesByBranch}
        />
      ) : (
        <TaskTable
          tasks={tasks}
          viewer={viewer}
          showBranch={showBranch}
          assigneesByBranch={assigneesByBranch}
        />
      )}
    </div>
  );
}
