import { useUser } from "@/features/users/hooks/useUser";

export function CustomerName({ id }: { id: string }) {
  const query = useUser(id);

  return <span title={id}>{query.data?.name ?? id.slice(0, 8)}</span>;
}
