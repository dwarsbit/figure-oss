import { useEffect, useRef } from "react";
import { toast, useToast } from "@/lib/toast";

/** The line at the bottom of the window. */
export function Toaster() {
  const shown = useToast();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // As a popover it is over an open dialog too; hiding first puts it over a newer one.
    ref.current?.hidePopover();
    if (shown) ref.current?.showPopover();
  }, [shown]);
  return (
    <div className="toaster" role="status" ref={ref} popover="manual">
      {shown && (
        <div>
          {shown.text}
          {shown.action && (
            <button
              type="button"
              onClick={() => {
                shown.action?.run();
                toast(null);
              }}
            >
              {shown.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
