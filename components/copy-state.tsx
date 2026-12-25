import { COPY_STATE_LABELS, type CopyState } from "@/lib/types";

export function CopyStateLabel({ state }: { state: CopyState }) {
  return (
    <span className="state" data-state={state}>
      {COPY_STATE_LABELS[state]}
    </span>
  );
}
