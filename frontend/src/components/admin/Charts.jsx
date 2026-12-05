import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PRIORITY_COLORS } from "../../services/constants";

const STATUS_COLORS = ["#f59e0b", "#0d9488", "#3b82f6", "#16a34a", "#94a3b8"];
const AXIS = { fontSize: 11, fill: "#64748b" };
const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: "1px solid #e6e9ef",
  boxShadow: "0 10px 15px -3px rgb(15 23 42 / 0.08)",
  fontSize: 12,
};

const Box = ({ title, children }) => (
  <div className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
    <h3 className="mb-3 text-sm font-semibold text-ink">{title}</h3>
    <div style={{ height: 240 }}>{children}</div>
  </div>
);

export default function Charts({ data }) {
  // Filter first, then colour the same filtered list, otherwise zero-count
  // statuses shift every slice's colour.
  const statusData = data.status_distribution.filter((s) => s.count > 0);

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <Box title="Reports by category">
        <ResponsiveContainer>
          <BarChart data={data.by_category} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e6e9ef" vertical={false} />
            <XAxis dataKey="category" tick={AXIS} tickLine={false} axisLine={{ stroke: "#e6e9ef" }} />
            <YAxis allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} />
            <Tooltip cursor={{ fill: "#f8fafc" }} contentStyle={TOOLTIP_STYLE} formatter={(v, _n, p) => [v, p.payload.label]} />
            <Bar dataKey="count" fill="#0d9488" radius={[5, 5, 0, 0]} maxBarSize={44} />
          </BarChart>
        </ResponsiveContainer>
      </Box>

      <Box title="Reports by priority">
        <ResponsiveContainer>
          <BarChart data={data.by_priority} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e6e9ef" vertical={false} />
            <XAxis dataKey="level" tick={AXIS} tickLine={false} axisLine={{ stroke: "#e6e9ef" }} />
            <YAxis allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} />
            <Tooltip cursor={{ fill: "#f8fafc" }} contentStyle={TOOLTIP_STYLE} />
            <Bar dataKey="count" radius={[5, 5, 0, 0]} maxBarSize={44}>
              {data.by_priority.map((d) => <Cell key={d.level} fill={PRIORITY_COLORS[d.level]} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Box>

      <Box title="Weekly report trend (last 8 weeks)">
        <ResponsiveContainer>
          <LineChart data={data.weekly_trend} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e6e9ef" vertical={false} />
            <XAxis dataKey="week_start" tick={{ ...AXIS, fontSize: 10 }} tickLine={false} axisLine={{ stroke: "#e6e9ef" }} />
            <YAxis allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Line type="monotone" dataKey="count" stroke="#0b1f3a" strokeWidth={2} dot={{ r: 3, fill: "#0b1f3a", strokeWidth: 0 }} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </Box>

      <Box title="Incident status distribution">
        <ResponsiveContainer>
          <PieChart>
            <Pie data={statusData} dataKey="count" nameKey="status" outerRadius={80} innerRadius={46} paddingAngle={2} stroke="none" label={(e) => e.count}>
              {statusData.map((_, i) => <Cell key={i} fill={STATUS_COLORS[i % STATUS_COLORS.length]} />)}
            </Pie>
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Legend wrapperStyle={{ fontSize: 11 }} iconType="circle" />
          </PieChart>
        </ResponsiveContainer>
      </Box>
    </div>
  );
}
