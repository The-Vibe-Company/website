import { expect, test } from "bun:test";
import http, { request } from "node:http";
import https from "node:https";
import net from "node:net";

test("unmocked requests fail synchronously before DNS", () => {
  expect(() => fetch("https://example.com")).toThrow("Network access forbidden");
  expect(request).toBe(http.request);
  expect(() => http.request("http://example.com")).toThrow("Network access forbidden");
  expect(() => https.request("https://example.com")).toThrow("Network access forbidden");
  expect(() => net.connect(443, "example.com")).toThrow("Network access forbidden");
});
