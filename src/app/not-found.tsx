import { StatePanel } from "@/components/layout/state-panel";

export default function NotFound() {
  return (
    <StatePanel
      icon="missing"
      title="Page not found"
      message="That page does not exist."
      actions={[{ href: "/", label: "Go home" }, { href: "/careers", label: "Browse careers" }]}
    />
  );
}
