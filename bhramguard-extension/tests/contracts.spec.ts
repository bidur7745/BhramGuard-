import { expect, test } from "@playwright/test"

import { inputError, limits, parseResult } from "../lib/contracts"
import { fixture } from "./extension"

test("input boundaries count Unicode code points like the API", () => {
  expect(inputError("message", "😀".repeat(limits.text))).toBe("")
  expect(inputError("message", "😀".repeat(limits.text + 1))).not.toBe("")
  expect(inputError("link", "https://@example.com")).not.toBe("")
  expect(
    inputError("link", "https://example.com/" + "x".repeat(limits.url - 20))
  ).toBe("")
})
test("invalid numeric, model and tier outputs are rejected", () => {
  for (const result of [
    { ...fixture(), risk_score: NaN },
    { ...fixture(), risk_score: Infinity },
    { ...fixture(), risk_score: 101 },
    {
      ...fixture(),
      results: [{ ...fixture().results[0], phishing_probability: 2 }]
    },
    { ...fixture(), results: [{ ...fixture().results[0], label: 0 }] },
    {
      ...fixture(),
      results: [{ ...fixture().results[0], best_model_name: {} }]
    },
    fixture(12, "web"),
    null
  ])
    expect(() => parseResult(result, "message")).toThrow()
})
test("all tier boundaries match backend thresholds", () => {
  for (const score of [0, 34.99, 35, 59.99, 60, 79.99, 80, 100])
    expect(parseResult(fixture(score), "message").risk_score).toBe(score)
})
test("response parser strips unneeded fields", () => {
  expect(
    parseResult(
      { ...fixture(), input_text: "not retained", scan_id: null },
      "message"
    )
  ).toEqual(fixture())
})
