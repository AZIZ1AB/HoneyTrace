import { Sidebar } from "../layouts/Sidebar";
import { Topbar } from "../layouts/Topbar";

export function AppLayout({ title, children }: { title: string; children: React.ReactNode }) {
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