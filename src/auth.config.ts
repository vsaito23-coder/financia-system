import type { NextAuthConfig } from "next-auth";

/**
 * Config "leve" — sem provider, sem Prisma/bcrypt. Usada pelo middleware (Edge runtime), que só
 * precisa ler a sessão JWT já assinada, nunca rodar o authorize() do login em si.
 */
export default {
  pages: {
    signIn: "/login",
  },
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      const isLoggedIn = !!auth?.user;
      const isLoginPage = request.nextUrl.pathname === "/login";
      if (isLoginPage) return true;
      return isLoggedIn;
    },
  },
} satisfies NextAuthConfig;
