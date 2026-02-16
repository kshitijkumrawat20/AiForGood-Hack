import { getComplaintsAction } from "../actions";
import { getImpactMetrics } from "@/lib/db";
import DashboardClient from "./dashboard-client";

// Revalidate every minute or use manual revalidation
export const revalidate = 0;

export default async function DashboardPage() {
    const complaints = await getComplaintsAction();
    const impactMetrics = await getImpactMetrics();

    // Sort by date desc
    const sortedComplaints = [...complaints].reverse();

    return <DashboardClient initialComplaints={sortedComplaints} impactMetrics={impactMetrics} />;
}
