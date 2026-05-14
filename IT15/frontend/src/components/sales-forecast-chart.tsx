import { useState, useEffect } from "react";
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Loader2, TrendingUp, Calendar, BarChart3 } from "lucide-react";
import { useSession } from "@/lib/auth-store";

interface ForecastResult {
  periodIndex: number;
  date: string;
  predictedSales: number;
}

interface HistoricalDataPoint {
  date: string;
  actualSales: number;
}

interface SalesForecastResponse {
  historicalData: HistoricalDataPoint[];
  forecasts: ForecastResult[];
  aggregationPeriod: string;
  trainingDataStart: string;
  trainingDataEnd: string;
  trainingDataPoints: number;
  modelQuality: number;
  generatedAt: string;
}

interface SalesForecastChartProps {
  branchId?: number;
  periods?: number;
  aggregation?: "Daily" | "Monthly";
}

export function SalesForecastChart({
  branchId,
  periods = 30,
  aggregation = "Daily",
}: SalesForecastChartProps) {
  const session = useSession();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forecastData, setForecastData] = useState<SalesForecastResponse | null>(null);
  const [selectedAggregation, setSelectedAggregation] = useState<"Daily" | "Monthly">(aggregation);
  const [selectedPeriods, setSelectedPeriods] = useState(periods);

  const fetchForecast = async () => {
    if (!session?.user) return;

    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        periods: selectedPeriods.toString(),
        aggregation: selectedAggregation,
      });

      if (branchId) {
        params.append("branchId", branchId.toString());
      }

      const response = await fetch(`/api/aipredictions/forecast?${params}`, {
        headers: {
          "X-User-Id": session.user.userId.toString(),
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to fetch forecast");
      }

      const data: SalesForecastResponse = await response.json();
      setForecastData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchForecast();
  }, [session?.user, branchId, selectedPeriods, selectedAggregation]);

  const chartData = forecastData ? [
    // Historical data (actual sales)
    ...forecastData.historicalData.map((h) => ({
      date: new Date(h.date).toLocaleDateString("en-US", {
        month: "short",
        day: selectedAggregation === "Daily" ? "numeric" : undefined,
        year: selectedAggregation === "Monthly" ? "numeric" : undefined,
      }),
      actual: h.actualSales,
      predicted: null,
    })),
    // Add a connecting point - last actual becomes first predicted
    {
      date: new Date(forecastData.historicalData[forecastData.historicalData.length - 1].date).toLocaleDateString("en-US", {
        month: "short",
        day: selectedAggregation === "Daily" ? "numeric" : undefined,
        year: selectedAggregation === "Monthly" ? "numeric" : undefined,
      }),
      actual: null,
      predicted: forecastData.historicalData[forecastData.historicalData.length - 1].actualSales,
    },
    // Forecast data (predicted sales)
    ...forecastData.forecasts.map((f) => ({
      date: new Date(f.date).toLocaleDateString("en-US", {
        month: "short",
        day: selectedAggregation === "Daily" ? "numeric" : undefined,
        year: selectedAggregation === "Monthly" ? "numeric" : undefined,
      }),
      actual: null,
      predicted: f.predictedSales,
    })),
  ] : [];

  const avgForecast = forecastData
    ? forecastData.forecasts.reduce((sum, f) => sum + f.predictedSales, 0) / forecastData.forecasts.length
    : 0;

  const maxForecast = forecastData
    ? Math.max(...forecastData.forecasts.map((f) => f.predictedSales))
    : 0;

  const minForecast = forecastData
    ? Math.min(...forecastData.forecasts.map((f) => f.predictedSales))
    : 0;

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload || payload.length === 0) return null;

    const actualValue = payload.find((p: any) => p.dataKey === "actual")?.value;
    const predictedValue = payload.find((p: any) => p.dataKey === "predicted")?.value;

    return (
      <div className="rounded-lg border bg-popover p-3 shadow-lg">
        <p className="mb-2 font-semibold text-sm">{label}</p>
        {actualValue != null && (
          <div className="flex items-center justify-between gap-4 text-sm mb-1">
            <span className="text-muted-foreground">Actual Sales:</span>
            <span className="font-semibold" style={{ color: "#000000" }}>
              ₱{actualValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        )}
        {predictedValue != null && (
          <div className="flex items-center justify-between gap-4 text-sm">
            <span className="text-muted-foreground">Predicted Sales:</span>
            <span className="font-semibold text-blue-600">
              ₱{predictedValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        )}
      </div>
    );
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Sales Forecast (ML.NET Linear Regression)
            </CardTitle>
            <CardDescription>
              AI-powered sales predictions for the next {selectedPeriods} {selectedAggregation.toLowerCase()} periods
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button
              variant={selectedAggregation === "Daily" ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedAggregation("Daily")}
            >
              <Calendar className="mr-2 h-4 w-4" />
              Daily
            </Button>
            <Button
              variant={selectedAggregation === "Monthly" ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedAggregation("Monthly")}
            >
              <BarChart3 className="mr-2 h-4 w-4" />
              Monthly
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loading && (
          <div className="flex h-96 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
            <p className="font-semibold">Error loading forecast</p>
            <p className="text-sm">{error}</p>
            <Button onClick={fetchForecast} variant="outline" size="sm" className="mt-2">
              Retry
            </Button>
          </div>
        )}

        {!loading && !error && forecastData && (
          <>
            {/* Model Quality Info */}
            <div className="mb-4 rounded-lg border bg-muted/50 p-3">
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                <div>
                  <p className="text-xs text-muted-foreground">Model Quality (R²)</p>
                  <p className="mt-1 text-lg font-semibold">
                    {(forecastData.modelQuality * 100).toFixed(1)}%
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Training Data Points</p>
                  <p className="mt-1 text-lg font-semibold">{forecastData.trainingDataPoints}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Training Period</p>
                  <p className="mt-1 text-sm font-medium">
                    {new Date(forecastData.trainingDataStart).toLocaleDateString()} -{" "}
                    {new Date(forecastData.trainingDataEnd).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Generated</p>
                  <p className="mt-1 text-sm font-medium">
                    {new Date(forecastData.generatedAt).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            {/* Chart */}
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

                  {/* Average reference line */}
                  <ReferenceLine
                    y={avgForecast}
                    stroke="#9ca3af"
                    strokeDasharray="5 5"
                    label={{
                      value: `Avg: ₱${avgForecast.toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
                      position: "insideTopRight",
                      fontSize: 11,
                      fill: "#6b7280",
                    }}
                  />

                  {/* Actual sales line (black) */}
                  <Line
                    type="monotone"
                    dataKey="actual"
                    stroke="#000000"
                    strokeWidth={3}
                    dot={{ r: 4, fill: "#000000" }}
                    name="Actual Sales"
                    connectNulls={false}
                  />

                  {/* Predicted sales line (blue) */}
                  <Line
                    type="monotone"
                    dataKey="predicted"
                    stroke="#3b82f6"
                    strokeWidth={3}
                    dot={{ r: 4, fill: "#3b82f6" }}
                    name="Predicted Sales"
                    connectNulls={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Statistics */}
            <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
              <div className="rounded-lg border bg-card p-3">
                <p className="text-xs text-muted-foreground">Average Forecast</p>
                <p className="mt-1 text-lg font-semibold">
                  ₱{avgForecast.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
              <div className="rounded-lg border bg-card p-3">
                <p className="text-xs text-muted-foreground">Maximum</p>
                <p className="mt-1 text-lg font-semibold text-green-600">
                  ₱{maxForecast.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
              <div className="rounded-lg border bg-card p-3">
                <p className="text-xs text-muted-foreground">Minimum</p>
                <p className="mt-1 text-lg font-semibold text-orange-600">
                  ₱{minForecast.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
              <div className="rounded-lg border bg-card p-3">
                <p className="text-xs text-muted-foreground">Forecast Range</p>
                <p className="mt-1 text-lg font-semibold">
                  ₱{(maxForecast - minForecast).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
            </div>

            {/* Period Selector */}
            <div className="mt-4 flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Forecast periods:</span>
              {[7, 14, 30, 60, 90].map((p) => (
                <Button
                  key={p}
                  variant={selectedPeriods === p ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedPeriods(p)}
                >
                  {p}
                </Button>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
