/**
 * scripts/lib/cli-args.mjs - Shared strict CLI argument parser for anti-slop-ui CLIs.
 * Zero external dependencies. Supports --flag, --flag value, --flag=value, short aliases,
 * repeatable value flags, and positionals. Unknown flags and missing values throw CliUsageError (exit 2).
 */

export class CliUsageError extends Error {
  constructor(message) {
    super(message);
    this.name = 'CliUsageError';
    this.exitCode = 2;
  }
}

/**
 * @param {string[]} argv
 * @param {{
 *   booleans?: string[],
 *   values?: string[],
 *   repeatable?: string[],
 *   aliases?: Record<string, string>,
 *   maxPositionals?: number,
 * }} spec
 */
export function parseCliArgs(argv, spec = {}) {
  const booleans = new Set(['help', 'version', ...(spec.booleans || [])]);
  const values = new Set(spec.values || []);
  const repeatable = new Set(spec.repeatable || []);
  const aliases = { '-h': 'help', '-v': 'version', ...(spec.aliases || {}) };

  const flags = {};
  for (const b of booleans) flags[b] = false;
  for (const v of values) flags[v] = null;
  for (const r of repeatable) flags[r] = [];
  const positionals = [];

  let endOfFlags = false;
  for (let i = 0; i < argv.length; i++) {
    const raw = argv[i];
    if (endOfFlags) {
      positionals.push(raw);
      continue;
    }
    if (raw === '--') {
      endOfFlags = true;
      continue;
    }
    if (aliases[raw]) {
      const target = aliases[raw];
      if (booleans.has(target)) {
        flags[target] = true;
        continue;
      }
      if (values.has(target) || repeatable.has(target)) {
        const next = argv[++i];
        if (next === undefined || (next.startsWith('--') && next.length > 2)) {
          throw new CliUsageError(`Missing value for option ${raw} (--${target}).`);
        }
        if (repeatable.has(target)) flags[target].push(next);
        else flags[target] = next;
        continue;
      }
    }
    if (raw.startsWith('--')) {
      const eqIdx = raw.indexOf('=');
      const name = eqIdx === -1 ? raw.slice(2) : raw.slice(2, eqIdx);
      const inlineVal = eqIdx === -1 ? undefined : raw.slice(eqIdx + 1);
      if (booleans.has(name)) {
        if (inlineVal !== undefined) {
          if (inlineVal === 'true' || inlineVal === '1') flags[name] = true;
          else if (inlineVal === 'false' || inlineVal === '0') flags[name] = false;
          else throw new CliUsageError(`Invalid boolean value "${inlineVal}" for --${name}.`);
        } else {
          flags[name] = true;
        }
        continue;
      }
      if (values.has(name) || repeatable.has(name)) {
        let val = inlineVal;
        if (val === undefined) {
          const next = argv[++i];
          if (next === undefined || (next.startsWith('--') && next.length > 2)) {
            throw new CliUsageError(`Missing value for option --${name}.`);
          }
          val = next;
        }
        if (val === '') {
          throw new CliUsageError(`Empty value for option --${name}.`);
        }
        if (repeatable.has(name)) flags[name].push(val);
        else flags[name] = val;
        continue;
      }
      throw new CliUsageError(`Unknown flag: --${name}`);
    }
    if (raw.startsWith('-') && raw.length > 1) {
      throw new CliUsageError(`Unknown flag: ${raw}`);
    }
    positionals.push(raw);
  }

  if (typeof spec.maxPositionals === 'number' && positionals.length > spec.maxPositionals) {
    throw new CliUsageError(`Unexpected positional argument: ${positionals[spec.maxPositionals]}`);
  }

  return { flags, positionals };
}

export function handleCliError(err, usageText, prefix = 'cli') {
  if (err && err.name === 'CliUsageError') {
    console.error(`${prefix} usage error: ${err.message}`);
    if (usageText) console.error(usageText);
    process.exit(2);
  }
  console.error(`${prefix} error: ${err?.message || String(err)}`);
  process.exit(1);
}
