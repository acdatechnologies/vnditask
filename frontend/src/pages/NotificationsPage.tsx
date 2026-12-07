import { Bell, CheckCheck, Check } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';

export default function NotificationsPage() {
  const { notifications, setNotifications, activityLogs, employees } = useData();
  const { user } = useAuth();

  const userNotifications = notifications.filter(
    (n) => !user || n.recipient_id === user.id
  );
  const unreadCount = userNotifications.filter((n) => !n.is_read).length;

  function markAsRead(id: string) {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
  }

  function markAllAsRead() {
    setNotifications((prev) =>
      prev.map((n) => (!user || n.recipient_id === user.id ? { ...n, is_read: true } : n))
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">
            Notifications & Communication
          </h1>
          <p className="text-sm text-[#94A3B8]">
            {unreadCount} unread notifications • Real-time workspace updates.
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={markAllAsRead}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-medium cursor-pointer"
          >
            <CheckCheck className="w-4 h-4" /> Mark All as Read
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          {userNotifications.length === 0 ? (
            <div className="bg-[#151922] border border-white/10 rounded-2xl p-8 text-center space-y-2">
              <div className="w-10 h-10 rounded-xl bg-white/5 text-[#94A3B8] flex items-center justify-center mx-auto">
                <Bell className="w-5 h-5" />
              </div>
              <div className="text-sm font-medium text-[#F8FAFC]">No notifications yet</div>
              <p className="text-xs text-[#94A3B8]">
                Task assignments, status updates, and project alerts will appear here.
              </p>
            </div>
          ) : (
            userNotifications.map((n) => (
              <div
                key={n.id}
                className={`bg-[#151922] border rounded-2xl p-4 flex items-start justify-between gap-4 ${
                  n.is_read ? 'border-white/5 opacity-75' : 'border-[#2563EB]/40'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-[#2563EB]/15 text-[#2563EB] flex items-center justify-center shrink-0">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-[#F8FAFC]">{n.title}</div>
                    <p className="text-xs text-[#94A3B8] mt-0.5">{n.message}</p>
                    <span className="text-[10px] text-[#94A3B8]/70 mt-1 block">
                      {n.type} • {new Date(n.created_at).toLocaleString()}
                    </span>
                  </div>
                </div>
                {!n.is_read && (
                  <button
                    onClick={() => markAsRead(n.id)}
                    className="p-1.5 rounded-lg bg-white/5 text-[#94A3B8] hover:text-[#22C55E] cursor-pointer"
                    title="Mark as read"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        <div className="bg-[#151922] border border-white/10 rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[#F8FAFC]">Project Activity Feed</h2>
          <div className="space-y-3">
            {activityLogs.slice(0, 6).map((act) => {
              const actor = employees.find((e) => e.id === act.actor_id);
              return (
                <div key={act.id} className="p-3 rounded-xl bg-[#090B10]/60 border border-white/5">
                  <div className="text-xs font-medium text-[#F8FAFC]">
                    {actor?.full_name || 'System'} • {act.action}
                  </div>
                  <div className="text-[11px] text-[#94A3B8] mt-0.5">{act.details}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
