"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Bell,
  CheckCheck,
  Clock,
  Inbox,
  Loader2,
  Trash2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { authenticatedFetch } from "@/lib/api";

interface NotificationItem {
  _id: string;
  recipientId: string;
  recipientRole: "admin" | "operator" | "customer";
  type: string;
  title: string;
  message: string;
  link: string;
  isRead: boolean;
  createdAt: string;
}

interface NotificationResponse {
  success?: boolean;
  notifications?: NotificationItem[];
  unreadCount?: number;
  totalCount?: number;
  data?: {
    notifications?: NotificationItem[];
    unreadCount?: number;
    totalCount?: number;
  };
  message?: string;
}

interface NotificationCenterProps {
  onOpenChange?: (open: boolean) => void;
}

type NotificationTab = "all" | "unread";

const API_URL = "/api/notifications";

const getRelativeTime = (dateString: string): string => {
  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const difference = Math.max(0, Date.now() - date.getTime());
  const seconds = Math.floor(difference / 1000);

  if (seconds < 60) return "Just now";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year:
      date.getFullYear() !== new Date().getFullYear()
        ? "numeric"
        : undefined,
  });
};

const getErrorMessage = async (
  response: Response,
  fallback: string
): Promise<string> => {
  try {
    const data = await response.json();
    return data?.message || data?.error || fallback;
  } catch {
    return fallback;
  }
};

export default function NotificationCenter({
  onOpenChange,
}: NotificationCenterProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<NotificationTab>("all");
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const updateOpenState = useCallback(
    (open: boolean) => {
      setIsOpen(open);
      onOpenChange?.(open);
    },
    [onOpenChange]
  );

  const fetchNotifications = useCallback(
    async (silent = false) => {
      try {
        if (silent) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        const response = await authenticatedFetch(
          `${API_URL}?limit=50`
        );

        if (!response.ok) {
          throw new Error(
            await getErrorMessage(
              response,
              "Unable to load notifications."
            )
          );
        }

        const result =
          (await response.json()) as NotificationResponse;

        const data = result.data ?? result;

        setNotifications(
          Array.isArray(data.notifications)
            ? data.notifications
            : []
        );

        setUnreadCount(
          typeof data.unreadCount === "number"
            ? data.unreadCount
            : 0
        );
      } catch (error) {
        console.error("Notification loading error:", error);

        if (!silent) {
          toast.error(
            error instanceof Error
              ? error.message
              : "Unable to load notifications."
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    void fetchNotifications();

    const interval = window.setInterval(() => {
      void fetchNotifications(true);
    }, 30000);

    return () => window.clearInterval(interval);
  }, [fetchNotifications]);

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        updateOpenState(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        updateOpenState(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, updateOpenState]);

  const handleToggle = () => {
    const nextState = !isOpen;
    updateOpenState(nextState);

    if (nextState) {
      void fetchNotifications(true);
    }
  };

  const handleMarkAsRead = async (notificationId: string) => {
    const notification = notifications.find(
      (item) => item._id === notificationId
    );

    if (!notification || notification.isRead) return;

    try {
      setProcessingId(notificationId);

      const response = await authenticatedFetch(
        `${API_URL}/${notificationId}/read`,
        { method: "PATCH" }
      );

      if (!response.ok) {
        throw new Error(
          await getErrorMessage(
            response,
            "Unable to mark notification as read."
          )
        );
      }

      setNotifications((previous) =>
        previous.map((item) =>
          item._id === notificationId
            ? { ...item, isRead: true }
            : item
        )
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to update notification."
      );
    } finally {
      setProcessingId(null);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0 || markingAll) return;

    try {
      setMarkingAll(true);

      const response = await authenticatedFetch(
        `${API_URL}/read-all`,
        { method: "PATCH" }
      );

      if (!response.ok) {
        throw new Error(
          await getErrorMessage(
            response,
            "Unable to mark all notifications as read."
          )
        );
      }

      setNotifications((previous) =>
        previous.map((item) => ({ ...item, isRead: true }))
      );

      setUnreadCount(0);
      toast.success("All notifications marked as read.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to update notifications."
      );
    } finally {
      setMarkingAll(false);
    }
  };

  const handleDelete = async (notificationId: string) => {
    const notification = notifications.find(
      (item) => item._id === notificationId
    );

    if (!notification) return;

    try {
      setProcessingId(notificationId);

      const response = await authenticatedFetch(
        `${API_URL}/${notificationId}`,
        { method: "DELETE" }
      );

      if (!response.ok) {
        throw new Error(
          await getErrorMessage(
            response,
            "Unable to delete notification."
          )
        );
      }

      setNotifications((previous) =>
        previous.filter((item) => item._id !== notificationId)
      );

      if (!notification.isRead) {
        setUnreadCount((previous) => Math.max(0, previous - 1));
      }

      toast.success("Notification deleted.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to delete notification."
      );
    } finally {
      setProcessingId(null);
    }
  };

  const handleNotificationClick = async (
    notification: NotificationItem
  ) => {
    if (!notification.isRead) {
      await handleMarkAsRead(notification._id);
    }

    updateOpenState(false);

    if (
      notification.link &&
      notification.link.startsWith("/") &&
      !notification.link.startsWith("//")
    ) {
      router.push(notification.link);
    }
  };

  const filteredNotifications =
    activeTab === "unread"
      ? notifications.filter((item) => !item.isRead)
      : notifications;

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={handleToggle}
        aria-label={`Notifications${
          unreadCount > 0 ? `, ${unreadCount} unread` : ""
        }`}
        aria-expanded={isOpen}
        className={`relative flex h-10 w-10 items-center justify-center rounded-xl border transition-all duration-200 ${
          isOpen
            ? "border-[#3F5E2A]/30 bg-[#284615]/10 text-[#284615]"
            : "border-[#E7E9E2] bg-white text-[#556349] hover:border-[#3F5E2A]/30 hover:bg-[#F5F4EF]"
        }`}
      >
        <Bell size={19} strokeWidth={1.8} />

        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-[#B45309] px-1 text-[9px] font-bold leading-none text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="absolute right-0 top-[calc(100%+12px)] z-[100] flex max-h-[calc(100dvh-100px)] w-[min(380px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border border-[#E7E9E2] bg-white shadow-[0_16px_50px_rgba(40,70,21,0.14)]"
          >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-[#EEF0EA] px-4 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-[15px] font-bold text-[#284615]">
                    Notifications
                  </h3>

                  {unreadCount > 0 && (
                    <span className="rounded-full bg-[#F8EFE5] px-2 py-0.5 text-[10px] font-semibold text-[#B45309]">
                      {unreadCount} new
                    </span>
                  )}
                </div>

                <p className="mt-0.5 text-[11px] text-[#879080]">
                  Stay updated with your activity
                </p>
              </div>

              <div className="flex items-center gap-1">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllAsRead}
                    disabled={markingAll}
                    title="Mark all as read"
                    aria-label="Mark all notifications as read"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#71806A] transition hover:bg-[#F1F4ED] hover:text-[#284615] disabled:opacity-50"
                  >
                    {markingAll ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <CheckCheck size={17} />
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => updateOpenState(false)}
                  aria-label="Close notifications"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[#879080] transition hover:bg-[#F5F4EF] hover:text-[#284615]"
                >
                  <X size={17} />
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex shrink-0 items-center gap-5 border-b border-[#EEF0EA] px-4">
              <button
                type="button"
                onClick={() => setActiveTab("all")}
                className={`relative py-3 text-xs font-semibold transition ${
                  activeTab === "all"
                    ? "text-[#284615]"
                    : "text-[#879080] hover:text-[#556349]"
                }`}
              >
                All

                {activeTab === "all" && (
                  <motion.span
                    layoutId="notification-tab-indicator"
                    className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-[#3F5E2A]"
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("unread")}
                className={`relative flex items-center gap-1.5 py-3 text-xs font-semibold transition ${
                  activeTab === "unread"
                    ? "text-[#284615]"
                    : "text-[#879080] hover:text-[#556349]"
                }`}
              >
                Unread

                {unreadCount > 0 && (
                  <span className="rounded-full bg-[#F1F4ED] px-1.5 py-0.5 text-[9px] font-bold text-[#3F5E2A]">
                    {unreadCount}
                  </span>
                )}

                {activeTab === "unread" && (
                  <motion.span
                    layoutId="notification-tab-indicator"
                    className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-[#3F5E2A]"
                  />
                )}
              </button>

              <div className="ml-auto flex items-center gap-1 pb-0.5 text-[10px] text-[#9AA293]">
                {refreshing && (
                  <Loader2 size={11} className="animate-spin" />
                )}
                <span>Live updates</span>
              </div>
            </div>

            {/* Notification list */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-14">
                  <Loader2
                    size={22}
                    className="animate-spin text-[#3F5E2A]"
                  />
                  <p className="mt-3 text-xs text-[#879080]">
                    Loading notifications...
                  </p>
                </div>
              ) : filteredNotifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F1F4ED] text-[#71806A]">
                    <Inbox size={22} strokeWidth={1.6} />
                  </div>

                  <h4 className="mt-3 text-sm font-semibold text-[#284615]">
                    {activeTab === "unread"
                      ? "You're all caught up"
                      : "No notifications yet"}
                  </h4>

                  <p className="mt-1 max-w-[230px] text-[11px] leading-5 text-[#879080]">
                    {activeTab === "unread"
                      ? "You have no unread notifications at the moment."
                      : "New updates and activities will appear here."}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#F0F1EC]">
                  {filteredNotifications.map((notification) => (
                    <div
                      key={notification._id}
                      className={`group relative flex gap-3 px-4 py-3.5 transition hover:bg-[#FAFBF8] ${
                        !notification.isRead
                          ? "bg-[#F8FAF5]"
                          : "bg-white"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          void handleNotificationClick(notification)
                        }
                        className="flex min-w-0 flex-1 gap-3 text-left"
                      >
                        <div className="relative mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F0F3EA] text-[#3F5E2A]">
                          <Bell size={16} strokeWidth={1.7} />

                          {!notification.isRead && (
                            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#F8FAF5] bg-[#B45309]" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p
                              className={`text-xs leading-5 ${
                                notification.isRead
                                  ? "font-medium text-[#475342]"
                                  : "font-bold text-[#284615]"
                              }`}
                            >
                              {notification.title}
                            </p>
                          </div>

                          <p className="mt-0.5 line-clamp-2 text-[11px] leading-[18px] text-[#788273]">
                            {notification.message}
                          </p>

                          <div className="mt-2 flex items-center gap-1 text-[10px] text-[#9AA293]">
                            <Clock size={11} />
                            <span>
                              {getRelativeTime(notification.createdAt)}
                            </span>
                          </div>
                        </div>
                      </button>

                      <div className="flex shrink-0 flex-col items-center gap-1">
                        {!notification.isRead && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleMarkAsRead(notification._id)
                            }
                            disabled={processingId === notification._id}
                            title="Mark as read"
                            aria-label="Mark notification as read"
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-[#879080] opacity-100 transition hover:bg-[#EAF0E4] hover:text-[#284615] disabled:opacity-40 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                          >
                            {processingId === notification._id ? (
                              <Loader2
                                size={13}
                                className="animate-spin"
                              />
                            ) : (
                              <CheckCheck size={14} />
                            )}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            void handleDelete(notification._id)
                          }
                          disabled={processingId === notification._id}
                          title="Delete notification"
                          aria-label="Delete notification"
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-[#A0A69A] opacity-100 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-40 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex shrink-0 items-center justify-between border-t border-[#EEF0EA] bg-[#FAFBF8] px-4 py-3">
              <span className="text-[10px] text-[#9AA293]">
                {notifications.length}{" "}
                {notifications.length === 1
                  ? "notification"
                  : "notifications"}
              </span>

              <button
                type="button"
                onClick={() => void fetchNotifications(true)}
                disabled={refreshing}
                className="text-[11px] font-semibold text-[#3F5E2A] transition hover:text-[#284615] disabled:opacity-50"
              >
                Refresh
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}