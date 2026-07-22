/**
 * Run `tick` immediately (optional) and on an interval, but only while the
 * document is visible — saves DB/network when the tab is in the background.
 */
export function startVisiblePoll(
  tick: () => void,
  intervalMs: number,
  opts: { runImmediately?: boolean } = {},
): () => void {
  let timer: ReturnType<typeof setInterval> | null = null;

  const stop = () => {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  };

  const start = () => {
    stop();
    timer = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        return;
      }
      tick();
    }, intervalMs);
  };

  const onVisibility = () => {
    if (document.visibilityState === "visible") {
      tick();
      start();
    } else {
      stop();
    }
  };

  if (opts.runImmediately !== false) tick();
  start();
  document.addEventListener("visibilitychange", onVisibility);

  return () => {
    stop();
    document.removeEventListener("visibilitychange", onVisibility);
  };
}
