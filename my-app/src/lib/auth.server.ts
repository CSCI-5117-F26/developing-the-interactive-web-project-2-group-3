import { betterAuth } from "better-auth";
import { db, mongo_client } from "./mongo";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { sveltekitCookies } from "better-auth/svelte-kit";
import { getRequestEvent } from "$app/server";
import { sso } from "@better-auth/sso"; 
import { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } from '$app/env/private';



export const auth = betterAuth({
  socialProviders: {
        google: { 
            clientId: GOOGLE_CLIENT_ID, 
            clientSecret: GOOGLE_CLIENT_SECRET, 
        }, 
    },
  database: mongodbAdapter(db, {
    client:mongo_client,
  }),

  advanced: {
    database: {
      joins: true,
    },
  },

  plugins: [sso(), sveltekitCookies(getRequestEvent),
],

  emailAndPassword: { 
    enabled: true, 
  }
});