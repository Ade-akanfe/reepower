import React, { useEffect, useState } from "react";

interface Activity {
    id?: string | number;
    type?: string;
    message?: string;
    time?: string;
    icon?: string;
}

interface RecentActivityProps {
    activities: Activity[];
}

export default function RecentActivity({ activities }: RecentActivityProps) {
    const [isModalOpen, setIsModalOpen] = useState(false);

    useEffect(() => {
        if (!isModalOpen) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setIsModalOpen(false);
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isModalOpen]);

    const visibleActivities = activities && activities.length > 0 ? activities : [];

    return (
        <>
            <div className="bg-white rounded-xl border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-bold text-black font-parkinsans">
                        Recent Activity
                    </h2>
                    <button
                        type="button"
                        onClick={() => setIsModalOpen(true)}
                        className="text-sm text-[#144E42] font-semibold hover:underline"
                    >
                        See All
                    </button>
                </div>

                <div className="space-y-4">
                    {visibleActivities.length === 0 ? (
                        <p className="text-sm text-gray-500">No recent activity</p>
                    ) : (
                        visibleActivities.slice(0, 3).map((activity, index) => (
                            <div key={`${activity.id ?? activity.type ?? activity.message ?? "activity"}-${index}`} className="flex gap-3">
                                <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-lg shrink-0">
                                    {activity.icon ?? "•"}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm text-black font-parkinsans line-clamp-2">
                                        {activity.message ?? "No recent activity"}
                                    </p>
                                    <p className="text-xs text-gray-500 mt-1">{activity.time ?? "—"}</p>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
                        onClick={() => setIsModalOpen(false)}
                    />

                    <div className="relative z-10 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl">
                        <div className="mb-5 flex items-center justify-between">
                            <h3 className="text-xl font-bold text-black font-parkinsans">Recent Activity</h3>
                            <button
                                type="button"
                                onClick={() => setIsModalOpen(false)}
                                className="rounded-full p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-800"
                                aria-label="Close recent activity modal"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="modal-scrollbar max-h-[70vh] space-y-3 overflow-y-auto">
                            {visibleActivities.length === 0 ? (
                                <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center text-sm text-gray-500">
                                    No recent activity yet
                                </div>
                            ) : (
                                visibleActivities.map((activity, index) => (
                                    <div key={`${activity.id ?? activity.type ?? activity.message ?? "activity"}-${index}`} className="flex items-start gap-3 rounded-xl border border-gray-200 p-4">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 text-lg">
                                            {activity.icon ?? "•"}
                                        </div>
                                        <div className="flex-1">
                                            <p className="text-sm text-black font-parkinsans">{activity.message ?? "No recent activity"}</p>
                                            <p className="mt-1 text-xs text-gray-500">{activity.time ?? "—"}</p>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
