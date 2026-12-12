import { Activity, CalendarDays, Home, Target, Trophy, Users } from "lucide-react";

export const NAV = [
  { href: "/", label: "Home", Icon: Home }, { href: "/schedule", label: "Schedule", Icon: CalendarDays },
  { href: "/court", label: "Court", Icon: Target }, { href: "/players", label: "Crew", Icon: Users },
  { href: "/leaderboard", label: "Ranks", Icon: Trophy }, { href: "/scoreboard", label: "Live", Icon: Activity },
];
