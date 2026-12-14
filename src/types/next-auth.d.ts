import "next-auth";

declare module "next-auth" {
  interface User {
    role?: string;
    username?: string;
    mustChangePassword?: boolean;
  }

  interface Session {
    user: {
      id?: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      role?: string;
      username?: string;
      mustChangePassword?: boolean;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: string;
    username?: string;
    mustChangePassword?: boolean;
  }
}
