// أدوات مساعدة للمصادقة الآمنة - مرجعية blueprint:javascript_log_in_with_replit

export function isUnauthorizedError(error: Error): boolean {
  return /^401: .*Unauthorized/.test(error.message);
}

// دالة مساعدة للتوجه إلى صفحة تسجيل الدخول
export function redirectToLogin(message?: string) {
  if (message) {
    console.warn('المصادقة:', message);
  }
  setTimeout(() => {
    window.location.href = "/api/login";
  }, 500);
}

// دالة مساعدة للخروج
export function logout() {
  window.location.href = "/api/logout";
}