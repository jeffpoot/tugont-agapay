"use client";

import NotificationBell from "@/components/notifications/NotificationBell";

export default function AdminNotification({
    onViewReport
}) {

    return (

        <NotificationBell
            role="admin"
            onViewReport={onViewReport}
        />

    );

}