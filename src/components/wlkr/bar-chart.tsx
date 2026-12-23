"use client"

import * as React from "react"
import * as stylex from "@stylexjs/stylex"
import { ChartSwatch, chartHue, useChartHighlight, type ChartLegendSeries } from "@/components/wlkr/chart-legend"
import type { LayoutStyles } from "./layout"
import { chart, color, duration, ease, focus, font, media, radius, shadow, space, text, weight, z } from "./tokens.stylex"

export type BarChartDatum = { id?: string; label: string; value: number | null; series?: ChartLegendSeries; href?: string }
export type BarChartSeries = { name: string; values: (number | null)[] }
type BarChartBase = Omit<React.ComponentProps<"div">, "children" | "dangerouslySetInnerHTML" | "style"> & {
  label: string
  height?: number
  formatValue?: (value: number) => string
  formatTick?: (value: number) => string
  hideLegend?: boolean
  orientation?: "vertical" | "horizontal" | "auto"
  max?: number
  showValues?: boolean
  /** Where the chart sits in its layout: margins, width, flex and grid placement. */
  xstyle?: LayoutStyles
}
export type BarChartProps = BarChartBase & (
  | {
    data: BarChartDatum[]
    series?: undefined
    labels?: undefined
    onPick?: (datum: BarChartDatum, event: React.MouseEvent<Element>) => void
    selected?: string | null
    onDismiss?: () => void
    onActiveChange?: (datum: BarChartDatum | null) => void
    readout?: (datum: BarChartDatum) => React.ReactNode
  }
  | { series: BarChartSeries[]; labels: string[]; data?: undefined; onPick?: undefined; selected?: undefined; onDismiss?: undefined; onActiveChange?: undefined; readout?: undefined }
)

const local = {
  dim: 0.4,
  stagger: `calc(${duration.fast} / 6)`,
  staggerRows: 12,
  leading: 1.3,
  card: "18rem",
}

const wide = "@container (min-width: 480px)"

const grow = stylex.keyframes({
  from: { transform: "scaleY(0)" },
  to: { transform: "scaleY(1)" },
})
const growAcross = stylex.keyframes({
  from: { transform: "scaleX(0)" },
  to: { transform: "scaleX(1)" },
})
const tipIn = stylex.keyframes({
  from: { opacity: 0 },
  to: { opacity: 1 },
})

const styles = stylex.create({
  root: {
    boxSizing: "border-box",
    display: "grid",
    gap: space[3],
    inlineSize: "100%",
    minInlineSize: 0,
    color: color.contentPrimary,
    fontFamily: "inherit",
  },
  plot: {
    position: "relative",
    minInlineSize: 0,
    borderRadius: radius.sm,
    outlineWidth: { default: null, ":focus-visible": focus.width },
    outlineStyle: { default: null, ":focus-visible": "solid" },
    outlineColor: { default: null, ":focus-visible": color.focusRing },
    outlineOffset: { default: null, ":focus-visible": focus.offset },
  },
  svg: { display: "block", inlineSize: "100%", overflow: "visible", direction: "ltr" },
  grid: { stroke: color.chartGrid, strokeWidth: chart.ruleWidth, shapeRendering: "crispEdges" },
  axis: { stroke: color.chartAxis, strokeWidth: chart.ruleWidth, shapeRendering: "crispEdges" },
  tick: { fill: color.chartAxisText, fontSize: text.xs, fontFamily: font.mono, fontVariantNumeric: "tabular-nums" },
  x: { fill: color.chartAxisText, fontSize: text.xs },
  xActive: { fill: color.contentPrimary },
  band: { fill: color.fillSubtle },
  hit: { fill: "none", pointerEvents: "all" },
  bar: {
    clipPath: `inset(0 round ${chart.barRadius} ${chart.barRadius} 0 0)`,
    transformBox: "fill-box",
    transformOrigin: "center bottom",
    transitionProperty: { default: "opacity", [media.reducedMotion]: "none" },
    transitionDuration: duration.fast,
    transitionTimingFunction: ease.out,
    animationName: { default: grow, [media.reducedMotion]: "none" },
    animationDuration: duration.slow,
    animationTimingFunction: ease.out,
    animationFillMode: "backwards",
  },
  delay: (group: number) => ({ animationDelay: `calc(${group} * ${local.stagger})` }),
  dim: { opacity: local.dim },
  barInk: { fill: color.contentPrimary },
  bar1: { fill: color.chart1 },
  bar2: { fill: color.chart2 },
  bar3: { fill: color.chart3 },
  bar4: { fill: color.chart4 },
  bar5: { fill: color.chart5 },
  bar6: { fill: color.chart6 },
  bar7: { fill: color.chart7 },
  bar8: { fill: color.chart8 },
  tip: {
    position: "absolute",
    zIndex: z.overlay,
    display: "grid",
    gap: space["1_5"],
    paddingBlock: space["1_5"],
    paddingInline: space["2_5"],
    backgroundColor: color.surfaceOverlay,
    borderRadius: radius.md,
    boxShadow: shadow.overlay,
    color: color.contentPrimary,
    fontSize: text.xs,
    lineHeight: local.leading,
    whiteSpace: "nowrap",
    pointerEvents: "none",
    translate: `-50% calc(-100% - ${space[2]})`,
    animationName: { default: tipIn, [media.reducedMotion]: "none" },
    animationDuration: duration.fast,
    animationTimingFunction: ease.out,
  },
  tipStart: { translate: `0 calc(-100% - ${space[2]})` },
  tipEnd: { translate: `-100% calc(-100% - ${space[2]})` },
  tipAt: (left: string, top: string) => ({ left, top }),
  tipLabel: { color: color.contentSecondary },
  tipRow: { display: "flex", alignItems: "center", gap: space["1_5"] },
  tipName: { color: color.contentSecondary },
  tipNameCurrent: { color: color.contentPrimary, fontWeight: weight.medium },
  tipValue: {
    marginInlineStart: "auto",
    paddingInlineStart: space[3],
    fontFamily: font.mono,
    fontVariantNumeric: "tabular-nums",
    fontWeight: weight.medium,
  },
  swatch: {
    flex: "none",
    inlineSize: space[2],
    blockSize: space[2],
    borderRadius: radius.xs,
  },
  swatchInk: { backgroundColor: color.contentPrimary },
  swatch1: { backgroundColor: color.chart1 },
  swatch2: { backgroundColor: color.chart2 },
  swatch3: { backgroundColor: color.chart3 },
  swatch4: { backgroundColor: color.chart4 },
  swatch5: { backgroundColor: color.chart5 },
  swatch6: { backgroundColor: color.chart6 },
  swatch7: { backgroundColor: color.chart7 },
  swatch8: { backgroundColor: color.chart8 },
  legend: {
    display: "flex",
    flexWrap: "wrap",
    rowGap: space[1],
    columnGap: space[4],
    margin: 0,
    padding: 0,
    listStyle: "none",
    color: color.contentSecondary,
    fontSize: text.xs,
    lineHeight: local.leading,
  },
  legendItem: { display: "inline-flex", alignItems: "center", gap: space["1_5"] },
  probe: { display: "grid", justifyItems: "start", inlineSize: "max-content", fontSize: text.xs },
  sidewaysPlot: { containerType: "inline-size" },
  rows: {
    display: "grid",
    gridTemplateColumns: { default: "minmax(0, 1fr) auto", [wide]: "fit-content(40%) minmax(0, 1fr) auto" },
    columnGap: space[2],
    direction: "ltr",
    fontSize: text.xs,
    lineHeight: local.leading,
  },
  row: {
    position: "relative",
    display: "grid",
    gridColumn: "1 / -1",
    gridTemplateColumns: "subgrid",
    alignItems: "center",
    paddingBlock: space[1],
    scrollMarginBlock: space[16],
  },
  rowActive: {
    backgroundColor: color.fillSubtle,
    boxShadow: `${space[1]} 0 ${color.fillSubtle}, calc(-1 * ${space[1]}) 0 ${color.fillSubtle}`,
  },
  name: { gridColumn: { default: "1 / -1", [wide]: "1" }, minInlineSize: 0, overflowWrap: "anywhere" },
  lines: {
    display: "grid",
    gridColumn: { default: "1 / -1", [wide]: "2 / -1" },
    gridTemplateColumns: "subgrid",
    alignItems: "center",
  },
  track: { display: "block", blockSize: space[3] },
  across: {
    display: "block",
    blockSize: "100%",
    minInlineSize: chart.ruleWidth,
    borderStartEndRadius: chart.barRadius,
    borderEndEndRadius: chart.barRadius,
    forcedColorAdjust: { default: null, [media.forcedColors]: "none" },
    transformOrigin: "left center",
    transitionProperty: { default: "opacity", [media.reducedMotion]: "none" },
    transitionDuration: duration.fast,
    transitionTimingFunction: ease.out,
    animationName: { default: growAcross, [media.reducedMotion]: "none" },
    animationDuration: duration.slow,
    animationTimingFunction: ease.out,
    animationFillMode: "backwards",
  },
  share: (share: string) => ({ inlineSize: share }),
  acrossInk: { backgroundColor: { default: color.contentPrimary, [media.forcedColors]: "CanvasText" } },
  value: { textAlign: "end", whiteSpace: "nowrap", fontFamily: font.mono, fontVariantNumeric: "tabular-nums" },
  none: { margin: 0, color: color.chartAxisText, fontSize: text.xs },
  tipRowwise: {
    boxSizing: "border-box",
    inlineSize: "max-content",
    maxInlineSize: "100%",
    insetInlineEnd: 0,
    translate: "none",
    whiteSpace: "normal",
    overflowWrap: "anywhere",
    outlineWidth: { default: null, [media.forcedColors]: chart.ruleWidth },
    outlineStyle: { default: null, [media.forcedColors]: "solid" },
  },
  tipBelow: { top: "100%", marginBlockStart: space[1] },
  tipAbove: { bottom: "100%", marginBlockEnd: space[1] },
  wrap: { overflowWrap: "anywhere", minInlineSize: 0 },
  whole: { flex: "none", whiteSpace: "nowrap" },
  keepColor: { forcedColorAdjust: { default: null, [media.forcedColors]: "none" } },
  sr: {
    position: "absolute",
    inlineSize: "1px",
    blockSize: "1px",
    overflow: "hidden",
    clipPath: "inset(50%)",
    whiteSpace: "nowrap",
  },
  hue: (hue: string) => ({ "--wlkr-chart-hue": hue }),
  barHue: { fill: { default: "var(--wlkr-chart-hue)", [media.forcedColors]: "CanvasText" } },
  acrossHue: { backgroundColor: { default: "var(--wlkr-chart-hue)", [media.forcedColors]: "CanvasText" } },
  figure: { fill: color.contentPrimary, fontSize: text.xs, fontFamily: font.mono, fontVariantNumeric: "tabular-nums", pointerEvents: "none" },
  figures: { fontFamily: font.mono, fontVariantNumeric: "tabular-nums" },
  tight: { fontSize: `calc(${text.xs} - 1px)` },
  missing: { stroke: { default: color.chartAxisText, [media.forcedColors]: "CanvasText" }, strokeWidth: chart.lineWidth },
  fade: {
    transitionProperty: { default: "opacity", [media.reducedMotion]: "none" },
    transitionDuration: duration.fast,
    transitionTimingFunction: ease.out,
  },
  pickable: { cursor: "pointer" },
  marked: { display: "flex", alignItems: "center", gap: space["1_5"] },
  nameText: { minInlineSize: 0 },
  pickArea: { outlineStyle: "none" },
  tipInTrack: {
    top: "50%",
    insetInlineEnd: 0,
    translate: "0 -50%",
    paddingBlock: space["0_5"],
    whiteSpace: "nowrap",
  },
  relative: { position: "relative" },
  pickName: {
    outlineStyle: "none",
    color: "inherit",
    cursor: "pointer",
    textDecorationLine: { default: "none", [media.hover]: { default: "none", ":hover": "underline" } },
    textUnderlineOffset: space["0_5"],
    "::after": { content: '""', position: "absolute", inset: 0 },
  },
  card: {
    boxSizing: "border-box",
    inlineSize: "max-content",
    maxInlineSize: `min(${local.card}, 100%)`,
    translate: "none",
    whiteSpace: "normal",
    overflowWrap: "anywhere",
    outlineWidth: { default: null, [media.forcedColors]: chart.ruleWidth },
    outlineStyle: { default: null, [media.forcedColors]: "solid" },
  },
  cardPinned: { pointerEvents: "auto" },
  rowsBeside: { gridTemplateColumns: "max-content minmax(0, 1fr) auto" },
  nameBeside: { gridColumn: "1" },
  linesBeside: { gridColumn: "2 / -1" },
  tipRoom: (room: string) => ({ maxInlineSize: room }),
  tipWrap: { inlineSize: "max-content", whiteSpace: "normal", overflowWrap: "anywhere" },
})

const barFill = [styles.bar1, styles.bar2, styles.bar3, styles.bar4, styles.bar5, styles.bar6, styles.bar7, styles.bar8] as const
const swatchFill = [styles.swatch1, styles.swatch2, styles.swatch3, styles.swatch4, styles.swatch5, styles.swatch6, styles.swatch7, styles.swatch8] as const

const valueFormat = new Intl.NumberFormat("en-US")
const tickFormat = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 })
const defaultValue = (value: number) => valueFormat.format(value)
const defaultTick = (value: number) => tickFormat.format(value)
const read = (value: number | null | undefined) => typeof value === "number" && Number.isFinite(value) ? Math.max(value, 0) : null

function scale(peak: number) {
  const max = peak > 0 ? peak : 1
  const rough = max / 4
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  const unit = rough / magnitude
  const step = (unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 2.5 ? 2.5 : unit <= 5 ? 5 : 10) * magnitude
  const count = Math.max(Math.ceil(max / step - 1e-9), 1)
  return { top: step * count, ticks: Array.from({ length: count + 1 }, (_, i) => Number((step * i).toPrecision(12))) }
}

const PAD_TOP = 8
const PAD_BOTTOM = 22
const PAD_END = 2
const BAR_GAP = 2
const BAR_MAX = 44
const CHAR_WIDTH = 6
const LABEL_GAP = 8
const SPARE = 24
const MARK = 12
const MARK_MIN = 6
const MARK_GAP = 4
const FIGURE_CHAR = 7.2
const FIGURE_GAP = 2
const FIGURE_ROOM = 18
const TARGET = 44
const TIP_MAX = 240
const NAME_HALF = 3.4
const DASH = 8
const SLANT = 50
const SLANT_COS = Math.cos(SLANT * Math.PI / 180)
const SLANT_SIN = Math.sin(SLANT * Math.PI / 180)
const SLANT_ROOMY = 15.5
const SLANT_BAND = 14.5
const SLANT_OVERHANG = 4
const SLANT_SHIFT = 4
const SLANT_DROP = 10
const TIGHT = 11 / 12
const SLANT_GAP = 0.5
const LINE = 11
const WIDE = 480
const TRACK_MIN = 40
const ROW_MARK = 18
const ROW_GAP = 8
const CARD_GAP = 8

const UPRIGHT = 0
const SLANTED = 1
const SIDEWAYS = 2

function columns(width: number, padStart: number, groups: number, perGroup: number) {
  const band = Math.max(width - padStart - PAD_END, 1) / Math.max(groups, 1)
  const gap = perGroup > 1 ? BAR_GAP : 0
  const groupWidth = Math.min(band * 0.7, BAR_MAX * perGroup + gap * (perGroup - 1))
  const barWidth = Math.max((groupWidth - gap * (perGroup - 1)) / perGroup, 1)
  const barStart = (group: number, row: number) => padStart + band * group + (band - groupWidth) / 2 + row * (barWidth + gap)
  return { band, gap, barWidth, barStart }
}

function clear(figures: string[][], char: number, spacing: number, plot: ReturnType<typeof columns>, padStart: number, width: number) {
  const spans = figures.flatMap((group, g) => group.flatMap((figure, s) => figure ? [{ center: plot.barStart(g, s) + plot.barWidth / 2, half: figure.length * char / 2 }] : []))
  return spans.every((span, i) => i === 0
    ? span.center - span.half >= padStart - 6
    : span.half + spans[i - 1].half + spacing <= span.center - spans[i - 1].center)
    && (!spans.length || spans[spans.length - 1].center + spans[spans.length - 1].half <= width + 4)
}

function dodge(figures: string[][], tops: number[][], char: number, plot: ReturnType<typeof columns>, padStart: number, width: number) {
  const spans = figures.flatMap((group, g) => group.flatMap((figure, s) => figure ? [{ g, s, center: plot.barStart(g, s) + plot.barWidth / 2, half: figure.length * char / 2, y: tops[g][s] }] : []))
  const meet = (a: number, b: number) => Math.abs(spans[a].center - spans[b].center) < spans[a].half + spans[b].half + SLANT_GAP
  const last = spans[spans.length - 1]
  if (last && (spans[0].center - spans[0].half < padStart - 6 || last.center + last.half > width + 4)) return null
  if (spans.some((_, i) => i > 1 && meet(i - 2, i))) return null
  const placed: (number | undefined)[] = []
  const lifts = figures.map(group => group.map(() => 0))
  for (const i of spans.map((_, i) => i).sort((a, b) => spans[b].y - spans[a].y)) {
    let y = spans[i].y
    for (;;) {
      const near = [i - 1, i + 1].find(j => placed[j] !== undefined && meet(i, j) && Math.abs(y - placed[j]!) < LINE)
      if (near === undefined) break
      y = placed[near]! - LINE
    }
    if (spans[i].y - y > LINE) return null
    placed[i] = y
    lifts[spans[i].g][spans[i].s] = spans[i].y - y
  }
  return lifts
}

export function BarChart({ label, data, series, labels, height = 220, formatValue = defaultValue, formatTick = defaultTick, hideLegend, orientation = "vertical", max, showValues, onPick, selected, onDismiss, onActiveChange, readout: renderReadout, className, xstyle, ...props }: BarChartProps) {
  const highlighted = useChartHighlight()
  const hintId = React.useId()
  const figureRef = React.useRef<HTMLSpanElement>(null)
  const armed = React.useRef<string | null>(null)
  const pointer = React.useRef("mouse")
  const [figureWidth, setFigureWidth] = React.useState<number | null>(null)
  const plotRef = React.useRef<HTMLDivElement>(null)
  const probeRef = React.useRef<HTMLSpanElement>(null)
  const auto = orientation === "auto"
  const [names, setNames] = React.useState<{ max: number; each: number[] } | null>(null)
  const [layout, setLayout] = React.useState(UPRIGHT)
  const cardRef = React.useRef<HTMLDivElement>(null)
  const [spot, setSpot] = React.useState({ left: 0, top: 0 })
  const [seen, setSeen] = React.useState(selected)
  const reported = React.useRef<string | null>(null)
  const dismiss = React.useRef(onDismiss)
  const [width, setWidth] = React.useState(480)
  const [active, setActive] = React.useState<number | null>(null)

  React.useEffect(() => {
    const node = plotRef.current
    if (!node || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(entries => {
      const next = Math.round(entries[0]?.contentRect.width ?? 0)
      if (next > 0) setWidth(next)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const groups = data ? data.map(datum => datum.label) : labels ?? []
  const nameList = groups.join("\n")
  const rows = data ? [{ name: "Value", values: data.map(datum => datum.value) }] : series ?? []
  const valueAt = (group: number, row: number) => read(rows[row]?.values[group])
  const show = (value: number | null) => value === null ? "—" : formatValue(value)
  const sized = showValues || orientation !== "vertical"
  const shown = sized ? groups.flatMap((_, group) => rows.map((_, row) => show(valueAt(group, row)))) : []
  const valueList = shown.join("\n")

  React.useLayoutEffect(() => {
    const node = plotRef.current
    const probe = probeRef.current
    const figure = figureRef.current
    if (!node || (!probe && !figure) || typeof ResizeObserver === "undefined") return
    const measure = () => {
      if (node.clientWidth <= 0) return
      setWidth(node.clientWidth)
      if (probe) {
        const each = Array.from(probe.children, child => (child as HTMLElement).offsetWidth)
        const max = probe.offsetWidth
        setNames(previous => previous && previous.max === max && previous.each.join() === each.join() ? previous : { max, each })
      }
      if (figure) setFigureWidth(figure.getBoundingClientRect().width)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    if (probe) observer.observe(probe)
    if (figure) observer.observe(figure)
    return () => observer.disconnect()
  }, [orientation, sized, nameList, valueList])

  const multi = !data
  const perGroup = Math.max(rows.length, 1)
  const count = groups.length * rows.length

  const peak = Math.max(0, ...rows.flatMap(row => groups.map((_, group) => read(row.values[group]) ?? 0)))
  const limit = max !== undefined && Number.isFinite(max) && max > 0 ? max : null
  const rounded = scale(limit ?? peak)
  const top = limit ?? rounded.top
  const ticks = rounded.ticks.filter(tick => tick <= top)
  const tickLabels = ticks.map(formatTick)
  const tickRoom = Math.max(1, ...tickLabels.map(text => text.length)) * CHAR_WIDTH + 12
  const longest = Math.max(1, ...groups.map(text => text.length)) * CHAR_WIDTH
  const identified = !!data && data.some(datum => datum.series)
  const figures = showValues ? groups.map((_, group) => rows.map((_, row) => {
    const value = valueAt(group, row)
    return value === null ? "" : formatValue(value)
  })) : []
  const figureLength = Math.max(1, ...figures.flat().map(figure => figure.length))
  const shownLength = Math.max(1, ...shown.map(value => value.length))
  const figureChar = figureWidth ? figureWidth / shownLength : FIGURE_CHAR
  const hasFigures = figures.some(group => group.some(figure => figure))
  const figureNeed = !showValues ? 0 : perGroup > 1 ? perGroup * (figureLength * figureChar + FIGURE_GAP) / 0.7 : figureLength * figureChar
  const need = tickRoom + PAD_END + groups.length * (Math.max(names?.max ?? longest, figureNeed, identified ? MARK : 0) + LABEL_GAP)
  const nameWidths = groups.map((group, g) => names?.each[g] ?? group.length * CHAR_WIDTH)
  const tall = (value: number | null, room: number) => value !== null && value > 0 ? Math.max(Math.min(value, top) / top * room, 1) : 0

  function slantPlan(available: number) {
    if (!groups.length) return null
    for (const nameSize of [12, 11]) {
      const ratio = nameSize / 12
      const room = nameWidths.reduce((room, nameWidth, g) => {
        const share = (g + 0.5) / groups.length
        return Math.max(room, (nameWidth * ratio * SLANT_COS + SLANT_OVERHANG - (available - PAD_END) * share) / (1 - share))
      }, tickRoom)
      const drop = SLANT_DROP + Math.ceil(Math.max(0, ...nameWidths) * ratio * SLANT_SIN) + SLANT_OVERHANG
      const plot = columns(available, room, groups.length, perGroup)
      if (drop > height || plot.band < (nameSize === 12 ? SLANT_ROOMY : SLANT_BAND)) continue
      const found = { room, plot, drop, nameSize, lifts: null as number[][] | null, figureSize: 12, padTop: hasFigures ? FIGURE_ROOM : PAD_TOP }
      if (clear(figures, figureChar, FIGURE_GAP, plot, room, available)) return found
      const tops = groups.map((_, g) => rows.map((_, s) => -tall(valueAt(g, s), Math.max(height - FIGURE_ROOM - LINE, 1))))
      const lifts = dodge(figures, tops, figureChar * TIGHT, plot, room, available)
      if (lifts) return { ...found, lifts, figureSize: 11, padTop: lifts.some(group => group.some(lift => lift > 0)) ? FIGURE_ROOM + LINE : FIGURE_ROOM }
    }
    return null
  }

  const level = !auto || width >= need + (layout > UPRIGHT ? SPARE : 0)
  const fit = level ? null : slantPlan(width - (layout > SLANTED ? SPARE : 0))
  const arrangement = !auto ? orientation === "horizontal" ? SIDEWAYS : UPRIGHT : level ? UPRIGHT : fit ? SLANTED : SIDEWAYS
  if (auto && names !== null && layout !== arrangement) setLayout(arrangement)
  const sideways = arrangement === SIDEWAYS
  const slanted = arrangement === SLANTED
  const slant = slanted ? slantPlan(width) ?? fit : null
  const padStart = slant ? slant.room : tickRoom
  const plot = slant ? slant.plot : columns(width, padStart, groups.length, perGroup)
  const { band, gap, barWidth, barStart } = plot
  const labelEvery = auto ? 1 : Math.max(1, Math.ceil((longest + LABEL_GAP) / band))
  const full = limit ?? (peak > 0 ? peak : 1)
  const roomy = slant ? slant.figureSize === 12 : clear(figures, figureChar, FIGURE_GAP, plot, padStart, width)
  const written = hasFigures && (slanted || roomy)
  const markSize = identified ? Math.min(MARK, Math.floor(band - 1)) : 0
  const marked = markSize >= MARK_MIN
  const padTop = slant ? slant.padTop : written ? FIGURE_ROOM : PAD_TOP
  const markRow = marked ? markSize + MARK_GAP : 0
  const plotHeight = Math.max(height - padTop - (slanted ? 0 : PAD_BOTTOM + markRow), 1)
  const baseline = padTop + plotHeight
  const chartHeight = slant ? baseline + markRow + slant.drop : height
  const nameTop = baseline + markRow + SLANT_DROP
  const besideNeed = (names?.max ?? longest) + (identified ? ROW_MARK : 0) + TRACK_MIN + figureChar * shownLength + ROW_GAP * 2
  const compact = sideways && width < WIDE && width >= besideNeed
  const interactive = !!data && (!!onPick || data.some(datum => datum.href !== undefined))
  const picks = (group: number) => !!data && (!!onPick || data[group]?.href !== undefined)
  const faded = (group: number) => highlighted !== null && identified && data![group].series?.id !== highlighted
  const hueOf = (group: number) => styles.hue(chartHue(data![group].series?.color))

  const barAt = (group: number, row: number) => {
    const value = valueAt(group, row)
    const size = tall(value, plotHeight)
    return { x: barStart(group, row), y: baseline - size, tall: size, value }
  }

  const keyOf = (datum: BarChartDatum) => datum.id ?? datum.label
  const found = selected != null && data ? data.findIndex(datum => keyOf(datum) === selected) : -1
  const pinnedGroup = found >= 0 ? found : null
  if (seen !== selected) {
    setSeen(selected)
    if (selected != null) setActive(null)
  }
  const hover = (index: number) => { if (pinnedGroup === null) setActive(index) }
  const current = active !== null && active < count ? active : pinnedGroup === null ? null : pinnedGroup * perGroup
  const activeGroup = current === null ? null : Math.floor(current / perGroup)
  const activeRow = current === null ? 0 : current % perGroup
  const tip = activeGroup === null ? null : barAt(activeGroup, activeRow)
  const tipX = tip ? tip.x + barWidth / 2 : 0
  const tipY = tip ? Math.max(tip.y, (multi ? 30 + 18 * rows.length : 30) + 8) : 0
  const align = tipX < width * 0.25 ? "start" : tipX > width * 0.75 ? "end" : "center"
  const identity = activeGroup !== null && identified ? data![activeGroup].series : undefined
  const announcement = activeGroup === null || !tip ? "" : groups[activeGroup] + ", " + (multi ? rows[activeRow].name + ": " : "") + (tip.value === null ? "No value" : formatValue(tip.value)) + (identity ? ", " + identity.label : "")
  const tipRoom = align === "start" ? width - tipX : align === "end" ? tipX : Math.min(tipX, width - tipX) * 2
  const custom = renderReadout && data && activeGroup !== null ? renderReadout(data[activeGroup]) : null
  const carded = custom !== null && custom !== undefined && typeof custom !== "boolean"
  const pinned = pinnedGroup !== null && activeGroup === pinnedGroup
  const activeKey = activeGroup === null || !data ? null : keyOf(data[activeGroup])

  React.useEffect(() => {
    dismiss.current = onDismiss
    if (reported.current === activeKey) return
    reported.current = activeKey
    onActiveChange?.(activeKey === null ? null : data![activeGroup!])
  })

  React.useEffect(() => {
    if (pinnedGroup === null) return
    const away = (event: MouseEvent) => {
      if (!event.composedPath().some(node => node instanceof Element && (node.hasAttribute("data-bar-chart") || node.hasAttribute("data-legend")))) dismiss.current?.()
    }
    document.addEventListener("click", away, true)
    return () => document.removeEventListener("click", away, true)
  }, [pinnedGroup])

  React.useLayoutEffect(() => {
    const card = cardRef.current
    const node = plotRef.current
    if (!card || !node || activeGroup === null) return
    const place = () => {
      const space = node.clientWidth
      const wide = card.offsetWidth
      const deep = card.offsetHeight
      let left = space - wide
      let top = 0
      if (sideways) {
        const row = node.querySelector<HTMLElement>(`[data-row="${activeGroup}"]`)
        if (!row) return
        const below = row.offsetTop + row.offsetHeight + CARD_GAP / 2
        const above = row.offsetTop - deep - CARD_GAP / 2
        top = below + deep > node.clientHeight && above >= 0 ? above : below
      } else {
        const bar = barAt(activeGroup, activeRow)
        const after = bar.x + barWidth + CARD_GAP
        const before = bar.x - CARD_GAP - wide
        if (after + wide <= space || before >= 0) {
          left = after + wide <= space ? after : before
          top = Math.min(Math.max(bar.y - CARD_GAP, 0), Math.max(chartHeight - deep, 0))
        } else {
          left = Math.min(Math.max(bar.x + barWidth / 2 - wide / 2, 0), Math.max(space - wide, 0))
          top = bar.y - deep - CARD_GAP >= 0 ? bar.y - deep - CARD_GAP : baseline + CARD_GAP
        }
      }
      left = Math.round(left)
      top = Math.round(top)
      setSpot(previous => previous.left === left && previous.top === top ? previous : { left, top })
    }
    place()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(place)
    observer.observe(card)
    return () => observer.disconnect()
  })

  function pick(group: number, event: React.MouseEvent<Element>, preview = false) {
    const datum = data![group]
    const key = group + "\n" + datum.label + "\n" + (datum.href ?? "")
    if (preview && selected === undefined && event.detail > 0 && pointer.current === "touch" && armed.current !== key) {
      armed.current = key
      event.preventDefault()
      setActive(group)
      return
    }
    setActive(group === pinnedGroup && event.detail > 0 && pointer.current === "touch" ? null : group * perGroup)
    onPick?.(datum, event)
  }

  const inCard = (node: EventTarget | null) => !!node && !!cardRef.current?.contains(node as Node)

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (!count) return
    if (event.key === "Escape") {
      if (inCard(event.target)) plotRef.current?.focus()
      setActive(pinned ? current : null)
      if (pinned) onDismiss?.()
      return
    }
    if (inCard(event.target)) return
    if (activeGroup !== null && picks(activeGroup) && (event.key === "Enter" || (event.key === " " && data![activeGroup].href === undefined))) {
      event.preventDefault()
      plotRef.current?.querySelector(`[data-pick="${activeGroup}"]`)?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: event.ctrlKey, metaKey: event.metaKey, shiftKey: event.shiftKey }))
      return
    }
    let next: number | null = null
    if (event.key === "ArrowRight") next = Math.min((current ?? -1) + 1, count - 1)
    else if (event.key === "ArrowLeft") next = Math.max((current ?? count) - 1, 0)
    else if (sideways && event.key === "ArrowDown") next = current === null ? 0 : current + perGroup < count ? current + perGroup : current
    else if (sideways && event.key === "ArrowUp") next = current === null ? count - perGroup : current >= perGroup ? current - perGroup : current
    else if (event.key === "Home") next = 0
    else if (event.key === "End") next = count - 1
    if (next === null) return
    event.preventDefault()
    setActive(next)
    if (sideways) plotRef.current?.querySelector(`[data-row="${Math.floor(next / perGroup)}"]`)?.scrollIntoView({ block: "nearest" })
  }

  function target(group: number, mark: React.ReactElement) {
    if (!picks(group)) return mark
    const events = {
      "data-pick": group,
      onPointerDown: (event: React.PointerEvent) => { pointer.current = event.pointerType },
      onClick: (event: React.MouseEvent) => pick(group, event, band < TARGET),
    }
    return data![group].href !== undefined
      ? <a key={group} href={data![group].href} tabIndex={-1} {...events} {...stylex.props(styles.pickArea)}>{mark}</a>
      : <g key={group} {...events}>{mark}</g>
  }

  const single = rows.length === 1
  const barTone = (row: number) => single ? styles.barInk : barFill[row % 8]
  const swatchTone = (row: number) => single ? styles.swatchInk : swatchFill[row % 8]
  const sx = stylex.props(styles.root, xstyle)

  const readout = activeGroup === null || !tip || renderReadout ? null : identity
    ? <>
      <span {...stylex.props(styles.tipRow)}>
        <ChartSwatch color={identity.color} mark={identity.mark} />
        <span {...stylex.props(styles.tipName)}>{groups[activeGroup]}</span>
        <span {...stylex.props(styles.tipValue, styles.whole)}>{show(tip.value)}</span>
      </span>
      <span {...stylex.props(styles.tipLabel)}>{identity.label}</span>
    </>
    : multi
    ? <>
      <span {...stylex.props(styles.tipLabel)}>{groups[activeGroup]}</span>
      {rows.map((row, s) => (
        <span key={s} {...stylex.props(styles.tipRow)}>
          <span {...stylex.props(styles.swatch, swatchTone(s), sideways && styles.keepColor)} />
          <span {...stylex.props(styles.tipName, s === activeRow && styles.tipNameCurrent)}>{row.name}</span>
          <span {...stylex.props(styles.tipValue, sideways && styles.whole)}>{show(valueAt(activeGroup, s))}</span>
        </span>
      ))}
    </>
    : <span {...stylex.props(styles.tipRow)}>
      <span {...stylex.props(styles.tipName)}>{groups[activeGroup]}</span>
      <span {...stylex.props(styles.tipValue, sideways && styles.whole)}>{show(tip.value)}</span>
    </span>
  const legend = multi && !hideLegend && rows.length > 0 && (
    <ul {...stylex.props(styles.legend)}>
      {rows.map((row, s) => <li key={s} {...stylex.props(styles.legendItem, sideways && styles.wrap)}><span {...stylex.props(styles.swatch, swatchTone(s), sideways && styles.keepColor)} aria-hidden="true" />{row.name}</li>)}
    </ul>
  )

  const table = (
    <table {...stylex.props(styles.sr)}>
      <caption>{label}</caption>
      <thead>
        <tr>
          <th scope="col">Label</th>
          {identified && <th scope="col">Series</th>}
          {rows.map((row, s) => <th key={s} scope="col">{row.name}</th>)}
        </tr>
      </thead>
      <tbody>
        {groups.map((group, g) => (
          <tr key={g}>
            <th scope="row">{!picks(g) ? group : data![g].href !== undefined
              ? <a href={data![g].href} tabIndex={-1} onClick={event => pick(g, event)}>{group}</a>
              : <button type="button" tabIndex={-1} onClick={event => pick(g, event)}>{group}</button>}</th>
            {identified && <td>{data![g].series?.label}</td>}
            {rows.map((row, s) => <td key={s}>{show(valueAt(g, s))}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  )

  return (
    <div {...props} {...sx} className={className ? `${sx.className ?? ""} ${className}` : sx.className} data-bar-chart={selected === undefined ? undefined : ""}>
      {sideways && legend}
      <div
        ref={plotRef}
        {...stylex.props(styles.plot, sideways && styles.sidewaysPlot)}
        role={interactive || renderReadout || selected !== undefined ? "group" : "img"}
        aria-label={label}
        aria-describedby={interactive ? hintId : undefined}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onFocus={event => { if (count && !inCard(event.target)) setActive(value => value ?? (pinnedGroup === null ? 0 : null)) }}
        onBlur={event => {
          if (event.currentTarget.contains(event.relatedTarget)) return
          armed.current = null
          setActive(null)
        }}
      >
        {sideways ? (
          groups.length === 0 ? <p {...stylex.props(styles.none)}>No data</p> : (
            <div {...stylex.props(styles.rows, compact && styles.rowsBeside)} aria-hidden="true" onPointerLeave={event => { if (event.pointerType === "mouse") setActive(null) }}>
              {groups.map((group, g) => (
                <div
                  key={g}
                  data-row={g}
                  onPointerDown={event => { pointer.current = event.pointerType }}
                  {...stylex.props(styles.row, activeGroup === g && styles.rowActive, identified && styles.fade, faded(g) && styles.dim)}
                  onPointerEnter={event => { if (event.pointerType !== "touch" && count) hover(g * perGroup) }}
                  onClick={() => { if (count && !picks(g)) setActive(value => value !== null && Math.floor(value / perGroup) === g ? value : g * perGroup) }}
                >
                  <span {...stylex.props(styles.name, identified && styles.marked, compact && styles.nameBeside)}>
                    {identified && <ChartSwatch color={data![g].series?.color} mark={data![g].series?.mark} />}
                    {picks(g)
                      ? data![g].href !== undefined
                        ? <a href={data![g].href} tabIndex={-1} data-pick={g} {...stylex.props(styles.pickName, styles.nameText)} onClick={event => pick(g, event)}>{group}</a>
                        : <span data-pick={g} {...stylex.props(styles.pickName, styles.nameText)} onClick={event => pick(g, event)}>{group}</span>
                      : identified ? <span {...stylex.props(styles.nameText)}>{group}</span> : group}
                  </span>
                  <span {...stylex.props(styles.lines, compact && styles.linesBeside)}>
                    {rows.map((row, s) => {
                      const value = valueAt(g, s)
                      return <React.Fragment key={s}>
                        <span {...stylex.props(styles.track, !!data?.[g]?.series && styles.relative)} onPointerEnter={event => { if (event.pointerType !== "touch") hover(g * perGroup + s) }} onClick={() => setActive(g * perGroup + s)}>
                          {value !== null && value > 0 && <span {...stylex.props(styles.across, styles.share(Math.min(value, full) / full * 100 + "%"), styles.delay(Math.min(g, local.staggerRows)), identified ? [hueOf(g), styles.acrossHue] : single ? styles.acrossInk : swatchFill[s % 8], activeGroup !== null && activeGroup !== g && styles.dim)} />}
                          {activeGroup === g && identity && !renderReadout && !compact && <span {...stylex.props(styles.tip, styles.tipInTrack)}>
                            <span {...stylex.props(styles.tipRow)}><ChartSwatch color={identity.color} mark={identity.mark} /><span {...stylex.props(styles.tipName)}>{identity.label}</span></span>
                          </span>}
                        </span>
                        <span {...stylex.props(styles.value)}>{show(value)}</span>
                      </React.Fragment>
                    })}
                  </span>
                  {(multi || compact) && activeGroup === g && readout && <div {...stylex.props(styles.tip, styles.tipRowwise, g < groups.length / 2 ? styles.tipBelow : styles.tipAbove)}>{readout}</div>}
                </div>
              ))}
            </div>
          )
        ) : <>
          <svg
            {...stylex.props(styles.svg)}
            viewBox={"0 0 " + width + " " + chartHeight}
            height={chartHeight}
            aria-hidden="true"
            focusable="false"
            onPointerLeave={event => { if (event.pointerType === "mouse") setActive(null) }}
          >
            {activeGroup !== null && <rect {...stylex.props(styles.band)} x={padStart + band * activeGroup} y={padTop} width={band} height={plotHeight} />}
            {ticks.map((tick, i) => {
              const y = baseline - tick / top * plotHeight
              return <g key={tick}>
                {i > 0 && <line {...stylex.props(styles.grid)} x1={padStart} x2={width - PAD_END} y1={y} y2={y} />}
                <text {...stylex.props(styles.tick)} x={padStart - 8} y={y} dy="0.32em" textAnchor="end">{tickLabels[i]}</text>
              </g>
            })}
            {groups.map((group, g) => rows.map((row, s) => {
              const bar = barAt(g, s)
              if (!bar.tall) return null
              return <rect
                key={g + "-" + s}
                {...stylex.props(styles.bar, styles.delay(g), identified ? [hueOf(g), styles.barHue] : barTone(s), (activeGroup !== null && activeGroup !== g || faded(g)) && styles.dim)}
                x={bar.x}
                y={bar.y}
                width={barWidth}
                height={bar.tall}
              />
            }))}
            <line {...stylex.props(styles.axis)} x1={padStart} x2={width - PAD_END} y1={baseline} y2={baseline} />
            {groups.map((_, g) => rows.map((_, s) => {
              if (valueAt(g, s) !== null) return null
              const center = barStart(g, s) + barWidth / 2
              const half = Math.min(barWidth, DASH) / 2
              return <line key={g + "-" + s} data-missing="" {...stylex.props(styles.missing, styles.fade, faded(g) && styles.dim)} x1={center - half} x2={center + half} y1={baseline - MARK_GAP} y2={baseline - MARK_GAP} />
            }))}
            {written && figures.map((group, g) => group.map((figure, s) => figure && (
              <text key={g + "-" + s} {...stylex.props(styles.figure, !roomy && styles.tight, styles.fade, faded(g) && styles.dim)} x={barStart(g, s) + barWidth / 2} y={barAt(g, s).y - MARK_GAP - (slant?.lifts?.[g][s] ?? 0)} textAnchor="middle">{figure}</text>
            )))}
            {marked && groups.map((_, g) => (
              <g key={g} {...stylex.props(styles.fade, faded(g) && styles.dim)}>
                <ChartSwatch color={data![g].series?.color} mark={data![g].series?.mark} x={padStart + band * g + (band - markSize) / 2} y={baseline + MARK_GAP} width={markSize} height={markSize} />
              </g>
            ))}
            {groups.map((group, g) => {
              if (g % labelEvery !== 0) return null
              const center = padStart + band * g + band / 2
              const half = group.length * NAME_HALF
              const tone = [styles.x, slant?.nameSize === 11 && styles.tight, activeGroup === g && styles.xActive, identified && styles.fade, faded(g) && styles.dim]
              if (!slanted) return <text key={g} {...stylex.props(...tone)} x={identified ? Math.max(Math.min(center, width - half), half) : center} y={height - 6} textAnchor="middle">{group}</text>
              const x = center + SLANT_SHIFT
              const name = <text key={g} data-slant="" {...stylex.props(...tone, picks(g) && styles.pickable)} x={x} y={nameTop} textAnchor="end" transform={`rotate(-${SLANT} ${x} ${nameTop})`} onPointerEnter={() => hover(g * perGroup)}>{group}</text>
              return target(g, name)
            })}
            {groups.map((group, g) => rows.map((row, s) => {
              const bar = barAt(g, s)
              const start = s === 0 ? padStart + band * g : bar.x - gap / 2
              const end = s === rows.length - 1 ? padStart + band * (g + 1) : bar.x + barWidth + gap / 2
              const area = <rect key={g + "-" + s} {...stylex.props(styles.hit, picks(g) && styles.pickable)} x={start} y={padTop} width={Math.max(end - start, 0)} height={plotHeight + markRow} onPointerEnter={() => hover(g * perGroup + s)} />
              return target(g, area)
            }))}
          </svg>
          {tip && activeGroup !== null && !renderReadout && (
            <div {...stylex.props(styles.tip, align === "start" && styles.tipStart, align === "end" && styles.tipEnd, styles.tipAt(tipX + "px", tipY + "px"), !!identity && [styles.tipWrap, styles.tipRoom(Math.min(tipRoom, TIP_MAX) + "px")])} aria-hidden="true">
              {readout}
            </div>
          )}
        </>}
        {carded && (
          <div ref={cardRef} {...stylex.props(styles.tip, styles.card, pinned && styles.cardPinned, styles.tipAt(spot.left + "px", spot.top + "px"))} inert={!pinned} data-readout="">{custom}</div>
        )}
      </div>
      {!sideways && legend}
      {orientation !== "vertical" && (
        <span {...stylex.props(styles.sr)} aria-hidden="true">
          <span ref={probeRef} {...stylex.props(styles.probe)}>{groups.map((group, g) => <span key={g}>{group}</span>)}</span>
        </span>
      )}
      {sized && (
        <span {...stylex.props(styles.sr)} aria-hidden="true">
          <span ref={figureRef} {...stylex.props(styles.probe, styles.figures)}>{shown.map((value, i) => <span key={i}>{value}</span>)}</span>
        </span>
      )}
      {interactive && <span id={hintId} {...stylex.props(styles.sr)}>Arrow keys move between bars. Enter picks the current one.</span>}
      <span {...stylex.props(styles.sr)} aria-live="polite">{announcement}</span>
      <div {...stylex.props(styles.sr)}>{table}</div>
    </div>
  )
}
