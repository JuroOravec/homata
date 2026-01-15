import type { Home, HomeUser } from "@prisma/client";

export interface HomeUserWithHome extends HomeUser {
  home: Home;
}
