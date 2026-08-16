import { startConnectOnboarding } from "@/lib/actions/connect";

export default async function ConnectRefreshPage() {
  await startConnectOnboarding();
  return null;
}
