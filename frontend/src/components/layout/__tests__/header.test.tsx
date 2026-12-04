import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";

import { Header } from "@/components/layout/header";
import { ThemeProvider } from "@/app/theme-provider";
import i18n from "@/i18n";
import { useAuth } from "@/stores/auth";
import type { User } from "@/types/auth";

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

function renderHeader(user: User) {
  useAuth.setState({ user, hydrated: true });

  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={["/home"]}>
        <Header collapsed={false} onToggleSidebar={vi.fn()} />
      </MemoryRouter>
    </ThemeProvider>,
  );
}

describe("Header navigation", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
  });

  afterEach(() => {
    useAuth.setState({ user: null, hydrated: false });
  });

  it("shows scheme, community, and consultation links to farmers", () => {
    renderHeader(farmer);

    expect(screen.getByRole("link", { name: "Government Schemes" })).toHaveAttribute(
      "href",
      "/schemes",
    );
    expect(screen.getByRole("link", { name: "Community" })).toHaveAttribute(
      "href",
      "/community",
    );
    expect(
      screen.getByRole("link", { name: "Expert consultations" }),
    ).toHaveAttribute("href", "/consultations");
    expect(
      screen.queryByRole("link", { name: "Admin Dashboard" }),
    ).not.toBeInTheDocument();
  });

  it("shows admin navigation only to administrators", () => {
    renderHeader({ ...farmer, role: "admin" });

    expect(
      screen.getByRole("link", { name: "Admin Dashboard" }),
    ).toHaveAttribute("href", "/admin");
    expect(
      screen.getByRole("link", { name: "Platform Management" }),
    ).toHaveAttribute("href", "/admin/platform");
  });

  it("omits consultation navigation for non-farmer, non-expert users", () => {
    renderHeader({ ...farmer, role: "customer" });

    expect(
      screen.queryByRole("link", { name: "Expert consultations" }),
    ).not.toBeInTheDocument();
  });

  it("provides the same links in the mobile navigation drawer", () => {
    renderHeader(farmer);

    fireEvent.click(screen.getByRole("button", { name: "Menu" }));

    const mobileNavigation = screen.getByRole("navigation", {
      name: "Mobile navigation",
    });
    expect(
      within(mobileNavigation).getByRole("link", { name: "Community" }),
    ).toHaveAttribute("href", "/community");
    expect(
      within(mobileNavigation).getByRole("link", {
        name: "Government Schemes",
      }),
    ).toHaveAttribute("href", "/schemes");
  });
});
