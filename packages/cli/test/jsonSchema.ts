/** The JSON Schema keywords the SARIF schema uses. Throws on any other, so nothing is skipped silently. */
type Schema = Record<string, unknown>;

const IGNORED = new Set(["$schema", "id", "title", "description", "definitions"]);
const typeOf = (v: unknown) => (v === null ? "null" : Array.isArray(v) ? "array" : Number.isInteger(v) ? "integer" : typeof v);

export function schemaErrors(root: Schema, value: unknown, schema: Schema = root, at = "$"): string[] {
  const errors: string[] = [];
  const check = (ok: boolean, why: string) => void (ok || errors.push(`${at}: ${why}`));
  const object = typeOf(value) === "object" ? (value as Record<string, unknown>) : null;
  const array = Array.isArray(value) ? value : null;
  const props = (schema.properties ?? {}) as Record<string, Schema>;
  for (const [key, rule] of Object.entries(schema)) {
    if (IGNORED.has(key)) continue;
    else if (key === "$ref") errors.push(...schemaErrors(root, value, (root.definitions as Record<string, Schema>)[String(rule).replace("#/definitions/", "")]!, at));
    else if (key === "type") {
      const type = typeOf(value);
      check([rule].flat().some((t) => t === type || (t === "number" && type === "integer")), `is ${type}, not ${String(rule)}`);
    } else if (key === "properties") {
      for (const [k, v] of Object.entries(object ?? {})) if (props[k]) errors.push(...schemaErrors(root, v, props[k], `${at}.${k}`));
    } else if (key === "additionalProperties") {
      for (const [k, v] of Object.entries(object ?? {})) {
        if (Object.hasOwn(props, k) || rule === true) continue;
        if (rule === false) check(false, `unknown property ${k}`);
        else errors.push(...schemaErrors(root, v, rule as Schema, `${at}.${k}`));
      }
    } else if (key === "required") for (const k of rule as string[]) check(!object || Object.hasOwn(object, k), `no ${k}`);
    else if (key === "items") array?.forEach((v, i) => errors.push(...schemaErrors(root, v, rule as Schema, `${at}[${i}]`)));
    else if (key === "minItems") check(!array || array.length >= (rule as number), "too few items");
    else if (key === "uniqueItems") check(!array || !rule || new Set(array.map((v) => JSON.stringify(v))).size === array.length, "repeated item");
    else if (key === "enum") check((rule as unknown[]).includes(value), `${String(value)} is not allowed`);
    else if (key === "pattern") check(typeof value !== "string" || new RegExp(rule as string).test(value), "does not match the pattern");
    else if (key === "minimum") check(typeof value !== "number" || value >= (rule as number), "too small");
    else if (key === "maximum") check(typeof value !== "number" || value <= (rule as number), "too large");
    else if (key === "format") check(typeof value !== "string" || rule !== "uri" || URL.canParse(value), "not a URI");
    else if (key === "anyOf") check((rule as Schema[]).some((s) => schemaErrors(root, value, s, at).length === 0), "matches no alternative");
    else if (key === "oneOf") check((rule as Schema[]).filter((s) => schemaErrors(root, value, s, at).length === 0).length === 1, "does not match exactly one alternative");
    else if (key === "allOf") for (const s of rule as Schema[]) errors.push(...schemaErrors(root, value, s, at));
    else if (key === "not") check(schemaErrors(root, value, rule as Schema, at).length > 0, "matches a forbidden schema");
    else throw new Error(`Schema keyword not supported: ${key}`);
  }
  return errors;
}
