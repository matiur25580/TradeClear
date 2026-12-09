import { describe, expect, it } from "vitest";
import { csvCell } from "./assurance.js";

describe("TradeClear CSV export formula-injection protection", () => {
  it.each(["=1+1", "+SUM(A1:A2)", "-1+1", "@SUM(A1:A2)"])(
    "prefixes spreadsheet formula-leading values: %s",
    (value) => {
      expect(csvCell(value)).toBe(`"'${value}"`);
    },
  );

  it("protects formula values preceded by whitespace", () => {
    expect(csvCell("  =HYPERLINK(\"https://example.test\")")).toBe("\"'  =HYPERLINK(\"\"https://example.test\"\")\"");
  });

  it("protects tab and newline control prefixes", () => {
    expect(csvCell("\t=1+1")).toBe("\"'\t=1+1\"");
    expect(csvCell("\n=1+1")).toBe("\"'\n=1+1\"");
  });

  it("quotes normal text and doubles embedded quotes", () => {
    expect(csvCell('ACME "North"')).toBe('"ACME ""North"""');
    expect(csvCell("Ordinary value")).toBe('"Ordinary value"');
  });
});
