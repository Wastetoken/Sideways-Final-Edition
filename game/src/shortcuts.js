export function matchesGameShortcut(event, ...codes) {
  if (event.defaultPrevented || event.repeat || event.isComposing ||
      event.ctrlKey || event.altKey || event.metaKey || event.shiftKey ||
      !codes.includes(event.code)) return false;
  return ![event.target, document.activeElement].some(element =>
    element?.isContentEditable ||
    element?.closest?.('input, textarea, select, [role="textbox"]'));
}
