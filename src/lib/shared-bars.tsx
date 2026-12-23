import { options } from 'preact';
import { useEffect, useRef, type MouseEvent, type ReactNode, type RefObject } from 'react';
import { createRoot } from 'react-dom/client';
import * as stylex from '@stylexjs/stylex';
import { BarChart } from '@/components/wlkr/bar-chart';
import { ChartLegend, ChartLegendScope } from '@/components/wlkr/chart-legend';
import { isOutline, shapePath } from './lab-shape.mjs';
import '../styles/bars.css';

type Lab = { name: string; slug: string; color: string; shape: string };
type Bar = { id: string; label: string; value: number | null; href: string; lab: Lab; color: string };
type Props = {
  label: string;
  height: number;
  bars: Bar[];
  selected: string | null;
  facts: (id: string) => string;
  labs: Lab[];
  labsOn: string[];
  onLabs: (slugs: string[]) => void;
  onExclude: (slug: string) => void;
  onPick: (id: string) => void;
  onClear: () => void;
  onDismiss: () => void;
  onShow: (id: string) => void;
};

const prepare = options.vnode;
options.vnode = (node) => {
  const props = node.props as Record<string, unknown>;
  if (typeof node.type === 'string' && 'tabIndex' in props) {
    props.tabindex = props.tabIndex;
    delete props.tabIndex;
  }
  prepare?.(node);
};

const styles = stylex.create({ labs: { marginInlineStart: 'var(--labs-start)' } });

const marks = new Map<string, ReactNode>();
function markOf(shape: string) {
  if (!marks.has(shape)) {
    const outline = isOutline(shape) && { fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinejoin: 'round' as const };
    marks.set(shape, <path d={shapePath(shape, 5.6)} transform="translate(8 8)" {...outline} />);
  }
  return marks.get(shape);
}

function Facts({ id, html, pinned, keyed }: { id: string; html: string; pinned: boolean; keyed: RefObject<boolean> }) {
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (pinned || keyed.current) card.current?.scrollIntoView({ block: 'nearest' });
  }, [id, pinned, keyed]);
  return <div ref={card} className="facts" dangerouslySetInnerHTML={{ __html: html }} />;
}

function Bars({ label, height, bars, selected, facts, labs, labsOn, onLabs, onExclude, onPick, onClear, onDismiss, onShow }: Props) {
  const keyed = useRef(false);
  const closed = useRef(false);
  const reopen = () => { closed.current = false; };
  function exclude(event: MouseEvent<HTMLElement>) {
    const name = event.altKey && (event.target as Element).closest('button')?.textContent;
    const lab = labs.find((entry) => entry.name === name);
    if (!lab) return;
    event.stopPropagation();
    onExclude(lab.slug);
  }
  return (
    <ChartLegendScope>
      <div onClickCapture={exclude}>
        <ChartLegend
          aria-label="Labs"
          xstyle={styles.labs}
          series={labs.map(({ slug, name, color, shape }) => ({ id: slug, label: name, color, mark: markOf(shape) }))}
          selected={labsOn}
          onSelectedChange={onLabs}
        />
      </div>
      <div
        onPointerOverCapture={reopen}
        onFocusCapture={reopen}
        onKeyDownCapture={reopen}
        onPointerMove={() => { keyed.current = false; }}
        onClick={(event) => {
          if (!event.defaultPrevented && !(event.target as Element).closest('a, .facts')) onClear();
        }}
        onKeyDown={(event) => {
          keyed.current = true;
          if (event.key !== 'Escape') return;
          closed.current = true;
          onClear();
        }}
      >
        <BarChart
          label={label}
          data={bars.map((bar) => ({
            id: bar.id,
            label: bar.label,
            value: bar.value,
            href: bar.href,
            series: { id: bar.lab.slug, label: bar.lab.name, color: bar.color, mark: markOf(bar.lab.shape) },
          }))}
          height={height}
          max={100}
          orientation="auto"
          showValues
          formatValue={(value) => String(Math.round(value))}
          selected={selected}
          onPick={({ id }, event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.currentTarget.closest('table')) return;
            event.preventDefault();
            onPick(id!);
          }}
          onDismiss={onDismiss}
          onActiveChange={(datum) => { if (datum) onShow(datum.id!); }}
          readout={({ id }) => closed.current && id !== selected ? null : <Facts id={id!} html={facts(id!)} pinned={id === selected} keyed={keyed} />}
        />
      </div>
    </ChartLegendScope>
  );
}

export function mountBars(node: HTMLElement) {
  const root = createRoot(node);
  return (props: Props) => root.render(<Bars {...props} />);
}
