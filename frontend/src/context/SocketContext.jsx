import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { useQueryClient } from "@tanstack/react-query";
import { getAccessToken } from "../services/api/tokenService";
import { refreshAuthTokens } from "../services/api/apiClient";
import { showToastBridge } from "./ToastContext";
import i18n from "../i18n";

const SocketContext = createContext({
  socket: null,
  isConnected: false,
  joinBoard: () => {},
  leaveBoard: () => {},
  joinTask: () => {},
  leaveTask: () => {},
  onlineUsers: {},
  getSpacePresence: () => {},
  typingUsers: {},
  sendTypingStatus: () => {},
});

const getJwtPayload = (token) => {
  try {
    const payload = token?.split(".")?.[1];
    if (!payload) return null;
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(window.atob(normalized));
  } catch {
    return null;
  }
};

const isTokenExpiredOrStale = (token) => {
  const payload = getJwtPayload(token);
  if (!payload?.exp) return false;
  return payload.exp * 1000 <= Date.now() + 30000;
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState({});
  const [typingUsers, setTypingUsers] = useState({});
  const socketRef = useRef(null);
  const typingTimeoutsRef = useRef({});
  const queryClient = useQueryClient();

  useEffect(() => {
    let isDisposed = false;
    let socketInstance = null;
    let heartbeatInterval = null;
    let socketAuthRefreshAttempted = false;

    const disconnectCurrentSocket = () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setSocket(null);
        setIsConnected(false);
      }
    };

    const resolveSocketToken = async () => {
      const token = getAccessToken();
      if (!token) return null;
      if (!isTokenExpiredOrStale(token)) return token;

      const refreshed = await refreshAuthTokens();
      return refreshed.accessToken;
    };

    const connectSocket = async () => {
      const token = await resolveSocketToken();
      if (isDisposed) return;
      if (!token) {
        disconnectCurrentSocket();
        return;
      }

      const socketUrl = import.meta.env.VITE_WS_URL || window.location.origin;

      // Connect to /ws namespace on the backend
      socketInstance = io(`${socketUrl}/ws`, {
        auth: { token },
      transports: ["websocket"],
      autoConnect: true,
      reconnection: true,
    });

    socketInstance.on("connect", () => {
      setIsConnected(true);
      console.log("Socket.io connected successfully to /ws");
    });

    // Request permission for HTML5 native browser notifications
    if (typeof window !== "undefined" && "Notification" in window) {
      if (Notification.permission === "default") {
        Notification.requestPermission().then((permission) => {
          console.log("Browser notification permission state:", permission);
        });
      }
    }


    socketInstance.on("disconnect", () => {
      setIsConnected(false);
      console.log("Socket.io disconnected");
    });

    socketInstance.on("connect_error", async (error) => {
      if (socketAuthRefreshAttempted || !/auth|jwt|token/i.test(error?.message || "")) {
        return;
      }

      socketAuthRefreshAttempted = true;
      try {
        const refreshed = await refreshAuthTokens();
        socketInstance.auth = { token: refreshed.accessToken };
        socketInstance.connect();
      } catch {
        disconnectCurrentSocket();
      }
    });

    socketInstance.io.on("reconnect_attempt", () => {
      socketInstance.auth = { token: getAccessToken() };
    });

    // Heartbeat interval to keep user presence alive in Redis
    // Backend expects heartbeat events every 30 seconds (Redis TTL is 90-180s)
    heartbeatInterval = setInterval(() => {
      if (socketInstance.connected) {
        socketInstance.emit("heartbeat");
      }
    }, 30000); // 30 seconds

    // Real-time Event Listeners for Query Cache Invalidation
    
    // Tasks
    socketInstance.on("task:created", (task) => {
      console.log("Realtime Task Created:", task);
      queryClient.invalidateQueries({ queryKey: ["boards"] });
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      queryClient.invalidateQueries({ queryKey: ["board"] });
      queryClient.invalidateQueries({ queryKey: ["SpaceAnalytics"] });
    });

    socketInstance.on("task:updated", (data) => {
      console.log("Realtime Task Updated:", data);
      queryClient.invalidateQueries({ queryKey: ["boards"] });
      queryClient.invalidateQueries({ queryKey: ["tasks", data.id] });
      queryClient.invalidateQueries({ queryKey: ["task", data.id] });
      queryClient.invalidateQueries({ queryKey: ["task", "details", data.id] });
      queryClient.invalidateQueries({ queryKey: ["board"] });
      queryClient.invalidateQueries({ queryKey: ["SpaceAnalytics"] });
    });

    socketInstance.on("task:moved", (data) => {
      console.log("Realtime Task Moved:", data);
      queryClient.invalidateQueries({ queryKey: ["boards"] });
      queryClient.invalidateQueries({ queryKey: ["board"] });
      queryClient.invalidateQueries({ queryKey: ["task", "details", data.id] });
      queryClient.invalidateQueries({ queryKey: ["SpaceAnalytics"] });
    });

    socketInstance.on("task:archived", (data) => {
      console.log("Realtime Task Archived:", data);
      queryClient.invalidateQueries({ queryKey: ["boards"] });
      queryClient.invalidateQueries({ queryKey: ["board"] });
      queryClient.invalidateQueries({ queryKey: ["task", "details", data.id] });
      queryClient.invalidateQueries({ queryKey: ["SpaceAnalytics"] });
    });

    socketInstance.on("task:seen", (data) => {
      console.log("Realtime Task Seen:", data);
      queryClient.invalidateQueries({ queryKey: ["boards"] });
      queryClient.invalidateQueries({ queryKey: ["tasks", data.taskId] });
      queryClient.invalidateQueries({ queryKey: ["task", data.taskId] });
      queryClient.invalidateQueries({ queryKey: ["task", "details", data.taskId] });
    });

    // Comments
    socketInstance.on("comment:added", (comment) => {
      console.log("Realtime Comment Added:", comment);
      queryClient.invalidateQueries({ queryKey: ["comments", comment.taskId] });
      queryClient.invalidateQueries({ queryKey: ["task", comment.taskId] });
      queryClient.invalidateQueries({ queryKey: ["task", "details", comment.taskId] });
    });

    // Notifications
    socketInstance.on("notification:new", (notif) => {
      console.log("Realtime Notification:", notif);
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["notifications", "unread-count", notif.spaceId || ""] });
      showToastBridge(
        {
          key: "toasts.notificationReceived",
          values: {
            title: notif.title || i18n.t("toasts.notificationFallbackTitle"),
            body: notif.body || i18n.t("toasts.notificationFallbackBody"),
          },
        },
        "info",
      );

      // Show native OS notification if permission is granted
      if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
        try {
          const nativeNotif = new Notification(notif.title, {
            body: notif.body,
            icon: window.location.origin + "/src/assets/MongezMLogo.svg",
            badge: window.location.origin + "/src/assets/MongezMLogo.svg",
            tag: notif.id,
            requireInteraction: true,
          });


          nativeNotif.onclick = (e) => {
            e.preventDefault();
            window.focus();
            
            // Navigate directly to the task page if task related
            const entityType = (notif.entityType || '').toLowerCase();
            const type = notif.type || '';
            const entityId = notif.entityId;

            if (
              entityType === 'task' ||
              type === 'TASK_ASSIGNED' ||
              type === 'TASK_DUE' ||
              type === 'TASK_UPDATED' ||
              type === 'COMMENT_MENTION' ||
              type === 'FILE_UPLOADED'
            ) {
              if (entityId) {
                window.location.href = `/tasks/${entityId}`;
                return;
              }
            }

            // Fallback: go to inbox
            window.location.href = '/inbox';
          };
        } catch (err) {
          console.error("Failed to show native browser notification:", err);
        }
      }
    });


    socketInstance.on("notification:count", (data) => {
      console.log("Realtime Notification Count:", data);
      queryClient.invalidateQueries({ queryKey: ["notifications", "unread-count", data.spaceId || ""] });
    });

    socketInstance.on("export:ready", (data) => {
      console.log("Realtime Export Ready:", data);
      showToastBridge(data.message, "success");
      if (data.url && typeof window !== "undefined") {
        window.open(data.url, "_blank");
      }
    });

    socketInstance.on("notification:read", (data) => {
      console.log("Realtime Notification Read:", data);
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["notifications", "unread-count"] });
    });

    socketInstance.on("notification:deleted", (data) => {
      console.log("Realtime Notification Deleted:", data);
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["notifications", "unread-count"] });
    });

    // User presence listeners
    socketInstance.on("presence:status", ({ userId, status }) => {
      console.log(`Presence Status Changed for ${userId}: ${status}`);
      setOnlineUsers((prev) => ({
        ...prev,
        [userId]: status,
      }));
    });

    socketInstance.on("space:presence-list", (statusMap) => {
      console.log("Received initial space presence list:", statusMap);
      setOnlineUsers((prev) => ({
        ...prev,
        ...statusMap,
      }));
    });

    socketInstance.on("task:typing-status", (data) => {
      console.log("Realtime Task Typing Status:", data);
      
      const key = `${data.taskId}:${data.userId}`;
      if (typingTimeoutsRef.current[key]) {
        clearTimeout(typingTimeoutsRef.current[key]);
        delete typingTimeoutsRef.current[key];
      }

      setTypingUsers((prev) => {
        const next = { ...prev };
        if (data.isTyping) {
          next[data.taskId] = next[data.taskId] || [];
          if (!next[data.taskId].some((u) => u.userId === data.userId)) {
            next[data.taskId].push({ userId: data.userId, name: data.name || "Someone" });
          }
          
          typingTimeoutsRef.current[key] = setTimeout(() => {
            setTypingUsers((current) => {
              if (!current[data.taskId]) return current;
              const nextCurrent = { ...current };
              nextCurrent[data.taskId] = nextCurrent[data.taskId].filter((u) => u.userId !== data.userId);
              if (nextCurrent[data.taskId].length === 0) {
                delete nextCurrent[data.taskId];
              }
              return nextCurrent;
            });
            delete typingTimeoutsRef.current[key];
          }, 5000);
        } else {
          if (next[data.taskId]) {
            next[data.taskId] = next[data.taskId].filter((u) => u.userId !== data.userId);
            if (next[data.taskId].length === 0) {
              delete next[data.taskId];
            }
          }
        }
        return next;
      });
    });

    socketRef.current = socketInstance;
    setSocket(socketInstance);
    };

    connectSocket().catch(() => {
      disconnectCurrentSocket();
    });

    return () => {
      isDisposed = true;
      if (heartbeatInterval) {
        clearInterval(heartbeatInterval);
      }
      
      // Clear typing timeouts
      Object.values(typingTimeoutsRef.current).forEach(clearTimeout);
      typingTimeoutsRef.current = {};

      if (socketInstance) {
        socketInstance.disconnect();
      }
      if (socketRef.current === socketInstance) {
        socketRef.current = null;
      }
    };
  }, [queryClient]);

  const joinBoard = useCallback((boardId) => {
    if (socketRef.current) socketRef.current.emit("join:board", boardId);
  }, []);

  const leaveBoard = useCallback((boardId) => {
    if (socketRef.current) socketRef.current.emit("leave:board", boardId);
  }, []);

  const joinTask = useCallback((taskId) => {
    if (socketRef.current) socketRef.current.emit("join:task", taskId);
  }, []);

  const leaveTask = useCallback((taskId) => {
    if (socketRef.current) socketRef.current.emit("leave:task", taskId);
  }, []);

  const getSpacePresence = useCallback((spaceId) => {
    if (socketRef.current) socketRef.current.emit("space:get-presence", spaceId);
  }, []);

  const sendTypingStatus = useCallback((taskId, isTyping) => {
    if (socketRef.current) {
      socketRef.current.emit("task:typing", { taskId, isTyping });
    }
  }, []);

  return (
    <SocketContext.Provider
      value={{
        socket,
        isConnected,
        joinBoard,
        leaveBoard,
        joinTask,
        leaveTask,
        onlineUsers,
        getSpacePresence,
        typingUsers,
        sendTypingStatus,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  return useContext(SocketContext);
};
