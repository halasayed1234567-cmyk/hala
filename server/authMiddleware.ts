// نظام التخويل المبني على الأدوار (RBAC) لحماية APIs الحساسة
import { RequestHandler } from 'express';
import { storage } from './storage';

export interface AuthorizedRequest extends Request {
  user: {
    claims: {
      sub: string;
      email?: string;
    };
    expires_at: number;
    refresh_token?: string;
  };
}

// middleware للتحقق من دور المستخدم
export const requireRole = (requiredRole: string): RequestHandler => {
  return async (req: any, res, next) => {
    try {
      // التأكد من أن المستخدم مصادق عليه
      if (!req.user || !req.user.claims || !req.user.claims.sub) {
        return res.status(401).json({ 
          success: false, 
          message: 'غير مخول للوصول - يجب تسجيل الدخول أولاً' 
        });
      }

      const userId = req.user.claims.sub;
      
      // الحصول على بيانات المستخدم من قاعدة البيانات
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(401).json({ 
          success: false, 
          message: 'مستخدم غير موجود في النظام' 
        });
      }

      // التحقق من أن المستخدم نشط
      if (!user.isActive) {
        return res.status(403).json({ 
          success: false, 
          message: 'حساب المستخدم معطل' 
        });
      }

      // التحقق من الدور المطلوب
      if (user.role !== requiredRole) {
        return res.status(403).json({ 
          success: false, 
          message: `غير مخول للوصول - يتطلب دور: ${requiredRole}` 
        });
      }

      // إضافة بيانات المستخدم للطلب
      req.authorizedUser = user;
      next();
      
    } catch (error) {
      console.error('Error in requireRole middleware:', error);
      return res.status(500).json({ 
        success: false, 
        message: 'خطأ في التحقق من الصلاحيات' 
      });
    }
  };
};

// middleware للتحقق من صلاحية مخصصة
export const requirePermission = (requiredPermission: string): RequestHandler => {
  return async (req: any, res, next) => {
    try {
      // التأكد من أن المستخدم مصادق عليه
      if (!req.user || !req.user.claims || !req.user.claims.sub) {
        return res.status(401).json({ 
          success: false, 
          message: 'غير مخول للوصول - يجب تسجيل الدخول أولاً' 
        });
      }

      const userId = req.user.claims.sub;
      
      // الحصول على بيانات المستخدم من قاعدة البيانات
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(401).json({ 
          success: false, 
          message: 'مستخدم غير موجود في النظام' 
        });
      }

      // التحقق من أن المستخدم نشط
      if (!user.isActive) {
        return res.status(403).json({ 
          success: false, 
          message: 'حساب المستخدم معطل' 
        });
      }

      // التحقق من الصلاحية المطلوبة
      const userPermissions = user.permissions as string[] || [];
      if (!userPermissions.includes(requiredPermission)) {
        return res.status(403).json({ 
          success: false, 
          message: `غير مخول للوصول - يتطلب صلاحية: ${requiredPermission}` 
        });
      }

      // إضافة بيانات المستخدم للطلب
      req.authorizedUser = user;
      next();
      
    } catch (error) {
      console.error('Error in requirePermission middleware:', error);
      return res.status(500).json({ 
        success: false, 
        message: 'خطأ في التحقق من الصلاحيات' 
      });
    }
  };
};

// middleware مركب للتحقق من أدوار متعددة
export const requireAnyRole = (roles: string[]): RequestHandler => {
  return async (req: any, res, next) => {
    try {
      // التأكد من أن المستخدم مصادق عليه
      if (!req.user || !req.user.claims || !req.user.claims.sub) {
        return res.status(401).json({ 
          success: false, 
          message: 'غير مخول للوصول - يجب تسجيل الدخول أولاً' 
        });
      }

      const userId = req.user.claims.sub;
      
      // الحصول على بيانات المستخدم من قاعدة البيانات
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(401).json({ 
          success: false, 
          message: 'مستخدم غير موجود في النظام' 
        });
      }

      // التحقق من أن المستخدم نشط
      if (!user.isActive) {
        return res.status(403).json({ 
          success: false, 
          message: 'حساب المستخدم معطل' 
        });
      }

      // التحقق من أي من الأدوار المطلوبة
      if (!roles.includes(user.role || '')) {
        return res.status(403).json({ 
          success: false, 
          message: `غير مخول للوصول - يتطلب أحد الأدوار: ${roles.join(', ')}` 
        });
      }

      // إضافة بيانات المستخدم للطلب
      req.authorizedUser = user;
      next();
      
    } catch (error) {
      console.error('Error in requireAnyRole middleware:', error);
      return res.status(500).json({ 
        success: false, 
        message: 'خطأ في التحقق من الصلاحيات' 
      });
    }
  };
};

// دوال مساعدة للتحقق من الأدوار
export const UserRoles = {
  ADMIN: 'admin',
  EMPLOYEE: 'employee', 
  USER: 'user'
} as const;

export const Permissions = {
  BACKUP_CREATE: 'backup:create',
  BACKUP_VIEW: 'backup:view',
  BACKUP_DOWNLOAD: 'backup:download',
  EMPLOYEE_MANAGE: 'employee:manage',
  LICENSE_MANAGE: 'license:manage',
  REPORTS_VIEW: 'reports:view'
} as const;