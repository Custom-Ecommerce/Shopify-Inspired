// Sprint 15a (round 2): the page-wrapper guard. Every dashboard page renders inside the ONE PageContainer (apps/*/components/layout/PageContainer.tsx), which owns the
// gutters, the left edge, the max width and the section gap. A page (or the view component it renders) must therefore not set any of these on its OUTERMOST element:
//   container, mx-auto, max-w-*, p-* px-* py-* pt-* pb-* pl-* pr-*, m-* mx-* my-* mt-* mb-* ml-* mr-* (any responsive or state prefix, negative margins too).
// How it works: for every page.tsx under app/(dashboard) it parses the file with the TypeScript compiler API, finds the root JSX element of every `return` of the page
// component, and checks its className. When the root is a component imported from the app's own code (a view such as <OnlineStoreView />), it follows the import and
// checks that component's roots too (two levels). Components from components/ui and components/layout are primitives and are not followed.
//   node scripts/check-page-wrappers.mjs          exits 1 and lists every offender
//   node scripts/check-page-wrappers.mjs --list   also prints every page checked
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APPS = [
  { name: 'seller-portal', root: path.join(repo, 'apps/seller/frontend') },
  { name: 'admin-frontend', root: path.join(repo, 'apps/admin/frontend') },
];
const require = createRequire(path.join(APPS[0].root, 'package.json'));
const ts = require('typescript');

const SPACING = /^-?(p|px|py|pt|pb|pl|pr|ps|pe|m|mx|my|mt|mb|ml|mr|ms|me)-/;
/** @returns the reason a class is not allowed on a page's outermost element, or null. */
export function forbiddenReason(token) {
  const base = token.split(':').pop() ?? token; // strip sm:, lg:, hover:, dark: ...
  if (base === 'container' || base === '@container') return 'container';
  if (base === 'mx-auto' || base === 'ml-auto' || base === 'mr-auto') return 'centring (' + base + ')';
  if (/^max-w-/.test(base)) return 'max-width (' + base + ')';
  if (SPACING.test(base)) return 'padding/margin (' + base + ')';
  return null;
}

function walkFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '.next') continue;
      walkFiles(full, out);
    } else if (entry.name === 'page.tsx') out.push(full);
  }
  return out;
}

const parseCache = new Map();
function parse(file) {
  if (!parseCache.has(file)) parseCache.set(file, ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX));
  return parseCache.get(file);
}

function resolveImport(app, fromFile, spec) {
  let base;
  if (spec.startsWith('@/')) base = path.join(app.root, spec.slice(2));
  else if (spec.startsWith('.')) base = path.resolve(path.dirname(fromFile), spec);
  else return null;
  for (const candidate of [base + '.tsx', base + '.ts', path.join(base, 'index.tsx')]) if (fs.existsSync(candidate)) return candidate;
  return null;
}

/** The text of every string piece inside a className attribute value (literals, template pieces, cn(...) arguments, conditionals). */
function classText(node, out = []) {
  if (!node) return out;
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) out.push(node.text);
  else if (ts.isTemplateExpression(node)) {
    out.push(node.head.text);
    for (const span of node.templateSpans) {
      classText(span.expression, out);
      out.push(span.literal.text);
    }
  } else node.forEachChild((child) => classText(child, out));
  return out;
}

function tagName(el) {
  return (ts.isJsxElement(el) ? el.openingElement.tagName : el.tagName).getText();
}

function classAttr(el) {
  const attrs = ts.isJsxElement(el) ? el.openingElement.attributes : el.attributes;
  for (const attr of attrs.properties) {
    if (ts.isJsxAttribute(attr) && attr.name.getText() === 'className' && attr.initializer) {
      const init = ts.isJsxExpression(attr.initializer) ? attr.initializer.expression : attr.initializer;
      return classText(init).join(' ');
    }
  }
  return '';
}

/** Root JSX element(s) of a returned expression: a fragment yields its element children, a conditional yields both branches. */
function rootsOf(expr) {
  if (!expr) return [];
  while (ts.isParenthesizedExpression(expr)) expr = expr.expression;
  if (ts.isJsxElement(expr) || ts.isJsxSelfClosingElement(expr)) return [expr];
  if (ts.isJsxFragment(expr)) return expr.children.flatMap((child) => (ts.isJsxElement(child) || ts.isJsxSelfClosingElement(child) || ts.isJsxFragment(child) ? rootsOf(child) : []));
  if (ts.isConditionalExpression(expr)) return [...rootsOf(expr.whenTrue), ...rootsOf(expr.whenFalse)];
  if (ts.isBinaryExpression(expr)) return [...rootsOf(expr.right)];
  return [];
}

/** The returned expressions of a function, not those of the functions nested in it. */
function returnsOf(fn) {
  const found = [];
  const visit = (node) => {
    if (ts.isFunctionLike(node) && node !== fn) return;
    if (ts.isReturnStatement(node) && node.expression) found.push(node.expression);
    node.forEachChild(visit);
  };
  if (fn.body) {
    if (ts.isBlock(fn.body)) visit(fn.body);
    else found.push(fn.body);
  }
  return found;
}

function findComponent(sf, name, wantDefault) {
  let found = null;
  sf.forEachChild((node) => {
    if (ts.isFunctionDeclaration(node)) {
      const isDefault = node.modifiers?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword);
      if ((wantDefault && isDefault) || (!wantDefault && node.name?.text === name)) found = node;
    } else if (ts.isVariableStatement(node)) {
      for (const decl of node.declarationList.declarations) {
        if (!wantDefault && decl.name.getText() === name && decl.initializer && ts.isFunctionLike(decl.initializer)) found = decl.initializer;
      }
    } else if (wantDefault && ts.isExportAssignment(node) && ts.isIdentifier(node.expression)) {
      const target = node.expression.text;
      sf.forEachChild((n) => {
        if (ts.isFunctionDeclaration(n) && n.name?.text === target) found = n;
        if (ts.isVariableStatement(n)) for (const d of n.declarationList.declarations) if (d.name.getText() === target && d.initializer && ts.isFunctionLike(d.initializer)) found = d.initializer;
      });
    }
  });
  return found;
}

function importsOf(sf) {
  const map = new Map(); // local name -> { spec, imported, isDefault }
  sf.forEachChild((node) => {
    if (!ts.isImportDeclaration(node) || !node.importClause) return;
    const spec = node.moduleSpecifier.text;
    if (node.importClause.name) map.set(node.importClause.name.text, { spec, imported: node.importClause.name.text, isDefault: true });
    const named = node.importClause.namedBindings;
    if (named && ts.isNamedImports(named)) for (const el of named.elements) map.set(el.name.text, { spec, imported: (el.propertyName ?? el.name).text, isDefault: false });
  });
  return map;
}

/** The only exception: the POS counter is the `bleed` variant (no padding, full viewport) and lays out its own screens. */
const BLEED_PAGES = ['apps/seller/frontend/app/(dashboard)/s/[storeId]/pos/page.tsx'];

const SKIP_FOLLOW = /[\\/]components[\\/](ui|layout)[\\/]/;

function checkFunction(app, file, fn, depth, trail, violations) {
  const sf = parse(file);
  const imports = importsOf(sf);
  for (const expr of returnsOf(fn)) {
    for (const root of rootsOf(expr)) {
      const name = tagName(root);
      const classes = classAttr(root).split(/\s+/).filter(Boolean);
      for (const token of classes) {
        const reason = forbiddenReason(token);
        if (reason) {
          const { line } = sf.getLineAndCharacterOfPosition(root.getStart());
          violations.push({ app: app.name, file: path.relative(repo, file).split(path.sep).join('/'), line: line + 1, root: '<' + name + '>', reason, trail: trail.join(' > ') });
        }
      }
      // A component imported from the app's own code: follow it (a view). Primitives (ui, layout) and library components are not followed, but their children are.
      if (/^[A-Z]/.test(name) && depth < 2) {
        const imp = imports.get(name.split('.')[0]);
        const target = imp ? resolveImport(app, file, imp.spec) : null;
        if (target && !SKIP_FOLLOW.test(target)) {
          const next = findComponent(parse(target), imp.imported, imp.isDefault);
          if (next) checkFunction(app, target, next, depth + 1, [...trail, name], violations);
          continue;
        }
      }
      // A capitalised wrapper that is not ours (Suspense, a provider, RoleGate): its direct child components are still outermost. An intrinsic root (div, form, main)
      // owns what is inside it, so its children are inner content and are not checked.
      if (/^[A-Z]/.test(name) && ts.isJsxElement(root)) {
        for (const child of root.children) {
          if (ts.isJsxElement(child) || ts.isJsxSelfClosingElement(child)) {
            const childName = tagName(child);
            if (/^[A-Z]/.test(childName) && !/^(Card|Button)/.test(childName) && depth < 2) {
              const imp = imports.get(childName.split('.')[0]);
              const target = imp ? resolveImport(app, file, imp.spec) : null;
              if (target && !SKIP_FOLLOW.test(target)) {
                const next = findComponent(parse(target), imp.imported, imp.isDefault);
                if (next) checkFunction(app, target, next, depth + 1, [...trail, name, childName], violations);
              }
            }
          }
        }
      }
    }
  }
}

/** For the unit test: the violations in a piece of source, whose default export is the page (imports are not followed). */
export function checkSource(source) {
  const file = path.join(repo, 'apps/seller/frontend/app/(dashboard)/s/[storeId]/__fixture__/page.tsx');
  parseCache.set(file, ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX));
  const violations = [];
  const fn = findComponent(parse(file), '', true);
  if (fn) checkFunction({ name: 'fixture', root: APPS[0].root }, file, fn, 2, [], violations);
  return violations;
}

export function checkAll() {
  const violations = [];
  const pages = [];
  for (const app of APPS) {
    for (const file of walkFiles(path.join(app.root, 'app', '(dashboard)'))) {
      const rel = path.relative(repo, file).split(path.sep).join('/');
      pages.push({ app: app.name, file: rel, exempt: BLEED_PAGES.includes(rel) });
      if (BLEED_PAGES.includes(rel)) continue;
      const fn = findComponent(parse(file), '', true);
      if (!fn) {
        violations.push({ app: app.name, file: path.relative(repo, file).split(path.sep).join('/'), line: 1, root: '(none)', reason: 'no default-exported page component found', trail: '' });
        continue;
      }
      checkFunction(app, file, fn, 0, [], violations);
    }
  }
  return { violations, pages };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { violations, pages } = checkAll();
  if (process.argv.includes('--list')) for (const page of pages) console.log(page.exempt ? 'exempt (bleed)' : 'checked', page.app, page.file);
  if (violations.length > 0) {
    console.error('check:page-wrappers FAILED: ' + violations.length + ' outermost element(s) set their own layout classes (the PageContainer owns them):');
    for (const v of violations) console.error('  ' + v.file + ':' + v.line + ' ' + v.root + ' ' + v.reason + (v.trail ? '  (via ' + v.trail + ')' : ''));
    process.exit(1);
  }
  console.log('check:page-wrappers OK: ' + pages.length + ' pages, no outermost element sets its own container, centring, max-width, padding or margin');
}
