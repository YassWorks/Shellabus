/** Whether a key press belongs to a text field, a menu or a browser shortcut instead of the page. */
export function isTyping(event: KeyboardEvent): boolean {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return true;
  const target = event.target as HTMLElement;
  if (target.closest?.("[role=dialog], [role=alertdialog], [role=menu], [role=listbox]")) {
    return true;
  }
  if (target.isContentEditable || target.matches?.("textarea, select")) return true;
  return target instanceof HTMLInputElement && !/^(radio|checkbox|range)$/.test(target.type);
}

/** Whether the focused element does something of its own when Enter is pressed. */
export const usesEnter = (event: KeyboardEvent) =>
  (event.target as HTMLElement).closest?.("button, a, summary, [role=combobox]") !== null;
