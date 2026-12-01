// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Field } from "./field";

afterEach(cleanup);
it("keeps validation text associated with a keyboard-editable field", async () => {
  render(
    <Field
      id="email"
      label="Email"
      type="email"
      error="Enter a valid address"
    />,
  );
  const input = screen.getByRole("textbox", { name: "Email" });
  expect(input.getAttribute("aria-describedby")).toBe("email-description");
  expect(input.getAttribute("aria-invalid")).toBe("true");
  expect(document.getElementById("email-description")?.textContent).toBe(
    "Enter a valid address",
  );
  await userEvent.tab();
  expect(document.activeElement).toBe(input);
  await userEvent.type(input, "reader@example.test");
  expect((input as HTMLInputElement).value).toBe("reader@example.test");
});
