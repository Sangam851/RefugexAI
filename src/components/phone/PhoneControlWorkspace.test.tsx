import { render, screen } from "@testing-library/react";
import { PhoneControlWorkspace } from "./PhoneControlWorkspace";

describe("unpaired Phone Control", () => {
  it("never allows master control without a paired device", () => {
    render(<PhoneControlWorkspace />);
    expect(screen.getByRole("switch", { name: "Master phone control" })).toBeDisabled();
    expect(screen.getByRole("switch", { name: "Master phone control" })).toHaveAttribute("aria-checked", "false");
  });
});