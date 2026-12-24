import { DiagramEditor, type EditorSession } from "@scholarkit/diagrams";
import { useEffect, useState } from "react";
import type { Diagram } from "@/lib/diagram";
import { change, type Shelf } from "@/lib/shelf";
import { Differences } from "./Differences";

/** An editor takes a while to open and a lot of memory: the last few stay, with their undo. */
const MOST = 4;

interface EditorsProps {
  shelf: Shelf;
  /** An editor opened, or closed (null). Without one, a diagram can't be saved. */
  onSession: (id: string, session: EditorSession | null) => void;
}

/** The editors of the open tabs, one on screen. */
export function Editors({ shelf, onSession }: EditorsProps) {
  const { diagrams, open, editions } = shelf;
  const [recent, setRecent] = useState<readonly string[]>([]);
  if (open !== null && recent[0] !== open)
    setRecent([open, ...recent.filter((id) => id !== open)].slice(0, MOST));

  const shown = diagrams.filter(({ id }) => id === open || recent.includes(id));
  return (
    <main className="editors" hidden={open === null}>
      {shown.map((diagram) => (
        <Editor
          key={`${diagram.id} ${editions[diagram.id] ?? 0}`}
          diagram={diagram}
          shown={diagram.id === open}
          onSession={onSession}
        />
      ))}
    </main>
  );
}

function Editor({
  diagram: { id, source, differences },
  shown,
  onSession,
}: Omit<EditorsProps, "shelf"> & { diagram: Diagram; shown: boolean }) {
  const [session, setSession] = useState<EditorSession | null>(null);
  useEffect(() => () => onSession(id, null), [id, onSession]);
  return (
    <div className="editor" data-shown={shown} inert={!shown}>
      <DiagramEditor
        source={source}
        takesFiles={false}
        onReady={(ready) => {
          setSession(ready);
          onSession(id, ready);
          if (shown) ready.focus();
        }}
        onChange={(empty, json) => change(id, { source: json, empty, saved: false })}
      />
      {session && differences && (
        <Differences
          differences={differences}
          session={session}
          onClose={() => {
            change(id, { differences: undefined });
            session.focus();
          }}
        />
      )}
    </div>
  );
}
