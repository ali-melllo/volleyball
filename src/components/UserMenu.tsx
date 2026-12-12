"use client";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";

export default function UserMenu({ up = false }: { up?: boolean }) {
  const { user, signOut } = useAuth();
  const router = useRouter();
  if (!user) return null;
  return (
    <Select value="" onValueChange={(v) => { if (v === "logout") void signOut(); else router.push(v); }}>
      <SelectTrigger aria-label="Account menu" className="h-10 rounded-full px-2 pr-3">
        <span className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold text-xs font-bold uppercase text-black">{user.username[0]}</span>
          <span className="max-w-28 truncate text-sm font-medium">{user.username}</span>
        </span>
      </SelectTrigger>
      <SelectContent side={up ? "top" : "bottom"}>
        <SelectItem value="/players">My crew</SelectItem>
        <SelectItem value="logout">Log out</SelectItem>
      </SelectContent>
    </Select>
  );
}
