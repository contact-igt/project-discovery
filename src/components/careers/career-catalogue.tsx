"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/field";
import { cn } from "@/lib/utils";

interface Item { id: string; name: string; industry: string; description: string }

export function CareerCatalogue({ careers, industries }: { careers: Item[]; industries: string[] }) {
  const [query, setQuery] = useState("");
  const [industry, setIndustry] = useState("All");
  const needle = query.trim().toLowerCase();
  const shown = careers.filter(
    (c) => (industry === "All" || c.industry === industry) && (!needle || `${c.name} ${c.description}`.toLowerCase().includes(needle)),
  );
  return (
    <div className="space-y-5">
      <div className="max-w-sm space-y-2">
        <Label htmlFor="career-search">Search careers</Label>
        <Input id="career-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Try “design” or “health”" />
      </div>
      <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
        {["All", ...industries].map((name) => (
          <button key={name} type="button" aria-pressed={industry === name} onClick={() => setIndustry(name)}
            className={cn("rounded-full border px-4 py-1.5 text-sm", industry === name ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface")}>
            {name}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="text-sm text-muted-foreground">{shown.length} career{shown.length === 1 ? "" : "s"}</p>
      {shown.length === 0 ? (
        <Card className="p-8 text-center text-sm text-muted-foreground">No careers match that search.</Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((c) => (
            <li key={c.id}>
              <Link href={`/careers/${c.id}`} className="block h-full rounded-card">
                <Card className="h-full space-y-3 p-5 transition-colors hover:border-primary">
                  <Badge variant="secondary">{c.industry}</Badge>
                  <h2 className="font-semibold">{c.name}</h2>
                  <p className="text-sm text-muted-foreground">{c.description}</p>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
