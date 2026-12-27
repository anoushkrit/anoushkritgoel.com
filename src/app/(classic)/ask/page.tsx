import type { Metadata } from "next";
import { AskSearch } from "@/components/ask/ask-search";

export const metadata: Metadata = {
  title: "Ask about my work",
  description: "Search Anoushkrit Goel's research, projects and experience, with links to the sources.",
};

export default function AskPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Ask about my work</h1>
      <p className="text-muted-foreground">
        Research, projects and experience. The matching passages come first; a short answer written by an AI model from
        those passages follows. It can be wrong, so check the sources. Questions are not stored.
      </p>
      <AskSearch />
    </main>
  );
}
