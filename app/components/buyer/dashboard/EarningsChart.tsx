import React from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

interface EarningsData {
    day: string;
    amount: number;
    purchases: number;
}

interface EarningsChartProps {
    data: EarningsData[];
}

export default function EarningsChart({ data }: EarningsChartProps) {
    return (
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold text-black font-parkinsans">
                    Spending & Purchase Tracker
                </h2>
            </div>
            {data.length === 0 ? (
                <div className="flex h-[300px] items-center justify-center text-sm text-gray-500">
                    No spending or purchase trend data available
                </div>
            ) : (
                <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={data}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="day" stroke="#666" />
                        <YAxis yAxisId="spending" stroke="#666" />
                        <YAxis yAxisId="purchases" orientation="right" stroke="#666" allowDecimals={false} />
                        <Tooltip
                            contentStyle={{
                                backgroundColor: "#fff",
                                border: "1px solid #e0e0e0",
                                borderRadius: "8px",
                            }}
                        />
                        <Legend />
                        <Bar yAxisId="spending" name="Amount spent (₦)" dataKey="amount" fill="#144E42" radius={[8, 8, 0, 0]} />
                        <Bar yAxisId="purchases" name="Purchases" dataKey="purchases" fill="#B8EE7D" radius={[8, 8, 0, 0]} />
                    </BarChart>
                </ResponsiveContainer>
            )}
        </div>
    );
}
