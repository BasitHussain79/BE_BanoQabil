import { Button } from "../ui/button";

export function Status({ resource, children }) {
  if (resource.loading)
    return (
      <p className="panel text-slate-500" role="status">
        Loading…
      </p>
    );
  if (resource.error)
    return (
      <div className="panel text-red-700" role="alert">
        {resource.error}{" "}
        <Button variant="outline" onClick={resource.reload}>
          Retry
        </Button>
      </div>
    );
  return children;
}

export function Notice({ error, success }) {
  return (
    <>
      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-red-800 text-sm"
        >
          {error}
        </p>
      )}
      {success && (
        <p
          role="status"
          className="rounded-lg bg-emerald-50 p-3 text-emerald-800 text-sm"
        >
          {success}
        </p>
      )}
    </>
  );
}

export function Empty({ children }) {
  return (
    <div className="panel text-center py-12 text-slate-500">{children}</div>
  );
}

export function Pager({ page, setPage, hasNext }) {
  return (
    <div className="flex justify-center gap-3 items-center mt-6">
      <Button
        variant="outline"
        disabled={page === 1}
        onClick={() => setPage(page - 1)}
      >
        Previous
      </Button>
      <span>Page {page}</span>
      <Button
        variant="outline"
        disabled={!hasNext}
        onClick={() => setPage(page + 1)}
      >
        Next
      </Button>
    </div>
  );
}
