import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  GO_ENDPOINT,
  STANDARD_ENDPOINT,
  createDecisionProvider,
  endpointForModel,
  isFreeModel,
  modelFromContext,
  normalizeConfig,
} from "../index.js";

const HERE = dirname(fileURLToPath(import.meta.url));

test("modelFromContext берёт хвост ссылки provider/model", () => {
  assert.equal(modelFromContext({ model: "opencode-decision/jev-1.14" }), "jev-1.14");
  assert.equal(
    modelFromContext({ model: "opencode-decision/jev-1.13-free" }),
    "jev-1.13-free",
  );
  assert.equal(modelFromContext({ model: "jev-1.14" }), "jev-1.14");
  assert.equal(modelFromContext({}), "");
  assert.equal(modelFromContext(null), "");
});

test("isFreeModel определяет бесплатные по суффиксу", () => {
  assert.equal(isFreeModel("jev-1.13-free"), true);
  assert.equal(isFreeModel("jev-1.14"), false);
  assert.equal(isFreeModel(undefined), false);
});

test("бесплатные модели идут на общий System One", () => {
  assert.equal(
    endpointForModel("jev-1.13-free", {
      endpointGo: GO_ENDPOINT,
      endpointStandard: STANDARD_ENDPOINT,
    }),
    STANDARD_ENDPOINT,
  );
});

test("платные идут на Go, когда подписка доступна", () => {
  assert.equal(
    endpointForModel("jev-1.14", {
      endpointGo: GO_ENDPOINT,
      endpointStandard: STANDARD_ENDPOINT,
      goAvailable: true,
    }),
    GO_ENDPOINT,
  );
});

test("платные падают на общий эндпоинт без Go", () => {
  assert.equal(
    endpointForModel("jev-1.14", {
      endpointGo: GO_ENDPOINT,
      endpointStandard: STANDARD_ENDPOINT,
      goAvailable: false,
    }),
    STANDARD_ENDPOINT,
  );
});

test("normalizeConfig задаёт дефолты", () => {
  const config = normalizeConfig({});
  assert.equal(config.endpointGo, GO_ENDPOINT);
  assert.equal(config.endpointStandard, STANDARD_ENDPOINT);
  assert.equal(config.timeoutMs, 25000);
});

test("normalizeConfig уважает переопределения эндпоинтов", () => {
  const config = normalizeConfig({
    endpointGo: "https://example.test/go",
    endpointStandard: "https://example.test/api",
    timeoutMs: 5000,
  });
  assert.equal(config.endpointGo, "https://example.test/go");
  assert.equal(config.endpointStandard, "https://example.test/api");
  assert.equal(config.timeoutMs, 5000);
});

test("createDecisionProvider отдаёт контракт версии 1", () => {
  const provider = createDecisionProvider({ config: {} });
  assert.equal(provider.id, "opencode-decision");
  assert.equal(provider.contractVersion, 1);
  assert.equal(provider.isReady(), true);
});

test("манифест: провайдер объявлен, список моделей генерируемый", () => {
  const manifest = JSON.parse(
    readFileSync(join(HERE, "..", "openclaw.plugin.json"), "utf8"),
  );
  assert.deepEqual(manifest.contracts.decisionProviders, ["opencode-decision"]);
  // В репозитории список пустой: его заполняет sync_models.mjs локально.
  for (const model of manifest.decisionModels) {
    assert.equal(model.provider, "opencode-decision");
    assert.ok(model.id);
    assert.ok(model.name);
    assert.ok(model.capabilities.questionTypes.length > 0);
  }
});
