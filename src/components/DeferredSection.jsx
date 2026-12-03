import { Suspense, useEffect, useRef, useState } from "react";
import {
  activateAllDeferredSections,
  isDeferredForceActive,
  subscribeDeferredActivation,
} from "../utils/deferredSections.js";

export default function DeferredSection({ id, minHeight = 520, children }) {
  const [active, setActive] = useState(() => isDeferredForceActive());
  const placeholderRef = useRef(null);

  useEffect(() => {
    if (active) return undefined;

    const activate = () => setActive(true);

    if (isDeferredForceActive() || window.location.hash || !("IntersectionObserver" in window)) {
      activateAllDeferredSections();
      const timer = setTimeout(activate, 0);
      return () => clearTimeout(timer);
    }

    const el = placeholderRef.current;
    if (!el) return undefined;

    const unsubscribe = subscribeDeferredActivation(activate);
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setActive(true);
          io.disconnect();
          unsubscribe();
        }
      },
      { rootMargin: "900px 0px" },
    );
    io.observe(el);

    return () => {
      io.disconnect();
      unsubscribe();
    };
  }, [active]);

  const placeholder = (
    <div
      ref={placeholderRef}
      data-deferred-target={id}
      style={{ minHeight }}
      aria-hidden="true"
    />
  );

  if (!active) return placeholder;

  return <Suspense fallback={placeholder}>{children}</Suspense>;
}
