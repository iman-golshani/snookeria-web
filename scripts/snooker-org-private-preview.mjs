import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { pollOnce } from "./snooker-org-private-poller.mjs";
import { describeSnapshot } from "../src/lib/pro-tour/snooker-org-fixture.mjs";

try {
  const [mode, dir] = process.argv.slice(2);
  if (!dir || !["poll", "show"].includes(mode)) throw new Error();
  const info = await stat(dir);
  if (!info.isDirectory() || (info.mode & 0o077) !== 0 || info.uid !== process.getuid()) throw new Error();
  if (mode === "show") {
    const raw = await readFile(join(dir,"snapshot.json"),"utf8").catch(() => null);
    const view = describeSnapshot(raw ? JSON.parse(raw) : null, Date.now());
    console.log(JSON.stringify(view, null, 2));
  } else {
    let credential = "";
    for await (const chunk of process.stdin.setEncoding("utf8")) {
      credential += chunk;
      if (credential.length > 4096) throw new Error();
    }
    const status = await pollOnce(dir, {
      headerName: "X-Requested-By",
      headerValue: credential.replace(/\r?\n$/, ""),
    });
    console.log(status);
    if (status !== "updated") process.exitCode = 1;
  }
} catch {
  console.error("Private score command failed. No automatic retry was made.");
  process.exitCode = 1;
}
