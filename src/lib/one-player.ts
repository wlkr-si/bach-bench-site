let stopCurrent: (() => void) | undefined;

export function takeTurn(stop: () => void) {
  if (stopCurrent !== stop) stopCurrent?.();
  stopCurrent = stop;
}
