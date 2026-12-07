#!/usr/bin/env node

import { runListCommand, runSetCommand } from '@core/cli-runner';

function printHelp(): void {
  console.log(`
KomaWall CLI — Apply anime & movie scenes to your laptop/PC wallpaper

Usage:
  komawall set <url-or-slug> [--live] [--dry-run] [--api <url>]
  komawall list [--api <url>]
  komawall help

Examples:
  komawall set http://localhost:3000/w/sakura-twilight-express
  komawall set sakura-twilight-express --live
  komawall set cyber-neo-tokyo-rain --dry-run
`);
}

function getFlagValue(args: string[], flag: string): string | undefined {
  const index = args.indexOf(flag);
  if (index === -1 || index + 1 >= args.length) {
    return undefined;
  }
  return args[index + 1];
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === 'help' || command === '--help' || command === '-h') {
    printHelp();
    return;
  }

  const apiBaseUrl = getFlagValue(args, '--api');

  if (command === 'list') {
    await runListCommand(apiBaseUrl);
    return;
  }

  if (command === 'set') {
    const target = args.slice(1).find((arg) => !arg.startsWith('-'));
    if (!target) {
      throw new Error('Missing animation URL or slug. Run "komawall help" for usage.');
    }
    await runSetCommand({
      target,
      live: args.includes('--live'),
      dryRun: args.includes('--dry-run'),
      apiBaseUrl,
    });
    return;
  }

  throw new Error(`Unknown command "${command}". Run "komawall help" for usage.`);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Error: ${message}`);
  process.exit(1);
});
