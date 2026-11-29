import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faTriangleExclamation,
    faClock,
    faCircleInfo
} from "@fortawesome/free-solid-svg-icons";

import {
    getReportPriority,
    getPriorityLabel,
    getPriorityColors
} from "@/lib/reports/priorityManager";

const priorityIcons = {
    urgent: faTriangleExclamation,
    attention_needed: faClock,
    non_urgent: faCircleInfo
};

export default function ReportPriority({
    category,
    priority
}) {

    const currentPriority =
        priority || getReportPriority(category);

    if (!currentPriority) {

        return (
            <span className="report-priority-empty">
                Not determined
            </span>
        );

    }

    const colors = getPriorityColors(currentPriority);

    return (

        <span
            className={`report-priority priority-${currentPriority}`}
            style={{
                color: colors?.text,
                backgroundColor: colors?.background,
                borderColor: colors?.border
            }}
        >

            <FontAwesomeIcon
                icon={
                    priorityIcons[currentPriority] ||
                    faCircleInfo
                }
            />

            {getPriorityLabel(currentPriority)}

        </span>

    );

}