"use client";

import { FileUp } from "lucide-react";
import Link from "next/link";
import { HelpDialog } from "@/components/help-dialog";
import { useImport } from "@/components/import/import-provider";
import { LinkButton } from "@/components/link-button";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { APP_NAME } from "@/config";

/** The top bar of every page except the lesson screen, which has its own. */
export function SiteHeader() {
  const { chooseFile } = useImport();
  return (
    <header className="border-b pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:px-6">
        <Link
          href="/"
          className="flex min-h-11 items-center gap-2 rounded-md text-lg font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Logo className="size-7" /> {APP_NAME}
        </Link>
        <nav className="ms-auto flex items-center gap-1 sm:gap-2" aria-label="Main">
          <LinkButton href="/format" variant="ghost" size="lg">
            Format
          </LinkButton>
          <HelpDialog />
          <Button variant="outline" size="lg" onClick={chooseFile}>
            <FileUp />
            <span>
              Add <span className="max-sm:sr-only">a course</span>
            </span>
          </Button>
        </nav>
      </div>
    </header>
  );
}
