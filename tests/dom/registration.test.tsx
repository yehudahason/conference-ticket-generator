// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import App from "../../src/App";

const file = (name = "avatar.jpg", type = "image/jpeg") =>
  new File(["an-image"], name, { type });

const uploadInput = () => screen.getByLabelText(/Upload Avatar/i, { selector: "input" });
const submit = () => fireEvent.click(screen.getByRole("button", { name: "Generate My Ticket" }));
const fillValues = () => {
  fireEvent.change(screen.getByRole("textbox", { name: "Full Name" }), { target: { value: "Ada Lovelace" } });
  fireEvent.change(screen.getByRole("textbox", { name: "Email Address" }), { target: { value: "ada@example.com" } });
  fireEvent.change(screen.getByRole("textbox", { name: "GitHub Username" }), { target: { value: "ada" } });
};
async function chooseAvatar() {
  fireEvent.change(uploadInput(), { target: { files: [file()] } });
  await screen.findByText("Change Image");
}

beforeEach(() => {
  // JSDOM does not decode pixels; browser tests cover actual image decoding.
  Object.defineProperty(HTMLImageElement.prototype, "decode", { configurable: true, value: vi.fn().mockResolvedValue(undefined) });
});

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(HTMLImageElement.prototype, "decode");
  vi.restoreAllMocks();
});

describe("accessible registration", () => {
  it("uses one accessible native file input and marks all fields required", () => {
    const { container } = render(<App />);
    expect(container.querySelectorAll('input[type="file"]')).toHaveLength(1);
    expect(uploadInput().hasAttribute("required")).toBe(true);
    for (const name of ["Full Name", "Email Address", "GitHub Username"]) {
      expect(screen.getByRole("textbox", { name }).hasAttribute("required")).toBe(true);
    }
  });

  it("announces invalid submission, links every error and focuses the avatar input", () => {
    render(<App />);
    submit();
    expect(screen.getByText("Please correct the highlighted fields.").getAttribute("role")).toBe("alert");
    expect(document.activeElement).toBe(uploadInput());
    for (const id of ["avatar", "name", "email", "github"]) {
      const input = document.getElementById(id)!;
      expect(input.getAttribute("aria-invalid")).toBe("true");
      expect(input.getAttribute("aria-describedby")).toContain(`${id}-error`);
      expect(document.getElementById(`${id}-error`)?.textContent).toBeTruthy();
    }
  });

  it("announces an invalid file, accepts a valid replacement and restores focus on remove", async () => {
    render(<App />);
    fireEvent.change(uploadInput(), { target: { files: [file("bad.txt", "text/plain")] } });
    expect(screen.getAllByRole("alert").some(alert => alert.textContent?.includes("Choose a JPG or PNG"))).toBe(true);
    expect(uploadInput().getAttribute("aria-invalid")).toBe("true");
    await chooseAvatar();
    expect(screen.getByRole("status").textContent).toContain("Avatar selected: avatar.jpg");
    expect(uploadInput().getAttribute("aria-invalid")).toBe("false");
    fireEvent.click(screen.getByRole("button", { name: "Remove Image" }));
    expect(screen.getByRole("status").textContent).toBe("Avatar removed.");
    expect(document.activeElement).toBe(uploadInput());
  });

  it("rejects a corrupt image even when the declared MIME type is valid", async () => {
    vi.mocked(HTMLImageElement.prototype.decode).mockRejectedValueOnce(new Error("Decode failed"));
    render(<App />);
    fireEvent.change(uploadInput(), { target: { files: [file()] } });
    await waitFor(() => expect(screen.getAllByRole("alert").some(alert => alert.textContent?.includes("could not be opened"))).toBe(true));
    expect(uploadInput().getAttribute("aria-invalid")).toBe("true");
  });

  it("blocks pending uploads and ignores a stale image decode after replacement", async () => {
    let finishFirst: (() => void) | undefined;
    vi.mocked(HTMLImageElement.prototype.decode).mockImplementationOnce(
      () => new Promise<void>(resolve => { finishFirst = resolve; }),
    );
    render(<App />);
    fireEvent.change(uploadInput(), { target: { files: [file("first.jpg")] } });
    await waitFor(() => expect(finishFirst).toBeTypeOf("function"));
    fillValues();
    submit();
    expect(screen.getByText("Wait for your image to finish loading.")).toBeTruthy();
    expect(document.activeElement).toBe(uploadInput());

    fireEvent.change(uploadInput(), { target: { files: [file("second.jpg")] } });
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("second.jpg"));
    await act(async () => { finishFirst?.(); });
    expect(screen.getByRole("status").textContent).toContain("second.jpg");
    submit();
    expect(screen.getByRole("article", { name: "Your conference ticket" })).toBeTruthy();
  });

  it("never submits stale values and focuses the success heading when corrected", async () => {
    render(<App />);
    await chooseAvatar();
    fillValues();
    const email = screen.getByRole("textbox", { name: "Email Address" });
    fireEvent.change(email, { target: { value: "" } });
    submit();
    expect(document.activeElement).toBe(email);
    expect(email.getAttribute("aria-invalid")).toBe("true");
    fireEvent.change(email, { target: { value: "new@example.com" } });
    expect(email.hasAttribute("aria-describedby")).toBe(false);
    submit();
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading.textContent).toContain("Congrats, Ada Lovelace!");
    expect(document.activeElement).toBe(heading);
    expect(screen.getByText("new@example.com")).toBeTruthy();
    expect(screen.getByRole("article", { name: "Your conference ticket" }).textContent).toContain("@ada");
    expect(document.querySelector(".ticket-avatar")?.getAttribute("src")).toMatch(/^data:image\/jpeg;base64,/);
    fireEvent.click(screen.getByRole("button", { name: "Generate another ticket" }));
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 }));
    expect((screen.getByRole("textbox", { name: "Full Name" }) as HTMLInputElement).value).toBe("");
  });
});
