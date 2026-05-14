import { useMemo } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
} from "recharts";

interface TimeSeriesData {
  date: string;
  profit?: number;
  revenue?: number;
  expenses?: number;
  waste?: number;
  type: "actual" | "forecast";
  healthStatus?: string;
}

interface TimeSeriesForecastChartProps {
  historical: TimeSeriesData[];
  forecasts: TimeSeriesData[];
  branchName: string;
  showRevenue?: boolean;
  showExpenses?: boolean;
  showWaste?: boolean;
}

export function TimeSeriesForecastChart({
  historical,
  forecasts,
  branchName,
  showRevenue = false,
  showExpenses = false,
  showWaste = false,
}: TimeSeriesForecastChartProps) {
  const chartData = useMemo(() => {
    // Combine historical and forecast data
    const historicalData = historical.map((h) => ({
      date: new Date(h.date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      actualProfit: h.profit,
      actualRevenue: showRevenue ? h.revenue : undefined,
      actualExpenses: showExpenses ? h.expenses : undefined,
      actualWaste: showWaste ? h.waste : undefined,
      forecastProfit: null,
      type: "actual" as const,
    }));

    const forecastData = forecasts.map((f) => ({
      date: new Date(f.date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      actualProfit: null,
      actualRevenue: null,
      actualExpenses: null,
      actualWaste: null,
      forecastProfit: f.profit,
      healthStatus: f.healthStatus,
      type: "forecast" as const,
    }));

    return [...historicalData, ...forecastData];
  }, [historical, forecasts, showRevenue, showExpenses, showWaste]);

  // Calculate baseline (average historical profit)
  const baseline = useMemo(() => {
    if (historical.length === 0) return 0;
    const sum = historical.reduce((acc, h) => acc + (h.profit || 0), 0);
    return sum / historical.length;
  }, [historical]);

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload || payload.length === 0) return null;

    const data = payload[0].payload;
    const isActual = data.type === "actual";

    return (
      <div className="rounded-lg border bg-popover p-3 shadow-lg">
        <p className="mb-2 font-semibold text-sm">{label}</p>
        {isActual ? (
          <>
            <div className="flex items-center justify-between gap-4 text-sm">
              <span className="text-muted-foreground">Actual Profit:</span>
              <span className="font-semibold text-blue-600">
                ₱{data.actualProfit?.toLocaleString() || "—"}
              </span>
            </div>
            {showRevenue && data.actualRevenue && (
              <div className="flex items-center justify-between gap-4 text-sm">
                <span className="text-muted-foreground">Revenue:</span>
                <span className="font-medium text-green-600">
                  ₱{data.actualRevenue.toLocaleString()}
                </span>
              </div>
            )}
            {showExpenses && data.actualExpenses && (
              <div className="flex items-center justify-between gap-4 text-sm">
                <span className="text-muted-foreground">Expenses:</span>
                <span className="font-medium text-red-600">
                  ₱{data.actualExpenses.toLocaleString()}
                </span>
              </div>
            )}
            {showWaste && data.actualWaste && (
              <div className="flex items-center justify-between gap-4 text-sm">
                <span className="text-muted-foreground">Waste:</span>
                <span className="font-medium text-orange-600">
                  ₱{data.actualWaste.toLocaleString()}
                </span>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="flex items-center justify-between gap-4 text-sm">
              <span className="text-muted-foreground">Forecast Profit:</span>
              <span className="font-semibold text-purple-600">
                ₱{data.forecastProfit?.toLocaleString() || "—"}
              </span>
            </div>
            {data.healthStatus && (
              <div className="mt-2 flex items-center gap-2 text-xs">
                <span
                  className={`inline-block h-2 w-2 rounded-full ${
                    data.healthStatus === "Healthy"
                      ? "bg-green-500"
                      : data.healthStatus === "Almost Unhealthy"
                      ? "bg-yellow-500"
                      : "bg-red-500"
                  }`}
                />
                <span className="text-muted-foreground">{data.healthStatus}</span>
              </div>
            )}
          </>
        )}
        <div className="mt-2 border-t pt-2 text-xs text-muted-foreground">
          vs Baseline: {data.actualProfit || data.forecastProfit ? (
            <span
              className={
                (data.actualProfit || data.forecastProfit) >= baseline
                  ? "text-green-600"
                  : "text-red-600"
              }
            >
              {(data.actualProfit || data.forecastProfit) >= baseline ? "+" : ""}
              {(
                (((data.actualProfit || data.forecastProfit) - baseline) / baseline) *
                100
              ).toFixed(1)}
              %
            </span>
          ) : (
            "—"
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">{branchName} - Profit Forecast</h3>
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-blue-500" />
            <span className="text-muted-foreground">Actual</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-purple-500" />
            <span className="text-muted-foreground">Forecast</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-0.5 w-8 border-t-2 border-dashed border-gray-400" />
            <span className="text-muted-foreground">Baseline</span>
          </div>
        </div>
      </div>

      <div className="h-96">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
            <CartesianGrid
              stroke="var(--border)"
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="date"
              stroke="var(--muted-foreground)"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="var(--muted-foreground)"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => `₱${(value / 1000).toFixed(0)}k`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend />

            {/* Baseline reference line */}
            <ReferenceLine
              y={baseline}
              stroke="#9ca3af"
              strokeDasharray="5 5"
              label={{
                value: `Baseline: ₱${baseline.toLocaleString()}`,
                position: "insideTopRight",
                fontSize: 11,
                fill: "#6b7280",
              }}
            />

            {/* Actual profit line */}
            <Line
              type="monotone"
              dataKey="actualProfit"
              stroke="#3b82f6"
              strokeWidth={3}
              dot={{ r: 4, fill: "#3b82f6" }}
              name="Actual Profit"
              connectNulls={false}
            />

            {/* Forecast profit line */}
            <Line
              type="monotone"
              dataKey="forecastProfit"
              stroke="#a855f7"
              strokeWidth={3}
              strokeDasharray="5 5"
              dot={{ r: 4, fill: "#a855f7" }}
              name="Forecast Profit"
              connectNulls={false}
            />

            {/* Optional: Revenue line */}
            {showRevenue && (
              <Line
                type="monotone"
                dataKey="actualRevenue"
                stroke="#10b981"
                strokeWidth={2}
                dot={{ r: 3 }}
                name="Revenue"
                connectNulls={false}
              />
            )}

            {/* Optional: Expenses line */}
            {showExpenses && (
              <Line
                type="monotone"
                dataKey="actualExpenses"
                stroke="#ef4444"
                strokeWidth={2}
                dot={{ r: 3 }}
                name="Expenses"
                connectNulls={false}
              />
            )}

            {/* Optional: Waste line */}
            {showWaste && (
              <Line
                type="monotone"
                dataKey="actualWaste"
                stroke="#f59e0b"
                strokeWidth={2}
                dot={{ r: 3 }}
                name="Waste"
                connectNulls={false}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-lg border bg-card p-3">
          <p className="text-xs text-muted-foreground">Avg Historical</p>
          <p className="mt-1 text-lg font-semibold">₱{baseline.toLocaleString()}</p>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <p className="text-xs text-muted-foreground">Avg Forecast</p>
          <p className="mt-1 text-lg font-semibold">
            ₱
            {forecasts.length > 0
              ? (
                  forecasts.reduce((sum, f) => sum + (f.profit || 0), 0) /
                  forecasts.length
                ).toLocaleString()
              : "—"}
          </p>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <p className="text-xs text-muted-foreground">Healthy Days</p>
          <p className="mt-1 text-lg font-semibold text-green-600">
            {forecasts.filter((f) => f.healthStatus === "Healthy").length}/
            {forecasts.length}
          </p>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <p className="text-xs text-muted-foreground">Unhealthy Days</p>
          <p className="mt-1 text-lg font-semibold text-red-600">
            {forecasts.filter((f) => f.healthStatus === "Unhealthy").length}/
            {forecasts.length}
          </p>
        </div>
      </div>
    </div>
  );
}
