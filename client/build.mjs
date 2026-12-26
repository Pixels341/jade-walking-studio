// Builds the Windows client with the compiler that is part of Windows: node client/build.mjs <owner/repository> [out folder]
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
export function buildClient(repository, out = join(here, 'out')) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repository ?? '')) throw Error('Which repository? For example: node client/build.mjs somebody/jade-walking-studio');
  const csc = join(process.env.WINDIR ?? 'C:\\Windows', 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe'); if (!existsSync(csc)) throw Error('The compiler of Windows was not found: ' + csc);
  mkdirSync(out, { recursive: true }); const made = join(out, 'Built.cs'), sheet = join(out, 'client.manifest'), exe = join(out, 'JadeWalkingStudio.exe'), icon = join(here, 'jade.ico');
  writeFileSync(made, `namespace Jade { static class Built { public const string From = "https://github.com/${repository}/releases/"; } }\n`);
  writeFileSync(sheet, '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<assembly xmlns="urn:schemas-microsoft-com:asm.v1" manifestVersion="1.0"><trustInfo xmlns="urn:schemas-microsoft-com:asm.v3"><security><requestedPrivileges><requestedExecutionLevel level="asInvoker" uiAccess="false"/></requestedPrivileges></security></trustInfo><compatibility xmlns="urn:schemas-microsoft-com:compatibility.v1"><application><supportedOS Id="{8e0f7a12-bfb3-4fe8-b9a5-48fd50a15a9a}"/></application></compatibility><application xmlns="urn:schemas-microsoft-com:asm.v3"><windowsSettings><dpiAware xmlns="http://schemas.microsoft.com/SMI/2005/WindowsSettings">true</dpiAware></windowsSettings></application></assembly>\n');
  execFileSync(csc, ['/nologo', '/target:winexe', '/optimize+', '/platform:anycpu', '/codepage:65001', '/warn:3', `/win32manifest:${sheet}`, ...(existsSync(icon) ? [`/win32icon:${icon}`] : []), '/r:System.Web.Extensions.dll', '/r:System.Drawing.dll', '/r:System.Windows.Forms.dll', '/r:System.Core.dll', `/out:${exe}`, made, join(here, 'Client.cs')], { stdio: ['ignore', 'pipe', 'pipe'] });
  return exe;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { try { console.log(buildClient(process.argv[2], process.argv[3] && resolve(process.argv[3]))); } catch (e) { console.error(e.stdout?.toString() || e.message); process.exit(1); } }
