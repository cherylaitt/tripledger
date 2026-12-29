import { createAuthClient } from "better-auth/react";
import { applyNormalizedAuthUrlEnv } from "./auth-url";

applyNormalizedAuthUrlEnv();

export const authClient = createAuthClient();
