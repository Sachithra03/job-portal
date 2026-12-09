
export default function CompanyDashboard() {
  return (
    <div className="space-y-6">

      <div>
        <h1 className="text-3xl font-bold">
          Company Dashboard
        </h1>

        <p className="text-muted-foreground">
          Welcome to your Company Dashboard.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

        <div className="rounded-xl border p-6">
          <h2 className="font-semibold">
            Manage Jobs
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Create and manage your job vacancies.
          </p>
        </div>

        <div className="rounded-xl border p-6">
          <h2 className="font-semibold">
            Applications
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Review candidate applications.
          </p>
        </div>

        <div className="rounded-xl border p-6">
          <h2 className="font-semibold">
            Company Profile
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Manage your company information.
          </p>
        </div>

      </div>

    </div>
  );
}
