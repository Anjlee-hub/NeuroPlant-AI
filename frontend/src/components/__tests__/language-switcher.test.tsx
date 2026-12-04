import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import i18n from "@/i18n";
import { LanguageSwitcher } from "@/components/language-switcher";
import en from "@/locales/en.json";
import hi from "@/locales/hi.json";
import kn from "@/locales/kn.json";

function translationKeys(value: unknown, prefix = ""): string[] {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return [prefix];
  }

  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
    translationKeys(child, prefix ? `${prefix}.${key}` : key),
  );
}

describe("LanguageSwitcher", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
    window.localStorage.clear();
  });

  afterEach(async () => {
    await i18n.changeLanguage("en");
    window.localStorage.clear();
  });

  it("renders every supported language as a selectable button", () => {
    render(<LanguageSwitcher />);
    expect(screen.getByRole("button", { name: "English" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "हिन्दी" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "ಕನ್ನಡ" })).toBeInTheDocument();
  });

  it("ships a translation entry for every English key", () => {
    const englishKeys = translationKeys(en).sort();

    expect(translationKeys(hi).sort()).toEqual(englishKeys);
    expect(translationKeys(kn).sort()).toEqual(englishKeys);
  });

  it("marks the active language and persists the choice to localStorage", async () => {
    const user = userEvent.setup();
    render(<LanguageSwitcher />);

    const en = screen.getByRole("button", { name: "English" });
    expect(en).toHaveAttribute("aria-pressed", "true");

    await user.click(screen.getByRole("button", { name: "हिन्दी" }));

    expect(en).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "हिन्दी" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(window.localStorage.getItem("i18nextLng")).toBe("hi");
  });

  it("keeps <html lang> in sync with the selected language", async () => {
    const user = userEvent.setup();
    render(<LanguageSwitcher />);

    expect(document.documentElement.lang).toBe("en");

    await user.click(screen.getByRole("button", { name: "हिन्दी" }));
    expect(document.documentElement.lang).toBe("hi");
  });

  it("switches core navigation to Kannada and retains the selection", async () => {
    const user = userEvent.setup();
    render(<LanguageSwitcher />);

    await user.click(screen.getByRole("button", { name: "ಕನ್ನಡ" }));

    expect(await screen.findByRole("group", { name: "ಭಾಷೆ" })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("kn");
    expect(window.localStorage.getItem("i18nextLng")).toBe("kn");
  });
});
