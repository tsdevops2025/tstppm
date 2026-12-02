import { PlaceholderPage } from "@/components/placeholder-page";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <PlaceholderPage
      title="Sign in"
      description="Email/password authentication with Google Authenticator MFA (TOTP). API stubs: POST /api/auth/login, /api/auth/mfa/verify."
      phaseNote="UI form wiring comes next; use the auth API routes against Postgres once Docker is up."
    />
  );
}
