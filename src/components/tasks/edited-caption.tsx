import type { TaskView } from "@/lib/task-ui";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** Trust / conflict caption: who last corrected job details. */
export function EditedCaption({ task }: { task: TaskView }) {
  if (!task.editedBy || !task.editedAt) return null;
  return (
    <p className="rounded-md border border-amber-100 bg-amber-50/70 px-2 py-1 text-[10px] leading-snug text-amber-900/80">
      Last edited by{" "}
      <span className="font-semibold">{task.editedBy.name}</span>
      {" · "}
      {formatDate(task.editedAt)}
      <span className="mt-0.5 block text-amber-800/60">
        Use this if details conflict with what was assigned earlier.
      </span>
    </p>
  );
}
