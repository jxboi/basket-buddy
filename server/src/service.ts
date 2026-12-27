import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { HOME, settingsFrom } from './settings';

// Lets the Mac start the server by itself, with its own tool for that, launchd

export const LABEL = 'io.github.jxboi.basket-buddy';
const PLACE = `Library/LaunchAgents/${LABEL}.plist`;

const xml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Starts when the Mac's user logs in, and again whenever the server stops. */
export const plist = (bun: string, folder: string) => `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${LABEL}</string>
  <key>ProgramArguments</key>
  <array>
    <string>${xml(bun)}</string>
    <string>src/index.ts</string>
  </array>
  <key>WorkingDirectory</key>
  <string>${xml(folder)}</string>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <true/>
  <key>StandardOutPath</key>
  <string>${xml(join(folder, 'data/server.log'))}</string>
  <key>StandardErrorPath</key>
  <string>${xml(join(folder, 'data/server.log'))}</string>
</dict>
</plist>
`;

const mac = process.platform === 'darwin';
const target = () => `gui/${process.getuid!()}`;
const launchctl = (...args: string[]) => Bun.spawnSync(['launchctl', ...args]);

function install() {
  // Without these the server would stop as soon as it starts
  settingsFrom(process.env);
  const folder = resolve(HOME);
  const path = join(process.env.HOME || homedir(), PLACE);
  const wanted = plist(process.execPath, folder);
  const same = existsSync(path) && readFileSync(path, 'utf8') === wanted;
  const running = mac && launchctl('print', `${target()}/${LABEL}`).success;
  if (same && (running || !mac)) return console.log('It is installed already. Nothing changed');
  if (!same) {
    mkdirSync(dirname(path), { recursive: true });
    mkdirSync(join(folder, 'data'), { recursive: true });
    writeFileSync(path, wanted);
    console.log(`Written: ${path}`);
  }
  if (!mac) return console.log('This is not a Mac, so nothing is started');
  if (running) launchctl('bootout', `${target()}/${LABEL}`);
  // Stopping the old one can take a moment
  for (let tries = 0; tries < 10; tries++) {
    if (launchctl('bootstrap', target(), path).success) return console.log('The server runs, and starts again whenever you log in. Its log is data/server.log');
    Bun.sleepSync(500);
  }
  throw new Error('The Mac did not start it. Log out and in again, or restart the Mac');
}

function restart() {
  if (!mac) throw new Error('This only works on the Mac');
  settingsFrom(process.env);
  if (!launchctl('kickstart', '-k', `${target()}/${LABEL}`).success) throw new Error('It is not installed yet: bun run install-service');
  console.log('Restarted');
}

if (import.meta.main) {
  try {
    if (process.argv[2] === 'restart') restart();
    else install();
  } catch (error) {
    console.error((error as Error).message);
    process.exit(1);
  }
}
