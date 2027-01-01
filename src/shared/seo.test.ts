import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PUBLIC_PAGES, type PublicPage, pageMetadata } from "./seo";

const pages = Object.keys(PUBLIC_PAGES) as PublicPage[];
const publicFile = (name: string) => readFileSync(join(process.cwd(), "public", name), "utf8");

describe("metadados das páginas públicas", () => {
  it("cada página tem título, descrição e canônica próprios", () => {
    const all = pages.map(pageMetadata);
    for (const values of [
      all.map((m) => m.title),
      all.map((m) => m.description),
      all.map((m) => m.alternates?.canonical),
    ])
      expect(new Set(values).size).toBe(pages.length);
  });

  it("o sitemap lista exatamente as páginas públicas e o robots.txt aponta para ele", () => {
    const paths = [...publicFile("sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]!).pathname);
    expect(paths.sort()).toEqual(pages.map((page) => PUBLIC_PAGES[page].path as string).sort());
    expect(publicFile("robots.txt")).toContain("Sitemap: https://app.vezzo.cloud/sitemap.xml");
  });
});
