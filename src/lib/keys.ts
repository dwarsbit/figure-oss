const mac = /Mac|iPhone|iPad/.test(navigator.platform);

/** The modifier as the reader's system writes it: ⌘ before the key, or Ctrl+. */
export const MOD = mac ? "⌘" : "Ctrl+";

/** Whether a key press asks to save. */
export const isSave = (event: KeyboardEvent): boolean =>
  (mac ? event.metaKey : event.ctrlKey) &&
  !event.altKey &&
  !event.shiftKey &&
  event.key.toLowerCase() === "s";
