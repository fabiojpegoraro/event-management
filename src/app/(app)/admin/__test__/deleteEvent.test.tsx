import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { makeStore } from "@/store";
import EventsPage from "../../events/page";
import { useRouter } from "next/navigation";
import { setUser } from "@/store/slices/authSlice";

jest.mock("next/navigation", () => ({
  useRouter: jest.fn(),
}));

global.fetch = jest.fn();

const mockEvents = [
  {
    id: "1",
    name: "Future Conference",
    description: "A great future conference event",
    dateTime: "2027-06-15T10:00",
    location: "São Paulo",
    category: "Conference",
  },
  {
    id: "2",
    name: "Past Workshop",
    description: "A past workshop event",
    dateTime: "2024-01-10T10:00",
    location: "Florianópolis",
    category: "Workshop",
  },
];

describe("DeleteEvent Integration", () => {
  let store: ReturnType<typeof makeStore>;
  let mockPush: jest.Mock;

  beforeEach(() => {
    store = makeStore();
    mockPush = jest.fn();
    (useRouter as jest.Mock).mockReturnValue({ push: mockPush });
    (global.fetch as jest.Mock).mockClear();

    // Mock fetchEvents (triggered by useEffect on mount)
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => mockEvents,
    });

    // Set user as admin so delete buttons are visible
    store.dispatch(setUser({ email: "admin@example.com", role: "admin" }));
  });

  const renderWithProviders = (component: React.ReactNode) => {
    return render(<Provider store={store}>{component}</Provider>);
  };

  it("shows delete button only for admin users", async () => {
    renderWithProviders(<EventsPage />);

    await waitFor(() => {
      expect(screen.getByText("Future Conference")).toBeInTheDocument();
    });

    expect(screen.getByTestId("delete-button-1")).toBeInTheDocument();

    // Re-render with non-admin user
    const nonAdminStore = makeStore();
    nonAdminStore.dispatch(
      setUser({ email: "user@example.com", role: "user" }),
    );

    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => mockEvents,
    });

    const { container } = render(
      <Provider store={nonAdminStore}>
        <EventsPage />
      </Provider>,
    );

    await waitFor(() => {
      expect(
        screen.getAllByText("Future Conference").length,
      ).toBeGreaterThanOrEqual(1);
    });

    expect(
      container.querySelector('[data-testid="delete-button-1"]'),
    ).not.toBeInTheDocument();
  });

  it("closes confirm dialog and does not delete when cancel is clicked", async () => {
    const user = userEvent.setup();
    renderWithProviders(<EventsPage />);

    await waitFor(() => {
      expect(screen.getByText("Future Conference")).toBeInTheDocument();
    });

    await user.click(screen.getByTestId("delete-button-1"));

    expect(
      screen.getByText("Are you sure you want to delete this event?"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /cancel/i }));

    await waitFor(() => {
      expect(
        screen.queryByText("Are you sure you want to delete this event?"),
      ).not.toBeInTheDocument();
    });
    expect(screen.getByText("Future Conference")).toBeInTheDocument();
    // Only fetchEvents was called, no DELETE request
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it("deletes event successfully and shows success toast", async () => {
    // Mock deleteEvent response
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({}),
    });

    const user = userEvent.setup();
    renderWithProviders(<EventsPage />);

    await waitFor(() => {
      expect(screen.getByText("Future Conference")).toBeInTheDocument();
    });

    await user.click(screen.getByTestId("delete-button-1"));
    await user.click(screen.getByRole("button", { name: /confirm/i }));

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        "http://localhost:3001/events/1",
        expect.objectContaining({
          method: "DELETE",
        }),
      );
    });

    await waitFor(() => {
      expect(
        screen.getByText("Event deleted successfully"),
      ).toBeInTheDocument();
    });

    expect(screen.queryByText("Future Conference")).not.toBeInTheDocument();
  });

  it("shows error toast when delete fails", async () => {
    // Mock deleteEvent failure
    (global.fetch as jest.Mock).mockRejectedValueOnce(
      new Error("Network error"),
    );

    const user = userEvent.setup();
    renderWithProviders(<EventsPage />);

    await waitFor(() => {
      expect(screen.getByText("Future Conference")).toBeInTheDocument();
    });

    await user.click(screen.getByTestId("delete-button-1"));
    await user.click(screen.getByRole("button", { name: /confirm/i }));

    await waitFor(() => {
      expect(screen.getByText("Error deleting event")).toBeInTheDocument();
    });

    // Event should still be in the list (not removed from store on error)
    expect(screen.getByText("Future Conference")).toBeInTheDocument();
  });
});
