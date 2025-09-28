// نظام مصادقة آمن - مرجعية blueprint:javascript_log_in_with_replit
import { useState, useEffect } from "react";

// تعريف نوع المستخدم
interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
  role: 'admin' | 'user';
  permissions: string[];
  access_token?: string;
}

export function useAuth() {
  const [authState, setAuthState] = useState<{
    user: User | null;
    isLoading: boolean;
    isAuthenticated: boolean;
  }>({
    user: null,
    isLoading: true,
    isAuthenticated: false,
  });

  const checkAuth = async () => {
    try {
      const response = await fetch('/api/auth/user', {
        credentials: 'include', // مهم للجلسات
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const userData = await response.json();
        setAuthState({
          user: userData,
          isLoading: false,
          isAuthenticated: true,
        });
      } else {
        setAuthState({
          user: null,
          isLoading: false,
          isAuthenticated: false,
        });
      }
    } catch (error) {
      setAuthState({
        user: null,
        isLoading: false,
        isAuthenticated: false,
      });
    }
  };

  useEffect(() => {
    // فحص فوري بدون تأخير للحصول على بيانات المصادقة
    checkAuth();
  }, []);

  // فحص URL للعودة من المصادقة
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('auth') === 'success') {
      window.history.replaceState({}, '', window.location.pathname);
      checkAuth();
    }
  }, []);

  const refreshAuth = () => {
    checkAuth();
  };

  return {
    user: authState.user,
    isLoading: authState.isLoading,
    isAuthenticated: authState.isAuthenticated,
    refreshAuth,
  };
}