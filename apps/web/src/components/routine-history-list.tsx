"use client";

import { Card } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { RoutineHistoryItem } from "@/lib/types";
import Link from "next/link";

export function RoutineHistoryList({
  items,
  hrefFor,
  loading = false,
}: {
  items: RoutineHistoryItem[];
  hrefFor: (item: RoutineHistoryItem) => string;
  loading?: boolean;
}) {
  return (
    <Card>
      <h2 className="text-xl font-bold">Historial de rutinas</h2>
      {loading ? (
        <p className="mt-3 flex items-center gap-3 text-muted" role="status">
          <Spinner />
          Cargando historial…
        </p>
      ) : items.length === 0 ? (
        <p className="mt-3 text-muted">Todavía no hay rutinas guardadas.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={hrefFor(item)}
                className="block rounded-xl bg-raised p-3 hover:brightness-110"
              >
                <p className="font-semibold">
                  {item.name} {item.current ? "· actual" : ""}
                </p>
                <p className="text-sm text-muted">
                  {item.startsOn.slice(0, 10)} → {item.endsOn.slice(0, 10)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
