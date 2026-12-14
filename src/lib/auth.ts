import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import { writeAuditLog } from "./audit";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        username: { label: "نام کاربری", type: "text" },
        password: { label: "رمز عبور", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) {
          return null;
        }

        const username = credentials.username.trim();

        const user = await prisma.user.findUnique({
          where: { username },
        });

        if (!user) {
          await writeAuditLog({
            action: "LOGIN_FAILED",
            details: { username, reason: "user_not_found" },
          });
          return null;
        }

        // Check if account is locked
        if (user.lockedUntil && user.lockedUntil > new Date()) {
          await writeAuditLog({
            userId: user.id,
            action: "LOGIN_FAILED",
            details: { username, reason: "account_locked" },
          });
          return null;
        }

        if (!user.isActive) {
          await writeAuditLog({
            userId: user.id,
            action: "LOGIN_FAILED",
            details: { username, reason: "inactive" },
          });
          return null;
        }

        const isValid = await bcrypt.compare(credentials.password, user.password);

        if (!isValid) {
          const attempts = (user.failedLoginAttempts || 0) + 1;
          const updateData: {
            failedLoginAttempts: number;
            lockedUntil?: Date;
          } = { failedLoginAttempts: attempts };

          // Lock for 15 minutes after 5 failed attempts
          if (attempts >= 5) {
            updateData.lockedUntil = new Date(Date.now() + 15 * 60 * 1000);
          }

          await prisma.user.update({
            where: { id: user.id },
            data: updateData,
          });

          await writeAuditLog({
            userId: user.id,
            action: "LOGIN_FAILED",
            details: { username, reason: "wrong_password", attempts },
          });

          return null;
        }

        // Success – reset failed attempts and update lastSeen
        await prisma.user.update({
          where: { id: user.id },
          data: {
            failedLoginAttempts: 0,
            lockedUntil: null,
            lastSeenAt: new Date(),
          },
        });

        await writeAuditLog({
          userId: user.id,
          action: "LOGIN_SUCCESS",
          entityType: "User",
          entityId: user.id,
          details: { username },
        });

        return {
          id: user.id,
          name: user.name,
          username: user.username,
          role: user.role,
          mustChangePassword: user.mustChangePassword,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.username = (user as { username?: string }).username;
        token.mustChangePassword = (user as { mustChangePassword?: boolean }).mustChangePassword;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.role = token.role as string;
        session.user.username = token.username as string;
        session.user.id = token.sub as string;
        (session.user as { mustChangePassword?: boolean }).mustChangePassword =
          token.mustChangePassword as boolean;
      }
      return session;
    },
  },
  events: {
    async signOut({ token }) {
      if (token?.sub) {
        await writeAuditLog({ userId: token.sub, action: "LOGOUT", entityType: "User", entityId: token.sub });
      }
    },
  },
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  secret: process.env.NEXTAUTH_SECRET,
};
