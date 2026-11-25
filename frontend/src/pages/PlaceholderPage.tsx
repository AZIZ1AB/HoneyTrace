import { AppLayout } from "../layouts/AppLayout";

export default function PlaceholderPage({ title }: { title: string }) {
  return (
    <AppLayout title={title}>
      <div className="card">
        <h2>{title}</h2>
        <p className="muted">This page is coming next.</p>
      </div>
    </AppLayout>
  );
}