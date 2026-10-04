type BadgeProps = {
  children: React.ReactNode;
  tone?: "success" | "warning" | "info";
};

export function Badge({ children, tone = "info" }: BadgeProps) {
  return <span className={`badge ${tone}`}>{children}</span>;
}
