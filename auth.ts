import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

// Google login only. The User row (role + approval status) is created on first visit, see getMe() in lib/server.ts
export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google],
  pages: { signIn: "/login" },
});
