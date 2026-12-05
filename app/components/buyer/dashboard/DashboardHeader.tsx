import { useCurrentUser } from "@/hooks/use-auth";

export default function DashboardHeader() {
    const { data: userData } = useCurrentUser();
    const currentTime = new Date().getHours();
    const greeting = currentTime < 12 ? "Good Morning" : currentTime < 18 ? "Good Afternoon" : "Good Evening";
    const name = userData?.user?.name || userData?.user?.username || "Buyer";

    return (
        <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold text-black font-parkinsans">
                {greeting} {name.split(" ")[0]}
            </h1>
        </div>
    );
}
