import { spawn } from 'node:child_process';

function spawnNpm(args) {
  if (process.platform === 'win32') {
    return spawn('cmd.exe', ['/d', '/s', '/c', 'npm', ...args], { stdio: 'inherit' });
  }
  return spawn('npm', args, { stdio: 'inherit' });
}

const processes = [
  spawnNpm(['--prefix', 'backend', 'run', 'dev']),
  spawnNpm(['--prefix', 'frontend', 'run', 'dev']),
];

function shutdown(signal) {
  for (const child of processes) {
    if (!child.killed) {
      child.kill(signal);
    }
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

for (const child of processes) {
  child.on('exit', (code) => {
    if (code && code !== 0) {
      shutdown('SIGTERM');
      process.exitCode = code;
    }
  });
}
