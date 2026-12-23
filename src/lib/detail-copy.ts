import { detailUseCasesFromListing, listingTools, pickAlternatives, type GateListing } from "./page-gate.ts";
import { primaryInstallCommand } from "./install.ts";
import type { Listing } from "./load.ts";
import type { Locale } from "../site.config.ts";

export function whatItDoes(listing: Listing, locale: Locale): string {
  const summary = locale === "zh" && listing.summary_zh ? listing.summary_zh : listing.summary_en;
  return summary.replace(/\s+/g, " ").trim();
}

export function detailTools(listing: Listing) {
  return listingTools(listing);
}

export function detailUseCases(listing: Listing, locale: Locale): string[] {
  if (locale === "zh" && listing.example_prompts_zh?.length) {
    const zh = listing.example_prompts_zh.filter((item) => item && item.replace(/\s+/g, " ").trim().length >= 8);
    if (zh.length >= 3) return zh.slice(0, 6);
  }
  return detailUseCasesFromListing(listing);
}

export function detailAlternatives(listing: Listing, catalog: Listing[], limit = 5): Listing[] {
  return pickAlternatives(listing, catalog, limit);
}

export function detailFaqs(listing: Listing, locale: Locale): { q: string; a: string }[] {
  const zh = locale === "zh";
  const command = primaryInstallCommand(listing);
  const secrets = (listing.install.env ?? []).filter((item) => item.secret).map((item) => item.name);
  const faqs = [
    {
      q: zh ? "怎么安装？" : "How do I install it?",
      a: zh
        ? `本页根据条目的安装字段生成配置。启动命令或远程地址是 ${command}。`
        : `This page builds client configs from the listing install fields. The start command or remote URL is ${command}.`,
    },
  ];
  if (secrets.length > 0) {
    faqs.push({
      q: zh ? "需要认证或密钥吗？" : "Is authentication or a key required?",
      a: zh
        ? `条目列出了密钥 ${secrets.join("、")}。本目录没有运行过这台服务器，也不判断价格。`
        : `The listing names ${secrets.join(", ")}. This directory has not run the server and does not state a price.`,
    });
  } else if (listing.license) {
    faqs.push({
      q: zh ? "需要认证吗？是否免费？" : "Is authentication needed, and is it free?",
      a: zh
        ? `条目没有列出密钥。许可字段是 ${listing.license}。本目录没有运行过这台服务器，价格以仓库或服务方说明为准。`
        : `The listing does not name a secret. The license field is ${listing.license}. This directory has not run the server; check the repository or vendor for price.`,
    });
  } else {
    faqs.push({
      q: zh ? "需要认证吗？" : "Is authentication needed?",
      a: zh
        ? "条目没有列出密钥。本目录没有运行过这台服务器。"
        : "The listing does not name a secret. This directory has not run the server.",
    });
  }
  faqs.push({
    q: zh ? "支持哪些客户端？" : "Which clients are supported?",
    a: zh
      ? "本页提供 Claude Desktop、Cursor、Codex 和 VS Code 的配置片段，均由条目里的安装数据生成。"
      : "This page includes config snippets for Claude Desktop, Cursor, Codex, and VS Code, generated from the listing install data.",
  });
  return faqs;
}

export function gateInput(listing: Listing): GateListing {
  return listing;
}
