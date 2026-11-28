import { useUserDetailQuery } from "@/api/user.api";
import { useCategoryDetailQuery } from "@/api/category.api";
import { useTeamDetailQuery } from "@/api/team.api";

interface EntityNameProps {
  id: string | null | undefined;
  fallback?: string;
  className?: string;
}

/** Resolves a user id to its username (cached via React Query). */
export function UserName({ id, fallback = "—", className }: EntityNameProps) {
  const { data } = useUserDetailQuery(id ?? "");
  if (!id) return <span className={className}>{fallback}</span>;
  return (
    <span className={className} title={id}>
      {data?.username ?? id}
    </span>
  );
}

/** Resolves a category id to its name (cached via React Query). */
export function CategoryName({ id, fallback = "—", className }: EntityNameProps) {
  const { data } = useCategoryDetailQuery(id ?? "");
  if (!id) return <span className={className}>{fallback}</span>;
  return (
    <span className={className} title={id}>
      {data?.name ?? id}
    </span>
  );
}

/** Resolves a team id to its name (cached via React Query). */
export function TeamName({ id, fallback = "—", className }: EntityNameProps) {
  const { data } = useTeamDetailQuery(id ?? "");
  if (!id) return <span className={className}>{fallback}</span>;
  return (
    <span className={className} title={id}>
      {data ? `${data.name} (${data.level})` : id}
    </span>
  );
}
