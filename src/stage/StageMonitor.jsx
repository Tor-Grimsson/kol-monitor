// StageMonitor — the Stage's picture, standing on the board: a hairline, the same space on every side of the screen, and
// an in jack and an out jack in one row under it. What is patched into `in` is what the screen shows, and `out` passes
// it on. It has no plate: it is not a rack module. The broadcast set it replaced (screws, grilles, picture knobs) is in
// `_local/retired/006-stage-bezel/`. Until it is resized its height falls out of the screen's aspect.
export default function StageMonitor({ aspect = '16 / 9', style, jackIn, jackOut, children }) {
  return (
    <div data-stage-monitor className="flex flex-col gap-3 border border-ui-line p-3" style={style}>
      <div data-stage-screen className="relative w-full overflow-hidden" style={style?.height === undefined ? { aspectRatio: aspect } : { flex: 1, minHeight: 0 }}>{children}</div>
      <div className="flex items-center justify-between">{jackIn}{jackOut}</div>
    </div>
  )
}
