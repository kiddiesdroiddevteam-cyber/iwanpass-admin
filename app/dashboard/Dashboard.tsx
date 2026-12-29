import { DashbaordComponent } from "@/components/dashboard";
import { Header } from "@/components/Header";
import { Paragraph } from "@/components/Paragraph";
import { TopBar } from "@/components/TopBar";
import { HugeiconsIcon } from '@hugeicons/react'
import { BookOpen02Icon, StudentsIcon, Target01Icon, AiBookIcon } from '@hugeicons/core-free-icons'
import WeeklyActivityChart from "@/components/charts";
import Charts2 from "@/components/charts2";
import { Card } from "@/components/Card";
import { RecentCard } from "@/components/RecentCard";
import { getActiveUsers, getTotalPracticeTests, getTotalUsers } from "@/services/analytics";

export const dynamic = 'force-dynamic';

const recentActivities = [
  {
    activity: "Question Upload",
    subject: "Mathematics",
    date: "2/23/2026",
    time: "2:27 PM"
  },
  {
    activity: "New Questions Added",
    subject: "English",
    date: "2/23/2026",
    time: "2:27 PM"
  },
  {
    activity: "Question Upload",
    subject: "Physics",
    date: "3/23/2026",
    time: "2:27 PM"
  }
]

export const Dashboard = async () => {
  let totalUsersData: Awaited<ReturnType<typeof getTotalUsers>> | null = null;
  let activeUsersData: Awaited<ReturnType<typeof getActiveUsers>> | null = null;
  let totalPracticeTestsData: Awaited<ReturnType<typeof getTotalPracticeTests>> | null = null;
  let metricsUnavailable = false;

  try {
    [totalUsersData, activeUsersData, totalPracticeTestsData] = await Promise.all([
      getTotalUsers(),
      getActiveUsers(),
      getTotalPracticeTests(),
    ]);
  } catch {
    metricsUnavailable = true;
  }

  const cardData = [
    {
      bg: "rgba(6,91,255,0.3)",
      number: totalUsersData?.totalUsers.toLocaleString() ?? "—",
      text: "Total Users",
      icon: <HugeiconsIcon icon={BookOpen02Icon} style={{ color: "rgb(6,91,255)" }} className="w-6 h-6" />
    },
    {
      bg: "rgba(56, 199, 147, 0.3)",
      number: activeUsersData?.activeUsers.toLocaleString() ?? "—",
      text: "Active Students",
      icon: <HugeiconsIcon icon={StudentsIcon} style={{ color: "#38C793" }} className="w-6 h-6" />
    },
    {
      bg: "rgba(242, 174, 64, 0.3)",
      number: totalPracticeTestsData?.totalPracticeTests.toLocaleString() ?? "—",
      text: "Practice Tests",
      icon: <HugeiconsIcon icon={Target01Icon} style={{ color: "#F2AE40" }} className="w-6 h-6" />
    },
    {
      bg: "rgba(241, 123, 44, 0.3)",
      number: "890",
      text: "AI Generated",
      icon: <HugeiconsIcon icon={AiBookIcon} style={{ color: "#F17B2C" }} className="w-6 h-6" />
    }
  ];

  return (
    <>
      <TopBar />
      <div className="flex h-full">

        {/* Sidebar */}
        <div style={{ border: "1px solid #E4E7EC" }} className="bg-white h-auto">
          <DashbaordComponent />
        </div>

        {/* Main Content */}
        <div className="p-4 w-full">

          <Header text="Dashboard Overview" />
          <Paragraph text="Welcome back! Here's what's happening with your exam platform." />

          {metricsUnavailable && (
            <p role="alert" className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              Dashboard metrics are unavailable. Check that <code>NEXT_PUBLIC_BEARER_TOKEN</code> is set to a valid API token in your local environment.
            </p>
          )}

          <section className="mt-6">
            <div className="flex gap-4 flex-wrap">
              {cardData.map((item, index) => (
                <Card item={item} index={index} key={index} />
              ))}
            </div>

            <div className="flex h-[32rem] mt-4 gap-4">
              <WeeklyActivityChart />
              <Charts2 />
            </div>
          </section>

          <section className="mt-8 bg-white p-8 rounded-3xl border border-[#E4E7EC]">
            <Header text="Recent Activities" />
            {recentActivities.map((item, index) => (
              <RecentCard item={item} key={index} />
            ))}
          </section>

        </div>
      </div>
    </>
  )
}
