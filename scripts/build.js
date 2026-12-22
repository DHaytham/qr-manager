// Production build: installs server and client packages, then builds the React app.
// Build flags are set here instead of in a committed .env file, and this works the
// same on Linux (Render), macOS and Windows.
const { execSync } = require('child_process');

const env = {
  ...process.env,
  GENERATE_SOURCEMAP: 'false', // don't publish source maps
  DISABLE_ESLINT_PLUGIN: 'true', // lint runs separately; don't fail the deploy on warnings
  INLINE_RUNTIME_CHUNK: 'false', // no inline scripts, so the strict Content-Security-Policy holds
};

const run = (command) => execSync(command, { stdio: 'inherit', env });

run('npm install --prefix server --omit=dev');
run('npm install --prefix client');
run('npm run build --prefix client');
