#!/usr/bin/env node
/**
 * Validates data/tools.json and hosted tool folders.
 * Node built-ins only — no npm install required.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const catalogPath = path.join(root, 'data', 'tools.json');
const errors = [];
const warnings = [];
const seen = new Set();

if (!fs.existsSync(catalogPath)) {
  console.error('✗ Missing data/tools.json');
  process.exit(1);
}

let tools;
try {
  tools = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
} catch (err) {
  console.error('✗ data/tools.json is not valid JSON:', err.message);
  process.exit(1);
}

if (!Array.isArray(tools)) {
  console.error('✗ data/tools.json must be an array of tool objects');
  process.exit(1);
}

const TYPES = new Set(['hosted', 'external', 'repo', 'wip']);
const isHttp = (s) => /^https?:\/\/\S+$/i.test(s);

for (let i = 0; i < tools.length; i++) {
  const t = tools[i];
  const at = `tools.json[${i}]`;
  if (!t || typeof t !== 'object' || Array.isArray(t)) {
    errors.push(`${at}: expected an object`);
    continue;
  }
  for (const key of ['id', 'name', 'description', 'category', 'type']) {
    if (typeof t[key] !== 'string' || !t[key].trim()) errors.push(`${at}: missing or empty "${key}"`);
  }
  if (!Array.isArray(t.tags)) errors.push(`${at}: "tags" must be an array`);
  if (!TYPES.has(t.type)) errors.push(`${at}: invalid type "${t.type}" (use hosted, external, repo, or wip)`);

  if (typeof t.id === 'string') {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(t.id)) errors.push(`${at}: "id" must be kebab-case (e.g. my-tool)`);
    if (seen.has(t.id)) errors.push(`${at}: duplicate id "${t.id}"`);
    seen.add(t.id);
  }
  if (t.added && !/^\d{4}-\d{2}-\d{2}$/.test(t.added)) warnings.push(`${at}: "added" should be YYYY-MM-DD`);
  if (t.accent && !/^#[\da-f]{3,8}$/i.test(t.accent)) warnings.push(`${at}: "accent" should be a hex color`);

  if (t.type === 'wip') {
    if (t.url) warnings.push(`${at}: wip tool has a "url" — consider changing type to external/hosted`);
  } else if (typeof t.url !== 'string' || !t.url.trim()) {
    errors.push(`${at}: "${t.type}" tools require a "url"`);
  } else if (t.type === 'hosted') {
    const expected = `./tools/${t.id}/`;
    if (t.url !== expected) errors.push(`${at}: hosted url should be "${expected}", got "${t.url}"`);
    const entry = path.join(root, 'tools', t.id, 'index.html');
    if (!fs.existsSync(entry)) errors.push(`${at}: hosted folder missing — create ${path.relative(root, entry)}`);
  } else if (!isHttp(t.url)) {
    errors.push(`${at}: "${t.type}" url must be a full https:// link`);
  }

  if (t.repo && !isHttp(t.repo)) errors.push(`${at}: "repo" must be a full https:// link`);
}

if (tools.length === 0) warnings.push('Catalog is empty — add at least one tool');

for (const w of warnings) console.warn('⚠ ' + w);
if (errors.length) {
  for (const e of errors) console.error('✗ ' + e);
  console.error(`\nValidation failed: ${errors.length} error(s), ${warnings.length} warning(s).`);
  process.exit(1);
}
console.log(`✓ ${tools.length} tool(s) validated — ${warnings.length} warning(s).`);
