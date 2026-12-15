import { spawn } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { userHome } from "@/lib/user-home";

export const BACKUP_NAME_RE = /^\d{8}-\d{6}-(auto|manual|pre-restore)$/;

const ROOT = process.env.CICEK_BACKUP_ROOT ?? path.join(userHome(), "backups", "cicekyapay");
const SCRIPT_DIR = process.env.CICEK_BACKUP_SCRIPTS ?? path.join(userHome(), "backup");

export interface BackupInfo {
  name: string;
  tag: "auto" | "manual" | "pre-restore";
  createdAt: string;
  version: string;
  products: number;
  orders: number;
  publicFiles: number;
  sizeKb: number;
}

export interface RestoreStatus {
  state: "idle" | "running" | "done" | "failed";
  name?: string;
  at?: string;
}

export async function listBackups(): Promise<BackupInfo[]> {
  let names: string[] = [];
  try {
    names = (await readdir(ROOT)).filter((n) => BACKUP_NAME_RE.test(n));
  } catch {
    return [];
  }
  const items = await Promise.all(
    names.map(async (n) => {
      try {
        return JSON.parse(await readFile(path.join(ROOT, n, "meta.json"), "utf8")) as BackupInfo;
      } catch {
        return null;
      }
    })
  );
  return items.filter((i): i is BackupInfo => Boolean(i)).sort((a, b) => b.name.localeCompare(a.name));
}

export async function getRestoreStatus(): Promise<RestoreStatus> {
  try {
    const [state, name, at] = (await readFile(path.join(ROOT, "restore.status"), "utf8")).trim().split(/\s+/);
    if (state === "running" && at && Date.now() - new Date(at).getTime() > 15 * 60_000) return { state: "failed", name, at };
    if (state === "running" || state === "done" || state === "failed") return { state, name, at };
  } catch {}
  return { state: "idle" };
}

export function runScript(script: "cicek-backup.sh" | "cicek-restore.sh", args: string[]) {
  const child = spawn("/bin/bash", [path.join(SCRIPT_DIR, script), ...args], {
    detached: true,
    stdio: "ignore",
  });
  child.unref();
}
