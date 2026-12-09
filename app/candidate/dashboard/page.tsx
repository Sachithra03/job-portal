import LogoutButton from "@/components/auth/LogoutButton";

export default function CandidateDashboard() {
  return (
    <main className="min-h-screen p-8 space-y-4">
      <h1 className="text-3xl font-bold">
        Candidate Dashboard
      </h1>

      <p>Welcome to your Candidate Dashboard.</p>

      <LogoutButton />
    </main>
  );
}
