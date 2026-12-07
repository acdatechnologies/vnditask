import { Bell, Menu, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';

interface TopbarProps {
  onOpenMobileMenu: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

export default function Topbar({
  onOpenMobileMenu,
  searchQuery,
  onSearchChange,
}: TopbarProps) {
  const { user } = useAuth();
  const { notifications } = useData();
  const unreadCount = notifications.filter(
    (n) => !n.is_read && (!user || n.recipient_id === user.id)
  ).length;

  const initials = user?.full_name
    ? user.full_name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'AC';

  return (
    <header className="h-16 bg-[#11141C]/80 backdrop-blur-md border-b border-white/10 px-4 lg:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
      <div className="flex items-center gap-3 flex-1 max-w-md">
        <button
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search tasks, projects, employees..."
            className="w-full bg-[#090B10] border border-white/10 rounded-xl pl-9 pr-4 py-2 text-sm text-[#F8FAFC] placeholder-[#94A3B8]/60 focus:outline-none focus:border-[#2563EB] transition-colors"
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Link
          to="/notifications"
          className="relative p-2 rounded-xl bg-[#151922] border border-white/10 text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"
          aria-label="Notifications"
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#2563EB]" />
          )}
        </Link>

        <Link
          to="/settings"
          className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl bg-[#151922] border border-white/10 hover:border-white/20 transition-colors"
        >
          <div className="w-7 h-7 rounded-lg bg-[#2563EB]/20 text-[#2563EB] flex items-center justify-center text-xs font-semibold">
            {initials}
          </div>
          <div className="hidden sm:block text-left">
            <div className="text-xs font-medium text-[#F8FAFC] leading-tight">
              {user?.full_name}
            </div>
            <div className="text-[10px] text-[#94A3B8] leading-tight">{user?.role}</div>
          </div>
        </Link>
      </div>
    </header>
  );
}
