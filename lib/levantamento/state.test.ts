import assert from "node:assert/strict";
import test from "node:test";
import { extractStateFromTrelloTitle } from "./state";
import { extractTrelloCardId } from "./trello";

test("extracts a valid state after the last comma", () => {
  assert.equal(extractStateFromTrelloTitle("(PROGRESSIVE) POLICY PERIOD: 05/20/2026 - 11/20/2026, MA"), "MA");
  assert.equal(extractStateFromTrelloTitle("Policy, customer, nj  "), "NJ");
  assert.equal(extractStateFromTrelloTitle("Policy, DC"), "DC");
});

test("extracts a valid state after a hyphen or dash", () => {
  assert.equal(extractStateFromTrelloTitle("Policy period May 28, 2025 - MA"), "MA");
  assert.equal(extractStateFromTrelloTitle("Policy period May 28, 2025 – FL"), "FL");
  assert.equal(extractStateFromTrelloTitle("Policy period — NJ"), "NJ");
});

test("extracts a standalone valid state at the very end", () => {
  assert.equal(extractStateFromTrelloTitle("Policy period 05/20/2026 CT"), "CT");
  assert.equal(extractStateFromTrelloTitle("MA"), "MA");
  assert.equal(extractStateFromTrelloTitle("USER ID"), null);
});

test("does not use arbitrary two-letter sequences", () => {
  assert.equal(extractStateFromTrelloTitle("USER ID: MA - PASSWORD: X"), null);
  assert.equal(extractStateFromTrelloTitle("Policy, ZZ"), null);
  assert.equal(extractStateFromTrelloTitle("Policy, MA extra"), null);
  assert.equal(extractStateFromTrelloTitle("SOMA"), null);
  assert.equal(extractStateFromTrelloTitle("CONNECTICUT"), null);
});

test("extracts card IDs from supported Trello links", () => {
  assert.equal(extractTrelloCardId("https://trello.com/c/AbCd1234"), "AbCd1234");
  assert.equal(extractTrelloCardId("https://trello.com/c/AbCd1234/nome-do-card"), "AbCd1234");
  assert.equal(extractTrelloCardId("https://example.com/c/AbCd1234"), null);
  assert.equal(extractTrelloCardId("not-a-url"), null);
});
