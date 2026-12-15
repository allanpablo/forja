import { createRequire } from 'node:module';

// Apply the dashboard's privacy default before Next creates its telemetry client.
process.env.NEXT_TELEMETRY_DISABLED = '1';
const require = createRequire(import.meta.url);
require('next/dist/bin/next');
