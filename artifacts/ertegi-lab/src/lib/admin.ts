import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";

const KEY = "ertegi_admin_password";
const EVENT = "ertegi-admin-change";

export function getAdminPassword(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function setAdminPassword(value: string | null) {
  try {
    if (value) localStorage.setItem(KEY, value);
    else localStorage.removeItem(KEY);
  } catch {
    // Private mode: the login only lasts for this page view.
  }
  memoryPassword = value;
  window.dispatchEvent(new Event(EVENT));
}

let memoryPassword: string | null = getAdminPassword();

export function clearAdminPassword() {
  setAdminPassword(null);
}

export function currentAdminPassword(): string | null {
  return getAdminPassword() ?? memoryPassword;
}

export async function loginAdmin(password: string): Promise<boolean> {
  const res = await fetch("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  if (!res.ok) return false;
  setAdminPassword(password);
  return true;
}

export function useAdmin() {
  const [password, setPassword] = useState<string | null>(currentAdminPassword());

  useEffect(() => {
    const update = () => setPassword(currentAdminPassword());
    window.addEventListener(EVENT, update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener(EVENT, update);
      window.removeEventListener("storage", update);
    };
  }, []);

  const status = useQuery({
    queryKey: ["admin-status"],
    queryFn: async () => {
      const res = await fetch("/api/admin/status");
      if (!res.ok) return { required: true };
      return (await res.json()) as { required: boolean };
    },
    staleTime: Infinity,
  });

  const required = status.data?.required ?? true;
  return {
    loading: status.isLoading,
    required,
    isAdmin: !required || !!password,
    loggedIn: !!password,
    logout: clearAdminPassword,
  };
}
