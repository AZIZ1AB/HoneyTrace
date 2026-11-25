import type { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

interface Props {
  title: string;
  children: ReactNode;
}

export function AppLayout({ title, children }: Props) {
  return (
    <div className="app">
      <Sidebar />
      <div className="app__main">
        <Topbar title={title} />
        <main className="page">{children}</main>
      </div>
    </div>
  );
}