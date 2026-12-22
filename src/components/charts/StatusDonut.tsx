import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export interface StatusDonutDatum {
  name: string;
  value: number;
  color: string;
}

interface StatusDonutProps {
  data: StatusDonutDatum[];
}

const tooltipStyle = {
  borderRadius: '0.75rem',
  border: '1px solid #e5e7eb',
  boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
  fontSize: '0.75rem',
};

export default function StatusDonut({ data }: StatusDonutProps) {
  const total = data.reduce((sum, d) => sum + d.value, 0);

  if (total === 0) {
    return (
      <p className="py-10 text-center text-sm text-gray-500">
        No student activity yet. Statuses will appear once students are enrolled.
      </p>
    );
  }

  return (
    <div className="relative h-72 w-full sm:h-80">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius="58%"
            outerRadius="82%"
            paddingAngle={2}
            strokeWidth={0}
          >
            {data.map((d) => (
              <Cell key={d.name} fill={d.color} />
            ))}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} />
          <Legend
            verticalAlign="bottom"
            wrapperStyle={{ fontSize: '0.75rem' }}
            iconType="circle"
            iconSize={8}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-10">
        <span className="text-3xl font-bold tracking-tight text-gray-900">{total}</span>
        <span className="text-xs font-medium text-gray-500">students</span>
      </div>
    </div>
  );
}
