import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
    MONGODB_URI: {},
    BETTER_AUTH_SECRET: {},
	BETTER_AUTH_URL: { public: true },
	GOOGLE_CLIENT_ID: {},
	GOOGLE_CLIENT_SECRET: {},
	
});