import type { Problem } from "../problem";
import { ID_PATTERN } from "../schema/course";

export interface OrderedFolder {
  /** The folder name on disk, such as `01-basics`. */
  folder: string;
  /** The folder name without its number, such as `basics`. */
  id: string;
}

const NUMBERED = /^(\d+)-(.+)$/;

/**
 * Sorts sibling folders by their number and reports names that cannot be used.
 * `parent` is the path the folders live in, for error messages.
 */
export function orderFolders(
  names: string[],
  parent: string,
): { folders: OrderedFolder[]; problems: Problem[] } {
  const problems: Problem[] = [];
  const report = (folder: string, code: string, message: string, fix: string) =>
    problems.push({ code, severity: "error", file: `${parent}/${folder}`, message, fix });

  const seenIds = new Map<string, string>();
  const seenNumbers = new Map<bigint, string>();
  const folders: (OrderedFolder & { number: bigint })[] = [];

  for (const folder of [...names].sort()) {
    const match = NUMBERED.exec(folder);
    if (!match) {
      const suggestion = folder.replace(/^[\d\s_.-]+/, "") || "name";
      report(
        folder,
        "folder-number",
        "This folder name does not start with a number and a hyphen.",
        `Rename it to something like \`01-${suggestion}\`.`,
      );
      continue;
    }
    const number = BigInt(match[1]!);
    const id = match[2]!;
    if (!ID_PATTERN.test(id)) {
      report(
        folder,
        "folder-name",
        "Folder names may only use lowercase letters, digits and hyphens.",
        `Rename it to \`${match[1]}-${slug(id)}\`.`,
      );
      continue;
    }
    const sameNumber = seenNumbers.get(number);
    if (sameNumber) {
      report(
        folder,
        "duplicate-number",
        `This folder has the same number as \`${sameNumber}\`, so their order is unclear.`,
        "Give each folder its own number.",
      );
    }
    const sameId = seenIds.get(id);
    if (sameId) {
      report(
        folder,
        "duplicate-id",
        `This folder has the same ID (\`${id}\`) as \`${sameId}\`.`,
        "Change the text after the number in one of them.",
      );
    }
    seenNumbers.set(number, folder);
    seenIds.set(id, folder);
    folders.push({ folder, id, number });
  }

  folders.sort((a, b) => (a.number < b.number ? -1 : a.number > b.number ? 1 : 0));
  return { folders: folders.map(({ folder, id }) => ({ folder, id })), problems };
}

function slug(name: string): string {
  const cleaned = name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned || "name";
}
