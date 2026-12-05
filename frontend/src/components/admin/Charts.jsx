import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PRIORITY_COLORS } from "../../services/constants";

const STATUS_COLORS = ["#f59e0b", "#14b8a6", "#3b82f6", "#16a34a", "#94a3b8"];

const Box = ({ title, children }) => (
  <div className="card">
    <h3 className="mb-3 text-sm font-semibold text-navy-900">{title}</h3>
    <div style={{ height: 240 }}>{children}</div>
  </div>
);

export default function Charts({ data }) {
  // Filter first, then colour the same filtered list, otherwise zero-count
  // statuses shift every slice's colour.
  const statusData = data.status_distribution.filter((s) => s.count > 0);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Box title="Reports by category">
        <ResponsiveContainer>
          <BarChart data={data.by_category}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="category" tick={{ fontSize: 12 }} />
            <YAxis allowDecimals={false} />
            <Tooltip formatter={(v, _n, p) => [v, p.payload.label]} />
            <Bar dataKey="count" fill="#14b8a6" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Box>
      <Box title="Reports by priority">
        <ResponsiveContainer>
          <BarChart data={data.by_priority}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="level" tick={{ fontSize: 12 }} />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="count" radius={[4, 4, 0, 0]}>
              {data.by_priority.map((d) => <Cell key={d.level} fill={PRIORITY_COLORS[d.level]} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Box>
      <Box title="Weekly report trend (last 8 weeks)">
        <ResponsiveContainer>
          <LineChart data={data.weekly_trend}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="week_start" tick={{ fontSize: 11 }} />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Line type="monotone" dataKey="count" stroke="#0b1f3a" strokeWidth={2} dot />
          </LineChart>
        </ResponsiveContainer>
      </Box>
      <Box title="Incident status distribution">
        <ResponsiveContainer>
          <PieChart>
            <Pie data={statusData} dataKey="count" nameKey="status" outerRadius={80} label={(e) => e.count}>
              {statusData.map((_, i) => <Cell key={i} fill={STATUS_COLORS[i % STATUS_COLORS.length]} />)}
            </Pie>
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: 11 }} />
          </PieChart>
        </ResponsiveContainer>
      </Box>
    </div>
  );
}
