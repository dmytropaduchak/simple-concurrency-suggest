import * as fs from "node:fs";
import * as path from "node:path";
export type Severity = "high" | "medium" | "low";
export type Finding = {
  ruleId: string;
  severity: Severity;
  title: string;
  detail: string;
  file: string;
  line?: number;
};

export function parseDiffHunks(diff: string): Array<{ file: string; line: number; text: string }> {
  const out: Array<{ file: string; line: number; text: string }> = [];
  let file = "unknown";
  let newLine = 0;
  for (const raw of diff.split(/\r?\n/)) {
    if (raw.startsWith("+++ b/")) { file = raw.slice(6).trim() || "unknown"; continue; }
    if (raw.startsWith("@@")) { const m = raw.match(/\+(\d+)/); newLine = m ? Number(m[1]) : 0; continue; }
    if (raw.startsWith("+") && !raw.startsWith("+++")) { out.push({ file, line: newLine, text: raw.slice(1) }); newLine += 1; continue; }
    if (raw.startsWith("-") && !raw.startsWith("---")) continue;
    if (!raw.startsWith("\\") && !raw.startsWith("diff ") && !raw.startsWith("index ")) newLine += 1;
  }
  return out;
}

export function changedFiles(diff: string): string[] {
  const files = new Set<string>();
  for (const line of diff.split(/\r?\n/)) {
    if (!line.startsWith("+++ b/")) continue;
    const file = line.slice(6).trim();
    if (file && file !== "/dev/null") files.add(file);
  }
  return [...files];
}

export function scan(): Finding[] {
  const dir = ".github/workflows";
  if (!fs.existsSync(dir)) return [];
  const findings: Finding[] = [];
  for (const name of fs.readdirSync(dir)) {
    if (!/\.ya?ml$/i.test(name)) continue;
    const file = path.join(dir, name);
    const text = fs.readFileSync(file, "utf8");
    const isPr = /\bon:\s*[\s\S]*?pull_request\b/i.test(text) || /\bpull_request:\s*$/m.test(text);
    const isDeploy = /deploy|release|production/i.test(name + text.slice(0, 400));
    if (!isPr && !isDeploy) continue;
    if (/^concurrency:\s*$/m.test(text) || /\nconcurrency:\s*\n/m.test(text) || /concurrency:\s*\S/.test(text)) continue;
    findings.push({
      ruleId: "missing-concurrency",
      severity: "low",
      title: `Suggest concurrency: in ${file}`,
      detail: "Add concurrency to cancel outdated PR/deploy runs",
      file,
    });
  }
  return findings;
}
