import { securityHeaders } from "@pa/security";
import { expect, test } from "bun:test";

const read = (file: string) => Bun.file(new URL(`../${file}`, import.meta.url)).text();

test("files Cloudflare serves itself have the security headers every page has", async () => {
  const [forAll = ""] = (await read("public/_headers")).split("\n/_next/static/*");
  const given = forAll
    .split("\n")
    .filter((l) => l.startsWith("  "))
    .map((l) => l.trim());
  expect(given).toEqual(securityHeaders().map((h) => `${h.key}: ${h.value}`));
});
