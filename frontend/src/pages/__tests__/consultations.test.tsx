import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.hoisted(() => ({
  user: { id: 1, name: "Farmer", role: "farmer" as string },
}));
const apiMock = vi.hoisted(() => ({
  listExperts: vi.fn(),
  listConsultations: vi.fn(),
  requestConsultation: vi.fn(),
  updateConsultation: vi.fn(),
}));

vi.mock("@/stores/auth", () => ({
  useAuth: (selector: (state: { user: typeof authMock.user }) => unknown) =>
    selector({ user: authMock.user }),
}));
vi.mock("@/lib/api", () => ({
  api: apiMock,
  errorMessage: (error: unknown) =>
    error instanceof Error ? error.message : "Request failed",
}));

import { ConsultationsPage } from "@/pages/consultations";

const consultation = {
  id: 3,
  farmer_id: 1,
  expert_id: 2,
  subject: "Tomato leaf spots",
  description: "Brown spots appeared on lower leaves.",
  status: "pending",
  scheduled_at: null,
  expert_response: null,
};

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const router = createMemoryRouter(
    [{ path: "/consultations", element: <ConsultationsPage /> }],
    { initialEntries: ["/consultations"] },
  );
  return render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

describe("ConsultationsPage", () => {
  beforeEach(() => {
    authMock.user = { id: 1, name: "Farmer", role: "farmer" };
    vi.clearAllMocks();
    apiMock.listExperts.mockResolvedValue([
      {
        user_id: 2,
        name: "Agricultural expert",
        email: null,
        avatar_url: null,
        specialization: "Crop health",
        experience_years: null,
        certifications: [],
        bio: null,
        verified: false,
        rating: 0,
      },
    ]);
    apiMock.listConsultations.mockResolvedValue([]);
    apiMock.requestConsultation.mockResolvedValue(consultation);
    apiMock.updateConsultation.mockResolvedValue({
      ...consultation,
      status: "accepted",
      expert_response: "Please monitor the new leaves.",
    });
  });

  it("lets a farmer submit a request to an expert", async () => {
    const user = userEvent.setup();
    renderPage();

    fireEvent.change(await screen.findByLabelText("Choose an expert"), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByLabelText("Subject"), {
      target: { value: "Tomato leaf spots" },
    });
    fireEvent.change(screen.getByLabelText("Details"), {
      target: { value: "Brown spots appeared on lower leaves." },
    });
    await user.click(screen.getByRole("button", { name: "Send request" }));

    expect(apiMock.requestConsultation).toHaveBeenCalledWith({
      expert_id: 2,
      subject: "Tomato leaf spots",
      description: "Brown spots appeared on lower leaves.",
    });
  });

  it("lets an expert respond to an assigned request", async () => {
    authMock.user = { id: 2, name: "Expert", role: "expert" };
    apiMock.listConsultations.mockResolvedValue([consultation]);
    const user = userEvent.setup();
    renderPage();

    await screen.findByText("Tomato leaf spots");
    expect(screen.getByText("Pending", { selector: "strong" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Status"), {
      target: { value: "accepted" },
    });
    await user.type(
      screen.getByLabelText("Expert response"),
      "Please monitor the new leaves.",
    );
    await user.click(screen.getByRole("button", { name: "Save response" }));

    expect(apiMock.updateConsultation).toHaveBeenCalledWith(3, {
      status: "accepted",
      expert_response: "Please monitor the new leaves.",
    });
  });
});
