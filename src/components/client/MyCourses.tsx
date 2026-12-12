"use client";

import Link from "next/link";
import { QueryBoundary } from "@/components/admin/ui";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState, PageHeader } from "@/components/ui/Card";
import { Clock } from "@/components/ui/Icons";
import { CourseImage } from "@/components/website/CourseImage";
import { useApiQuery } from "@/hooks/useApiQuery";
import { cn, formatDate } from "@/lib/utils";
import type { MyPurchase } from "@/types/catalog";

const daysLeft = (iso: string) => Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000));

export function MyCourses() {
  const { data, loading, error, reload } = useApiQuery<{ purchases: MyPurchase[] }>("/me/purchases");
  const purchases = data?.purchases.filter((p) => p.module) ?? [];

  return (
    <>
      <PageHeader title="My courses" description="Modules you've bought and how long you can access them." />
      <QueryBoundary loading={loading} error={error} onRetry={reload}>
        {data && purchases.length === 0 && (
          <EmptyState title="No modules yet" action={<ButtonLink href="/courses">Browse courses</ButtonLink>}>
            Once you buy a module it appears here, ready to open.
          </EmptyState>
        )}
        {purchases.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {purchases.map((p) => {
              const mod = p.module!;
              const course = mod.course;
              const left = daysLeft(p.expiresAt);
              return (
                <article key={p.id} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
                  <div className="relative aspect-[16/9] bg-brand-soft">
                    {course && <CourseImage course={course} sizes="(min-width: 1280px) 400px, 50vw" />}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    {course && (
                      <Link href={`/courses/${course.slug}`} className="text-xs font-medium text-subtle hover:text-brand">
                        {course.title}
                      </Link>
                    )}
                    {p.position !== null && p.position !== undefined && (
                      <span className="mt-2 inline-flex self-start rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">
                        Module {p.position}
                      </span>
                    )}
                    <h2 className="mt-1.5 font-display text-lg font-semibold text-ink">{mod.title}</h2>
                    <p
                      className={cn(
                        "mt-3 inline-flex items-center gap-1.5 text-sm",
                        !p.isActive ? "text-danger" : left <= 7 ? "text-warning" : "text-muted",
                      )}
                    >
                      <Clock className="size-4" />
                      {p.isActive
                        ? `Access until ${formatDate(p.expiresAt)} (${left} ${left === 1 ? "day" : "days"} left)`
                        : `Access ended ${formatDate(p.expiresAt)}`}
                    </p>
                    {p.progress?.total > 0 && (
                      <div className="mt-4">
                        <div className="h-1.5 overflow-hidden rounded-full bg-canvas">
                          <div
                            className="h-full rounded-full bg-success"
                            style={{ width: `${Math.round((p.progress.completed / p.progress.total) * 100)}%` }}
                          />
                        </div>
                        <p className="mt-1.5 text-xs text-muted">
                          {p.progress.completed} of {p.progress.total} lessons completed
                        </p>
                      </div>
                    )}
                    <div className="mt-auto pt-5">
                      {p.isActive ? (
                        <>
                          <ButtonLink href={`/course/${mod.id}`} className="w-full">
                            {!p.progress?.total
                              ? "Open module"
                              : p.progress.completed === 0
                                ? "Start learning"
                                : p.progress.completed >= p.progress.total
                                  ? "Review module"
                                  : "Continue learning"}
                          </ButtonLink>
                          {/* Renewing early adds the new period on after the current one, so no days are lost. */}
                          {left <= 7 && (
                            <Link
                              href={p.renewPath}
                              className="mt-3 block text-center text-sm font-medium text-brand hover:underline"
                            >
                              Renew now, no days lost
                            </Link>
                          )}
                        </>
                      ) : (
                        <ButtonLink href={p.renewPath} className="w-full">
                          Renew access
                        </ButtonLink>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </QueryBoundary>
    </>
  );
}
