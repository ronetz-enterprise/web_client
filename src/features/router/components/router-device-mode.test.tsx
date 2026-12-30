import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { DEVICE_MODE_COMMAND, DeviceModeHelp } from "./router-setup";

afterEach(cleanup);

it("explique le blocage du routeur, repérable par le message affiché", () => {
  render(<DeviceModeHelp />);
  expect(screen.queryByText(DEVICE_MODE_COMMAND)).toBeNull();
  const button = screen.getByRole("button", {
    name: /not allowed by device-mode/,
  });
  fireEvent.click(button);
  expect(button.getAttribute("aria-expanded")).toBe("true");
  expect(screen.getByText(DEVICE_MODE_COMMAND)).toBeTruthy();
  expect(screen.getByText(/débranchez l'alimentation/)).toBeTruthy();
});
