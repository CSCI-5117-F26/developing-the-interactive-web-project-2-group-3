<script lang="ts">
	import * as Card from "#lib/components/ui/card/index.js";
	import * as Fields from "#lib/components/ui/field/index.js";
	import { Field } from "#lib/components/ui/field/index.js";
	import { Button } from "#lib/components/ui/button/index.js";
	import { FieldGroup, FieldLabel, FieldDescription } from "#lib/components/ui/field/index.js";
	import { Input } from "#lib/components/ui/input/index.js";
	import type { ComponentProps } from "svelte";
	import { authClient } from "#lib/auth.client.ts";
	import { goto } from "$app/navigation";
	import { resolve } from "$app/paths";
	import { toast } from "svelte-sonner";

	const session = authClient.useSession();


	$effect(() => {
		if (!$session.isPending && $session.data) {
			goto('/tierlists');
		}
	});


	let username = $state("")
	let email = $state("")
    let password1 = $state("")
    let password2 = $state("")


	const handleSignIn = async () => {
		await authClient.signIn.email(
			{
				email: email,
				password: password1,
				callbackURL: "/",
			},
			{
				onError(context) {
					alert(context.error.message);
				},
			},
		);
	};

	const handelLoginWithGoogle = async () => {
		await authClient.signIn.social({
			provider: "google",
			callbackURL: "/tierlists",
		})
	}

	const handleSignUp = async () => {

		await authClient.signUp.email({
			email: email,
			password: password1,
			name: username,

			callbackURL: "/",
			fetchOptions: {
				onSuccess() {
					goto("/tierlists");
				},
				onError(context) {
					alert(context.error.message);
				},
			},
		});
	};

	let { ...restProps }: ComponentProps<typeof Card.Root> = $props();
	
	let bool = $state(1);
	
	function change() {
		if (bool == 0) {
			bool = 1;
		} else {
			bool = 0;
		}
	}

</script>

<div class="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
	<p>Welcome to TierEverything</p>
</div>


{#if bool == 0}

<!--
Create Account
-->
<div class="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
<Card.Root {...restProps} class="mx-auto w-full max-w-sm">
  <Card.Header>
    <Card.Title>Create an account</Card.Title>
    <Card.Description>Enter your information below to create your account</Card.Description>
  </Card.Header>
  <Card.Content>
    <form>
      <Fields.Group>
        <Fields.Field>
          <Fields.Label for="username">UserName</Fields.Label>
          <Input bind:value={username} type="text" placeholder="" required />
        </Fields.Field>
		<Fields.Field>
          <Fields.Label for="email">Email</Fields.Label>
          <Input bind:value={email} type="text" placeholder="" required />
        </Fields.Field>
        <Fields.Field>
          <Fields.Label for="password">Password</Fields.Label>
          <Input bind:value={password1} type="password" required />
          <Fields.Description>Must be at least 8 characters long.</Fields.Description>
        </Fields.Field>
        <Fields.Field>
          <Fields.Label for="confirm-password">Confirm Password</Fields.Label>
          <Input bind:value={password2} type="password" required />
          <Fields.Description>Please confirm your password.</Fields.Description>
        </Fields.Field>
        <Fields.Group>
          <Fields.Field>
            <Button type="submit" onclick={handleSignUp}>Create Account</Button>
            <Fields.Description class="px-6 text-center">
			  <Button>Already have an account? </Button>
            </Fields.Description>
          </Fields.Field>
        </Fields.Group>
      </Fields.Group>
    </form>
  </Card.Content>
</Card.Root>
</div>

{:else}

<!--
Login
-->
<div class="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
	<Card.Root class="mx-auto w-full max-w-sm">
		<Card.Header>
			<Card.Title class="text-2xl">Login</Card.Title>
		</Card.Header>
		<Card.Content>
			<form>
				<FieldGroup>
					<Field>
						<FieldLabel for="email">Email</FieldLabel>
						<Input bind:value={email} type="email" placeholder="m@example.com" required />
					</Field>
					<Field>
						<div class="flex items-center">
							<FieldLabel for="password">Password</FieldLabel>
						</div>
						<Input bind:value={password1} type="password" required />
					</Field>
					<Field>
						<Button type="submit" onclick={handleSignIn} class="w-full">Login</Button>
						<Button type="button" onclick={handelLoginWithGoogle} class="w-full">Login with Google</Button>
						<Button onclick={change}> Don't have an account?</Button>
					</Field>					
				</FieldGroup>
			</form>
		</Card.Content>
	</Card.Root>
</div>
{/if}