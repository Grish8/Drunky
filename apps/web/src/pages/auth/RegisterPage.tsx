import type * as React from "react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import { DEFAULT_MIN_DRINKING_AGE } from "@drunky/shared";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";

type RegistrationForm = {
  fullName: string;
  email: string;
  password: string;
  dateOfBirth: string;
  countryCode: string;
  gender: string;
  acceptedTerms: boolean;
  acceptedPrivacy: boolean;
};

const countries = ["US", "GB", "KE", "DE", "FR", "CA", "AU", "JP", "IN", "ZA", "NG", "BR", "MX"];

export default function RegisterPage() {
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<RegistrationForm>({
    fullName: "",
    email: "",
    password: "",
    dateOfBirth: "",
    countryCode: "US",
    gender: "woman",
    acceptedTerms: false,
    acceptedPrivacy: false,
  });

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    try {
      await api.auth.register(form);
      setDone(true);
    } catch (err: any) {
      const fieldErrors = err.details?.fieldErrors;
      if (fieldErrors?.password) {
        const passwordErrors = fieldErrors.password;
        setError(
          Array.isArray(passwordErrors) && passwordErrors.length > 0
            ? passwordErrors.join("\n")
            : "Password must be 10+ characters with uppercase, lowercase, number, and symbol."
        );
      } else if (fieldErrors && typeof fieldErrors === "object") {
        const first = Object.entries(fieldErrors).find(
          ([, messages]) => Array.isArray(messages) && messages.length > 0
        );
        if (first) setError(`${first[0]}: ${(first[1] as string[])[0]}`);
        else setError(err.message ?? "Registration failed");
      } else {
        setError(err.message ?? "Registration failed");
      }
    }
  };

  const updateForm = <K extends keyof RegistrationForm>(key: K, value: RegistrationForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      {done ? (
        <Card>
          <h1 className="text-2xl font-bold">Check your email</h1>
          <p className="mt-3 text-muted">A verification link or token is ready for you.</p>
        </Card>
      ) : (
        <Card className="w-full max-w-lg">
          <h1 className="text-2xl font-bold">Create account</h1>
          <form className="mt-5 grid gap-3 md:grid-cols-2" onSubmit={submit}>
            <input
              name="fullName"
              required
              minLength={2}
              value={form.fullName}
              onChange={(e) => updateForm("fullName", e.target.value)}
              className="rounded-button border border-border bg-background p-3 md:col-span-2"
              placeholder="Full name"
            />
            <input
              name="email"
              required
              type="email"
              value={form.email}
              onChange={(e) => updateForm("email", e.target.value)}
              className="rounded-button border border-border bg-background p-3"
              placeholder="Email"
            />
            <label className="block text-sm text-muted">
              Password
              <input
                name="password"
                required
                type="password"
                value={form.password}
                onChange={(e) => updateForm("password", e.target.value)}
                placeholder="10+ chars, A-Z, a-z, 0-9, symbol"
                autoComplete="new-password"
                className="mt-1 w-full rounded-button border border-border bg-background px-4 py-2.5 outline-none focus:border-secondary"
              />
              <PasswordHints password={form.password} />
            </label>
            <input
              name="dateOfBirth"
              required
              type="date"
              value={form.dateOfBirth}
              onChange={(e) => updateForm("dateOfBirth", e.target.value)}
              className="rounded-button border border-border bg-background p-3"
            />
            <select
              name="countryCode"
              value={form.countryCode}
              onChange={(e) => updateForm("countryCode", e.target.value)}
              className="rounded-button border border-border bg-background p-3"
            >
              {countries.map((country) => (
                <option key={country} value={country}>
                  {country} — {DEFAULT_MIN_DRINKING_AGE[country]}
                </option>
              ))}
            </select>
            <select
              name="gender"
              value={form.gender}
              onChange={(e) => updateForm("gender", e.target.value)}
              className="rounded-button border border-border bg-background p-3"
            >
              <option value="woman">Woman</option>
              <option value="man">Man</option>
              <option value="nonbinary">Nonbinary</option>
              <option value="other">Other</option>
            </select>
            <label className="text-sm">
              <input
                name="acceptedTerms"
                type="checkbox"
                required
                checked={form.acceptedTerms}
                onChange={(e) => updateForm("acceptedTerms", e.target.checked)}
              />{" "}
              I accept the terms
            </label>
            <label className="text-sm">
              <input
                name="acceptedPrivacy"
                type="checkbox"
                required
                checked={form.acceptedPrivacy}
                onChange={(e) => updateForm("acceptedPrivacy", e.target.checked)}
              />{" "}
              I accept the privacy policy
            </label>
            {error && (
              <p role="alert" className="whitespace-pre-line text-sm text-danger md:col-span-2">
                {error}
              </p>
            )}
            <Button type="submit" className="md:col-span-2">
              Register
            </Button>
          </form>
          <Link className="mt-4 block text-sm text-muted" to="/login">
            Already registered? Log in
          </Link>
        </Card>
      )}
    </main>
  );
}

function PasswordHints({ password }: { password: string }) {
  const checks = [
    { label: "10+ characters", ok: password.length >= 10 },
    { label: "Uppercase letter", ok: /[A-Z]/.test(password) },
    { label: "Lowercase letter", ok: /[a-z]/.test(password) },
    { label: "Number", ok: /[0-9]/.test(password) },
    { label: "Symbol", ok: /[^A-Za-z0-9]/.test(password) },
  ];

  return (
    <ul className="mt-2 space-y-1 text-xs" aria-label="Password requirements">
      {checks.map((check) => (
        <li key={check.label} className={check.ok ? "text-success" : "text-muted"}>
          {check.ok ? "✓" : "○"} {check.label}
        </li>
      ))}
    </ul>
  );
}
