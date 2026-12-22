import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

export interface ProgressOverviewDatum {
  name: string;
  completed: number;
  remaining: number;
}

interface ProgressOverviewBarProps {
  data: ProgressOverviewDatum[];
}

const tooltipStyle = {
  borderRadius: '0.75rem',
  border: '1px solid #e5e7eb',
  boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
  fontSize: '0.75rem',
};

export default function ProgressOverviewBar({ data }: ProgressOverviewBarProps) {
  if (data.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-gray-500">
        No enrolled students yet. Charts will appear once students are enrolled.
      </p>
    );
  }

  return (
    <div className="h-72 w-full sm:h-80">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: '#6b7280' }}
            interval={0}
            angle={data.length > 6 ? -35 : 0}
            textAnchor={data.length > 6 ? 'end' : 'middle'}
            height={data.length > 6 ? 56 : 30}
            tickLine={false}
            axisLine={{ stroke: '#e5e7eb' }}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: '#6b7280' }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(159, 15, 15, 0.04)' }} />
          <Legend wrapperStyle={{ fontSize: '0.75rem' }} iconType="circle" iconSize={8} />
          <Bar
            dataKey="completed"
            name="Completed topics"
            fill="#9f0f0f"
            radius={[4, 4, 0, 0]}
            maxBarSize={42}
          />
          <Bar
            dataKey="remaining"
            name="Remaining topics"
            fill="#e5e7eb"
            radius={[4, 4, 0, 0]}
            maxBarSize={42}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
