import { createContext, useContext } from 'react';
import { ResponsiveContainer, Tooltip } from 'recharts';
import { cn } from '@/lib/utils';

const ChartContext = createContext(null);

function ChartContainer({ className, children, config, style, ...props }) {
  const vars = Object.fromEntries(
    Object.entries(config || {}).map(([key, item]) => [`--color-${key}`, item.color])
  );
  return (
    <ChartContext.Provider value={config || {}}>
      <div
        data-slot="chart"
        className={cn(
          'text-xs [&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line]:stroke-border/50',
          className
        )}
        style={{ ...vars, ...style }}
        {...props}
      >
        <ResponsiveContainer initialDimension={{ width: 240, height: 210 }}>
          {children}
        </ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  );
}

function ChartTooltipContent({ active, payload, label, nameKey, hideLabel }) {
  const config = useContext(ChartContext);
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border bg-card px-3 py-2 text-card-foreground shadow-md">
      {!hideLabel && label && <p className="mb-1 font-medium">{label}</p>}
      {payload.map((entry, idx) => {
        const key = entry.payload?.[nameKey] ?? entry.dataKey ?? idx;
        return (
          <p key={key}>
            {config[key]?.label ?? entry.name} <strong>{entry.value}</strong>
          </p>
        );
      })}
    </div>
  );
}

export { ChartContainer, Tooltip as ChartTooltip, ChartTooltipContent };
