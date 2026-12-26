import { securityHeaders } from "@pa/security";
import { expect, test } from "bun:test";

import { commandFor } from "../scripts/cf-deploy";

const read = (file: string) => Bun.file(new URL(`../${file}`, import.meta.url)).text();

test("files Cloudflare serves itself have the security headers every page has", async () => {
  const [forAll = ""] = (await read("public/_headers")).split("\n/_next/static/*");
  const given = forAll
    .split("\n")
    .filter((l) => l.startsWith("  "))
    .map((l) => l.trim());
  expect(given).toEqual(securityHeaders().map((h) => `${h.key}: ${h.value}`));
});

test("only main goes on the live site; a branch is uploaded beside it", () => {
  expect(commandFor("main")).toBe("deploy");
  expect(commandFor(undefined)).toBe("deploy");
  for (const branch of ["fix/anything", "Main", "main-2", ""])
    expect(commandFor(branch)).toBe("upload");
});
