import Logo from "./Logo";

export default function AuthShell({ title, children }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <Logo className="h-14 w-14" />
          <h1 className="mt-3 text-2xl font-bold">NeoSight</h1>
          <p className="text-sm text-slate-500">ROP Screening Records</p>
        </div>
        <div className="card p-6">
          <h2 className="mb-4 text-lg font-semibold">{title}</h2>
          {children}
        </div>
      </div>
    </div>
  );
}