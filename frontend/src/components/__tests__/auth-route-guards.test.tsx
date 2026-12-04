import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { EntryRedirect } from "@/components/auth-route-guards";
import { useAuth } from "@/stores/auth";
import type { User } from "@/types/auth";

vi.mock("@/pages/home", () => ({
  HomePage: () => <h1>Public landing page</h1>,
}));

const farmer: User = {
  id: 1,
  role: "farmer",
  phone: "+919876543210",
  email: null,
  name: "Test Farmer",
  avatar_url: null,
  lang: "en",
  verified: true,
  created_at: "2026-01-01T00:00:00Z",
};

function renderRoot() {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={<EntryRedirect />} />
        <Route path="/home" element={<h1>Authenticated dashboard</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => {
  useAuth.setState({ user: null, hydrated: false });
});

describe("EntryRedirect", () => {
  it("keeps the public landing page available to logged-out visitors", () => {
    useAuth.setState({ user: null, hydrated: true });

    renderRoot();

    expect(screen.getByRole("heading", { name: "Public landing page" })).toBeInTheDocument();
  });

  it("sends authenticated visitors to the protected dashboard", () => {
    useAuth.setState({ user: farmer, hydrated: true });

    renderRoot();

    expect(screen.getByRole("heading", { name: "Authenticated dashboard" })).toBeInTheDocument();
  });
});
