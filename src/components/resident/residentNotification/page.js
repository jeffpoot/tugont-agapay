"use client";

import NotificationBell from "@/components/notifications/NotificationBell";

export default function ResidentNotification({
    onViewReport
}) {

    return (

        <NotificationBell
            role="resident"
            onViewReport={onViewReport}
        />

    );

}