import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { useLocation, useNavigationType } from "react-router";

const STORAGE_KEY = "react-router-scroll-manager";
const MAX_ENTRIES = 100;
const RETRY_TIMEOUT_MS = 5000;

// React 18 warns about useLayoutEffect during server rendering.
const useIsomorphicLayoutEffect =
  typeof document === "undefined" ? useEffect : useLayoutEffect;

/** Scroll position of each history entry, kept across reloads. */
const positions = loadPositions();
let isFreshVisit = checkFreshVisit();

/**
 * Makes scrolling behave like a normal multi-page website:
 * - new page: starts at the top
 * - Back / Forward / reload: returns to the previous position
 * - link with a #hash: scrolls to that element
 *
 * Call it once, in a component inside the router that wraps every page.
 * Pass a ref only if an element scrolls instead of the window.
 *
 * To keep the position on one navigation:
 *   <Link to="?tab=2" state={{ preserveScroll: true }}>
 */
export function useScrollManager(
  containerRef?: RefObject<HTMLElement | null>,
): void {
  const location = useLocation();
  const navigationType = useNavigationType();

  const { key, pathname, search, hash } = location;
  const entryId = `${key}|${pathname}${search}${hash}`;
  const entryIdRef = useRef<string | null>(entryId);

  // Record positions while scrolling. Reading them after a navigation is too
  // late: the new page is already rendered and may be shorter.
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    const previous = history.scrollRestoration;
    history.scrollRestoration = "manual";

    // Capturing on window also covers a container that mounts later, for
    // example after a loading screen.
    window.addEventListener(
      "scroll",
      ({ target }) => {
        const scroller = getScroller(containerRef);
        const currentId = entryIdRef.current;
        if (currentId && target === (containerRef ? scroller : document)) {
          positions.set(currentId, scroller.scrollTop);
        }
      },
      { capture: true, passive: true, signal },
    );
    window.addEventListener("pagehide", savePositions, { signal });
    document.addEventListener("visibilitychange", savePositions, { signal });

    return () => {
      controller.abort();
      history.scrollRestoration = previous;
    };
  }, [containerRef]);

  // While a <Suspense> above the hook shows its fallback, React hides the page
  // and runs this cleanup. The hidden page is shorter, so the browser scrolls up:
  // don't record that as the user's position.
  useIsomorphicLayoutEffect(() => {
    entryIdRef.current = entryId;
    return () => {
      entryIdRef.current = null;
    };
  }, [entryId]);

  // Layout effect: runs before the browser paints, so there is no visible jump.
  useIsomorphicLayoutEffect(() => {
    // React Router gives the first entry of every visit the key "default".
    // On a fresh visit (not a reload or Back), drop the old visit's position.
    if (isFreshVisit) positions.delete(entryId);
    isFreshVisit = false;

    // "instant" overrides any `scroll-behavior: smooth` in the CSS.
    // jsdom has no scrollTo or scrollIntoView: "?.()" keeps unit tests working.
    const scrollTo = (top: number) =>
      getScroller(containerRef).scrollTo?.({
        top,
        left: 0,
        behavior: "instant",
      });
    const getTop = () => getScroller(containerRef).scrollTop;

    const saved = positions.get(entryId);
    if (navigationType === "POP" && saved !== undefined) {
      return retryUntilDone(() => {
        scrollTo(saved);
        return Math.abs(getTop() - saved) <= 1;
      });
    }

    if (navigationType !== "POP" && location.state?.preserveScroll) {
      positions.set(entryId, getTop());
      return;
    }

    if (hash) {
      const scrollToTarget = () => {
        const target = document.getElementById(decodeHash(hash));
        target?.scrollIntoView?.();
        return target !== null;
      };
      if (scrollToTarget()) return;
      scrollTo(0);
      return retryUntilDone(scrollToTarget);
    }

    scrollTo(0);
    // entryId changes on every navigation and covers the other values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entryId, containerRef]);
}

function getScroller(containerRef?: RefObject<HTMLElement | null>): Element {
  return (
    containerRef?.current ??
    document.scrollingElement ??
    document.documentElement
  );
}

/**
 * Content that loads late (data, images) can leave the page too short to reach
 * the target, so try again each frame. Stops on success, on timeout, or as soon
 * as the user interacts, so it never fights them. Returns a cleanup function.
 */
function retryUntilDone(attempt: () => boolean) {
  if (attempt()) return;

  const controller = new AbortController();
  const { signal } = controller;
  const deadline = performance.now() + RETRY_TIMEOUT_MS;
  const stop = () => controller.abort();

  const tick = () => {
    if (signal.aborted) return;
    if (attempt() || performance.now() > deadline) stop();
    else requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) {
    window.addEventListener(type, stop, { passive: true, signal });
  }
  return stop;
}

function decodeHash(hash: string) {
  const id = hash.slice(1);
  try {
    return decodeURIComponent(id);
  } catch {
    return id;
  }
}

function loadPositions(): Map<string, number> {
  try {
    return new Map(JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "[]"));
  } catch {
    return new Map(); // storage blocked, corrupted, or no browser (SSR)
  }
}

function checkFreshVisit() {
  try {
    const [navigation] = performance.getEntriesByType(
      "navigation",
    ) as PerformanceNavigationTiming[];
    return navigation?.type === "navigate";
  } catch {
    return false; // no browser (SSR)
  }
}

function savePositions() {
  try {
    const recent = [...positions].slice(-MAX_ENTRIES);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(recent));
  } catch {
    // Storage blocked or full: restoring still works until the next reload.
  }
}
