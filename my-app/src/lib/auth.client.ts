import { createAuthClient } from "better-auth/svelte"; // make sure to import from better-auth/svelte
import { usernameClient } from "better-auth/client/plugins"
import { ssoClient } from "@better-auth/sso/client"; 


export const authClient = createAuthClient({
  plugins: [ 
        usernameClient(),
        ssoClient(),
    ]
});