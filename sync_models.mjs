#!/usr/bin/env node
// Синхронизирует decisionModels в openclaw.plugin.json с каталогом провайдера.
// Источник: https://opencode.ai/inference/go/openai/v1/models (OpenCode Go).
// Запускается вручную (`node sync_models.mjs`) или при старте плагина.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const MANIFEST = join(HERE, "openclaw.plugin.json");
const GO_STATUS = join(HERE, "go-status.json");
const MODELS_URL = "https://opencode.ai/inference/go/openai/v1/models";
const PROVIDER = "opencode-decision";
// У общего System One нет /models для разведки, поэтому бесплатные модели
// известны из апстрим-манифеста.
const FREE_MODELS = [{ id: "jev-1.13-free", name: "Jev 1.13 Free" }];
const CAPS = {
  questionTypes: ["boolean", "choice", "score"],
  maxQuestions: 256,
  maxChoiceAlternatives: 255,
  maxScoreLevels: 10,
  confidence: "provider-specific",
};

const writeGoStatus = (available, reason) =>
  writeFileSync(
    GO_STATUS,
    `${JSON.stringify({ available, reason, checkedAt: new Date().toISOString() }, null, 2)}\n`,
  );

const key = process.env.OPENCODE_API_KEY;
let decisions = [];

if (!key) {
  writeGoStatus(false, "no-key");
  console.error("sync_models: OPENCODE_API_KEY не задан, только бесплатные модели");
} else {
  try {
    const res = await fetch(MODELS_URL, {
      headers: {
        authorization: `Bearer ${key}`,
        accept: "application/json",
        "user-agent": "opencode-decision-sync/0.1",
      },
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) writeGoStatus(false, `http-${res.status}`);
      console.error(`sync_models: каталог недоступен (HTTP ${res.status})`);
    } else {
      const catalog = await res.json();
      decisions = (catalog.data ?? []).filter((m) => m?.type === "decision");
      writeGoStatus(true, "catalog-ok");
    }
  } catch (error) {
    console.error(`sync_models: каталог недоступен (${error.message})`);
  }
}

const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
manifest.contracts.decisionProviders = [PROVIDER];
manifest.decisionModels = [
  ...decisions
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((m) => ({
      provider: PROVIDER,
      id: m.id,
      name: `${m.name || m.id} (Go)`,
      capabilities: CAPS,
    })),
  ...FREE_MODELS.map((m) => ({
    provider: PROVIDER,
    id: m.id,
    name: `${m.name} (Free)`,
    capabilities: CAPS,
  })),
];
writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(
  "sync_models:",
  manifest.decisionModels
    .map((m) => `${m.id} ${m.name.slice(m.name.lastIndexOf("("))}`)
    .join(", "),
);
