"use client"

import * as React from "react"
import * as stylex from "@stylexjs/stylex"
import type { LayoutStyles } from "./layout"
import { chart, color, control, duration, ease, focus, media, press, radius, space, weight } from "./tokens.stylex"

export type ChartColor = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8
export type ChartMark = React.ReactNode
export type ChartLegendSeries = { id: string; label: string; color?: ChartColor | (string & {}); mark?: ChartMark }
export type ChartLegendProps = Omit<React.ComponentProps<"ul">, "children" | "style"> & {
  series: readonly ChartLegendSeries[]
  selected?: readonly string[]
  onSelectedChange?: (ids: string[]) => void
  /** Where the legend sits in its layout: margins, width, flex and grid placement. */
  xstyle?: LayoutStyles
}

const colors: readonly ChartColor[] = [1, 2, 3, 4, 5, 6, 7, 8]
const shapes: Record<ChartColor, string> = {
  1: "M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0Z",
  2: "M1 1h14v14H1Z",
  3: "M8 0l8 8-8 8-8-8Z",
  4: "M8 0l8 15H0Z",
  5: "M4 0h8l4 8-4 8H4L0 8Z",
  6: "M0 1h16L8 16Z",
  7: "M5 0h6v5h5v6h-5v5H5v-5H0V5h5Z",
  8: "M8 0l2.5 5.5 5.5 2.5-5.5 2.5L8 16l-2.5-5.5L0 8l5.5-2.5Z",
}
const dash = "M1 6h14v4H1Z"

/** Effects only ChartLegend has. Everything else comes from the tokens. */
const local = {
  /** Series other than the highlighted one fade to this. */
  dim: 0.55,
  off: 0.45,
  leading: 1.3,
}

const styles = stylex.create({
  root: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: space[1],
    padding: 0,
    margin: 0,
    listStyle: "none",
    fontFamily: "inherit",
  },
  item: {
    WebkitTapHighlightColor: "transparent",
    touchAction: "manipulation",
    userSelect: "none",
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    gap: control.gapXs,
    minInlineSize: 0,
    minBlockSize: control.hXs,
    maxInlineSize: "100%",
    paddingBlock: 0,
    paddingInline: control.pxXs,
    borderRadius: radius.md,
    // A mouse press keeps the hover fill, as hover comes later in the cascade; a touch press shows the active fill.
    backgroundColor: { default: "transparent", ":active": color.fillActive, [media.hover]: { default: null, ":hover": color.fillHover } },
    color: color.contentPrimary,
    fontFamily: "inherit",
    fontSize: control.textXs,
    fontWeight: weight.medium,
    lineHeight: local.leading,
    textAlign: "start",
    overflowWrap: "anywhere",
    transitionProperty: { default: "background-color, opacity, transform", [media.reducedMotion]: "none" },
    transitionDuration: duration.fast,
    transitionTimingFunction: ease.out,
    transform: { default: null, ":active": { default: `scale(${press.scale})`, [media.reducedMotion]: "none" } },
    outlineWidth: { default: null, ":focus-visible": focus.width },
    outlineStyle: { default: null, ":focus-visible": "solid" },
    outlineColor: { default: null, ":focus-visible": color.focusRing },
    outlineOffset: { default: null, ":focus-visible": focus.offset },
  },
  dimmed: { opacity: local.dim },
  shape: {
    display: "block",
    flex: "none",
    inlineSize: chart.pointSize,
    blockSize: chart.pointSize,
  },
  swatch: { display: "block", flex: "none", overflow: "visible" },
  swatchSize: { inlineSize: space[3], blockSize: space[3] },
  hue: (hue: string) => ({ "--wlkr-chart-hue": hue }),
  hued: {
    color: { default: "var(--wlkr-chart-hue)", [media.forcedColors]: "CanvasText" },
    fill: "currentColor",
    forcedColorAdjust: { default: null, [media.forcedColors]: "none" },
  },
  entry: { display: "flex", minInlineSize: 0, maxInlineSize: "100%" },
  button: { margin: 0, borderWidth: 0, borderStyle: "none", borderColor: "currentColor", cursor: "pointer" },
  on: {
    backgroundColor: { default: color.fillSecondary, [media.hover]: { default: null, ":hover": color.fillActive } },
    textDecorationLine: { default: null, [media.forcedColors]: "underline" },
  },
  off: { color: color.contentTertiary },
  offMark: { opacity: local.off },
  reset: { color: color.contentSecondary },
})

const HighlightContext = React.createContext<{
  highlighted: string | null
  setHighlighted: (id: string | null) => void
} | null>(null)

/** Connects a legend and its plot. ChartCard supplies it for its contents. */
export function ChartLegendScope({ children }: { children: React.ReactNode }) {
  const [highlighted, setHighlighted] = React.useState<string | null>(null)
  return <HighlightContext.Provider value={{ highlighted, setHighlighted }}>{children}</HighlightContext.Provider>
}

export function useChartHighlight() {
  return React.useContext(HighlightContext)?.highlighted ?? null
}

export function chartColor(index: number, color?: ChartColor) {
  return color ?? colors[index % colors.length]
}

export function ChartMarker({ color, className }: { color: ChartColor; className?: string }) {
  return <path className={className} fill={`var(--wlkr-chart-${color})`} d={shapes[color]} vectorEffect="non-scaling-stroke" />
}

export function chartHue(color?: ChartColor | (string & {})) {
  if (typeof color === "number") return `var(--wlkr-chart-${color})`
  return color || "var(--wlkr-chart-axis-text)"
}

export function ChartSwatch({ color, mark, muted, xstyle, ...props }: Omit<React.ComponentProps<"svg">, "children" | "color" | "style" | "className"> & {
  color?: ChartColor | (string & {})
  mark?: ChartMark
  muted?: boolean
  /** Where the swatch sits in its layout: margins, flex and grid placement. */
  xstyle?: LayoutStyles
}) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" {...props} {...stylex.props(styles.swatch, props.width === undefined && styles.swatchSize, styles.hue(chartHue(color)), styles.hued, muted && styles.offMark, xstyle)}>
      {mark == null || typeof mark === "string" ? <path d={mark || (typeof color === "number" && shapes[color]) || dash} /> : mark}
    </svg>
  )
}

export function ChartLegend({ series, selected = [], onSelectedChange, className, xstyle, ...props }: ChartLegendProps) {
  const scope = React.useContext(HighlightContext)
  const [hovered, setHovered] = React.useState<string | null>(null)
  const [focused, setFocused] = React.useState<string | null>(null)
  const [tapped, setTapped] = React.useState<string | null>(null)
  const listId = React.useId()
  const touched = React.useRef(false)
  const pointed = hovered ?? focused ?? tapped
  const highlighted = series.some(entry => entry.id === pointed) && (!selected.length || selected.includes(pointed!)) ? pointed : null
  const setSharedHighlight = scope?.setHighlighted

  React.useEffect(() => {
    setSharedHighlight?.(highlighted)
    return () => setSharedHighlight?.(null)
  }, [highlighted, setSharedHighlight])

  React.useEffect(() => {
    if (tapped === null) return
    const release = (event: PointerEvent) => { if ((event.target as Element).closest("[data-legend]")?.getAttribute("data-legend") !== listId) setTapped(null) }
    document.addEventListener("pointerdown", release)
    return () => document.removeEventListener("pointerdown", release)
  }, [tapped, listId])

  if (series.length < 2 && !onSelectedChange) return null

  const custom = series.some(entry => entry.mark != null || typeof entry.color === "string")

  function choose(id: string) {
    const byTouch = touched.current
    touched.current = false
    const shown = !selected.length || (selected.length > 1 && selected.includes(id))
    if (byTouch && shown && tapped !== id) {
      setTapped(id)
      return
    }
    if (byTouch) setFocused(null)
    setTapped(null)
    onSelectedChange?.(selected.includes(id) ? selected.filter(entry => entry !== id) : [...selected, id])
  }

  const sx = stylex.props(styles.root, xstyle)
  return (
    <ul {...props} {...sx} data-legend={onSelectedChange ? listId : undefined} className={className ? `${sx.className ?? ""} ${className}` : sx.className} role="list" aria-label={props["aria-label"] ?? "Series"}>
      {series.map(({ id, label, color, mark }, index) => {
        const off = selected.length > 0 && !selected.includes(id)
        const key = custom
          ? <ChartSwatch color={color} mark={mark} muted={off} />
          : <svg {...stylex.props(styles.shape, off && styles.offMark)} aria-hidden="true" viewBox="0 0 16 16"><ChartMarker color={chartColor(index, color as ChartColor | undefined)} /></svg>
        const entry = stylex.props(styles.item, onSelectedChange && styles.button, off && styles.off, selected.includes(id) && styles.on, highlighted !== null && highlighted !== id && styles.dimmed)
        const hover = {
          onPointerEnter: (event: React.PointerEvent) => { if (event.pointerType === "mouse") setHovered(id) },
          onPointerLeave: () => setHovered(null),
          onBlur: () => setFocused(null),
        }
        if (!onSelectedChange) return (
          <li key={id} tabIndex={0} {...entry} {...hover} onFocus={() => setFocused(id)}>
            {key}
            {label}
          </li>
        )
        return (
          <li key={id} {...stylex.props(styles.entry)}>
            <button type="button" aria-pressed={selected.includes(id)} {...entry} {...hover}
              onFocus={event => { if (event.currentTarget.matches(":focus-visible")) setFocused(id) }}
              onPointerDown={event => { touched.current = event.pointerType !== "mouse" }}
              onClick={() => choose(id)}
            >
              {key}
              {label}
            </button>
          </li>
        )
      })}
      {onSelectedChange && selected.length > 0 && (
        <li {...stylex.props(styles.entry)}>
          <button type="button" {...stylex.props(styles.item, styles.button, styles.reset)} onClick={event => {
            event.currentTarget.closest("ul")?.querySelector("button")?.focus()
            setTapped(null)
            onSelectedChange([])
          }}>Show all</button>
        </li>
      )}
    </ul>
  )
}
