#!/usr/bin/env node
/**
 * lint-static.mjs (v1.1.5) - Zero-dependency static UI/UX & honesty linter (<200ms, no Playwright).
 * Usage: node scripts/lint-static.mjs <file-or-dir> [--json] [--strict] [--fail-under <n>] [--style] [--jsx] [--version] [--help]
 *
 * LIMITS: Lightweight regex/static analysis only. It is NOT a substitute for
 * axe-core, Playwright runtime checks, contrast sampling, or manual review.
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  TOOL_VERSION,
  SCHEMA_VERSION,
  HYPE_WORDS,
  HONESTY_PATTERNS,
  DASH_REGEX,
} from '../config/thresholds.mjs';
import { parseCliArgs, handleCliError } from './lib/cli-args.mjs';
import { hasValidClaimSourceUrl } from './lib/visibility-dom.mjs';

const EXT_RE = /\.(html|css|scss|jsx|tsx|vue|svelte)$/i;
const JS_TS_EXT_RE = /\.(js|ts|mjs)$/i;
const IGNORE_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.next', 'coverage', 'vendor']);
const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
const DISCLOSURE_RE = /fictional\s+demo|illustrative\s+(?:copy|metrics|data|example|binaries)|sample\s+(?:demo|inspect|preview|data|report|pdf)|demo\s+(?:preview|dataset|mode)/i;

const USAGE =
  'Usage: node scripts/lint-static.mjs <file-or-dir> [--json] [--strict] [--fail-under <n>] [--style] [--jsx] [--version] [--help]';

export function parseArgs(argv) {
  const { flags, positionals } = parseCliArgs(argv, {
    booleans: ['json', 'strict', 'style', 'jsx'],
    values: ['fail-under'],
    maxPositionals: 1,
  });
  return {
    target: positionals[0] || null,
    json: Boolean(flags.json),
    strict: Boolean(flags.strict),
    failUnder: flags['fail-under'] === null ? null : Number(flags['fail-under']),
    style: Boolean(flags.style),
    jsx: Boolean(flags.jsx),
    help: Boolean(flags.help),
    version: Boolean(flags.version),
  };
}

function collectFiles(targetPath, includeJsx = false) {
  const stat = fs.statSync(targetPath);
  if (stat.isFile()) return [targetPath];
  const out = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (IGNORE_DIRS.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (EXT_RE.test(entry.name)) out.push(full);
      else if (includeJsx && JS_TS_EXT_RE.test(entry.name)) out.push(full);
    }
  };
  walk(targetPath);
  return out;
}

function hasJsxSyntax(content) {
  // Detect genuine JSX return/element syntax without matching plain JS comparison strings
  return /(?:return\s*\(?\s*<[A-Za-z][A-Za-z0-9]*[\s/>]|=>\s*\(?\s*<[A-Za-z][A-Za-z0-9]*[\s/>]|<[a-z]+[^>]*\b(?:className|onClick|onKeyDown)\s*=)/m.test(content);
}

function parseSuppression(line) {
  const m = line.match(/antislop-ignore-next-line\s+([a-z0-9-]+)\s+--\s*(.+?)(?:\*\/|-->|$)/i);
  if (!m) return null;
  const reason = m[2].trim();
  if (!reason) return null;
  return { ruleId: m[1].toLowerCase(), reason };
}

function stripTags(s) {
  return s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function isHiddenOpenTag(openTag) {
  if (/\bhidden\b(?:\s*=|\s|>|\/)/i.test(openTag)) return true;
  if (/\baria-hidden\s*=\s*["']true["']/i.test(openTag)) return true;
  const styleMatch = openTag.match(/\bstyle\s*=\s*["']([^"']*)["']/i);
  if (styleMatch) {
    const st = styleMatch[1];
    if (/display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0(?:\s*;|\s*$|\s*[^\d.])|content-visibility\s*:\s*hidden/i.test(st)) {
      return true;
    }
    if (/clip\s*:\s*rect\(\s*0/i.test(st)) return true;
  }
  const clsMatch = openTag.match(/\bclass(?:Name)?\s*=\s*["']([^"']*)["']/i);
  if (clsMatch && /\b(?:sr-only|visually-hidden|hidden|invisible|opacity-0)\b/i.test(clsMatch[1])) {
    return true;
  }
  return false;
}

/**
 * Extracts normalized visible text spans across the entire document (joining across
 * line breaks and inline tags) while tracking source line numbers and scoped attributes.
 */
function scanDocumentHonesty(content, isMarkup) {
  if (!isMarkup) return [];
  // Strip HTML comments, script, and style blocks while preserving newline counts
  const blankKeepLines = (m) => m.replace(/[^\n]/g, ' ');
  const cleaned = content
    .replace(/<!--[\s\S]*?-->/g, blankKeepLines)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, blankKeepLines)
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, blankKeepLines);

  // Build simple element stack tracking scoped data-claim-source and data-fictional="true"
  const tokenRe = /<\/?([a-zA-Z][a-zA-Z0-9-]*)\b([^>]*)>/g;
  const stack = [];
  const segments = []; // { text, line, sourced, fictionalRootId, hidden }
  const fictionalScopes = new Map(); // id -> { visibleText: string }
  let nextScopeId = 1;
  let lastIndex = 0;

  const lineAt = (idx) => {
    let ln = 1;
    for (let i = 0; i < idx; i++) {
      if (cleaned.charCodeAt(i) === 10) ln += 1;
    }
    return ln;
  };

  const getCurrentContext = () => {
    let sourced = false;
    let fictionalId = null;
    let hidden = false;
    for (const frame of stack) {
      if (frame.hidden) hidden = true;
      if (frame.hasValidSource && !frame.hidden) sourced = true;
      if (frame.fictionalId !== null) fictionalId = frame.fictionalId;
    }
    return { sourced, fictionalId, hidden };
  };

  const pushTextSlice = (raw, startOffset) => {
    const collapsed = raw.replace(/\s+/g, ' ').trim();
    if (!collapsed) return;
    const ctx = getCurrentContext();
    segments.push({ text: collapsed, line: lineAt(startOffset), ...ctx });
    if (ctx.fictionalId !== null && !ctx.hidden) {
      const prev = fictionalScopes.get(ctx.fictionalId);
      if (prev) prev.visibleText += ' ' + collapsed;
    }
  };

  const BLOCK_TAGS = new Set([
    'p', 'div', 'section', 'article', 'main', 'header', 'footer', 'aside', 'li', 'ul', 'ol',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'tr', 'td', 'th', 'blockquote', 'figcaption', 'br', 'hr',
  ]);
  const VOID_TAGS = new Set([
    'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr',
  ]);

  let m;
  while ((m = tokenRe.exec(cleaned)) !== null) {
    if (m.index > lastIndex) {
      pushTextSlice(cleaned.slice(lastIndex, m.index), lastIndex);
    }
    const fullTag = m[0];
    const tagName = m[1].toLowerCase();
    const attrs = m[2] || '';
    const isClosing = fullTag.startsWith('</');
    const isSelfClosing = fullTag.endsWith('/>') || VOID_TAGS.has(tagName);

    if (BLOCK_TAGS.has(tagName)) {
      segments.push({ text: ' ', line: lineAt(m.index), breakBlock: true });
    }

    if (isClosing) {
      for (let k = stack.length - 1; k >= 0; k--) {
        if (stack[k].tag === tagName) {
          stack.splice(k);
          break;
        }
      }
    } else if (!isSelfClosing) {
      const srcMatch = attrs.match(/\bdata-claim-source\s*=\s*["']([^"']*)["']/i);
      const hasValidSource = Boolean(srcMatch && hasValidClaimSourceUrl(srcMatch[1]));
      const ficMatch = /\bdata-fictional\s*=\s*["']true["']/i.test(attrs);
      const hidden = isHiddenOpenTag(fullTag);
      let fictionalId = null;
      if (ficMatch) {
        fictionalId = nextScopeId++;
        fictionalScopes.set(fictionalId, { visibleText: '' });
      }
      stack.push({ tag: tagName, hasValidSource, fictionalId, hidden });
    }
    lastIndex = tokenRe.lastIndex;
  }
  if (lastIndex < cleaned.length) {
    pushTextSlice(cleaned.slice(lastIndex), lastIndex);
  }

  // Group contiguous visible segments by scope so multiline / inline-tag-split claims are detected
  const claimRules = [
    ['unverified-cert', HONESTY_PATTERNS.certifications, 'medium', 'Certification/compliance badge text requires a scoped http(s) data-claim-source or visible data-fictional="true" disclosure.'],
    ['dark-pattern-urgency', HONESTY_PATTERNS.urgency, 'medium', 'Urgency/scarcity claim requires verification or removal.'],
    ['dark-pattern-consent', HONESTY_PATTERNS.consentDarkPattern, 'high', 'Deceptive consent wording detected ("consent is assumed" / data sold).'],
    ['unverified-social-proof', HONESTY_PATTERNS.trustedBy, 'medium', 'Social proof ("trusted by" / "featured in") requires a scoped http(s) data-claim-source or visible data-fictional="true" disclosure.'],
    ['unverified-metric', HONESTY_PATTERNS.fakeStats, 'medium', 'Unsourced statistic/rating claim requires a scoped http(s) data-claim-source or visible data-fictional="true" disclosure.'],
    ['placeholder-copy', HONESTY_PATTERNS.placeholders, 'high', 'Placeholder brand/text left in UI copy.'],
  ];

  // Join visible text chunks inside the same scope (across inline tags and newlines)
  const grouped = [];
  let curGroup = null;
  for (const seg of segments) {
    if (seg.breakBlock) {
      // Flush at block boundaries except keep joining same scope across soft breaks when short
      curGroup = null;
      continue;
    }
    if (seg.hidden) continue;
    if (curGroup && curGroup.sourced === seg.sourced && curGroup.fictionalId === seg.fictionalId) {
      curGroup.text += ' ' + seg.text;
    } else {
      curGroup = { text: seg.text, line: seg.line, sourced: seg.sourced, fictionalId: seg.fictionalId };
      grouped.push(curGroup);
    }
  }

  const hits = [];
  const seen = new Set();
  for (const g of grouped) {
    const norm = g.text.replace(/\s+/g, ' ').trim();
    if (!norm) continue;
    if (g.sourced) continue;
    if (g.fictionalId !== null) {
      const scope = fictionalScopes.get(g.fictionalId);
      if (scope && DISCLOSURE_RE.test(scope.visibleText)) continue;
    }
    for (const [ruleId, re, confidence, message] of claimRules) {
      const match = norm.match(re);
      if (!match) continue;
      const key = `${ruleId}:${g.line}:${match[0].toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      hits.push({ line: g.line, ruleId, severity: 'gate', confidence, message: `${message} (matched: "${match[0]}")` });
    }
  }

  return hits;
}

export function lintContent(filePath, content, options = {}) {
  const { style = false, jsx = false } = options;
  const findings = [];
  const lines = content.split(/\r?\n/);
  const ext = path.extname(filePath).toLowerCase();
  const isHtml = ext === '.html';
  const isJsTs = JS_TS_EXT_RE.test(ext);
  const isMarkup = isHtml || ['.jsx', '.tsx', '.vue', '.svelte'].includes(ext) || (isJsTs && (jsx || hasJsxSyntax(content)));
  const hasFocusVisibleGlobal = /:focus-visible|focus-visible:/i.test(content);

  const push = (lineNum, ruleId, severity, confidence, message, prevLine) => {
    if (prevLine) {
      const sup = parseSuppression(prevLine);
      if (sup && (sup.ruleId === ruleId.toLowerCase() || sup.ruleId === 'all')) return;
    }
    findings.push({
      file: filePath,
      line: lineNum,
      ruleId,
      severity, // 'gate' | 'advisory' | 'style'
      confidence, // 'high' | 'medium' | 'low'
      message,
    });
  };

  let inStyle = ext === '.css' || ext === '.scss';
  let inScript = false;
  const seenIds = new Map();
  const hasBlack = /#000(?:000)?\b|rgb\(\s*0\s*,\s*0\s*,\s*0\s*\)/i.test(content);
  const hasWhite = /#fff(?:fff)?\b|rgb\(\s*255\s*,\s*255\s*,\s*255\s*\)/i.test(content);

  if (hasBlack && hasWhite && /background(?:-color)?\s*:\s*(?:#000(?:000)?|black)\b/i.test(content) && !/@media\s+print/i.test(content)) {
    push(1, 'halation-pair', 'advisory', 'low', 'Potential pure #000000 / #ffffff pairing detected; verify soft tinted neutrals at runtime.', null);
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const prev = i > 0 ? lines[i - 1] : '';
    const ln = i + 1;

    if (isHtml || ext === '.vue' || ext === '.svelte') {
      if (/<style\b/i.test(line)) inStyle = true;
      if (/<\/style>/i.test(line)) inStyle = false;
      if (/<script\b/i.test(line)) inScript = true;
      if (/<\/script>/i.test(line)) inScript = false;
    }

    if (/antislop-ignore-next-line\b/i.test(line)) {
      if (style && DASH_REGEX.test(line)) {
        push(ln, 'style-dash', 'style', 'high', 'Em/en dash detected (--style opt-in advisory; excluded from default score).', prev);
      }
      continue;
    }

    // 1. transition: all / Tailwind transition-all
    if (/transition(?:-property)?\s*:\s*all\b|\btransition-all\b|\btransition-\[all\]/.test(line)) {
      push(ln, 'transition-all', 'advisory', 'high', 'Avoid transition: all; animate explicit properties (exempt vendored library primitives with reason).', prev);
    }

    // 2. Hover lifts / zooms / scale(0)
    if (/hover:-translate-y-|translateY\(\s*-|translate3d\([^)]*,\s*-|^\s*translate\s*:\s*0\s+-/i.test(line)) {
      const isDescendant = /:hover\s+[.#a-z]/i.test(line) && !/card|tile|panel/i.test(line.split(':hover')[1] || '');
      if (!isDescendant) {
        push(ln, 'hover-lift', 'advisory', 'medium', 'Vertical hover lift detected; prefer flat surface/border feedback on cards.', prev);
      }
    }
    if (/(?:hover:scale-|^\s*scale\s*:\s*1?\.[0-9]+)/i.test(line) && !/scale\(\s*0\.9/.test(line)) {
      push(ln, 'hover-zoom', 'advisory', 'medium', 'Hover zoom scale detected; keep single media items static on hover.', prev);
    }
    if (/scale\(\s*0\s*\)/i.test(line) && !/scaleX|scaleY/.test(line)) {
      push(ln, 'scale-zero', 'advisory', 'medium', 'Avoid scale(0) pop-in on popovers/tooltips; start from scale(0.95).', prev);
    }

    // 3. outline: none without :focus-visible
    if (/outline\s*:\s*(?:none|0)\b|\boutline-none\b/i.test(line) && !/:focus:not\(:focus-visible\)/i.test(line)) {
      if (!hasFocusVisibleGlobal) {
        push(ln, 'focus-outline-none', 'advisory', 'medium', 'outline: none / outline-none found without a :focus-visible replacement in this file.', prev);
      }
    }

    // 4. z-index hacks & backdrop-blur floor
    if (/z-\[9{3,}\]|z-index\s*:\s*9{3,}/i.test(line)) {
      push(ln, 'z-index-hack', 'advisory', 'high', 'Hardcoded z-index >= 999 hack detected; use a named Z-layer token.', prev);
    }
    if (/backdrop-blur/i.test(line) && !/\/\s*[789]\d|rgba\([^)]*0\.[6789]/.test(line)) {
      push(ln, 'backdrop-blur-floor', 'advisory', 'low', 'backdrop-blur without obvious translucent alpha floor (>= 0.70).', prev);
    }

    // 5. Structural slop
    if (/(?:-webkit-)?background-clip\s*:\s*text/i.test(line)) {
      push(ln, 'gradient-text', 'advisory', 'high', 'Gradient text detected; prefer solid high-contrast typography.', prev);
    }
    if (/blur\(\s*(?:[89]\d|\d{3,})px\s*\)/i.test(line)) {
      push(ln, 'blur-blob', 'advisory', 'high', 'Large decorative blur (>= 80px) detected.', prev);
    }
    if (/animation\s*:[^;]*\binfinite\b/i.test(line) && !/spin|loader|progress|skeleton/i.test(line)) {
      push(ln, 'infinite-animation', 'advisory', 'low', 'Infinite decorative CSS animation detected; ensure reduced-motion stop.', prev);
    }
    if (/class(?:Name)?=["'][^"']*(?:reveal|fade-up|whileInView)[^"']*["']/i.test(line)) {
      push(ln, 'scroll-reveal', 'advisory', 'low', 'Scroll-reveal class detected; avoid fade-up spam on body text/cards.', prev);
    }

    // 5b. Competitor-grade AI-slop tells (all soft advisories)
    if (/\banimate-(?:pulse|ping|bounce)\b/.test(line) && !/skeleton|loading|loader|live-status|spinner/i.test(line)) {
      push(ln, 'decorative-pulse-bounce', 'advisory', 'medium', 'Decorative animate-pulse/ping/bounce detected; reserve motion for real live states or skeletons.', prev);
    }
    if (/shadow-\[0_0_|shadow-(?:purple|violet|indigo|cyan|pink|fuchsia|blue|emerald|rose)-[456]00/.test(line)) {
      push(ln, 'colored-glow-shadow', 'advisory', 'medium', 'Colored neon glow shadow detected; use neutral elevation and hairline borders.', prev);
    } else {
      const glowCss = line.match(/box-shadow\s*:\s*[^;]*\b0(?:px)?\s+0(?:px)?\s+(?:1[89]|[2-9]\d|\d{3,})px\s+(?:[\d.]+px\s+)?rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
      if (glowCss) {
        const [, rr, gg, bb] = glowCss.map(Number);
        if (Math.max(rr, gg, bb) - Math.min(rr, gg, bb) >= 60) {
          push(ln, 'colored-glow-shadow', 'advisory', 'medium', 'Colored CSS glow shadow detected; prefer subtle neutral contact shadows.', prev);
        }
      }
    }
    if (/\b(?:border-l-[48]|border-l-\[[3-8]px\])\b/.test(line) && /\bborder-(?:indigo|purple|violet|blue|cyan|pink|emerald|rose)-/.test(line)) {
      push(ln, 'side-stripe-card', 'advisory', 'medium', 'Side-stripe accent card border (border-l-4) detected; prefer quiet uniform hairline borders.', prev);
    }
    if (/\bfont-(?:extrabold|black)\b|font-weight\s*:\s*(?:800|900)\b/i.test(line)) {
      push(ln, 'heavy-display-weight', 'advisory', 'low', 'Ultra-heavy font weight (800-900) detected; prefer 400-600 with size/contrast hierarchy.', prev);
    }

    // 6. Markup & static a11y checks
    if (isMarkup && !inStyle && !inScript && !/^\s*\/\//.test(line)) {
      if (isHtml && /<script\b[^>]*\btype\s*=\s*["']module["'][^>]*\bsrc\s*=\s*["']\.?\.?\//i.test(line)) {
        push(ln, 'file-module-cors', 'advisory', 'low', 'Relative <script type="module" src="./..."> fails with CORS when opened via file://; inline JS for standalone HTML or serve over HTTP.', prev);
      }

      if (/\b(?:eyebrow|hero-badge|announcement-pill|hero-pill)\b/i.test(line)) {
        const clsMatch = line.match(/class(?:Name)?\s*=\s*["']([^"']+)["']/i);
        const clsList = clsMatch ? clsMatch[1].split(/\s+/) : [];
        const hasPillStyle = /rounded-full\b/i.test(line) || clsList.some((c) => new RegExp(`\\.${c}\\s*\\{[^}]*border-radius\\s*:\\s*999`, 'is').test(content));
        const upcoming = lines.slice(i, Math.min(lines.length, i + 11)).join(' ');
        if (hasPillStyle && /<h1\b/i.test(upcoming)) {
          push(ln, 'hero-eyebrow-pill', 'advisory', 'medium', 'Pill badge directly above <h1> is a common AI-slop tell; drop it or use quiet plain text.', prev);
        }
      }
      if (/placeholder\s*=\s*["'](?:search\s+anything|ask\s+anything|type\s+anything|type\s+here)\.{0,3}["']/i.test(line)) {
        push(ln, 'slop-greeting-or-exclaim', 'advisory', 'low', 'Wordy generic placeholder detected; use concise labels like "Search".', prev);
      }
      if (/<h[1-4]\b[^>]*>[^<]*\bwelcome\s+back\s*,/i.test(line)) {
        push(ln, 'slop-greeting-or-exclaim', 'advisory', 'medium', 'Greeting headline ("Welcome back, ...") detected; title the page or period instead.', prev);
      }
      const uiHeadingOrBtn = line.match(/<(?:h[1-4]|button)\b[^>]*>([\s\S]*?)<\/(?:h[1-4]|button)>/i);
      if (uiHeadingOrBtn && !/<!--/.test(line) && /!/.test(stripTags(uiHeadingOrBtn[1]).replace(/!important/gi, ''))) {
        push(ln, 'slop-greeting-or-exclaim', 'advisory', 'low', 'Exclamation mark in heading or button copy; keep UI tone calm and direct.', prev);
      }

      const readOpeningTag = (startIdx) => {
        let joined = lines[startIdx];
        if (!joined.includes('>')) {
          for (let k = startIdx + 1; k < Math.min(lines.length, startIdx + 13); k++) {
            joined += ' ' + lines[k];
            if (lines[k].includes('>')) break;
          }
        }
        return joined;
      };

      if (/<(?:div|span|p)\b/i.test(line)) {
        const tagText = readOpeningTag(i);
        if (/\bonclick\s*=/i.test(tagText) && !/\brole\s*=/i.test(tagText)) {
          push(ln, 'static-clickable-nonsemantic', 'gate', 'high', 'Clickable div/span/p missing native <button>/<a> or role + keyboard handler.', prev);
        }
      }

      // Dead href="#" / javascript: href / role=button|link without keyboard handler
      if (/<a\b/i.test(line)) {
        const tagText = readOpeningTag(i);
        if (/\bhref\s*=\s*["']\s*#\s*["']/i.test(tagText)) {
          push(ln, 'dead-href-hash', 'advisory', 'medium', 'Dead link href="#" detected; wire a real destination or use <button>.', prev);
        }
        if (/\bhref\s*=\s*["']\s*javascript:/i.test(tagText)) {
          push(ln, 'javascript-href', 'gate', 'high', 'Unsafe javascript: URL in href attribute; use a real URL or <button>.', prev);
        }
      }
      if (/\brole\s*=\s*["'](?:button|link)["']/i.test(line)) {
        const roleMatch = /\brole\s*=\s*["'](?:button|link)["']/i.exec(line);
        const tagStart = line.lastIndexOf('<', roleMatch.index);
        const tagEnd = line.indexOf('>', roleMatch.index);
        const tagText = tagStart !== -1 && tagEnd !== -1 ? line.slice(tagStart, tagEnd + 1) : readOpeningTag(i);
        const isNative = /^<(?:button|a)\b/i.test(tagText);
        if (!isNative && !/\bon(?:key\s*down|key\s*up|key\s*press)\s*=/i.test(tagText) && !/addEventListener\s*\(\s*["']key/i.test(content)) {
          push(ln, 'role-clickable-no-keyboard', 'advisory', 'medium', 'Element with role="button"/"link" is missing keyboard handler (onKeyDown/onKeyUp) or native element.', prev);
        }
      }

      if (/<img\b/i.test(line)) {
        const tagText = readOpeningTag(i);
        if (!/\balt\s*=/i.test(tagText)) {
          push(ln, 'static-img-alt', 'gate', 'high', '<img> element missing alt attribute.', prev);
        }
      }
      if (/<(?:button|a|input|select|textarea)\b/i.test(line)) {
        const focusRe = /<(?:button|a|input|select|textarea)\b/gi;
        let fm;
        while ((fm = focusRe.exec(line)) !== null) {
          const rest = line.slice(fm.index);
          const gtIdx = rest.indexOf('>');
          const openTag = gtIdx !== -1 ? rest.slice(0, gtIdx + 1) : readOpeningTag(i).slice(Math.max(0, fm.index));
          if (/\baria-hidden\s*=\s*["']true["']/i.test(openTag)) {
            push(ln, 'static-aria-hidden-focus', 'gate', 'high', 'Focusable element marked aria-hidden="true".', prev);
            break;
          }
        }
      }
      if (/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(?:\.0)?\b/i.test(line)) {
        push(ln, 'static-meta-viewport-zoom', 'gate', 'high', 'Meta viewport disables user pinch-to-zoom (WCAG 1.4.4).', prev);
      }
      if (/tabindex\s*=\s*["'][1-9]\d*["']/i.test(line)) {
        push(ln, 'static-positive-tabindex', 'gate', 'high', 'Avoid positive tabindex values; rely on DOM focus order.', prev);
      }
      const idMatch = line.match(/\bid\s*=\s*["']([^"']+)["']/);
      if (idMatch) {
        const id = idMatch[1];
        if (seenIds.has(id)) {
          push(ln, 'static-duplicate-id', 'gate', 'high', `Duplicate id="${id}" (first seen line ${seenIds.get(id)}).`, prev);
        } else {
          seenIds.set(id, ln);
        }
      }

      // Copy checks (emoji + hype words)
      const textOnly = stripTags(line);
      if (textOnly && !/<!--|^\s*\/\//.test(line)) {
        if (EMOJI_RE.test(textOnly)) {
          push(ln, 'body-emoji', 'advisory', 'medium', 'Decorative emoji detected in visible UI copy.', prev);
        }
        for (const hw of HYPE_WORDS) {
          if (new RegExp(`\\b${hw.replace(/\s+/g, '\\s+')}\\b`, 'i').test(textOnly)) {
            push(ln, 'hype-copy', 'advisory', 'medium', `Generic hype phrase detected: "${hw}".`, prev);
            break;
          }
        }
      }
    }

    // 7. Opt-in --style dash advisory (excluded from default score)
    if (style && DASH_REGEX.test(line)) {
      push(ln, 'style-dash', 'style', 'high', 'Em/en dash detected (--style opt-in advisory; excluded from default score).', prev);
    }
  }

  // Whole-document scoped honesty pass (joins multiline & inline-tag-split claims)
  for (const h of scanDocumentHonesty(content, isMarkup)) {
    const prev = h.line > 1 ? lines[h.line - 2] : '';
    push(h.line, h.ruleId, h.severity, h.confidence, h.message, prev);
  }

  // Whole-document HTML checks
  if (isHtml) {
    if (!/<html[^>]*\blang\s*=/i.test(content)) {
      push(1, 'static-html-lang', 'gate', 'high', '<html> element missing lang attribute.', null);
    }
    if (!/<title\b[^>]*>.+<\/title>/is.test(content)) {
      push(1, 'static-title', 'gate', 'high', 'Document missing non-empty <title>.', null);
    }
    if (!/<main\b|role\s*=\s*["']main["']/i.test(content)) {
      push(1, 'static-main-landmark', 'gate', 'medium', 'Document missing <main> landmark.', null);
    }
  }

  return findings;
}

export function scoreFindings(findings) {
  const gateCount = findings.filter((f) => f.severity === 'gate').length;
  const advisoryCount = findings.filter((f) => f.severity === 'advisory').length;
  const styleCount = findings.filter((f) => f.severity === 'style').length;
  const softScore = Math.max(0, 100 - advisoryCount * 4);
  const score = gateCount > 0 ? Math.min(49, Math.max(0, softScore - gateCount * 10)) : softScore;
  return { score, softScore, gateCount, advisoryCount, styleCount, passed: gateCount === 0 && softScore >= 90 };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(USAGE);
    console.log('Zero-dependency static UI/UX & honesty linter (<200ms). Not a substitute for axe-core or Playwright runtime checks.');
    process.exit(0);
  }
  if (args.version) {
    console.log(`anti-slop-ui lint-static v${TOOL_VERSION} (schema ${SCHEMA_VERSION})`);
    process.exit(0);
  }
  if (!args.target) {
    console.error('Missing target path. Run with --help for usage.');
    process.exit(1);
  }
  const abs = path.resolve(process.cwd(), args.target);
  if (!fs.existsSync(abs)) {
    console.error(`Target not found: ${abs}`);
    process.exit(1);
  }

  const t0 = performance.now();
  const files = collectFiles(abs, args.jsx);
  const findings = [];
  for (const f of files) {
    try {
      const content = fs.readFileSync(f, 'utf8');
      findings.push(...lintContent(path.relative(process.cwd(), f) || f, content, { style: args.style, jsx: args.jsx }));
    } catch {
      // skip unreadable/binary
    }
  }
  const elapsedMs = Math.round(performance.now() - t0);
  const summary = scoreFindings(findings);
  const report = {
    schemaVersion: SCHEMA_VERSION,
    tool: 'lint-static',
    toolVersion: TOOL_VERSION,
    target: args.target,
    filesScanned: files.length,
    elapsedMs,
    limits: 'Static regex analysis only. Does not replace axe-core, Playwright runtime checks, contrast sampling, or manual review.',
    ...summary,
    findings,
  };

  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`\n=== ANTI-SLOP UI STATIC LINT (${elapsedMs}ms, ${files.length} file(s)) ===`);
    console.log(`Static Hygiene: ${summary.score}/100 | gates=${summary.gateCount} advisories=${summary.advisoryCount}${args.style ? ` style=${summary.styleCount}` : ''}`);
    for (const f of findings.slice(0, 30)) {
      console.log(`  [${f.severity.toUpperCase()}] ${f.file}:${f.line} ${f.ruleId}: ${f.message}`);
    }
    if (findings.length > 30) console.log(`  ... and ${findings.length - 30} more (use --json for full list)`);
    console.log('');
  }

  if (args.strict && summary.gateCount > 0) process.exit(1);
  if (args.failUnder !== null && !Number.isNaN(args.failUnder) && summary.score < args.failUnder) process.exit(1);
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  try { main(); }
  catch (err) { handleCliError(err, USAGE, 'lint-static'); }
}
