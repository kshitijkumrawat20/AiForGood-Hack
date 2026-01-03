import { getComplaintsAction } from "../actions";
import DashboardClient from "./dashboard-client";

// Revalidate every minute or use manual revalidation
export const revalidate = 0;

export default async function DashboardPage() {
    const complaints = await getComplaintsAction();

    // Sort by date desc
    const sortedComplaints = [...complaints].reverse();

    return <DashboardClient initialComplaints={sortedComplaints} />;
}
