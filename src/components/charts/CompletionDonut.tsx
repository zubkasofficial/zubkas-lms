import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

interface CompletionDonutProps {
  completed: number;
  total: number;
}

export default function CompletionDonut({ completed, total }: CompletionDonutProps) {
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const remaining = Math.max(total - completed, 0);
  const isEmpty = total === 0;

  return (
    <div className="relative h-44 w-44 sm:h-52 sm:w-52">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={[
              { name: 'Completed', value: completed },
              { name: 'Remaining', value: remaining },
            ]}
            dataKey="value"
            nameKey="name"
            innerRadius="72%"
            outerRadius="98%"
            startAngle={90}
            endAngle={-270}
            strokeWidth={0}
          >
            <Cell fill="#9f0f0f" />
            <Cell fill="#f3f4f6" />
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
          {isEmpty ? '—' : `${pct}%`}
        </span>
        <span className="text-xs font-medium text-gray-500">
          {completed} of {total} done
        </span>
      </div>
    </div>
  );
}
