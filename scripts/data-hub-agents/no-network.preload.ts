import { mock } from "bun:test";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import tls from "node:tls";

function refuse(): never {
  throw Error("Network access forbidden during tests. Inject a fixture transport.");
}

Object.assign(globalThis, { fetch: refuse });
for (const transport of [http, https]) Object.assign(transport, { request: refuse, get: refuse });
Object.assign(net, { connect: refuse, createConnection: refuse });
Object.assign(net.Socket.prototype, { connect: refuse });
Object.assign(tls, { connect: refuse });
Object.assign(Bun, { connect: refuse });

// Bun snapshots named Node exports separately from their default objects.
for (const [name, transport] of Object.entries({ http, https, net, tls })) {
  mock.module("node:" + name, () => ({ ...transport, default: transport }));
}
