import { parseApiError } from "../../lib/api/errors";

export function ErrorNotice({ error }: { error: unknown }) {
  if (!error) return null;
  const parsed = parseApiError(error);
  return (
    <div className="notice error" role="alert">
      {parsed.message}
      {parsed.issues.length > 0 && (
        <ul>
          {parsed.issues.map((issue, i) => (
            <li key={i}>
              {issue.location}: {issue.message}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
