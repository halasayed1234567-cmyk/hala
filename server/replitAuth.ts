// نظام المصادقة الآمن باستخدام Replit Auth - مرجعية blueprint:javascript_log_in_with_replit
import * as client from "openid-client";
import { Strategy, type VerifyFunction } from "openid-client/passport";

import passport from "passport";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import memoize from "memoizee";
import connectPg from "connect-pg-simple";
import bcrypt from "bcryptjs";
import { storage } from "./storage.js";

const isOfflineMode = process.env.OFFLINE_MODE === 'true';
if (!isOfflineMode && !process.env.REPLIT_DOMAINS) {
  throw new Error("Environment variable REPLIT_DOMAINS not provided");
}

interface OfflineUserDefinition {
  id: string;
  username: string;
  password: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  permissions: string[];
}

interface OfflineSessionUser {
  claims: {
    sub: string;
    email?: string;
  };
  role: string;
  permissions: string[];
  expires_at: number;
  profile: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    displayName: string;
  };
}

type OfflineUserRecord = OfflineUserDefinition & { passwordHash: string };

const offlineUsers = new Map<string, OfflineUserRecord>();

const initializeOfflineUsers = () => {
  if (offlineUsers.size > 0) {
    return;
  }

  const defaults: OfflineUserDefinition[] = [
    {
      id: 'offline-admin',
      username: (process.env.OFFLINE_ADMIN_USERNAME || process.env.ADMIN_USERNAME || 'admin').trim(),
      password: process.env.OFFLINE_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || 'Admin123!',
      email: process.env.OFFLINE_ADMIN_EMAIL || 'admin@offline.local',
      firstName: process.env.OFFLINE_ADMIN_FIRST_NAME || 'Offline',
      lastName: process.env.OFFLINE_ADMIN_LAST_NAME || 'Admin',
      role: 'admin',
      permissions: ['*'],
    },
  ];

  for (const user of defaults) {
    const key = user.username.toLowerCase();
    if (!offlineUsers.has(key)) {
      offlineUsers.set(key, {
        ...user,
        passwordHash: bcrypt.hashSync(user.password, 12),
      });
    }
  }
};

const buildOfflineSessionUser = (record: OfflineUserRecord): OfflineSessionUser => ({
  claims: {
    sub: record.id,
    email: record.email,
  },
  role: record.role,
  permissions: record.permissions,
  expires_at: 0,
  profile: {
    id: record.id,
    email: record.email,
    firstName: record.firstName,
    lastName: record.lastName,
    role: record.role,
    displayName: `${record.firstName} ${record.lastName}`.trim(),
  },
});

const renderOfflineLoginPage = (message?: string) => `<!DOCTYPE html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="utf-8" />
    <title>تسجيل الدخول - الوضع غير المتصل</title>
    <style>
      body { font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif; background: #0f172a; color: #f8fafc; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; }
      .card { background: #1e293b; padding: 32px; border-radius: 16px; width: 360px; box-shadow: 0 20px 45px rgba(15, 23, 42, 0.35); }
      h1 { margin-top: 0; font-size: 1.5rem; text-align: center; }
      label { display: block; margin-bottom: 6px; font-weight: 600; }
      input { width: 100%; padding: 10px 12px; margin-bottom: 16px; border-radius: 8px; border: 1px solid #334155; background: #0f172a; color: #f8fafc; }
      button { width: 100%; padding: 12px; border: none; border-radius: 8px; background: linear-gradient(135deg, #0ea5e9, #2563eb); color: white; font-weight: 600; cursor: pointer; transition: transform 0.2s ease, box-shadow 0.2s ease; }
      button:hover { transform: translateY(-2px); box-shadow: 0 12px 22px rgba(14, 165, 233, 0.35); }
      .message { margin-bottom: 16px; padding: 10px 12px; border-radius: 8px; background: rgba(239, 68, 68, 0.15); color: #fecaca; }
      .hint { font-size: 0.8rem; color: #94a3b8; text-align: center; margin-top: 12px; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>تسجيل الدخول المحلي</h1>
      ${message ? `<div class="message">${message}</div>` : ''}
      <form method="post" action="/api/login">
        <label for="username">اسم المستخدم</label>
        <input id="username" name="username" type="text" placeholder="admin" autofocus required />
        <label for="password">كلمة المرور</label>
        <input id="password" name="password" type="password" placeholder="••••••••" required />
        <button type="submit">تسجيل الدخول</button>
      </form>
      <div class="hint">يعمل هذا التطبيق في وضع غير متصل بالإنترنت. تأكد من حماية الجهاز الذي يشغّله.</div>
    </div>
  </body>
</html>`;

const getOidcConfig = memoize(
  async () => {
    return await client.discovery(
      new URL(process.env.ISSUER_URL ?? "https://replit.com/oidc"),
      process.env.REPL_ID!
    );
  },
  { maxAge: 3600 * 1000 }
);

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // أسبوع واحد
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: true, // إنشاء جدول الجلسات تلقائياً
    ttl: sessionTtl,
    tableName: "sessions",
  });
  return session({
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: false,
    saveUninitialized: false, // لا نحفظ جلسات فارغة
    name: 'connect.sid', // اسم قياسي للجلسة
    cookie: {
      httpOnly: true,
      secure: false, // غير آمن للتطوير
      maxAge: sessionTtl,
      sameSite: 'lax', // تغيير من 'none' إلى 'lax' للتطوير
      domain: undefined, // بدون تحديد النطاق
    },
  });
}

const setupOfflineAuth = (app: Express) => {
  initializeOfflineUsers();

  const sessionSecret = process.env.SESSION_SECRET || 'offline-session-secret';
  const sessionTtl = 7 * 24 * 60 * 60 * 1000;

  app.use(session({
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      maxAge: sessionTtl,
    },
  }));

  app.use((req: any, _res, next) => {
    const sessionUser = req.session?.user as OfflineSessionUser | undefined;
    req.isAuthenticated = () => Boolean(sessionUser);
    if (sessionUser) {
      req.user = sessionUser;
    }
    req.logout = (callback?: (err?: unknown) => void) => {
      if (!req.session) {
        callback?.();
        return;
      }
      req.session.destroy((err: unknown) => callback?.(err ?? undefined));
    };
    next();
  });

  app.get('/api/login', (req, res) => {
    const message = typeof req.query?.error === 'string' ? req.query.error : undefined;
    res.send(renderOfflineLoginPage(message));
  });

  app.post('/api/login', async (req: any, res) => {
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!username || !password) {
      res.status(400).send(renderOfflineLoginPage('يرجى إدخال اسم المستخدم وكلمة المرور'));
      return;
    }

    const record = offlineUsers.get(username.toLowerCase());

    if (!record || !(await bcrypt.compare(password, record.passwordHash))) {
      res.status(401).send(renderOfflineLoginPage('بيانات الاعتماد غير صحيحة'));
      return;
    }

    if (!req.session) {
      res.status(500).send(renderOfflineLoginPage('تعذّر إنشاء جلسة محلية'));
      return;
    }

    const sessionUser = buildOfflineSessionUser(record);
    req.session.user = sessionUser;
    req.user = sessionUser;

    res.redirect('/?auth=success');
  });

  app.get('/api/logout', (req: any, res) => {
    if (!req.session) {
      res.redirect('/api/login');
      return;
    }

    req.session.destroy((_err: unknown) => {
      res.redirect('/api/login');
    });
  });

  app.get('/api/auth/user', isAuthenticated, (req: any, res) => {
    const sessionUser = req.session?.user as OfflineSessionUser | undefined;

    if (!sessionUser) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    res.json({
      id: sessionUser.profile.id,
      email: sessionUser.profile.email,
      firstName: sessionUser.profile.firstName,
      lastName: sessionUser.profile.lastName,
      role: sessionUser.role,
      permissions: sessionUser.permissions,
    });
  });
};

function updateUserSession(
  user: any,
  tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers
) {
  user.claims = tokens.claims();
  user.access_token = tokens.access_token;
  user.refresh_token = tokens.refresh_token;
  user.expires_at = user.claims?.exp;
}

async function upsertUser(
  claims: any,
) {
  await storage.upsertUser({
    id: claims["sub"],
    email: claims["email"],
    firstName: claims["first_name"],
    lastName: claims["last_name"],
    profileImageUrl: claims["profile_image_url"],
  });
}

export async function setupAuth(app: Express) {
  console.log("🔧 Starting setupAuth initialization...");
  app.set("trust proxy", 1);

  if (isOfflineMode) {
    setupOfflineAuth(app);
    console.log('✅ Offline authentication initialized');
    return;
  }

  app.use(getSession());
  app.use(passport.initialize());
  app.use(passport.session());
  console.log("✅ Passport middleware initialized");

  const config = await getOidcConfig();

  const verify: VerifyFunction = async (
    tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers,
    verified: passport.AuthenticateCallback
  ) => {
    try {
      const claims = tokens.claims();
      if (!claims) {
        throw new Error("No claims found in token");
      }
      const user = { id: claims.sub };
      updateUserSession(user, tokens);
      await upsertUser(claims);
      console.log("✅ تم تسجيل الدخول بنجاح للمستخدم:", claims.email);
      console.log("🔑 User session data:", JSON.stringify(user, null, 2));
      verified(null, user);
    } catch (error) {
      console.error("❌ خطأ في تسجيل الدخول:", error);
      verified(error);
    }
  };

  for (const domain of process.env
    .REPLIT_DOMAINS!.split(",")) {
    const strategy = new Strategy(
      {
        name: `replitauth:${domain}`,
        config,
        scope: "openid email profile offline_access",
        callbackURL: `https://${domain}/api/callback`,
      },
      verify,
    );
    passport.use(strategy);
  }

  passport.serializeUser((user: Express.User, cb) => cb(null, user));
  passport.deserializeUser((user: Express.User, cb) => cb(null, user));

  app.get("/api/login", (req, res, next) => {
    // استخدام النطاق الصحيح من متغيرات البيئة بدلاً من req.hostname
    const domain = process.env.REPLIT_DOMAINS!.split(",")[0];
    passport.authenticate(`replitauth:${domain}`, {
      prompt: "login consent",
      scope: ["openid", "email", "profile", "offline_access"],
    })(req, res, next);
  });

  app.get("/api/callback", (req, res, next) => {
    // استخدام النطاق الصحيح من متغيرات البيئة بدلاً من req.hostname
    const domain = process.env.REPLIT_DOMAINS!.split(",")[0];
    passport.authenticate(`replitauth:${domain}`, {
      successReturnToOrRedirect: "/?auth=success",
      failureRedirect: "/auth-error",
    })(req, res, next);
  });

  app.get("/api/logout", (req, res) => {
    req.logout(() => {
      const domain = process.env.REPLIT_DOMAINS!.split(",")[0];
      res.redirect(
        client.buildEndSessionUrl(config, {
          client_id: process.env.REPL_ID!,
          post_logout_redirect_uri: `https://${domain}`,
        }).href
      );
    });
  });

  // route للحصول على بيانات المستخدم المسجل - هنا بعد middleware
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      // إضافة access_token من الجلسة
      const userWithToken = {
        ...user,
        access_token: req.user.access_token
      };
      
      res.json(userWithToken);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });
  
  console.log("✅ Authentication routes defined after middleware");
}

export const isAuthenticated: RequestHandler = async (req, res, next) => {
  if (isOfflineMode) {
    const sessionUser = (req as any).user ?? (req as any).session?.user;

    if (!sessionUser) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    (req as any).user = sessionUser;
    return next();
  }

  const user = req.user as any;

  if (!req.isAuthenticated || !req.isAuthenticated() || !user) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  
  // إذا لم يكن هناك expires_at، تجاهل هذا الفحص مؤقتاً
  if (!user.expires_at) {
    return next();
  }

  const now = Math.floor(Date.now() / 1000);
  if (now <= user.expires_at) {
    return next();
  }

  const refreshToken = user.refresh_token;
  if (!refreshToken) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  try {
    const config = await getOidcConfig();
    const tokenResponse = await client.refreshTokenGrant(config, refreshToken);
    updateUserSession(user, tokenResponse);
    return next();
  } catch (error) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }
};