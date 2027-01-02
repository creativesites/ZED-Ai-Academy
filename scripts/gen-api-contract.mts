/**
 * Writes contracts/openapi.json and the Dart client from src/server/contract.ts.
 *   npm run contract            write
 *   npm run contract -- --check fail if the files are out of date, or a route is missing
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { z } from "zod";
import * as contract from "../src/server/contract.ts";

type Schema = {
  $ref?: string; type?: string | string[]; enum?: string[]; items?: Schema; properties?: Record<string, Schema>;
  additionalProperties?: Schema | boolean; anyOf?: Schema[]; format?: string; $schema?: string; $id?: string;
};
const BASE = "#/components/schemas/";
const generated = z.toJSONSchema(z.globalRegistry, { uri: (id) => BASE + id, io: "output" }) as unknown as { schemas: Record<string, Schema> };
const schemas = Object.fromEntries(Object.entries(generated.schemas).map(([name, s]) =>
  [name, Object.fromEntries(Object.entries(s).filter(([k]) => k !== "$schema" && k !== "$id")) as Schema]));
const nameOf = (s: z.ZodType) => z.globalRegistry.get(s)!.id!;
const ref = (s: z.ZodType) => ({ $ref: BASE + nameOf(s) });
const list = Object.entries(contract.endpoints) as [string, contract.EndpointDef][];
const pathParams = (path: string) => [...path.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);

const paths: Record<string, Record<string, unknown>> = {};
for (const [name, e] of list) {
  (paths[e.path] ??= {})[e.method.toLowerCase()] = {
    operationId: name,
    summary: e.summary,
    ...(e.public ? { security: [] } : {}),
    parameters: [
      ...pathParams(e.path).map((p) => ({ name: p, in: "path", required: true, schema: { type: "string" } })),
      ...(e.query ?? []).map((q) => ({ name: q, in: "query", schema: { type: "string" } })),
      ...(e.method === "GET" ? [] : [{ name: "Idempotency-Key", in: "header", description: "Send the same key when retrying.", schema: { type: "string" } }]),
    ],
    ...(e.body ? { requestBody: { required: true, content: { "application/json": { schema: ref(e.body) } } } } : {}),
    responses: {
      200: { description: "OK", content: { "application/json": { schema: ref(e.response) } } },
      default: { description: "Refused. The message can be shown as it is.", content: { "application/json": { schema: ref(contract.ApiErrorBody) } } },
    },
  };
}
const openapi = {
  openapi: "3.1.0",
  info: { title: "CS Learn API", version: "1" },
  servers: [{ url: "https://learn.creativesites.site/api/v1" }],
  security: [{ session: [] }],
  paths,
  components: { securitySchemes: { session: { type: "http", scheme: "bearer" } }, schemas },
};

// ---------- Dart

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const enums = new Map<string, string[]>();
/** `plain` values need no conversion between JSON and Dart. */
type Kind = { type: string; plain: boolean; from: (v: string) => string; to: (v: string) => string };
const simple = (type: string): Kind => ({ type, plain: true, from: (v) => `${v} as ${type}`, to: (v) => v });

function dart(s: Schema, hint: string): Kind {
  // A nullable simple value is written as {"type": ["string", "null"]}.
  if (Array.isArray(s.type)) return dart({ anyOf: s.type.map((type) => ({ ...s, type })) }, hint);
  if (s.anyOf) {
    const inner = dart(s.anyOf.find((x) => x.type !== "null")!, hint);
    if (inner.plain) return simple(`${inner.type}?`);
    return {
      type: `${inner.type}?`, plain: false,
      from: (v) => `${v} == null ? null : ${inner.from(v)}`,
      to: (v) => (inner.to("x").startsWith("x.") ? inner.to(v).replace(`${v}.`, `${v}?.`) : inner.to("x") === "x" ? v : `${v} == null ? null : ${inner.to(`${v}!`)}`),
    };
  }
  if (s.$ref) {
    const n = s.$ref.slice(BASE.length);
    return { type: n, plain: false, from: (v) => `${n}.fromJson(${v} as Map<String, dynamic>)`, to: (v) => `${v}.toJson()` };
  }
  if (s.enum) {
    const same = [...enums].find(([, values]) => values.join() === s.enum!.join());
    const key = same ? same[0] : hint;
    enums.set(key, s.enum);
    return { type: key, plain: false, from: (v) => `${key}.parse(${v} as String)`, to: (v) => `${v}.name` };
  }
  if (s.type === "string" && s.format === "date-time") {
    return { type: "DateTime", plain: false, from: (v) => `DateTime.parse(${v} as String)`, to: (v) => `${v}.toUtc().toIso8601String()` };
  }
  if (s.type === "string") return simple("String");
  if (s.type === "boolean") return simple("bool");
  if (s.type === "integer") return simple("int");
  if (s.type === "number") return simple("num");
  if (s.type === "array") {
    const i = dart(s.items!, hint);
    return { type: `List<${i.type}>`, plain: false, from: (v) => `[for (final e in ${v} as List) ${i.from("e")}]`, to: (v) => (i.plain ? v : `[for (final e in ${v}) ${i.to("e")}]`) };
  }
  if (s.type === "object" && s.additionalProperties && typeof s.additionalProperties === "object" && Object.keys(s.additionalProperties).length) {
    const i = dart(s.additionalProperties, hint);
    return {
      type: `Map<String, ${i.type}>`, plain: false,
      from: (v) => `{for (final e in (${v} as Map<String, dynamic>).entries) e.key: ${i.from("e.value")}}`,
      to: (v) => v,
    };
  }
  if (s.type === "object") return simple("Map<String, dynamic>");
  throw new Error(`No Dart type for ${JSON.stringify(s)}`);
}

let classes = "";
for (const [name, s] of Object.entries(schemas)) {
  if (!s.properties) {
    dart(s, name);
    continue;
  }
  const fields = Object.entries(s.properties).map(([key, v]) => ({ key, ...dart(v, name + cap(key)) }));
  classes += [
    "",
    `class ${name} {`,
    `  const ${name}({`,
    ...fields.map((f) => `    ${f.type.endsWith("?") ? "" : "required "}this.${f.key},`),
    "  });",
    "",
    `  factory ${name}.fromJson(Map<String, dynamic> json) => ${name}(`,
    ...fields.map((f) => `    ${f.key}: ${f.from(`json['${f.key}']`)},`),
    "  );",
    "",
    ...fields.map((f) => `  final ${f.type} ${f.key};`),
    "",
    "  Map<String, dynamic> toJson() => {",
    ...fields.map((f) => `    '${f.key}': ${f.to(f.key)},`),
    "  };",
    "}",
    "",
  ].join("\n");
}

let enumCode = "";
for (const [name, values] of enums) {
  enumCode += [
    "",
    `enum ${name} {`,
    ...values.map((v) => `  ${v},`),
    "",
    "  /// A value added after this app was built.",
    "  unknown;",
    "",
    `  static ${name} parse(String value) => values.asNameMap()[value] ?? unknown;`,
    "}",
    "",
  ].join("\n");
}

let methods = "";
for (const [name, e] of list) {
  const out = nameOf(e.response);
  const write = e.method !== "GET";
  const named = [...(e.query ?? []).map((q) => `String? ${q}`), ...(write ? ["String? key"] : [])];
  const params = [
    ...pathParams(e.path).map((p) => `String ${p}`),
    ...(e.body ? [`${nameOf(e.body)} body`] : []),
    ...(named.length ? [`{${named.join(", ")}}`] : []),
  ].join(", ");
  const extras = [
    ...(e.query?.length ? [`query: {${e.query.map((q) => `'${q}': ?${q}`).join(", ")}}`] : []),
    ...(e.body ? ["body: body.toJson()"] : []),
    ...(write ? ["key: key"] : []),
  ];
  const path = e.path.replace(/\{(\w+)\}/g, (_, p) => "$" + `{Uri.encodeComponent(${p})}`);
  methods += [
    "",
    `  /// ${e.summary}.`,
    `  Future<${out}> ${name}(${params}) async =>`,
    `      ${out}.fromJson(await send(${[`'${e.method}'`, `'${path}'`, ...extras].join(", ")}));`,
    "",
  ].join("\n");
}
const dartFile = [
  "// Generated from src/server/contract.ts by `npm run contract`. Do not edit.\n// dart format off",
  enumCode,
  classes,
  "/// Every request the apps can make.",
  "abstract class ApiMethods {",
  "  Future<Map<String, dynamic>> send(String method, String path, {Map<String, String>? query, Map<String, dynamic>? body, String? key});",
  methods + "}",
  "",
].join("\n");

// ---------- files

const problems: string[] = [];
const check = process.argv.includes("--check");
const files = [
  ["contracts/openapi.json", `${JSON.stringify(openapi, null, 1)}\n`],
  ["mobile/packages/api/lib/src/api.g.dart", dartFile],
] as const;
for (const [file, text] of files) {
  if (!check) {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  } else if (!existsSync(file) || readFileSync(file, "utf8") !== text) {
    problems.push(`${file} is out of date. Run: npm run contract`);
  }
}
for (const [name, e] of list) {
  const file = `src/app/api/v1${e.path.replace(/\{(\w+)\}/g, "[$1]")}/route.ts`;
  if (!existsSync(file) || !readFileSync(file, "utf8").includes(`export const ${e.method} = endpoint("${name}"`)) {
    problems.push(`${file} should export ${e.method} for ${name}`);
  }
}
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`${list.length} endpoints, ${Object.keys(schemas).length} types${check ? ", all up to date" : " written"}`);
