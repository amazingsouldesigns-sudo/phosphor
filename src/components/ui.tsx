/** Crosshair "+" marks sitting on a panel's four corners — the reference site's
 * button/frame treatment. Parent needs `position: relative`. */
export function Corners({ color }: { color?: string }) {
  const style = color ? { color } : undefined;
  return (
    <>
      <span className="corner-mark" style={{ ...style, top: -5, left: -5 }} />
      <span className="corner-mark" style={{ ...style, top: -5, right: -5 }} />
      <span className="corner-mark" style={{ ...style, bottom: -5, left: -5 }} />
      <span className="corner-mark" style={{ ...style, bottom: -5, right: -5 }} />
    </>
  );
}

/** Animated equalizer bars, the "audio" mark next to the wordmark. */
export function Eq() {
  return (
    <span className="eq" aria-hidden>
      {[0, 1, 2, 3, 4].map((i) => (
        <i key={i} style={{ animationDelay: `${i * 0.13}s` }} />
      ))}
    </span>
  );
}

/** Three-bar logo glyph. */
export function Mark() {
  return (
    <span aria-hidden className="flex items-end gap-[2px]">
      <span className="h-3 w-[5px] bg-[var(--fg)]" style={{ clipPath: "polygon(0 0, 100% 15%, 100% 100%, 0 100%)" }} />
      <span className="h-3 w-[5px] bg-[var(--fg)]" style={{ clipPath: "polygon(0 15%, 100% 0, 100% 100%, 0 100%)" }} />
      <span className="h-3 w-[5px] bg-[var(--fg)]" style={{ clipPath: "polygon(0 0, 100% 15%, 100% 100%, 0 100%)" }} />
    </span>
  );
}
