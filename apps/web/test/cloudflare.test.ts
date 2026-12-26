import { securityHeaders } from "@pa/security";
import { expect, test } from "bun:test";
import { NextRequest } from "next/server";

import { commandFor } from "../scripts/cf-deploy";
import { proxy } from "../src/proxy";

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

test("the hosted site is only ever secure, and a computer's own copy is left alone", () => {
  const answer = (url: string) => proxy(new NextRequest(url));
  const was = process.env.HTTPS_ONLY;
  try {
    process.env.HTTPS_ONLY = "1";
    const sent = answer("http://site.test/lab/ohms-law?step=plot");
    expect(sent.status).toBe(308);
    expect(sent.headers.get("location")).toBe("https://site.test/lab/ohms-law?step=plot");
    expect(answer("https://site.test/").headers.get("location")).toBeNull();
    expect(answer("http://localhost:8787/").headers.get("location")).toBeNull();
    delete process.env.HTTPS_ONLY;
    expect(answer("http://192.168.1.5:3000/").headers.get("location")).toBeNull();
  } finally {
    if (was === undefined) delete process.env.HTTPS_ONLY;
    else process.env.HTTPS_ONLY = was;
  }
});
