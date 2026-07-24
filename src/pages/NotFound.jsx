import Button from "../components/Button";
import Logo from "../components/Logo";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-paper px-6 text-center">
      <Logo size={36} className="mb-8" />
      <div className="font-display text-5xl font-semibold text-ink mb-3">404</div>
      <p className="text-ink-soft mb-8">This screen isn't part of the draft yet.</p>
      <Button to="/">Back to overview</Button>
    </div>
  );
}
