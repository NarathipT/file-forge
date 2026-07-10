import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FileForgeApp } from "./FileForgeApp";

describe("FileForgeApp", () => {
  it("switches tool panels from the sidebar", async () => {
    render(<FileForgeApp />);

    fireEvent.click(screen.getByRole("button", { name: "Merge PDF" }));

    expect(screen.getByRole("heading", { name: "Merge PDF" })).toBeInTheDocument();
  });
});

