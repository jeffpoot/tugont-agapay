"use client";

import dynamic from "next/dynamic";

const StatisticsMap = dynamic(
    () => import("./StatisticsMap"),
    {
        ssr: false,
        loading: () => <p>Loading report locations...</p>
    }
);

export default function StatisticsMapWrapper(props) {
    return <StatisticsMap {...props} />;
}