import { it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

// Guard for every track: the engine must stay pure and deterministic.
it('engine source has no clocks, randomness or framework imports', () => {
  const dir = path.resolve(__dirname);
  const files = readdirSync(dir).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'));
  for (const f of files) {
    const src = readFileSync(path.join(dir, f), 'utf8');
    expect(src, f).not.toMatch(/Date\.now|Math\.random|new Date\(/);
    expect(src, f).not.toMatch(/from ['"](react|next|@supabase)/);
  }
});
