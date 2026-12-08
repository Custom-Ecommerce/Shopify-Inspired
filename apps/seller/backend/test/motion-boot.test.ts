import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { parseMotionCookie } from '@markaz/design-tokens';
import { motionBootScript } from '../../../storefront/lib/theme-boot';

// Sprint 15 phase 5: the marketing site's head script for "Reduced" / "Full" motion, run the way the browser runs it.

function boot(cookie: string): string | null {
  let motion: string | null = null;
  const document = {
    cookie,
    documentElement: {
      setAttribute: (name: string, value: string) => {
        if (name === 'data-motion') motion = value;
      },
    },
  };
  runInNewContext(motionBootScript(), { document });
  return motion;
}

test('MOTION SCRIPT: writes data-motion only for the two known values, agreeing with the server-side parse', () => {
  assert.equal(boot('a=1; mz-motion=reduced'), 'reduced');
  assert.equal(boot('mz-motion=full; b=2'), 'full');
  for (const value of ['', 'system', 'Full', 'reduced ', 'full.extra', '%66ull', '"><script>']) assert.equal(boot('mz-motion=' + value), parseMotionCookie(value), value);
  assert.equal(boot(''), null);
});

test('MOTION SCRIPT: one tiny line that never throws and asks for nothing', () => {
  const script = motionBootScript();
  assert.ok(script.length < 300, 'tiny: ' + script.length);
  assert.ok(!script.includes('\n'));
  assert.ok(!/https?:|fetch|XMLHttpRequest|innerHTML|localStorage/.test(script));
  assert.doesNotThrow(() => runInNewContext(script, {}));
});
